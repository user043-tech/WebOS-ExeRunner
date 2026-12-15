# WebOS EXE-Runner

Startet Windows-Programme (EXE) mit Wine in deinem Codespace und zeigt ihren Bildschirm im Browser.

## Einrichtung (einmal)
1. Neues **privates** Repository anlegen, z. B. `webos-exe-runner`, und diese Dateien hochladen.
2. Codespace öffnen. Empfohlen: mindestens 4 Kerne und 8 GB Speicher.
3. Im Terminal:
   ```
   chmod +x setup.sh run.sh
   ./setup.sh
   ```

## Starten
```
./run.sh
```
Im Terminal erscheint ein **Token**. Den brauchst du für die Seite.

## Benutzen
1. Im Reiter „Ports“ die Ports **3100** und **6080** sichtbar lassen, aber auf **Private** stellen.
2. Port 3100 öffnen, das Token einfügen, eine EXE auswählen und „EXE starten“ klicken.
3. „Bildschirm öffnen“ zeigt das Programm (Port 6080).

## Hinweise
- Der erste Start eines Programms dauert oft mehrere Minuten, weil Wine die Umgebung einrichtet.
- Nicht alle Programme laufen unter Wine. Spiele mit Grafiktreibern und Antivirus-Software scheitern oft.
- Hochgeladene Dateien liegen in `uploads/` und sind nicht gelöscht. Den Ordner ab und zu leeren.
- Das Token ist in `.token` gespeichert. Die Datei nicht veröffentlichen.
- Der Codespace verbraucht Rechenzeit. Nach dem Testen stoppen.
- **Sicherheit:** Die Seite läuft nur im privaten Port. Führe nur Programme aus, denen du vertraust. Es gibt keine vollständige Isolation.
