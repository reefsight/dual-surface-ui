import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const host = "127.0.0.1";

// Bundle from source without serving the repository or writing dist/.
async function loadDemo() {
  const result = await build({
    root: here("."),
    configFile: false,
    envFile: false,
    publicDir: false,
    logLevel: "error",
    resolve: { alias: { "dual-surface-ui": here("../../src/index.ts") } },
    build: {
      write: false,
      lib: { entry: here("demo.js"), formats: ["es"] },
    },
  });
  const output = [result].flat().flatMap((bundle) => bundle.output);
  const [entry] = output;
  if (output.length !== 1 || entry.type !== "chunk") throw new Error("Unexpected demo bundle");
  return new Map([
    ["/", ["text/html", await readFile(here("index.html"))]],
    ["/style.css", ["text/css", await readFile(here("style.css"))]],
    ["/demo.js", ["text/javascript", entry.code]],
  ]);
}

export async function startDemo(port = 4173) {
  const assets = await loadDemo();
  const server = createServer((req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy",
      "default-src 'none'; script-src 'self'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    const asset = assets.get(req.url);
    if (req.headers.host !== host + ":" + server.address().port || !asset) {
      res.writeHead(404).end();
    } else if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
    } else {
      res.writeHead(200, { "Content-Type": asset[0] + "; charset=utf-8" }).end(asset[1]);
    }
  });
  const listen = (value) => new Promise((resolve, reject) => {
    function ready() {
      server.off("error", failed);
      resolve();
    }
    function failed(error) {
      server.off("listening", ready);
      reject(error);
    }
    server.once("error", failed);
    server.listen(value, host, ready);
  });
  try {
    await listen(port);
  } catch (error) {
    if (error.code !== "EADDRINUSE" || !port) throw error;
    await listen(0);
  }
  return {
    url: "http://" + host + ":" + server.address().port + "/",
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const demo = await startDemo();
  console.log("\n  Dual Surface UI   " + demo.url + "\n  Press Ctrl+C to stop.\n");
  process.once("SIGINT", demo.close);
  process.once("SIGTERM", demo.close);
}
