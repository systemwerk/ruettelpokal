# Rüttelpokal

Ein Handyspiel für den Browser im Stil früher Heimcomputer: zehn kurze Disziplinen aus Winter, Sommer und Rennen, gespielt mit zwei Daumen. Bis zu acht Leute spielen reihum an einem Handy um den Pokal, oder man schickt jemandem sein Ergebnis als Link. Bei den Zimmerspielen geht es um Medaillen, mit Siegerehrung nach jeder Disziplin. Dazu gibt es ein Duell für zwei an einem Handy.

**Spielen:** https://systemwerk.github.io/ruettelpokal/

## Disziplinen

| Winter | Sommer | Rennen |
| --- | --- | --- |
| Skisprung | 100 Meter | Küste |
| Biathlon | Turmsprung | Pass |
| Bob | Kajak | Nachtrennen |
| | Wettschwimmen | |

## Bedienung

- **Handy:** linke und rechte Bildschirmhälfte antippen oder halten. Was die beiden Seiten tun, steht vor jeder Disziplin und während des Spiels auf den Tasten.
- **Computer:** Pfeiltasten links und rechts, wahlweise A und D. Esc hält an oder geht zurück. In den Menüs wandern die Pfeiltasten von Taste zu Taste, Enter drückt sie.
- **Menüs:** Jede Menütaste trägt ein Zeichen und am Titel eine Unterzeile, die sagt, worum es geht. Oben links steht „Zurück“, im Spiel an derselben Stelle „Pause“.
- **Neuer Pokal:** Spielerzahl antippen (1 bis 8), Namen eintragen, Disziplinen wählen, Handy weitergeben. Ein angefangener Pokal lässt sich später fortsetzen.
- **Zimmerspiele:** zwei bis acht Leute, Gold, Silber und Bronze je Disziplin, Siegerehrung mit Fahnen und Hymne, Medaillenspiegel und Schlussfeier. Gleiche Ergebnisse teilen sich die Medaille. Am Computer spielen auf Wunsch immer zwei gleichzeitig im Doppelbild: links A und D, rechts ← und →. Auf einem großen Tablet im Querformat geht das auch mit den Fingern.
- **Eine Disziplin:** einzeln üben und das Ergebnis als Herausforderung verschicken.
- **Duell zu zweit:** Handy hochkant zwischen zwei Leute legen, jeder schiebt seinen Schläger an seinem Ende.

Namen, Rekorde und ein angefangener Pokal werden im Browser des Geräts gespeichert. Nach dem ersten Besuch startet das Spiel auch ohne Netz und lässt sich auf den Startbildschirm legen.

## Lokal starten

Es gibt keinen Bauschritt und keine Abhängigkeiten. Die Module brauchen aber einen Webserver, ein Doppelklick auf `index.html` reicht nicht:

```bash
python3 -m http.server 8000
```

Dann http://localhost:8000/ öffnen. Der Service Worker für den Start ohne Netz wird nur unter https angemeldet.

## Tests

Für die Tests wird Node ab Version 22 gebraucht.

```bash
npm test
```

spielt jede Disziplin mit nachgeahmten guten, mittleren und schwachen Spielern durch.

```bash
PLAYWRIGHT=/pfad/zu/node_modules node test/oberflaeche.mjs [bildordner]
```

klickt sich in mehreren Bildschirmgrößen durch die Oberfläche. Dafür müssen Google Chrome und Playwright installiert sein. Mit `bildordner` (muss vorhanden sein) werden Bildschirmfotos abgelegt.

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `index.html`, `style.css` | Seite und Gehäuse mit den Tasten |
| `js/main.js` | Ablauf, Eingabe, Verschicken |
| `js/gfx.js`, `js/font.js` | Bildpuffer mit 320 x 240 Punkten, 16 Farben und Pixelschrift |
| `js/bilder.js` | Titel, Tabellen, Siegerehrung, Vorschaubild |
| `js/ton.js` | Musik und Geräusche |
| `js/stand.js` | Freigaben: was fertig, Beta oder noch zu ist |
| `js/pong.js` | das Duell zu zweit |
| `js/zimmerspiele.js` | Zimmerspiele: Medaillen rechnen, Einmarsch, Siegerehrung, Medaillenspiegel |
| `js/bestenliste.js`, `server/` | gemeinsame Bestenliste (noch nicht eingeschaltet) |
| `js/spiele/` | die Disziplinen, eingetragen in `alle.js` |
| `test/` | Tests |
| `tools/` | Hilfsskripte |
| `bilder/`, `fonts/` | erzeugte Bilder und Schriften |
| `sw.js`, `manifest.webmanifest` | Start ohne Netz, Startbildschirm |

`node tools/bilder.mjs` erzeugt die Bilder in `bilder/` neu, `python3 tools/schrift.py` die Schriften (braucht `fonttools` und `brotli`).

Kommt eine neue Datei zum Spiel dazu, gehört sie in die Liste oben in `sw.js`.
