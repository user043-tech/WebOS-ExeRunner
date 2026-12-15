#!/usr/bin/env bash
# Einmalige Installation im Codespace (Ubuntu). Danach reicht ./run.sh
set -e
sudo apt-get update
sudo apt-get install -y wine64 xvfb x11vnc novnc websockify || sudo apt-get install -y wine xvfb x11vnc novnc websockify
export WINEDEBUG=-all DISPLAY=:99
# Wine-Umgebung vorab anlegen, damit der erste Programmstart schneller geht
(Xvfb :99 -screen 0 1280x800x24 >/dev/null 2>&1 &)
sleep 2
wineboot -i >/dev/null 2>&1 || true
pkill Xvfb || true
echo "Einrichtung fertig. Starte den Runner mit: ./run.sh"
