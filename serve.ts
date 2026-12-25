// Serves game/ on localhost so the vale can be play-tested in Chrome.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "game");
const port = Number(process.env.PORT || 8080);
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", "http://localhost");
    const relative = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const safe = normalize(relative).replace(/^(\.\.[/\\])+/, "");
    const body = await readFile(join(root, safe));
    response.writeHead(200, { "content-type": types[extname(safe)] || "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404, { "content-type": "text/plain" });
    response.end("not found in the vale");
  }
});

server.listen(port, () => {
  console.log(`Lanternvale is open at http://localhost:${port}`);
});
