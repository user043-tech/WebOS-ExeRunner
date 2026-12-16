#!/usr/bin/env bash
# Einmalige Installation im Codespace (Ubuntu). Installiert jedes Paket einzeln,
# damit ein fehlendes Paket die anderen nicht blockiert.
echo "== Paketlisten aktualisieren"
sudo apt-get update

echo "== Virtueller Bildschirm, Bildschirmübertragung, noVNC"
sudo apt-get install -y xvfb x11vnc novnc websockify || echo "!! Fehler bei xvfb/x11vnc/novnc/websockify"

echo "== Wine (zuerst wine64, dann wine)"
sudo dpkg --add-architecture i386 || true
sudo apt-get update
sudo apt-get install -y wine64 || sudo apt-get install -y wine || echo "!! Wine konnte nicht installiert werden"

echo "== Prüfung"
for c in Xvfb x11vnc websockify wine wine64; do
  printf "%-12s " "$c"; command -v "$c" || echo "FEHLT"
done

if command -v wine >/dev/null || command -v wine64 >/dev/null; then
  export WINEDEBUG=-all DISPLAY=:99
  (Xvfb :99 -screen 0 1280x800x24 >/dev/null 2>&1 &)
  sleep 2
  echo "== Wine-Umgebung anlegen (dauert ein paar Minuten)"
  wineboot -i >/dev/null 2>&1 || true
  pkill Xvfb || true
  echo "Einrichtung fertig. Starte den Runner mit: ./run.sh"
else
  echo "Wine fehlt noch. Bitte die Ausgabe oben an den Entwickler schicken."
fi
