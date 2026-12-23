# Driftopia

Ein kunterbuntes 3D-Arcade-Rennspiel im Pixel-Look, direkt im Browser. Drifte, springe und zünde Nitro auf einem Rundkurs durchs Bonbonland oder beim Bergrennen auf den Eisgipfel.

**[Jetzt spielen](https://607011.github.io/Driftopia/)**

![Der Eiswagen am Eisgipfel](docs/rennen.png)

## Was drin ist

- **Sechs Fahrzeuge** mit eigenem Fahrverhalten und Klang, vom Lakritz-Muscle mit V8 bis zur vollelektrischen Formel Brause. Der Eiswagen spielt beim Nitro Musik, der Zitrusbus hupt.
- **Fünf Strecken:** die Zuckerschleife, die Zuckerbrezel (eine Acht mit Brücke), der Eisgipfel (ein Bergrennen mit Serpentinen, Senken, Schikanen und Abgründen), Pikes Peak (das echte „Race to the Clouds“ nach GPX-Track, auf gut 3 km verkleinert, mit Tannen, Fels und Schnee statt Zucker) und die Kringelschule zum Donutüben.
- **Zuckerpunkte** für lange Drifts (je querer, desto mehr), Sprünge und Höchsttempo, mit Combo. Jede Belohnung füllt das Nitro auf.
- **Donut-Plätze** mit Felsen in der Mitte, von klein bis riesig: Je mehr Donuts am Stück, desto absurder die Punkte. Enge Donuts zählen bis zu dreifach, Donuts auf Nitro ebenso.
- **Blitzer** mit Beweisfoto und Bußgeld in Lutschern.
- **Medaillen, Zwischenzeiten und ein Geist** deiner Bestzeit.
- **Mehrspieler** für bis zu vier am geteilten Bildschirm: Start am Gamepad drücken und mitmachen, auch mitten im Rennen. Freie Plätze fährt der Computer.
- **Werkstatt** für Grip, Abtrieb, Federung und mehr, wirkt sofort.

![Fahrzeugwahl](docs/garage.png)

## Steuerung

| | Tastatur | Gamepad |
|---|---|---|
| Lenken | ← → oder A D | linker Stick, Steuerkreuz |
| Gas | ↑ oder W | RT (stufenlos), A |
| Bremse, rückwärts | ↓ oder S | LT (stufenlos), X |
| Nitro | Leertaste oder N | B, RB |
| Zurück auf die Strecke | R | Y |
| Neustart | Enter | Start |
| Startbildschirm | Esc | Back |
| Geist, Werkstatt, Ton | G, E, M | LB (Geist) |

Bestzeiten, Geister und Einstellungen speichert nur dein Browser.

## Lokal starten

```sh
git clone https://github.com/607011/Driftopia.git
cd Driftopia
npm start        # http://localhost:8000
```

Es gibt keinen Build-Schritt. `npm install && npm test` schickt einen Testfahrer mit allen Fahrzeugen über alle Strecken.

## Technik

Three.js für die Grafik, crashcat für die Physik, sonst reines JavaScript. Modelle, Texturen und Klänge entstehen vollständig im Code. Die Fahrphysik baut auf [Starter Kit Racing](https://github.com/mrdoob/Starter-Kit-Racing) von mrdoob und Kenney auf. Lizenzen: [THIRD_PARTY.md](THIRD_PARTY.md).

Entstanden im Gespräch mit Claude.
