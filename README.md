# Hüpfschule – Bewegungs-Lernspiele für den Fernseher

Prototyp: Das **Handy** steht mit der Kamera vor dem **Fernseher**, erkennt die Bewegungen des Kindes
(MediaPipe Pose) und schickt sie an den **Fernseher-Browser**, auf dem das Spiel läuft.
Live: **https://huepfschule.vercel.app** (diese kurze URL muss immer gleich bleiben – Wunsch des Nutzers).

Konzept: Claude-Doc „Konzept: Bewegungs-Lernspiele für Kinder“ (https://claude.ai/artifact/VgZCiht9CLycNkJ3fZ7E1e).
Eigenes Projekt, hat nichts mit impin.de zu tun. Liegt übergangsweise im Repo `impinportal/impin`, soll laut
Trennplan (Claude-Doc „Trennplan: impin-Repo aufteilen“) später ins neue Repo `lernapps`.

## Technik in Kürze

- Reines HTML/JS, **kein Build**, keine npm-Pakete. Bibliotheken per CDN:
  MediaPipe Tasks Vision 0.10.21 (PoseLandmarker lite), PeerJS 1.5.5, Paho MQTT 1.1.0, three.js r128 (cdnjs), qrcode-generator.
- Lokal testen: `cd huepfschule && python3 -m http.server 8765` → http://localhost:8765
  (Kamera am Handy braucht HTTPS → echte Tests auf huepfschule.vercel.app).
- **Alte Fernseher-Browser:** kein `?.`, kein `??`, kein `inset`/`clamp()`/`min()`, kein Flex-`gap`,
  `-webkit-`-Präfixe. Fehler werden per `window.onerror` als Banner angezeigt.
- Ausliefern: Push auf `main` → GitHub-Workflow `vercel-deploy.yml` (App `huepfschule`, Vercel-Projekt
  `prj_7Zj6Zz1sn7L0MiYDMQAScAfQm2VG`, Root Directory `huepfschule`). `vercel.json` schaltet Vercels eigene Git-Deployments ab.

## Ablauf / Architektur

1. Fernseher öffnet `huepfschule.vercel.app` → **Hub** (Menü mit 6 Spiel-Kacheln, Glas-Optik, QR-Code).
   Im Hintergrund steht groß das Bild des gewählten Spiels (`data-img`), darunter „Trainiert …“ (`data-skills`, mit `|` getrennt).
   Welche Spiele erscheinen, steht in `TILES` in `menue/menue.js`. **Torwart und Zauberstab sind seit 20.12.2026 ausgeblendet** (Nutzerwunsch);
   Dateien und Aufnahmen bleiben, zum Einschalten `tGoal`/`tMagic` wieder in `TILES` eintragen.
2. Handy scannt den QR-Code (`/?r=CODE`) → Kamera-Modus. Kopplung über **PeerJS** (Präfix `huepfschule-proto-v1-` + 4-Buchstaben-Code),
   Ersatzweg **MQTT** (broker.hivemq.com:8884, Topics `huepfschule-proto-v1/CODE/up|down`, Parameter `&t=m`).
3. Handy kalibriert (still stehen) und schickt ~Bilder/s: `{k:'p', p:[Landmarks 0,11–16,23–28 als [x,y]], j:Sprung, d:Ducken, l:Lehnen (-1/0/+1, +1 = Spieler-links), a:Arme hoch, s, pr, f}`.
4. Spiele laufen im Hub in einem Vollbild-iframe (`?hub=1`); der Hub leitet die Nachrichten per `postMessage` weiter.
   Spiel → Hub: `{k:'exit'}`, `{k:'hello'}`; Hub → Spiel: `{k:'hub', connected}`.
5. **Gestensteuerung im Menü** (index.html, `gesture()`): Lehnen = nächste Kachel, beide Arme ~1,1 s hoch = auswählen
   (grüner Ring `#gest`). Funktioniert auch auf den `#start`/`#finish`-Bildschirmen der Spiele (Hub liest das iframe-DOM).
   Während des Spiels aus. Zurück mitten im Spiel nur per Fernbedienung („← Spiele“).

Weitere Modi von index.html: `?tv` (alter Runner), `?solo` (Kamera am selben Gerät), Handy wird am User-Agent erkannt.
Kamera-Start ist über `camQueue` serialisiert (Fehler „play() request was interrupted“ behoben).

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` + `menue/` | Hub/Menü (1920×1080-Bühne, per JS skaliert), Handy-Modus mit Pose-Erkennung, Kopplung, Gestensteuerung |
| `ausritt.html` + `ausritt/` | Spiel 1 „Ausritt“ (three.js, 3D, Third-Person): Pferd reiten, durch das richtige Tor lehnen, Stämme springen, Äste ducken |
| `zahlen.html` + `zahlen/` | Spiel 2 „Sternenfänger“: Rakete links/rechts zur richtigen Zahl, 4 Planeten (Plus, Minus, Lücke, gemischt) bis zum Ziel, Zahlen bis 10 oder bis 20 |
| `kopplung.js` | Verbindung zum Handy, gemeinsam für Ausritt und Sternenfänger |
| `spiel.js` | Gemeinsame Bibliothek `window.Spiel` für Torwart, Zauberstab, Roboter, Flugzeug und Lampen (UI, Fortschrittsleiste `S.progress`, Hände auf Bildschirm, Lola-Sprachwarteschlange, Effekte) |
| `clips.js` | `window.LOLA`: 111 Pfade zu Lola-Sprachclips (aus Leseritt), nur noch für Torwart und Zauberstab |
| `torwart.html` | (ausgeblendet) Spiel 3 „Wörter-Torwart“: nur passende Wort-Bälle mit den Händen fangen (Tiere, Obst, B-, H-Wörter) |
| `zauber.html` | (ausgeblendet) Spiel 4 „Zauberstab“: 16 Buchstaben in der Luft nachfahren |
| `roboter.html` | Spiel 5 „Roboter-Spiegel“: Posen nachmachen (links/rechts), wird schneller |
| `flugzeug.html` | Spiel 6 „Flugzeug“: Arme ausstrecken, durch Neigen lenken, durch das richtige Tor fliegen, am Ende Zielbogen |
| `lampen.html` | Spiel 7 „Blitzlampen“: 30 Sekunden lang die aufleuchtenden Lampen rund um den Körper antippen, mit Rekord |
| `kloetze.html` + `kloetze/` | Spiel 8 „Klötzchen-Turm“: fallende Klötzchen mit den Armen schieben und drehen, 10 volle Reihen bauen den Turm bis zur Fahne |
| `bilder/` | Vorschaubilder (KI, ElevenLabs): `name.jpg` 1280×720 für den Hintergrund (Motiv rechts, links ruhig), `name-klein.jpg` für die Kachel |
| `saetze.js` | `window.SAETZE`: 461 ganze Lola-Sätze (Schlüssel → Datei), `saetze('r-')` = alle eines Spiels. **Erzeugt, nicht von Hand ändern** |
| `scripts/lines.mjs` | Alle Sätze als Text (Schlüssel, Text, Aufnahme-Block) – hier neue Sätze eintragen |
| `scripts/generate-voice.mjs` | Nimmt fehlende Sätze auf bzw. schneidet Block-Aufnahmen, schreibt `saetze.js` |
| `audio/lola/*.mp3` | Die Aufnahmen (rund 8 MB) |

### Aufgeteilte Dateien (seit 20.12.2026)

Die HTML-Datei enthält nur das Seitengerüst; für eine Änderung reicht das passende Stück:

| Ordner | Stücke (in Ladereihenfolge) |
|---|---|
| `ausritt/` | `stil.css`, `szene.js` (Qualität, Teile zusammenfassen, Gelände, Weg, Pflanzen, Hof), `tempo.js` (Bildrate messen, Auflösung anpassen), `pferd.js`, `aufgaben.js` (Fragen, Tore, Stämme, Äste, Feuerwerk), `ton.js` (Lola, Hufe), `eingabe.js`, `../kopplung.js`, `logik.js` (Ablauf, Wertung, Kamera) |
| `zahlen/` | `stil.css`, `ton.js` (Grundlagen, Lola, Klänge), `eingabe.js`, `../kopplung.js`, `logik.js` (Aufgaben, Sternschnuppen, Wertung), `zeichnen.js` (Grafik, Bildschleife) |
| `kloetze/` | `regeln.js` (Feld, Steine, Drehen, Reihen), `gesten.js` (Arm hoch, Lenkrad aus den Kamerapunkten), `ablauf.js` (Probierrunde, Spiel, Lola, Fernbedienung), `zeichnen.js` (Grafik, Bildschleife) |
| `menue/` | `stil.css`, `verbindung.js`, `erkennung.js` (Kamera, MediaPipe), `handy.js` (Ansicht am Handy), `laeufer.js` (altes Laufspiel, Solo), `menue.js` (Kacheln, Gesten, Start) |

Das sind normale `<script>`-Dateien ohne Build und ohne Module: Alle Stücke einer Seite teilen sich die obersten Namen. Deshalb
die Reihenfolge im HTML beibehalten, keinen Namen doppelt vergeben und beim Laden nichts aufrufen, was erst in einem späteren Stück steht.

## Ausritt – Details

- Kein Führ-Reiter. Galopp: **einmal Arme hoch = an, nochmal = aus** (1,2 s Sperre). Tempo 8,2 (Galopp) / 5,2 (Trab).
- Ereignisse alle `EV_GAP = 46` m ab s = 70, Ansage ab `ANNOUNCE = 44` m vorher (früh genug für Galopp), Wiederholung der Frage kurz vorher.
- Tore (`GATE_LAT = 2.6`): durch das richtige Tor lehnen → Feuerwerk + „Richtig“. Zähler „Richtig X · Falsch Y“.
- Stämme: Pferd springt immer, gewertet wird, ob das Kind gesprungen ist. Äste: Reiter duckt automatisch, gewertet wird das Ducken.
  (Pferd bleibt nie mehr stehen – war Wunsch des Nutzers.)
- Ritt ≈ 570 m, ≈ 11 Stationen, danach Ende-Bildschirm (`#finish`).
- **Schwache Geräte (Fire TV Stick):** `tempo.js` hält auf Fernsehern feste 30 Bilder/s, beginnt mit 540p und steigert die interne Auflösung, solange es ruhig bleibt
  (Stufen `STEPS`, Merker `ausritt-p`/`ausritt-q` im Browser). Feste Teile werden zu einem Netz je Gruppe oder Feld zusammengefasst (`bake()`, `bakeGroup()`): neue Teile
  ebenso behandeln, sonst steigen die Zeichenaufrufe wieder. Anzeigen nur über `setText()`/`setShow()` ändern. Der Grafik-Knopf zeigt Auflösung und Bilder/s an
  (gut für Ferndiagnose). Test: `?q=einfach`, `?p=540` (feste Höhe), `?aa=0`. Gemessen mit Software-Grafik am PC: 9,9 statt 23,4 ms je Bild, 43 statt 107 Aufrufe.
- Hufe leise (Trab 0.12, Galopp 0.2). **Keine Hintergrundmusik**, in keinem Spiel (Nutzerwunsch 20.12.2026).
- Qualität `?q=einfach|schoen`, Debug `?s=`.

## Sternenfänger – Details

- Startkarte: „Zahlen bis 10“ oder „Zahlen bis 20“ (`maxNum`). Vier Planeten (`PLANETS`): Lila = Plus, Feuerplanet = Minus, Lücke = fehlende Zahl,
  Regenbogen = gemischt; je 6 richtige Sternschnuppen (`FUEL_GOAL`), danach Ende-Bildschirm.
- Rechts steht der Reiseplan mit allen Planeten und „Ziel“ oben (`drawRoute()`). Die letzten 6 Aufgaben kommen nicht gleich wieder.

## Blitzlampen – Details

- 11 Lampen rund um den Körper (`LAMPS`, gemessen in Rumpflängen ab Schultermitte), immer eine leuchtet. Die nächste geht nie dort an, wo gerade
  Hände oder Arme sind (`armDist()` > `NEAR`), und nie zweimal dieselbe. Nach 4 s ohne Treffer kommt eine andere.
- Breite und Höhe des Kamerabilds haben je nach Handy-Haltung andere Maßstäbe; die Schulterbreite gleicht das aus (`g.k`).
- Rekord liegt im Browser des Fernsehers (`localStorage`). Testen ohne Handy: Maus = Hand.
- Das Kind ist eine Gliederpuppe: Einzelteile in `bilder/kind-teile.webp` (PNG nur als Ersatz für Browser ohne WebP), Ausschnitte und Gelenke in
  `PARTS`. Aus der Kamera kommen nur das Ziel je Hand und die Neigung von Oberkörper und Kopf (`movePose()`); die Arme rechnet `armTo()` aus festen Knochenlängen,
  die Füße stehen fest. So bleibt alles verbunden, auch bei falschen oder fehlenden Kamerapunkten. **Nie Teile direkt an Kamerapunkte setzen** (dann fliegen sie herum).
- Teile, Lampen und Hintergrund werden einmal in der passenden Größe vorgerechnet (`sprite()`) und dann nur kopiert: 60 Bilder/s in Full HD auch bei
  6-fach gebremstem Prozessor (am PC gemessen).

## Flugzeug – Details

- Lenken: Neigung der Linie zwischen den Handgelenken (`wings()`), linker Arm tiefer = links. Nur mit ausgestreckten Armen
  (Handabstand > 2,1 × Schulterbreite), sonst fliegt es geradeaus und Lola sagt „Streck die Arme weit aus!“. Höhe hält das Flugzeug selbst.
- 16 Tore: 4 einzelne, 5 × Farbe (zwei Tore nebeneinander), 7 × größere/kleinere Zahl (bis 10, dann bis 20). Danach der Zielbogen (`FINISH`). Ein Flug ≈ 2 Minuten. Test kurz vor dem Ziel: `?ab=14`.
- Gezeichnet auf 2D-Canvas mit einfacher Perspektive (kein three.js). Testen ohne Handy: Tasten ← →.

## Klötzchen-Turm – Details

- Eigener Name und eigenes Aussehen (kein Nachbau eines bekannten Spiels). Feld 8 × 14, 7 Steinformen, je Siebener-Beutel jede Form einmal.
- **Steuerung** (`gesten.js`, Zeiten in `K.GESTE`): **zur Seite lehnen** = Stein wandert (Lehnen-Meldung des Handys; gehalten: nach 0,5 s, dann alle 0,45 s weiter).
  **Beide Arme hoch** = einmal im Uhrzeigersinn drehen, erst nach dem Runternehmen wieder. Während und 0,4 s nach Arme hoch zählt Lehnen nicht (der Körper kippt mit).
  Springen dreht auch. Hocke = schneller fallen. Erste Fassung (ein Arm hoch = schieben, Lenkrad = drehen) kam im Test durcheinander (21.12.2026).
- Probierrunde vor dem ersten Stein: nach rechts lehnen, nach links lehnen, beide Arme hoch. Nach 20 s ohne Erkennung geht es trotzdem los.
- Kein Punktestand und kein Rekord (Nutzerwunsch): Links wächst „Dein Turm“ mit jeder vollen Reihe, bei `GOAL` = 10 weht die Fahne und das Spiel endet.
  Kein Verlieren: Ist das Feld voll, räumt Lola die oberen 7 Reihen weg. Fallzeit 1,2 s je Reihe, mit jeder Reihe etwas schneller (bis 0,75 s).
  Nach dem Aufsetzen 0,8 s Zeit zum Schieben (gleicht die Kamera-Verzögerung aus).
- Fernbedienung: ← → schieben, ↑ drehen, ↓ schneller, OK = ganz runter. Ein Tastendruck schaltet auf Fernbedienung um.
- Grafik nach dem Entwurf `entwurf/kloetze-vorschau.png`: Bühne 1920 × 1080, Hintergrund, Karten und Klotz-Bilder einmal vorgerechnet. Gemessen: 0,3 ms
  je Bild, gleichmäßig 60 Bilder/s auch mit 6-fach gebremstem Prozessor. Sprechblase steht rechts unten (verdeckt nie das Feld).
- Tests: `node scripts/test-kloetze.mjs` (Regeln und Gesten ohne Browser). Test kurz vor dem Ziel: `kloetze.html?reihen=9`.

## Stimme (Lola)

- **Nur Lola, keine Computerstimme** (speechSynthesis wurde bewusst entfernt – Nutzerwunsch).
- **Ganze Sätze** (seit 20.12.2026) liegen in `audio/lola/`, Vorsilbe je Spiel: `r-` Ausritt, `z-` Sternenfänger, `t-` Torwart,
  `b-` Zauberstab, `m-` Roboter, `f-` Flugzeug, `l-` Lampen, `k-` Klötzchen-Turm. Text in der Sprechblase und Aufnahme müssen zusammenpassen.
- Von `https://leseritt.vercel.app/` (Liste `clips.js`) kommen nur noch Laute und Wörter für die ausgeblendeten Spiele Torwart und Zauberstab.
  Einzelne Buchstabenlaute im Ausritt sind auf Nutzerwunsch raus.
- Sternenfänger: Plus, Minus und Lücke bis 10 sind ganze Sätze; Aufgaben über 10 bestehen aus zwei Hälften
  („Wie viel ist zwölf plus“ + „drei?“, Schlüssel `z-hadd-`, `z-hsub-`, `z-hgap-` + `z-n-`). Aufgaben-Clips werden erst geladen, wenn die Aufgabe feststeht (schont den Fernseher).
- Ausritt: im Trab lange Tor-Ansage, im Galopp die kurze (sonst reicht die Zeit nicht); kurz vorher noch „Spring!“ / „Duck dich!“.
- ElevenLabs-Stimme Lola: Voice-ID `JudZUClAOU1jP3wA2eDG`, Modell `eleven_v4`. Neue Sätze: in `scripts/lines.mjs` eintragen, dann
  entweder `node scripts/generate-voice.mjs` (mit `ELEVENLABS_API_KEY` oder Cloud-Proxy) oder ohne Schlüssel über den
  ElevenLabs-Connector: `--prompt=<Block>` liefert den Text mit Pausen, die MP3 danach mit `--split=<Block>=<Datei>` schneiden
  (braucht ffmpeg; Zeilen mit `!!` in der Ausgabe nachhören).
- **Aufnahmen immer prüfen:** Lola verspricht sich manchmal (4 von 45 Minus-Aufgaben sagten „zwei minus eins“). Im Connector die MP3 mit
  `creative_attach_reference_file` anhängen und mit `creative_transcribe_audio` abschreiben lassen. Den Sprach-Knoten direkt abzuschreiben
  liefert nur den Eingabetext zurück und beweist nichts.
- Neue Aufgaben warten, bis Lola ausgeredet hat (`voiceBusy()`).
- Sprach-Warteschlange: `front` = unterbricht, `'soft'` = ersetzt Warteschlange ohne zu unterbrechen, `'idle'` = nur, wenn Lola gerade nichts sagt (Ausritt), `'_'` = 380 ms Pause.

## Offene Punkte / nächste Schritte

- [x] **Ganze Lola-Sätze** aufgenommen und in alle sechs Spiele eingebaut (20.12.2026, 346 Sätze).
- [x] Alle Aufnahmen der aktiven Spiele abgeschrieben und mit den Solltexten verglichen (20.12.2026), keine falschen Wörter mehr.
  Ungeprüft sind nur die ausgeblendeten Spiele Torwart und Zauberstab.
- [ ] Nach Test am echten Fernseher nachjustieren: Hand-Reichweite (`S.hands` in `spiel.js`: Faktoren 2.4/2.3·Rumpf),
      Posen-Schwellen im Roboter, Arm-Schwelle und Lenkstärke im Flugzeug (`wings()`), Gesten-Zeiten.
- [ ] Ausritt auf einem echten Fire TV Stick prüfen: Was steht nach 1 Minute auf dem Grafik-Knopf (Auflösung · Bilder/s)?
- [ ] Blitzlampen am echten Fernseher prüfen: Trefferradius `HIT`, Abstand der Lampen.
- [ ] Klötzchen-Turm mit echter Kamera prüfen: Lehnen (Schwelle `leanT` im Handy), Wiederholzeit `K.GESTE`, Fallzeit.
- [ ] Bestenliste (angeboten: zuerst lokal im Browser, noch nicht beauftragt).
- [ ] Umzug ins Repo `lernapps` (Trennplan), dann Workflow-Eintrag dort.

## Arbeitsregeln

- Antworten auf Deutsch, Code/Kommentare auf Englisch.
- Vercel-Gratistarif: max. 100 Deployments/Tag → Änderungen sammeln, dann pushen.
- Nach jeder Änderung am echten Gerät denken: alter TV-Browser + Handy-Kamera. Mit Playwright lokal prüfen, dass nichts überlappt.
- Keine geschützten Figuren/Marken, Apple-TV-Optik nur angelehnt, nicht kopiert.
