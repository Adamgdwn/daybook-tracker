const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const { seed, sampleCalendar, mergeMeetings } = require("./model");

const run = promisify(execFile);
const port = 8777;
const outlookAvailable = process.platform === "win32";
function workspaceDirectory() {
  if (outlookAvailable) return path.join(process.env.LOCALAPPDATA || os.homedir(), "Daybook", "workspace");
  if (process.platform === "darwin") return path.join(os.homedir(), "Library", "Application Support", "Daybook", "workspace");
  const xdg = process.env.XDG_DATA_HOME;
  return path.join(xdg && path.isAbsolute(xdg) ? xdg : path.join(os.homedir(), ".local", "share"), "daybook", "workspace");
}
const dataDir = workspaceDirectory();
const file = path.join(dataDir, "workspace.json");
const assets = {
  "/": ["workspace.html", "text/html"],
  "/app.js": ["app.js", "text/javascript"],
  "/styles.css": ["styles.css", "text/css"],
  "/daybook.png": ["daybook.png", "image/png"],
  "/writing-desk.png": ["writing-desk.png", "image/png"],
  "/model.js": ["model.js", "text/javascript"],
  "/storage.js": ["storage.js", "text/javascript"],
  "/backup.js": ["backup.js", "text/javascript"],
  "/reports.js": ["reports.js", "text/javascript"],
  "/calendar.js": ["calendar.js", "text/javascript"],
  "/xlsx.js": ["../vendor/xlsx.full.min.js", "text/javascript"],
};
let pendingCalendar;
let cache;

function save(record) {
  fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(file + ".tmp", JSON.stringify(record), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(file + ".tmp", file);
}
function load() {
  if (!fs.existsSync(file)) save({ revision: 0, workspace: seed() });
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
function json(res, code, value) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(value));
}
async function calendar(workspace) {
  if (!outlookAvailable || !workspace.settings.outlook) return sampleCalendar(workspace);
  if (cache && Date.now() - cache.time < 45000) return cache.value;
  if (!pendingCalendar) {
    pendingCalendar = run(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-File", path.join(__dirname, "read-calendar.ps1")],
      { timeout: 25000, windowsHide: true, maxBuffer: 2 * 1024 * 1024 },
    )
      .then(({ stdout }) => {
        const found = JSON.parse(stdout.replace(/^\uFEFF/, "").trim());
        if (!Array.isArray(found?.events) || !Array.isArray(found.calendars)) throw Error("Invalid calendar response");
        const value = { source: "Classic Outlook", events: mergeMeetings(found.events), calendars: found.calendars };
        cache = { time: Date.now(), value };
        return value;
      })
      .finally(() => {
        pendingCalendar = null;
      });
  }
  return pendingCalendar;
}
http
  .createServer(async (req, res) => {
    try {
      const host = req.headers.host;
      if (
        !["127.0.0.1:" + port, "localhost:" + port].includes(host) ||
        (req.headers.origin && req.headers.origin !== "http://" + host)
      )
        return json(res, 403, { error: "Local access only." });
      const route = new URL(req.url, "http://" + host).pathname;
      if (route === "/api/identity" && req.method === "GET") return json(res, 200, { app: "daybook-personal", release: "0.6.0" });
      if (route === "/api/workspace" && req.method === "GET") return json(res, 200, { ...load(), outlookAvailable });
      if (route === "/api/workspace" && req.method === "PUT") {
        if (req.headers["content-type"] !== "application/json")
          return json(res, 415, { error: "Expected JSON." });
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 8 * 1024 * 1024)
            return json(res, 413, { error: "This workspace exceeds the 8 MB limit." });
          chunks.push(chunk);
        }
        let record;
        try {
          record = JSON.parse(Buffer.concat(chunks).toString());
        } catch {
          return json(res, 400, { error: "Invalid JSON." });
        }
        const s = record?.workspace;
        if (
          !s ||
          s.version !== 1 ||
          !s.settings ||
          !s.rules ||
          !["clients", "tasks", "engagements", "entries", "ignored"].every((k) => Array.isArray(s[k]))
        )
          return json(res, 400, { error: "Invalid workspace." });
        const current = load();
        if (record.revision !== current.revision)
          return json(res, 409, {
            error: "Another tab saved a change. Review the refreshed workspace and try again.",
          });
        save({ revision: record.revision + 1, workspace: s });
        if (!s.settings.outlook) cache = null;
        return json(res, 200, { revision: record.revision + 1 });
      }
      if (route === "/api/calendar" && req.method === "GET") {
        try {
          return json(res, 200, await calendar(load().workspace));
        } catch {
          return json(res, 503, {
            error:
              "Could not read your Outlook calendars. Open and sign in to classic Outlook on this PC, then check again, or select the sample calendar in Settings.",
          });
        }
      }
      if (req.method === "GET" && Object.hasOwn(assets, route)) {
        const [name, type] = assets[route];
        const data = fs.readFileSync(path.join(__dirname, name));
        res.writeHead(200, {
          "Content-Type": type + "; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer",
        });
        return res.end(data);
      }
      return json(res, 404, { error: "Not found." });
    } catch (err) {
      console.error(err.message);
      return json(res, 500, {
        error: "Could not read or save the local workspace. Check the local server and try again.",
      });
    }
  })
  .listen(port, "127.0.0.1", () => console.log("Daybook at http://127.0.0.1:" + port));
