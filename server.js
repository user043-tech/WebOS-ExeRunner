// WebOS EXE-Runner: startet Windows-Programme mit Wine auf dem virtuellen Bildschirm.
// Nur für deinen eigenen Codespace gedacht. Der Port muss PRIVAT bleiben.
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn, execFile } = require("child_process");

const PORT = process.env.PORT || 3100;
const DISPLAY = process.env.DISPLAY || ":99";
const WINE = process.env.WINE || ["wine", "wine64"].find(c => fs.existsSync("/usr/bin/" + c)) || "wine";
const UPLOADS = path.join(__dirname, "uploads");
const PUBLIC = path.join(__dirname, "public");
const TOKEN_FILE = path.join(__dirname, ".token");
const MAX_BYTES = 100 * 1024 * 1024;
const MAX_PROCS = 3;

fs.mkdirSync(UPLOADS, {recursive: true});
let TOKEN;
try { TOKEN = fs.readFileSync(TOKEN_FILE, "utf8").trim(); }
catch(e) { TOKEN = crypto.randomBytes(16).toString("hex"); fs.writeFileSync(TOKEN_FILE, TOKEN); }

const procs = new Set();

function send(res, code, obj){
  res.writeHead(code, {"Content-Type": "application/json", "Cache-Control": "no-store"});
  res.end(JSON.stringify(obj));
}
function authorized(req){
  const given = Buffer.from(String(req.headers["x-runner-token"] || ""));
  const want = Buffer.from(TOKEN);
  return given.length === want.length && crypto.timingSafeEqual(given, want);
}
function readRaw(req){
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on("data", c => {
      size += c.length;
      if (size > MAX_BYTES){ req.destroy(); return reject(new Error("Datei zu groß (max. 100 MB)")); }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function startWine(file){
  const child = spawn(WINE, [file], {env: {...process.env, DISPLAY, WINEDEBUG: "-all"}, stdio: "ignore", detached: true});
  procs.add(child);
  child.on("exit", () => procs.delete(child));
  child.on("error", () => procs.delete(child));
  child.unref();
  return child;
}

const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8"};

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (url.pathname.startsWith("/api/")){
      if (!authorized(req)) return send(res, 401, {error: "Token falsch oder fehlt"});

      if (req.method === "GET" && url.pathname === "/api/status"){
        return send(res, 200, {running: procs.size, max: MAX_PROCS, wine: WINE});
      }

      if (req.method === "POST" && url.pathname === "/api/run"){
        if (procs.size >= MAX_PROCS) return send(res, 429, {error: "Zu viele Programme laufen. Bitte zuerst stoppen."});
        const name = path.basename(url.searchParams.get("name") || "programm.exe").replace(/[^A-Za-z0-9._-]/g, "_");
        if (!name.toLowerCase().endsWith(".exe")) return send(res, 400, {error: "Nur .exe-Dateien"});
        const data = await readRaw(req);
        if (data.length < 64 || data[0] !== 0x4d || data[1] !== 0x5a) return send(res, 400, {error: "Keine gültige EXE"});
        const file = path.join(UPLOADS, Date.now() + "-" + name);
        fs.writeFileSync(file, data);
        const child = spawn(WINE, [file], {env: {...process.env, DISPLAY, WINEDEBUG: "-all"}, stdio: "ignore", detached: true});
        procs.add(child);
        child.on("exit", () => procs.delete(child));
        child.on("error", () => procs.delete(child));
        child.unref();
        return send(res, 200, {ok: true, name});
      }

      if (req.method === "POST" && url.pathname === "/api/stop"){
        for (const c of procs){ try { c.kill("SIGTERM"); } catch(e) {} }
        procs.clear();
        execFile("wineserver", ["-k"], () => {});
        return send(res, 200, {ok: true});
      }

      if (req.method === "GET" && url.pathname === "/api/files"){
        const files = fs.readdirSync(UPLOADS)
          .filter(f => f.toLowerCase().endsWith(".exe"))
          .map(f => ({name: f, size: fs.statSync(path.join(UPLOADS, f)).size}));
        return send(res, 200, {files});
      }

      if (req.method === "POST" && url.pathname === "/api/start-local"){
        if (procs.size >= MAX_PROCS) return send(res, 429, {error: "Zu viele Programme laufen. Bitte zuerst stoppen."});
        const name = path.basename(url.searchParams.get("name") || "");
        const file = path.join(UPLOADS, name);
        if (!name.toLowerCase().endsWith(".exe") || !file.startsWith(UPLOADS + path.sep) || !fs.existsSync(file))
          return send(res, 400, {error: "Datei nicht gefunden"});
        startWine(file);
        return send(res, 200, {ok: true, name});
      }

      return send(res, 404, {error: "unbekannt"});
    }

    // Statische Seite
    const file = path.join(PUBLIC, url.pathname === "/" ? "index.html" : url.pathname);
    if (!file.startsWith(PUBLIC + path.sep)){ res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err){ res.writeHead(404); return res.end("Nicht gefunden"); }
      res.writeHead(200, {"Content-Type": TYPES[path.extname(file)] || "application/octet-stream"});
      res.end(data);
    });
  } catch(e) {
    send(res, 400, {error: e.message || "Fehler"});
  }
}).listen(PORT, "127.0.0.1", () => {
  console.log("EXE-Runner läuft auf Port " + PORT);
  console.log("Token (für die Seite eingeben): " + TOKEN);
});
