// Serves the built site under /ngne-docs/ the way GitHub Pages does. Used by the link check and
// the browser tests; run directly to preview a build: node src/build/serve-build.ts [port]
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const BASE = "/ngne-docs/";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".ts": "text/plain",
  ".woff2": "font/woff2",
  ".zip": "application/zip",
};

/** Maps a URL path to a build file as GitHub Pages does: the exact file, then .html, then index.html. */
function resolveFile(buildDir: string, urlPath: string): string | undefined {
  if (!urlPath.startsWith(BASE)) return undefined;
  const relative = decodeURIComponent(urlPath.slice(BASE.length));
  for (const candidate of [relative, `${relative}.html`, path.posix.join(relative, "index.html")]) {
    const file = path.join(buildDir, candidate);
    if (!file.startsWith(buildDir)) return undefined;
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return undefined;
}

export function serveBuild(buildDir: string, port = 0): Promise<Server> {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    const file = resolveFile(buildDir, url.pathname);
    if (!file) {
      response.writeHead(404, { "content-type": TYPES[".html"] });
      createReadStream(path.join(buildDir, "404.html")).pipe(response);
      return;
    }
    response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(response);
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 3100);
  await serveBuild(path.join(process.cwd(), "build"), port);
  console.log(`Serving build/ at http://127.0.0.1:${port}${BASE}`);
}
