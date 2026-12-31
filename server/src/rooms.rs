//! Rooms of up to four players. Whoever wants in needs the code, there is no list to look at.
//! Knows nothing of cars or tracks: it only passes on what the members say.

use axum::body::Bytes;
use rand::Rng;
use serde_json::{Value, json};
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use tokio::sync::Notify;
use tokio::sync::mpsc::Sender;

pub const SEATS: usize = 4;
pub const ROOMS: usize = 200;
/// Letters and digits nobody mixes up when reading them out
const LETTERS: &[u8] = b"ABCDEFGHJKMNPQRSTUVWXYZ23456789";
pub const LENGTH: usize = 6;

#[derive(Clone, Debug, PartialEq)]
pub enum Out {
    Text(String),
    Data(Bytes),
}

struct Member {
    tx: Sender<Out>,
    /// Hangs up on somebody who cannot keep up
    cut: Arc<Notify>,
}

#[derive(Default)]
struct Room {
    seats: [Option<Member>; SEATS],
    leader: usize,
}

impl Room {
    fn taken(&self) -> Vec<usize> {
        (0..SEATS).filter(|&i| self.seats[i].is_some()).collect()
    }

    /// To everybody but one. State may get lost when a line is jammed, the next one is on its way anyway, words may not
    fn send(&self, except: usize, out: &Out) {
        for (i, m) in self.seats.iter().enumerate() {
            let Some(m) = m.as_ref().filter(|_| i != except) else { continue };
            if m.tx.try_send(out.clone()).is_err() && matches!(out, Out::Text(_)) {
                m.cut.notify_one();
            }
        }
    }
}

#[derive(Debug, PartialEq)]
pub enum Refusal {
    Unknown,
    Full,
    Busy,
}

impl Refusal {
    pub fn name(&self) -> &'static str {
        match self {
            Refusal::Unknown => "unknown",
            Refusal::Full => "full",
            Refusal::Busy => "busy",
        }
    }
}

#[derive(Clone, Debug, PartialEq)]
pub struct Place {
    pub code: String,
    pub seat: usize,
}

#[derive(Default)]
pub struct Rooms(Mutex<HashMap<String, Room>>);

impl Rooms {
    pub fn open(&self, tx: Sender<Out>, cut: Arc<Notify>) -> Result<Place, Refusal> {
        let mut rooms = self.0.lock().unwrap();
        if rooms.len() >= ROOMS {
            return Err(Refusal::Busy);
        }
        let code = loop {
            let mut rng = rand::rng(); // seeded by the system, cannot be guessed
            let code: String = (0..LENGTH).map(|_| LETTERS[rng.random_range(0..LETTERS.len())] as char).collect();
            if !rooms.contains_key(&code) {
                break code;
            }
        };
        rooms.insert(code.clone(), Room::default());
        Ok(Self::sit(rooms.get_mut(&code).unwrap(), code, 0, tx, cut))
    }

    pub fn join(&self, code: &str, tx: Sender<Out>, cut: Arc<Notify>) -> Result<Place, Refusal> {
        let code = code.trim().to_ascii_uppercase();
        let mut rooms = self.0.lock().unwrap();
        let room = rooms.get_mut(&code).ok_or(Refusal::Unknown)?;
        let seat = room.seats.iter().position(Option::is_none).ok_or(Refusal::Full)?;
        Ok(Self::sit(room, code, seat, tx, cut))
    }

    fn sit(room: &mut Room, code: String, seat: usize, tx: Sender<Out>, cut: Arc<Notify>) -> Place {
        room.seats[seat] = Some(Member { tx, cut });
        let hello = json!({ "t": "room", "code": code, "you": seat, "leader": room.leader, "seats": room.taken() });
        let _ = room.seats[seat].as_ref().unwrap().tx.try_send(Out::Text(hello.to_string()));
        room.send(seat, &Out::Text(json!({ "t": "peer", "seat": seat, "here": true, "leader": room.leader }).to_string()));
        Place { code, seat }
    }

    /// An empty room is gone, and its code with it. If the leader leaves, the next one takes over
    pub fn leave(&self, place: &Place) {
        let mut rooms = self.0.lock().unwrap();
        let Some(room) = rooms.get_mut(&place.code) else { return };
        room.seats[place.seat] = None;
        let Some(&first) = room.taken().first() else {
            rooms.remove(&place.code);
            return;
        };
        if room.leader == place.seat {
            room.leader = first;
        }
        room.send(place.seat, &Out::Text(json!({ "t": "peer", "seat": place.seat, "here": false, "leader": room.leader }).to_string()));
    }

    /// Words for the others. The sender's seat is put in here, so nobody can speak for somebody else
    pub fn say(&self, place: &Place, d: &Value) {
        self.pass(place, &Out::Text(json!({ "t": "say", "from": place.seat, "d": d }).to_string()));
    }

