// Liste de courses partagée de Noël : garde les cases cochées dans un fichier JSON.
// GET /state -> { "<clé>": true, ... }   POST /toggle { k, v } -> état complet
const PORT = 8812;
const FILE = `${import.meta.dir}/state.json`;
const ORIGINS = new Set(["https://samuelplaud.github.io", "http://localhost:8000"]);
const KEY = /^[a-z0-9-]{1,40}$/;

let state: Record<string, true> = {};
try { state = JSON.parse(await Bun.file(FILE).text()); } catch {}

const cors = (req: Request) => {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.has(o) ? o : "https://samuelplaud.github.io",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Private-Network": "true",
  };
};
const json = (req: Request, body: unknown, status = 200) =>
  Response.json(body, { status, headers: cors(req) });

Bun.serve({
  port: PORT,
  hostname: "127.0.0.1",
  async fetch(req) {
    const { pathname } = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
    if (req.method === "GET" && pathname === "/state") return json(req, state);
    if (req.method === "POST" && pathname === "/toggle") {
      const b = await req.json().catch(() => null);
      if (!b || typeof b.k !== "string" || !KEY.test(b.k) || typeof b.v !== "boolean") return json(req, { error: "bad" }, 400);
      if (b.v) { if (Object.keys(state).length >= 500) return json(req, { error: "full" }, 400); state[b.k] = true; }
      else delete state[b.k];
      await Bun.write(FILE, JSON.stringify(state));
      return json(req, state);
    }
    return json(req, { error: "not found" }, 404);
  },
});
console.log(`noel-courses on 127.0.0.1:${PORT}`);
