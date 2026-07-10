// Webapp static server (SPA fallback) — cloudflared shu portga ulanadi.
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "webapp", "dist");
const PORT = Number(process.env.STATIC_PORT || 8011);
// Ops: Claude usage dashboard — build'da o'chmaydigan alohida ildizdan (maxfiy prefiks)
const USAGE_PREFIX = "/usage-f18f38e9f8";
const USAGE_ROOT = "/home/hsm/apps/usage-monitor/public";
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript", // pdf.js worker (module) — octet-stream bilan yuklanmaydi
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".map": "application/json",
};

// [Deploy] index.html hech qachon keshlanmaydi (har deploy darhol ko'rinadi);
// hashli /assets/* — abadiy kesh (fayl nomi build'da o'zgaradi).
function cacheHeader(p) {
  if (p === "/index.html" || p.endsWith(".html")) return "no-cache, must-revalidate";
  if (p.startsWith("/assets/")) return "public, max-age=31536000, immutable";
  return "public, max-age=3600";
}

function serveIndex(res) {
  fs.readFile(path.join(ROOT, "index.html"), (e, idx) => {
    if (e) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache, must-revalidate",
    });
    res.end(idx);
  });
}

http
  .createServer((req, res) => {
    let p = decodeURIComponent((req.url || "/").split("?")[0]);
    if (p === USAGE_PREFIX || p.startsWith(USAGE_PREFIX + "/")) {
      let up = p.slice(USAGE_PREFIX.length) || "/";
      if (up === "/") up = "/index.html";
      const ufp = path.join(USAGE_ROOT, up);
      if (!ufp.startsWith(USAGE_ROOT)) {
        res.writeHead(403);
        res.end();
        return;
      }
      fs.readFile(ufp, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end("not found");
          return;
        }
        res.writeHead(200, {
          "Content-Type": MIME[path.extname(ufp)] || "application/octet-stream",
          "Cache-Control": "no-cache, must-revalidate",
        });
        res.end(data);
      });
      return;
    }
    if (p === "/") p = "/index.html";
    const fp = path.join(ROOT, p);
    if (!fp.startsWith(ROOT)) {
      res.writeHead(403);
      res.end();
      return;
    }
    fs.readFile(fp, (err, data) => {
      if (err) {
        serveIndex(res); // SPA fallback
        return;
      }
      res.writeHead(200, {
        "Content-Type": MIME[path.extname(fp)] || "application/octet-stream",
        "Cache-Control": cacheHeader(p),
      });
      res.end(data);
    });
  })
  .listen(PORT, "127.0.0.1", () => {
    // eslint-disable-next-line no-console
    console.log(`[malakapro-static] webapp on 127.0.0.1:${PORT}`);
  });