    /// State of a car: the seat as the first byte, then as it came
    pub fn state(&self, place: &Place, data: &[u8]) {
        let mut all = Vec::with_capacity(data.len() + 1);
        all.push(place.seat as u8);
        all.extend_from_slice(data);
        self.pass(place, &Out::Data(all.into()));
    }

    fn pass(&self, place: &Place, out: &Out) {
        if let Some(room) = self.0.lock().unwrap().get(&place.code) {
            room.send(place.seat, out);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tokio::sync::mpsc::{Receiver, channel};

    fn line() -> (Sender<Out>, Receiver<Out>, Arc<Notify>) {
        let (tx, rx) = channel(8);
        (tx, rx, Arc::default())
    }

    fn heard(rx: &mut Receiver<Out>) -> Value {
        match rx.try_recv().expect("nothing heard") {
            Out::Text(s) => serde_json::from_str(&s).unwrap(),
            Out::Data(d) => json!(d.to_vec()),
        }
    }

    #[test]
    fn only_with_the_code() {
        let rooms = Rooms::default();
        let (a, mut ra, ca) = line();
        let (b, mut rb, cb) = line();
        let host = rooms.open(a, ca).unwrap();
        assert_eq!(host.code.len(), LENGTH);
        assert_eq!(heard(&mut ra)["you"], 0);
        assert_eq!(rooms.join("", b.clone(), cb.clone()), Err(Refusal::Unknown));
        assert_eq!(rooms.join("AAAAAAA", b.clone(), cb.clone()), Err(Refusal::Unknown));
        let guest = rooms.join(&format!(" {} ", host.code.to_lowercase()), b, cb).unwrap();
        assert_eq!(guest, Place { code: host.code.clone(), seat: 1 });
        assert_eq!(heard(&mut rb)["seats"], json!([0, 1]));
        assert_eq!(heard(&mut ra)["here"], true);
    }

    #[test]
    fn passes_on_to_the_others_only() {
        let rooms = Rooms::default();
        let (a, mut ra, ca) = line();
        let (b, mut rb, cb) = line();
        let (x, mut rx, cx) = line();
        let host = rooms.open(a, ca).unwrap();
        let guest = rooms.join(&host.code, b, cb).unwrap();
        rooms.open(x, cx).unwrap();
        for r in [&mut ra, &mut rb, &mut rx] {
            while r.try_recv().is_ok() {}
        }
        rooms.say(&guest, &json!({ "from": 0, "car": "ape" }));
        assert_eq!(heard(&mut ra), json!({ "t": "say", "from": 1, "d": { "from": 0, "car": "ape" } }));
        rooms.state(&host, &[7, 8]);
        assert_eq!(heard(&mut rb), json!([0, 7, 8]));
        assert!(ra.try_recv().is_err() && rb.try_recv().is_err() && rx.try_recv().is_err());
    }

    #[test]
    fn full_then_empty() {
        let rooms = Rooms::default();
        let mut ears = vec![];
        let (a, ra, ca) = line();
        ears.push(ra);
        let host = rooms.open(a, ca).unwrap();
        let mut guests = vec![];
        for _ in 1..SEATS {
            let (b, rb, cb) = line();
            ears.push(rb);
            guests.push(rooms.join(&host.code, b, cb).unwrap());
        }
        let (b, _rb, cb) = line();
        assert_eq!(rooms.join(&host.code, b.clone(), cb.clone()), Err(Refusal::Full));
        rooms.leave(&host);
        while let Ok(Out::Text(s)) = ears[1].try_recv() {
            let v: Value = serde_json::from_str(&s).unwrap();
            if v["here"] == false {
                assert_eq!(v["leader"], 1);
            }
        }
        assert_eq!(rooms.join(&host.code, b.clone(), cb.clone()).unwrap().seat, 0);
        guests.push(host.clone());
        for g in &guests {
            rooms.leave(g);
        }
        assert_eq!(rooms.join(&host.code, b, cb), Err(Refusal::Unknown));
    }

    #[tokio::test]
    async fn jammed_line_is_cut() {
        let rooms = Rooms::default();
        let (a, _ra, ca) = line();
        let (b, _rb, cb) = line();
        let host = rooms.open(a, ca).unwrap();
        rooms.join(&host.code, b, cb.clone()).unwrap();
        for _ in 0..20 {
            rooms.state(&host, &[1]);
        }
        assert!(tokio::time::timeout(std::time::Duration::from_millis(20), cb.notified()).await.is_err());
        rooms.say(&host, &json!(1));
        tokio::time::timeout(std::time::Duration::from_millis(20), cb.notified()).await.unwrap();
    }
}
