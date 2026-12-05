# H5P Workspace

Lege hier entpackte `.h5p`-Übungen ab (eine `.h5p`-Datei ist ein normales ZIP-Archiv, das bereits alle benötigten H5P-Module/Bibliotheken enthält).

## Einbinden in eine Lektion

1. `.h5p`-Datei entpacken nach z. B. `assets/h5p/workspace/lineare-funktionen/`
2. In der jeweiligen Lektions-JSON (z. B. `content/lektion-1.json`) eintragen:

```json
"exercise": {
  "title": "Übung: Lineare Funktionen",
  "description": "Löse die interaktive Aufgabe.",
  "h5pJsonPath": "assets/h5p/workspace/lineare-funktionen"
}
```

Der Player (`h5p-standalone` v3.8.2) lädt alle im Paket enthaltenen H5P-Module (MultiChoice, Drag & Drop, Lückentext, Interactive Video, Course Presentation usw.) automatisch und wertet das `xAPI`-Event für die Punktevergabe aus.
