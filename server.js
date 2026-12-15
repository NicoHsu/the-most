import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomUUID, createHmac } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";

const demo = process.argv.includes("--demo");
mkdirSync("data", { recursive: true });
const db = new DatabaseSync(
  process.env.DB_PATH || (demo ? "data/demo.db" : "data/event.db"),
);
db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS words(id INTEGER PRIMARY KEY, cat INTEGER, label TEXT, word TEXT, reason TEXT, created INTEGER, base INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS hidden(id INTEGER PRIMARY KEY REFERENCES words(id));
 CREATE TABLE IF NOT EXISTS votes(word INTEGER REFERENCES words(id) ON DELETE CASCADE, token TEXT, PRIMARY KEY(word,token));`);
const insert = db.prepare(
  "INSERT INTO words(cat,label,word,reason,created,base) VALUES(?,?,?,?,?,?)",
);
if (demo && !db.prepare("SELECT id FROM words LIMIT 1").get()) {
  const examples = [
    [1, "最討厭", "前線反饋", "每次聽到這四個字，就知道又要改需求了。", 128],
    [
      2,
      "最常聽",
      "我們先對齊一下",
      "對齊了 365 天，還是沒有在同一條線上。",
      96,
    ],
    [3, "最療癒", "今天不用開會", "比起加薪，這句話帶來的快樂更即時。", 87],
    [4, "最荒謬", "小改一下就好", "小改一下，從週一改到了週五。", 75],
    [5, "最想說", "可以準時下班嗎", "我和我的沙發約了六點半。", 63],
    [6, "最有既視感", "最終版_v8_final", "這次一定是最後一版。", 52],
    [2, "最常聽", "聽得到嗎？", "每天早上的通關密語。", 42],
    [1, "最討厭", "有空嗎", "先說什麼事，我再決定有沒有空。", 34],
    [3, "最療癒", "飲料到了", "全辦公室最團結的一刻。", 27],
  ];
  examples.forEach(([c, l, w, r, b], i) =>
    insert.run(
      c,
      l,
      w,
      r,
      Date.now() - [3, 12, 28, 55, 90, 120, 150, 230, 300][i] * 60000,
      b,
    ),
  );
}
const online = new Map();
function expire() {
  for (const [id, last] of online)
    if (Date.now() - last >= 45000) online.delete(id);
}
setInterval(expire, 15000).unref();
const assets = {
  "/": "text/html",
  "/app.js": "text/javascript",
  "/style.css": "text/css",
  "/scene.js": "text/javascript",
  "/pixel.woff2": "font/woff2",
  "/game.woff2": "font/woff2",
};
const list = db.prepare(
  `SELECT w.*,base+count(v.token) AS total FROM words w LEFT JOIN votes v ON v.word=w.id WHERE w.id NOT IN (SELECT id FROM hidden) GROUP BY w.id ORDER BY w.id DESC`,
);
const voted = db.prepare("SELECT 1 FROM votes WHERE word=? AND token=?");
const cats = ["", "最討厭", "最常聽", "最療癒", "最荒謬", "最想說"];
function clean(value, limit, required = true) {
  if (
    typeof value !== "string" ||
    value.length > limit ||
    (required && !value.trim())
  )
    throw 400;
  return value.trim();
}
const base = process.env.BASE_PATH || "";
if (base && !/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+$/.test(base)) {
  throw new Error("BASE_PATH must be empty or a path such as /the-most");
}
createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  try {
    const pathname = req.url.split("?")[0];
    if (base && pathname === base) {
      res.writeHead(308, { Location: base + "/" });
      return res.end();
    }
    if (!pathname.startsWith(base + "/")) throw 404;
    const path = pathname.slice(base.length);
    let key = req.headers.cookie?.match(
      /(?:^|; *)most_voter=([a-f0-9-]{36})(?:;|$)/,
    )?.[1];
    if (!key) {
      key = randomUUID();
      res.setHeader(
        "Set-Cookie",
        `most_voter=${key}; HttpOnly; SameSite=Lax; Path=${base}/; Max-Age=31536000${base ? "; Secure" : ""}`,
      );
    }
    if (Object.hasOwn(assets, path)) {
      res.setHeader("Content-Type", assets[path] + "; charset=utf-8");
      return res.end(
        readFileSync("public" + (path === "/" ? "/index.html" : path)),
      );
    }
    const token = (id) =>
      createHmac("sha256", key).update(String(id)).digest("hex");
    if (req.method === "GET" && path === "/online") {
      expire();
      online.set(token("presence"), Date.now());
      return res.end(JSON.stringify({ count: online.size }));
    }
    if (req.method === "GET" && path === "/words") {
      const words = list.all().map(({ base, ...row }) => ({
        ...row,
        mine: !!voted.get(row.id, token(row.id)),
      }));
      return res.end(JSON.stringify({ words, demo }));
    }
    if (req.method !== "POST" || !["/words", "/vote"].includes(path)) throw 404;
    if (
      req.headers["content-type"] !== "application/json" ||
      req.headers["sec-fetch-site"] === "cross-site"
    )
      throw 403;
    let body = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 4096) throw 413;
    }
    const data = JSON.parse(body);
    if (!data || typeof data !== "object") throw 400;
    if (path === "/words") {
      const { cat, word, reason, label } = data;
      if (!Number.isInteger(cat) || cat < 1 || cat > 6) throw 400;
      const title = cat === 6 ? "最" + clean(label, 10) : cats[cat];
      const result = insert.run(
        cat,
        title,
        clean(word, 30),
        clean(reason, 100, false),
        Date.now(),
        0,
      );
      return res.end(JSON.stringify({ id: result.lastInsertRowid }));
    }
    const { id, like } = data;
    if (!Number.isSafeInteger(id) || typeof like !== "boolean") throw 400;
    if (
      !db
        .prepare(
          "SELECT id FROM words WHERE id=? AND id NOT IN (SELECT id FROM hidden)",
        )
        .get(id)
    )
      throw 404;
    db.prepare(
      like
        ? "INSERT OR IGNORE INTO votes VALUES(?,?)"
        : "DELETE FROM votes WHERE word=? AND token=?",
    ).run(id, token(id));
    res.end("{}");
  } catch (e) {
    res.statusCode =
      typeof e === "number" ? e : e instanceof SyntaxError ? 400 : 500;
    res.end("{}");
  }
}).listen(
  Number(process.env.PORT || 3000),
  process.env.HOST || "127.0.0.1",
  function () {
    console.log("Listening", this.address(), demo ? "demo" : "event");
  },
);
