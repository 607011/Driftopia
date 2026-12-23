# Driftopia

3D-Arcade-Rennspiel für den Browser: Three.js für die Grafik, crashcat für die Physik, sonst reines JavaScript. Kein Build-Schritt: Jeder Push auf `main` liefert nach bestandener Testfahrt `index.html`, `js/` und `vendor/` auf GitHub Pages aus (`.github/workflows/pages.yml`). Neue Dateien außerhalb davon dort ergänzen.

## Befehle

- `npm start`: lokaler Server auf http://localhost:8000 (Module laden nicht über `file://`)
- `npm install && npm test`: Testfahrer fährt alle Fahrzeuge auf allen Strecken, ohne Browser. Nach jeder Änderung an Strecke, Physik oder Fahrwerten ausführen. Nur einzelne Strecken: `npm test -- pikespeak eisgipfel`.
- `node tools/gpx2track.mjs datei.gpx [Maßstab] [Höhe in m] [Kurven]`: macht aus einem GPX-Track eine Eckenliste für `js/track.js` (Pikes Peak: `5 300 1.6`, Start und Ziel danach von Hand verlängert).

## Aufbau

| Datei | Aufgabe |
|---|---|
| `js/track.js` | Streckendaten (`TRACKS`) und Geometrie, ohne Three.js und ohne Physik |
| `js/car.js` | Fahrphysik: eine rollende Kugel, fester Schritt von 1/60 s |
| `js/setup.js` | Grundwerte (`TUNING`), Voreinstellungen, Werkstattregler, sichtbare Federung |
| `js/cars.js` | Fahrzeuge: Fahrwerte, Klang, Medaillenfaktor, Karosserie, Bremsleuchten |
| `js/style.js` | Zuckerpunkte: Drifts, Sprünge, Temporausch, Blitzer, Combo, Strafen |
| `js/world.js` | Sichtbare Welt: Strecke, Gelände, Landschaft, Blitzer, Partikel |
| `js/garage.js` | Drehteller auf dem Startbildschirm |
| `js/sound.js` | Alle Klänge, komplett synthetisch |
| `js/view.js` | Auto im Bild: Lage, Spuren, Verfolgerkamera; für Einzel- und Mehrspieler |
| `js/driver.js` | Computerfahrer, auch als Testfahrer |
| `js/race.js` | Mehrspieler-Rennen ohne Grafik: Aufstellung, Rempeln, Platzierung |
| `js/versus.js` | Mehrspieler: Beitreten, geteiltes Bild, Anzeige |
| `js/input.js` | Tastatur und Gamepad, für Rennen und Menü |
| `js/main.js` | Schleife, Kamera, Zeitnahme, Geist, Werkstatt, Startbildschirm, Blitzerfoto |
| `vendor/` | Bibliotheken und Schrift, unverändert. Nichts von fremden Servern laden. |

## Streckenformat

`corners: [x, z, radius, höhe]` sind Eckpunkte, die mit dem Radius ausgerundet werden. Rundkurse schließen sich von selbst, `open: true` macht ein Bergrennen. `leg i` ist die Gerade vor Ecke i, `at` (0 bis 1) die Stelle darauf. So werden `features` (ramp, hill, dip), `widths`, `chicanes`, `splits`, `traps`, `bridge`, `arenas` (Donut-Plätze mit Felsen, Innen- und Außenradius), `start` und `finish` platziert. Das Gelände schmiegt sich automatisch an die Straße. Mit `mountain.follow` folgt der Berg einer langen Strecke, sonst ist er ein Kegelstumpf um die Mitte (x = 0).

Ändert sich der Verlauf einer Strecke, `rev` erhöhen: Bestzeiten und Geister gelten dann nicht mehr.

## Fallstricke

- **Boden:** Eine einzige glatte Platte wird jeden Schritt unter die Kugel geschoben. Kein Dreiecksnetz verwenden, die Kugel hüpft dort an jeder Naht.
- **Leitplanken:** Gleiches Prinzip, je Seite eine glatte Platte neben dem Auto. Nicht aus Einzelstücken bauen, sonst gibt es an jeder Naht einen Schlag zur Seite.
- **Grip und Tempo:** `grip` ist die Drehdämpfung der Kugel. Der Antrieb wird mitskaliert, damit das Höchsttempo gleich bleibt. `friction` wirkt erst ab etwa 1 abwärts.
- **`maxAngularVelocity`** muss hoch gesetzt bleiben, sonst ist bei gut 200 km/h Schluss.
- **Mehrspieler:** Jedes Auto hat seine eigene Physikwelt und eigene Fahrwerte (`car.tuning`). Autos stoßen sich nur über `Race.bump` und `car.nudge`. `TUNING` gilt nur im Einzelspiel.
- **`track.locate`** sucht mit `hint` nur in der Nähe, damit man an Haarnadeln nicht auf die Nachbarspur und an Brücken nicht auf die andere Ebene springt. Beim Versetzen `track.indexAt( s )` als `hint` nehmen.
- **Speicherschlüssel** (`recordKey` in `main.js`): Strecke, `rev`, Fahrzeug, Setup. Buggy und Setup „Serie“ haben absichtlich keinen Zusatz. Nicht umbenennen, sonst verlieren Spieler ihre Bestzeiten.
- **`zuckerpiste.`** vor allen Speicherschlüsseln ist der alte Arbeitstitel des Spiels. So lassen, sonst sind Bestzeiten weg.
- **Ton** startet erst nach Klick oder Tastendruck, ein Gamepad zählt für Browser nicht.
- Anzeige: 1 m/s entspricht 9 „km/h“.

## Stil

- Texte im Spiel auf Deutsch, Anrede „du“, Ton verspielt.
- Kunterbunte Bonbonwelt, grobe Pixel, flache Schattierung. Ausnahme: Strecken mit `nature: true` (Pikes Peak) haben natürliche Farben (`NATURE`) und Landschaft (`buildWilderness`) in `js/world.js`. Modelle, Texturen und Klänge entstehen im Code, keine Asset-Dateien.
- Code: Tabs und Leerzeichen in Klammern wie bei Three.js, Kommentare auf Deutsch und knapp.

## Ideen für später

Zufallsgenerator für Strecken, Streckeneditor, Fotoalbum der Blitzerfotos mit Lutscher-Schuldenkonto.
