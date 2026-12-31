//! The go-between for races over the net: rooms by invitation, a common clock, messages. It computes no physics,
//! keeps nothing once a room is empty, and logs neither addresses nor codes. Protocol: see js/net.js.
//!
//! PORT (8787), BIND (127.0.0.1), ORIGINS (pages that may connect, separated by commas, all if empty),
//! LAG and JITTER (ms, one way, for trying out a bad line)

mod rooms;

use axum::{
    Router,
    extract::{
        State, WebSocketUpgrade,
        ws::{Message, WebSocket},
    },
    http::{HeaderMap, StatusCode, header::ORIGIN},
    response::{IntoResponse, Response},
    routing::get,
    serve::ListenerExt,
};
use futures_util::{SinkExt, StreamExt};
use rand::Rng;
use rooms::{Out, Place, Rooms};
use serde_json::{Value, json};
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::{Notify, Semaphore, mpsc};
use tokio::time::{Instant, sleep, sleep_until, timeout};

/// Has to be the same as VERSION in js/net.js
const VERSION: u64 = 3;
const PLAYERS: usize = 500;
const LONGEST: usize = 4096; // bytes per message
const PACE: f64 = 100.0; // messages per second that are fine for long, and twice as many at once
const SILENCE: Duration = Duration::from_secs(150); // hidden tabs only get to say something once a minute
const TRIES: u32 = 5; // wrong codes per connection
const PATIENCE: Duration = Duration::from_secs(1); // after each of them

struct App {
    rooms: Rooms,
    started: Instant,
    lag: f64,
    jitter: f64,
    origins: Vec<String>,
    room_for: Arc<Semaphore>,
}

impl App {
    /// When something that arrives now would arrive on a bad line. Half of it on the way in, half on the way out
    fn due(&self) -> Instant {
        let ms = if self.lag + self.jitter > 0.0 { (self.lag + self.jitter * rand::rng().random::<f64>()) / 2.0 } else { 0.0 };
        Instant::now() + Duration::from_secs_f64(ms / 1000.0)
    }
}

#[tokio::main]
async fn main() {
    let var = |name: &str| std::env::var(name).unwrap_or_default();
    let app = Arc::new(App {
        rooms: Rooms::default(),
        started: Instant::now(),
        lag: var("LAG").parse().unwrap_or(0.0),
        jitter: var("JITTER").parse().unwrap_or(0.0),
        origins: var("ORIGINS").split(',').map(|s| s.trim().to_string()).filter(|s| !s.is_empty()).collect(),
        room_for: Arc::new(Semaphore::new(PLAYERS)),
    });
    let bind = Some(var("BIND")).filter(|s| !s.is_empty()).unwrap_or("127.0.0.1".into());
    let port = var("PORT").parse::<u16>().unwrap_or(8787);
    let listener = tokio::net::TcpListener::bind((bind.as_str(), port)).await.expect("cannot listen there");
    println!("ws://{bind}:{port}/ws, lag {} to {} ms", app.lag, app.lag + app.jitter);
    let router = Router::new().route("/health", get(|| async { "fine" })).route("/ws", get(connect)).with_state(app);
    // Small messages are not to wait for more
    let listener = listener.tap_io(|tcp| {
        let _ = tcp.set_nodelay(true);
    });
    axum::serve(listener, router).with_graceful_shutdown(async { drop(tokio::signal::ctrl_c().await) }).await.unwrap();
}

async fn connect(State(app): State<Arc<App>>, headers: HeaderMap, up: WebSocketUpgrade) -> Response {
    let origin = headers.get(ORIGIN).and_then(|o| o.to_str().ok()).unwrap_or("");
    if !app.origins.is_empty() && !app.origins.iter().any(|o| o == origin) {
        return StatusCode::FORBIDDEN.into_response();
    }
    let Ok(permit) = app.room_for.clone().try_acquire_owned() else { return StatusCode::SERVICE_UNAVAILABLE.into_response() };
    up.max_message_size(LONGEST).max_frame_size(LONGEST).on_upgrade(async move |ws| {
        serve(app, ws).await;
        drop(permit);
    })
}

