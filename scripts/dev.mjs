// Local preview server with live reload. No dependencies.
// Serves the site root exactly as GitHub Pages will, and refreshes the
// browser whenever an HTML, CSS, JS or image file changes.
//
//   npm run dev            -> http://localhost:4000
//   PORT=5000 npm run dev  -> another port
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { watch } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const port = Number(process.env.PORT) || 4000;
const ignored = /(^|[/\\])(\.git|node_modules|scripts|\.claude)([/\\]|$)/;

const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
  ".avif": "image/avif", ".ico": "image/x-icon", ".mp4": "video/mp4", ".webm": "video/webm",
  ".woff2": "font/woff2", ".woff": "font/woff", ".txt": "text/plain; charset=utf-8",
};

const reloadSnippet = `<script>(()=>{const s=new EventSource("/__reload");s.onmessage=()=>location.reload();})();</script>`;
const clients = new Set();

async function resolveFile(urlPath) {
  let p = normalize(decodeURIComponent(urlPath.split("?")[0]));
  let file = join(root, p);
  if (!file.startsWith(root + sep) && file !== root) return null;
  try {
    let s = await stat(file);
    if (s.isDirectory()) { file = join(file, "index.html"); s = await stat(file); }
    return file;
  } catch {
    // GitHub Pages also serves /work-with-me as /work-with-me.html
    try { await stat(file + ".html"); return file + ".html"; } catch { return null; }
  }
}

createServer(async (req, res) => {
  if (req.url === "/__reload") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
    res.write(": connected\n\n");
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }
  const file = await resolveFile(req.url);
  if (!file || ignored.test(file.slice(root.length))) {
    // Like GitHub Pages: unknown addresses get the site's 404.html (the coming soon page)
    try {
      const html = (await readFile(join(root, "404.html"))).toString();
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(html.replace("</body>", reloadSnippet + "</body>"));
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end(`404 Not found: ${req.url}`);
    }
  }
  const type = types[extname(file).toLowerCase()] || "application/octet-stream";
  let body = await readFile(file);
  if (type.startsWith("text/html")) {
    const html = body.toString();
    body = html.includes("</body>") ? html.replace("</body>", reloadSnippet + "</body>") : html + reloadSnippet;
  }
  res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(body);
}).listen(port, () => {
  console.log(`Previewing the site at http://localhost:${port}  (Ctrl+C to stop)`);
  console.log(`Full site (unpublished) at http://localhost:${port}/wip/`);
});

let timer;
watch(root, { recursive: true }, (_event, name) => {
  if (!name || ignored.test(name)) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    console.log(`changed: ${name} — reloading`);
    for (const c of clients) c.write("data: reload\n\n");
  }, 80);
});
