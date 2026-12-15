#!/usr/bin/env bash
# Startet virtuellen Bildschirm, Bildschirmübertragung und den Runner.
export DISPLAY=:99 WINEDEBUG=-all
pgrep -x Xvfb >/dev/null || (Xvfb :99 -screen 0 1280x800x24 >/dev/null 2>&1 &)
sleep 1
pgrep -x x11vnc >/dev/null || (x11vnc -display :99 -localhost -forever -shared -nopw -rfbport 5900 -quiet >/dev/null 2>&1 &)
pgrep -f "websockify.*6080" >/dev/null || (websockify --web /usr/share/novnc 127.0.0.1:6080 localhost:5900 >/dev/null 2>&1 &)
exec node server.js