async fn serve(app: Arc<App>, ws: WebSocket) {
    let (mut sink, mut stream) = ws.split();
    let (tx, mut rx) = mpsc::channel::<Out>(128);
    let cut = Arc::new(Notify::new());

    // On the way out, with the lag of a bad line if there is one. Whoever is in the queue has waited already
    let (late, mut ready) = mpsc::channel::<(Instant, Out)>(512);
    let slow = app.clone();
    let queue = tokio::spawn(async move {
        while let Some(out) = rx.recv().await {
            if late.send((slow.due(), out)).await.is_err() {
                break;
            }
        }
    });
    let writer = tokio::spawn(async move {
        while let Some((due, out)) = ready.recv().await {
            sleep_until(due).await;
            let m = match out {
                Out::Text(s) => Message::Text(s.into()),
                Out::Data(d) => Message::Binary(d),
            };
            if !matches!(timeout(Duration::from_secs(10), sink.send(m)).await, Ok(Ok(()))) {
                return;
            }
        }
        let _ = sink.close().await;
    });

    // On the way in
    let (put, mut inbox) = mpsc::channel::<(Instant, Message)>(512);
    let slow = app.clone();
    let reader = tokio::spawn(async move {
        let (mut left, mut last) = (PACE * 2.0, Instant::now());
        while let Ok(Some(Ok(m))) = timeout(SILENCE, stream.next()).await {
            left = (left + last.elapsed().as_secs_f64() * PACE).min(PACE * 2.0) - 1.0;
            last = Instant::now();
            if left < 0.0 || matches!(m, Message::Close(_)) || put.send((slow.due(), m)).await.is_err() {
                break;
            }
        }
    });

    let mut guest = Guest { app, tx, cut: cut.clone(), place: None, wrong: 0 };
    loop {
        let next = tokio::select! { m = inbox.recv() => m, _ = cut.notified() => None };
        let Some((due, m)) = next else { break };
        sleep_until(due).await;
        if !guest.hear(m).await {
            break;
        }
    }
    if let Some(place) = guest.place.take() {
        guest.app.rooms.leave(&place);
    }
    reader.abort();
    drop(guest); // the last sender: what is still in the queue gets out, then the line is closed
    let _ = timeout(Duration::from_secs(3), async { (queue.await, writer.await) }).await;
}

struct Guest {
    app: Arc<App>,
    tx: mpsc::Sender<Out>,
    cut: Arc<Notify>,
    place: Option<Place>,
    wrong: u32,
}

impl Guest {
    fn tell(&self, v: Value) {
        let _ = self.tx.try_send(Out::Text(v.to_string()));
    }

    /// false: hang up
    async fn hear(&mut self, m: Message) -> bool {
        let text = match m {
            Message::Text(text) => text,
            Message::Binary(data) => {
                if let Some(place) = &self.place {
                    self.app.rooms.state(place, &data);
                }
                return true;
            }
            _ => return true,
        };
        let Ok(v) = serde_json::from_str::<Value>(&text) else { return false };
        match v["t"].as_str() {
            Some("ping") => self.tell(json!({ "t": "pong", "c": v["c"], "s": self.app.started.elapsed().as_secs_f64() * 1000.0 })),
            Some("say") => {
                if let Some(place) = &self.place {
                    self.app.rooms.say(place, &v["d"]);
                }
            }
            Some(t @ ("open" | "join")) if self.place.is_none() => {
                if v["v"].as_u64() != Some(VERSION) {
                    self.tell(json!({ "t": "no", "why": "version" }));
                    return false;
                }
                let (tx, cut) = (self.tx.clone(), self.cut.clone());
                let got = if t == "open" { self.app.rooms.open(tx, cut) } else { self.app.rooms.join(v["code"].as_str().unwrap_or(""), tx, cut) };
                match got {
                    Ok(place) => self.place = Some(place),
                    Err(why) => {
                        self.wrong += 1;
                        sleep(PATIENCE).await; // trying them all out takes forever
                        self.tell(json!({ "t": "no", "why": why.name() }));
                        return self.wrong < TRIES;
                    }
                }
            }
            _ => return false,
        }
        true
    }
}
