var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker/index.js
import { DurableObject } from "cloudflare:workers";
import page from "./index.html";
import TWIN from "./twin.json";
import { statements } from "./log.js";

// src/content.js
var DARES = [
  "\u0623\u0631\u0633\u0644 \u0641\u0648\u064A\u0633 \u062A\u0642\u0648\u0644 \u0641\u064A\u0647 \u0628\u064A\u062A \u0634\u0639\u0631 \u0628\u0635\u0648\u062A \u0645\u0630\u064A\u0639 \u0623\u062E\u0628\u0627\u0631",
  "\u0623\u0631\u0633\u0644 \u0633\u064A\u0644\u0641\u064A \u0628\u0623\u063A\u0631\u0628 \u062A\u0639\u0628\u064A\u0631 \u0648\u062C\u0647",
  "\u0642\u0644 \u062B\u0644\u0627\u062B \u0623\u0634\u064A\u0627\u0621 \u062D\u0644\u0648\u0629 \u0639\u0646 \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u062B\u0627\u0646\u064A",
  "\u0642\u0644\u0651\u062F \u0634\u062E\u0635 \u0646\u0639\u0631\u0641\u0647 \u0643\u0644\u0646\u0627 \u0628\u0641\u0648\u064A\u0633",
  "\u0635\u0648\u0631 \u0623\u0642\u0631\u0628 \u0634\u064A\u0621 \u0623\u0632\u0631\u0642 \u062D\u0648\u0644\u0643 \u0648\u0623\u0631\u0633\u0644\u0647",
  "\u0627\u0643\u062A\u0628 \u0631\u0633\u0627\u0644\u0629 \u0643\u0627\u0645\u0644\u0629 \u0628\u0639\u064A\u0648\u0646\u0643 \u0645\u063A\u0645\u0636\u0629 \u0648\u0623\u0631\u0633\u0644\u0647\u0627"
];

// src/logic.js
var pickOne = /* @__PURE__ */ __name((list, rnd) => list[Math.floor(rnd() * list.length)], "pickOne");
var set = /* @__PURE__ */ __name((arr, i, v) => arr.map((x, k) => k === i ? v : x), "set");
var add = /* @__PURE__ */ __name((arr, i, n) => set(arr, i, arr[i] + n), "add");
var clean = /* @__PURE__ */ __name((v, max) => (typeof v === "string" ? v : "").trim().slice(0, max), "clean");
var MAX_TEXT = 300;
var MAX_FORFEITS = 20;
var blankTurn = { phase: "ask", q: "", a: "", about: false, gold: false, flipped: false, dare: "", answerer: 0 };
function newAsk(rnd) {
  return { ...blankTurn, round: 1, total: 20, asker: rnd() < 0.5 ? 0 : 1, scores: [0, 0], flips: [1, 1], log: [] };
}
__name(newAsk, "newAsk");
function nextTurn(s, verdict, points = 0) {
  const entry = { q: s.q, a: s.a, by: s.answerer, about: s.about, gold: s.gold, verdict, asker: s.asker };
  const last = s.round >= s.total;
  return {
    ...s,
    ...blankTurn,
    phase: last ? "end" : "ask",
    round: last ? s.round : s.round + 1,
    asker: 1 - s.asker,
    scores: add(s.scores, s.answerer, points),
    log: [...s.log, entry]
  };
}
__name(nextTurn, "nextTurn");
var ask = {
  question(s, me, { q, about }, rnd) {
    const text = clean(q, MAX_TEXT);
    if (s.phase !== "ask" || me !== s.asker || !text) return null;
    return { ...s, phase: "answer", q: text, about: Boolean(about), gold: rnd() < 0.15, answerer: 1 - me };
  },
  answer(s, me, { a }) {
    if (s.phase !== "answer" || me !== s.answerer) return null;
    const text = clean(a, MAX_TEXT);
    return text ? { ...s, phase: "judge", a: text } : nextTurn(s, "timeout");
  },
  flip(s, me) {
    if (s.phase !== "answer" || me !== s.answerer || s.flipped || s.about || s.flips[me] < 1) return null;
    return { ...s, answerer: 1 - me, flipped: true, flips: add(s.flips, me, -1) };
  },
  skip(s, me, _, rnd) {
    if (s.phase !== "answer" || me !== s.answerer) return null;
    return { ...s, phase: "dare", dare: pickOne(DARES, rnd) };
  },
  judge(s, me, { verdict }) {
    if (me !== 1 - s.answerer) return null;
    if (s.phase === "dare") return nextTurn(s, "skip");
    const allowed = s.about ? ["right", "wrong"] : ["laugh", "love", "dodge"];
    if (s.phase !== "judge" || !allowed.includes(verdict)) return null;
    const good = !["wrong", "dodge"].includes(verdict);
    return nextTurn(s, verdict, good ? s.gold ? 2 : 1 : 0);
  }
};
var KINDS = ["react", "rps", "math", "stop"];
function challenge(rnd, prev) {
  const kind = pickOne(KINDS.filter((k) => k !== prev), rnd);
  const n = /* @__PURE__ */ __name((lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1)), "n");
  return { kind, nums: kind === "math" ? [n(3, 9), n(3, 9), n(2, 30)] : [] };
}
__name(challenge, "challenge");
function newDare(rnd) {
  return {
    phase: "write",
    round: 1,
    total: 7,
    n: 1,
    ...challenge(rnd),
    tie: false,
    ready: [false, false],
    c0: [],
    c1: [],
    off: [],
    used: [],
    results: [null, null],
    loser: 0,
    target: 0,
    bounced: false,
    double: false,
    cur: [],
    spinNo: 0,
    redo: 0,
    scores: [0, 0],
    shield: [1, 1],
    bounce: [1, 1],
    dbl: [1, 1],
    swap: [1, 1],
    log: []
  };
}
__name(newDare, "newDare");
function loserOf(kind, [a, b]) {
  if (a === b) return -1;
  if (kind === "rps") return (a - b + 3) % 3 === 1 ? 1 : 0;
  return a < b ? 1 : 0;
}
__name(loserOf, "loserOf");
function pool(s) {
  return s[`c${s.loser}`].map((t, i) => ({ id: `c${s.loser}-${i}`, t })).filter((f) => !s.off.includes(f.id));
}
__name(pool, "pool");
var canSwap = /* @__PURE__ */ __name((s, me) => s.phase === "do" && me === s.target && (s.swap?.[me] ?? 1) > 0 && pool(s).some((f) => !s.cur.some((c) => c.id === f.id)), "canSwap");
function draw(s, count, rnd) {
  const all = pool(s).filter((f) => !s.cur.some((c) => c.id === f.id));
  const fresh = all.filter((f) => !s.used.includes(f.id));
  const bag = fresh.length >= count ? fresh : all;
  const out = [];
  while (out.length < count && out.length < bag.length) {
    const f = pickOne(bag.filter((x) => !out.includes(x)), rnd);
    out.push(f);
  }
  return out;
}
__name(draw, "draw");
function nextRound(s, how, rnd) {
  const last = s.round >= s.total;
  return {
    ...s,
    ...challenge(rnd, s.kind),
    phase: last ? "end" : "play",
    round: last ? s.round : s.round + 1,
    n: s.n + 1,
    tie: false,
    results: [null, null],
    bounced: false,
    double: false,
    cur: [],
    redo: 0,
    scores: add(s.scores, 1 - s.loser, 1),
    log: [...s.log, { who: s.target, how, text: s.cur.map((c) => c.t).join(" + ") }]
  };
}
__name(nextRound, "nextRound");
var dare = {
  // كل لاعب يختار أحكام الثاني بنفسه؛ اللعبة ما تضيف شيئًا من عندها
  ready(s, me, { custom }) {
    if (s.phase !== "write" || s.ready[me] || !Array.isArray(custom)) return null;
    const list = [...new Set(custom.map((c) => clean(c, 120)).filter(Boolean))].slice(0, MAX_FORFEITS);
    if (!list.length) return null;
    const ready = set(s.ready, me, true);
    return { ...s, ready, [`c${1 - me}`]: list, phase: ready[0] && ready[1] ? "play" : "write" };
  },
  double(s, me) {
    if (s.phase !== "play" || s.results[me] !== null || s.double || s.dbl[me] < 1) return null;
    return { ...s, double: true, dbl: add(s.dbl, me, -1) };
  },
  result(s, me, { n, value }, rnd) {
    if (s.phase !== "play" || s.n !== n || s.results[me] !== null || !Number.isFinite(value) || value < 0) return null;
    const results = set(s.results, me, Math.round(value));
    if (results[1 - me] === null) return { ...s, results };
    const loser = loserOf(s.kind, results);
    if (loser < 0) return { ...s, ...challenge(rnd, s.kind), n: s.n + 1, tie: true, results: [null, null] };
    return { ...s, results, loser, target: loser, phase: "spin" };
  },
  shield(s, me, _, rnd) {
    if (s.phase !== "spin" || me !== s.loser || s.shield[me] < 1) return null;
    return nextRound({ ...s, shield: add(s.shield, me, -1) }, "shield", rnd);
  },
  spin(s, me, _, rnd) {
    if (s.phase !== "spin" || me !== s.loser) return null;
    const cur = draw(s, s.double ? 2 : 1, rnd);
    if (!cur.length) return nextRound(s, "none", rnd);
    return { ...s, phase: "do", cur, spinNo: s.spinNo + 1, used: [...s.used, ...cur.map((c) => c.id)] };
  },
  // "ما يناسبني": يحذف الحكم من اللعبة كلها ويسحب بديلًا
  reject(s, me, { id }, rnd) {
    if (!canSwap(s, me) || !s.cur.some((c) => c.id === id)) return null;
    const next = { ...s, off: [...s.off, id], swap: add(s.swap ?? [1, 1], me, -1) };
    const [sub] = draw(next, 1, rnd);
    return { ...next, cur: s.cur.map((c) => c.id === id ? sub : c), used: [...s.used, sub.id] };
  },
  bounce(s, me) {
    if (s.phase !== "do" || me !== s.target || s.bounced || s.bounce[me] < 1) return null;
    return { ...s, target: 1 - me, bounced: true, redo: 0, bounce: add(s.bounce, me, -1) };
  },
  redo(s, me) {
    return s.phase === "do" && me === 1 - s.target ? { ...s, redo: s.redo + 1 } : null;
  },
  confirm(s, me, _, rnd) {
    return s.phase === "do" && me === 1 - s.target ? nextRound(s, "done", rnd) : null;
  }
};
var XO_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
// إكس أو: 5 جولات، والبداية بالتناوب. اللاعب 0 هو X واللاعب 1 هو O
function newXo(rnd) {
  const first = rnd() < 0.5 ? 0 : 1;
  return { phase: "mark", round: 1, total: 5, first, turn: first, cells: Array(9).fill(-1), line: [], scores: [0, 0], log: [] };
}
__name(newXo, "newXo");
var xo = {
  mark(s, me, { c }) {
    if (s.phase !== "mark" || me !== s.turn || !Number.isInteger(c) || s.cells[c] !== -1) return null;
    const cells = set(s.cells, c, me);
    const line = XO_LINES.find((l) => l.every((k) => cells[k] === me));
    if (!line && cells.includes(-1)) return { ...s, cells, turn: 1 - me };
    return {
      ...s,
      cells,
      line: line ?? [],
      phase: "show",
      turn: 1 - s.first,
      scores: line ? add(s.scores, me, 1) : s.scores,
      log: [...s.log, { win: line ? me : -1, cells, line: line ?? [] }]
    };
  },
  // اللي عليه بداية الجولة الجاية هو اللي ينقلهم لها
  next(s, me) {
    if (s.phase !== "show" || me !== s.turn) return null;
    if (s.round >= s.total) return { ...s, phase: "end" };
    return { ...s, phase: "mark", round: s.round + 1, first: me, turn: me, cells: Array(9).fill(-1), line: [] };
  }
};
// نفس التفكير: الاثنين يجاوبون بالسر على نفس السؤال، والنقطة للفريق
function newTwin(rnd, seen = []) {
  const total = 10;
  let left = TWIN.filter((q) => !seen.includes(q));
  if (left.length < total) left = [...TWIN];
  const deck = [];
  while (deck.length < total) deck.push(...left.splice(Math.floor(rnd() * left.length), 1));
  return { phase: "think", round: 1, total, deck, q: deck[0], picks: [null, null], votes: [null, null], match: false, scores: [0, 0], log: [] };
}
// "القهوة" و"قهوه" جواب واحد
function sameKey(text) {
  const key = text.normalize("NFKC").toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .split(/[^\p{L}\p{N}]+/u).map((w) => w.replace(/^ال(?=..)/, "")).join("");
  return key || text;
}
var twin = {
  think(s, me, { n, a }) {
    const text = clean(a, 60);
    if (s.phase !== "think" || n !== s.round || s.picks[me] !== null || !text) return null;
    const picks = set(s.picks, me, text);
    if (picks[1 - me] === null) return { ...s, picks };
    return { ...s, picks, phase: "match", match: sameKey(picks[0]) === sameKey(picks[1]) };
  },
  // الجولة تنتقل لما يختار الاثنين، و"نفس المعنى" تنحسب إذا اتفقوا عليها
  vote(s, me, { n, same }) {
    if (s.phase !== "match" || n !== s.round || s.votes[me] !== null) return null;
    const votes = set(s.votes, me, !s.match && same === true);
    if (votes[1 - me] === null) return { ...s, votes };
    const agreed = votes[0] && votes[1];
    const point = s.match || agreed ? 1 : 0;
    const next = { ...s, scores: s.scores.map((x) => x + point), log: [...s.log, { q: s.q, a: s.picks, match: s.match, same: agreed }] };
    if (s.round >= s.total) return { ...next, phase: "end" };
    return { ...next, phase: "think", round: s.round + 1, q: s.deck[s.round], picks: [null, null], votes: [null, null], match: false };
  }
};
// كذبة وحقيقتين: واحد يكتب والثاني يصيد الكذبة، بالتناوب
function newLies(rnd) {
  return { phase: "truths", round: 1, total: 6, teller: rnd() < 0.5 ? 0 : 1, items: [], lie: -1, pick: -1, scores: [0, 0], log: [] };
}
var lies = {
  tell(s, me, { items }, rnd) {
    if (s.phase !== "truths" || me !== s.teller || !Array.isArray(items) || items.length !== 3) return null;
    const list = items.map((x) => clean(x, 120));
    if (list.some((x) => !x) || new Set(list).size !== 3) return null;
    // الكذبة توصل آخر وحدة، والخادم يخلط الترتيب
    const lie = Math.floor(rnd() * 3);
    const mixed = rnd() < 0.5 ? [list[0], list[1]] : [list[1], list[0]];
    mixed.splice(lie, 0, list[2]);
    return { ...s, phase: "hunt", items: mixed, lie };
  },
  hunt(s, me, { c }) {
    if (s.phase !== "hunt" || me === s.teller || ![0, 1, 2].includes(c)) return null;
    return {
      ...s,
      phase: "reveal",
      pick: c,
      scores: add(s.scores, c === s.lie ? me : s.teller, 1),
      log: [...s.log, { by: s.teller, items: s.items, lie: s.lie, pick: c }]
    };
  },
  next(s, me) {
    if (s.phase !== "reveal" || me === s.teller) return null;
    if (s.round >= s.total) return { ...s, phase: "end" };
    return { ...s, phase: "truths", round: s.round + 1, teller: me, items: [], lie: -1, pick: -1 };
  }
};
var games = { ask, dare, xo, twin, lies };
var starts = { ask: newAsk, dare: newDare, xo: newXo, twin: newTwin, lies: newLies };
var NEW_GAMES = ["twin", "lies"]; // صفحة قديمة مفتوحة ما تعرفها
var initial = /* @__PURE__ */ __name((type, seen, rnd = Math.random) => starts[type](rnd, seen), "initial");
function step(type, s, me, move, args = {}, rnd = Math.random) {
  if (me !== 0 && me !== 1) return null;
  return Object.hasOwn(games[type], move) ? games[type][move](s, me, args, rnd) : null;
}
__name(step, "step");
function viewFor(type, s, me) {
  if (type === "twin") {
    const { deck, ...pub2 } = s;
    const open = s.phase !== "think";
    return { ...pub2, picks: s.picks.map((x, i) => open || i === me ? x : null) };
  }
  if (type === "lies") return s.phase === "hunt" && me !== s.teller ? { ...s, lie: -1 } : s;
  if (type !== "dare") return s;
  const { c0, c1, used, ...rest } = s;
  const pub = { ...rest, canSwap: canSwap(s, me) };
  return s.phase === "play" ? { ...pub, results: s.results.map((r, i) => i === me ? r : null) } : pub;
}
__name(viewFor, "viewFor");
var MAX_CHAT = 200;
function addChat(list, i, mid, raw, now = Date.now()) {
  const text = typeof raw === "string" ? raw.trim().slice(0, 300) : "";
  if (!text || !Number.isSafeInteger(mid) || list.some((m) => m.i === i && m.mid === mid)) return null;
  return [...list, { n: Math.max(now, (list.at(-1)?.n ?? 0) + 1), i, mid, text }].slice(-MAX_CHAT);
}
__name(addChat, "addChat");

// worker/index.js
var ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
var CODE = /^[A-Z2-9]{6}$/;
var PIN = /^\d{4,8}$/;
var MAX_TRIES = 5;
var LOCK_MS = 10 * 60 * 1e3;
var MAX_LOCK_MS = 24 * 3600 * 1e3;
var KEEP_MS = 90 * 24 * 3600 * 1e3;
var MAX_PAST = 50;
var MAX_MESSAGE = 8e3;
var HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-cache",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
  // الرابط فيه كود الغرفة
  "strict-transport-security": "max-age=31536000"
};
var csp = /* @__PURE__ */ __name((url) => `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'self' ${url.origin.replace(/^http/, "ws")}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`, "csp");
var newCode = /* @__PURE__ */ __name(() => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHABET[b % ALPHABET.length]).join(""), "newCode");
var index_default = {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.protocol === "http:" && !["localhost", "127.0.0.1"].includes(url.hostname)) {
      url.protocol = "https:";
      return Response.redirect(url.href, 301);
    }
    if (url.pathname === "/api/rooms") {
      if (req.method !== "POST") return new Response(null, { status: 405 });
      const { pin } = await req.json().catch(() => null) ?? {};
      if (typeof pin !== "string" || !PIN.test(pin)) return new Response(null, { status: 400 });
      for (let i = 0; i < 5; i++) {
        const code2 = newCode();
        if (await env.ROOMS.getByName(code2).create(code2, pin)) return Response.json({ code: code2 });
      }
      return new Response(null, { status: 503 });
    }
    const code = url.pathname.match(/^\/api\/rooms\/([^/]+)\/ws$/)?.[1];
    if (code) {
      if (req.headers.get("upgrade") !== "websocket") return new Response(null, { status: 426 });
      if (!CODE.test(code) || req.headers.get("origin") !== url.origin) return new Response(null, { status: 403 });
      return env.ROOMS.getByName(code).fetch(req);
    }
    if (url.pathname === "/" || url.pathname.startsWith("/r/")) return new Response(page, { headers: { ...HEADERS, "content-security-policy": csp(url) } });
    return new Response(null, { status: 404 });
  }
};
var Room = class extends DurableObject {
  static {
    __name(this, "Room");
  }
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    ctx.blockConcurrencyWhile(async () => {
      this.room = await ctx.storage.get("room");
      this.chat = await ctx.storage.get("chat") ?? [];
    });
  }
  async create(code, pin) {
    if (this.room) return false;
    this.room = { code, pin, tries: 0, lockedUntil: 0, players: [], game: null, history: [] };
    await this.ctx.storage.put("room", this.room);
    await this.ctx.storage.setAlarm(Date.now() + KEEP_MS);
    return true;
  }
  async alarm() {
    if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(Date.now() + KEEP_MS);
    this.room = void 0;
    this.chat = [];
    await this.ctx.storage.deleteAll();
  }
  fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  seat(ws) {
    return ws.deserializeAttachment()?.i ?? -1;
  }
  refuse(ws, code) {
    ws.send(JSON.stringify({ t: "error", code }));
    ws.close(1e3, code);
  }
  async webSocketMessage(ws, raw) {
    let m;
    try {
      if (typeof raw !== "string" || raw.length > MAX_MESSAGE) throw new Error("size");
      m = JSON.parse(raw);
      if (!m || typeof m !== "object") throw new Error("shape");
    } catch {
      return ws.close(1008, "bad message");
    }
    if (m.t === "hello") return this.hello(ws, m);
    const me = this.seat(ws);
    if (me < 0) return ws.close(1008, "hello first");
    if (m.t === "say") return this.say(ws, me, m);
    const { room } = this;
    const live = room.game && !room.game.over;
    if (m.t === "open") {
      const game = room.history.some((g) => g.id === m.id) && await this.ctx.storage.get(`past:${m.id}`);
      return ws.send(JSON.stringify(game ? { t: "past", game, ack: m.mid } : this.stateFor(me, m.mid, void 0, ws.deserializeAttachment().v !== 2)));
    }
    if (m.t === "start" && !live && room.players.length === 2 && Object.hasOwn(games, m.type)) {
      // السجل يبدأ بس إذا الاثنين على الصفحة اللي فيها سياسة الخصوصية
      const ready = room.players.every((p) => p.v >= 2);
      if (NEW_GAMES.includes(m.type) && !ready) {
        ws.send(JSON.stringify({ t: "stale" }));
      } else {
        const s = initial(m.type, room.seen);
        if (s.deck) room.seen = [...(room.seen ?? []), ...s.deck].slice(-(TWIN.length - s.total));
        room.game = {
          id: crypto.randomUUID(), type: m.type, names: room.players.map((p) => p.name), over: false, s,
          rec: ready, startedAt: Date.now(), timesBefore: room.history.filter((g) => g.type === m.type).length
        };
        this.record(room.game, 0, "شغالة");
      }
    } else if (m.t === "end" && live && m.g === room.game.id) {
      this.record(room.game, room.game.s.log.length, "أنهوها قبل النهاية");
      await this.finish();
    } else if (m.t === "move" && typeof m.move === "string" && live && m.g === room.game.id) {
      const next = step(room.game.type, room.game.s, me, m.move, m.args && typeof m.args === "object" ? m.args : {});
      if (next) {
        const done = room.game.s.log.length;
        room.game.s = next;
        if (next.log.length > done) this.record(room.game, done, next.phase === "end" ? "كملت" : "شغالة");
        else if (next.phase === "end") this.record(room.game, done, "كملت");
        if (next.phase === "end") await this.finish();
      }
    }
    await this.ctx.storage.put("room", room);
    this.broadcast(ws, m.mid);
  }
  async hello(ws, m) {
    const { room } = this;
    if (typeof m.id !== "string" || typeof m.name !== "string") return ws.close(1008, "bad hello");
    const { id } = m;
    const name = m.name.trim().slice(0, 20);
    if (!room) return this.refuse(ws, "notFound");
    if (!/^[0-9a-f]{32}$/.test(id) || !name) return ws.close(1008, "bad hello");
    let i = room.players.findIndex((p) => p.id === id);
    if (i < 0) {
      if (Date.now() < room.lockedUntil) return this.refuse(ws, "locked");
      const pin = typeof m.pin === "string" ? m.pin : "";
      if (!pin || !room.pin) return this.refuse(ws, "needPin");
      if (pin !== room.pin) {
        room.tries += 1;
        const lock = room.tries >= MAX_TRIES;
        if (lock) {
          const locks = room.locks ?? 0;
          Object.assign(room, { tries: 0, locks: locks + 1, lockedUntil: Date.now() + Math.min(MAX_LOCK_MS, LOCK_MS * 2 ** locks) });
        }
        await this.ctx.storage.put("room", room);
        return this.refuse(ws, lock ? "locked" : "badPin");
      }
      Object.assign(room, { tries: 0, locks: 0 });
    }
    const twin = room.players.findIndex((p) => p.name === name);
    if (i < 0 && room.players.length < 2) {
      if (twin >= 0) return this.refuse(ws, "sameName");
      i = room.players.push({ id, name }) - 1;
    } else if (i < 0) {
      if (twin < 0 || this.online(twin)) return this.refuse(ws, "full");
      i = twin;
      room.players[i].id = id;
    } else if (twin < 0) {
      room.players[i].name = name;
    }
    if (!this.playing() && !this.online(0) && !this.online(1)) await this.wipeChat();
    const v = m.v === 2 ? 2 : 1;
    room.players[i].v = v;
    ws.serializeAttachment({ i, chat: m.chat === true, v });
    await this.ctx.storage.put("room", room);
    await this.ctx.storage.setAlarm(Date.now() + KEEP_MS);
    this.broadcast(ws);
    if (m.chat === true) ws.send(JSON.stringify({ t: "chat", list: this.chat }));
  }
  // الشات محفوظ لحاله، وما يوصل إلا للصفحات اللي تدعمه (صفحة قديمة مفتوحة ما تفهمه)
  async say(ws, me, m) {
    const next = addChat(this.chat, me, m.mid, m.text);
    if (next) {
      this.chat = next;
      await this.ctx.storage.put("chat", next);
    }
    const add2 = next?.at(-1);
    for (const w of this.ctx.getWebSockets()) {
      if (w.readyState !== WebSocket.OPEN || !w.deserializeAttachment()?.chat || !add2 && w !== ws) continue;
      w.send(JSON.stringify({ t: "chat", add: add2, ack: w === ws ? m.mid : void 0 }));
    }
  }
  // سجل D1 بالترتيب، وعطله ما يوقف اللعب
  record(game, from, status) {
    if (!game.rec || !this.env.DB) return;
    const batch = statements(this.env.DB, game, from, status);
    this.logging = (this.logging ?? Promise.resolve()).then(() => this.env.DB.batch(batch)).catch((e) => console.error("log failed", e));
    this.ctx.waitUntil(this.logging);
  }
  // تنتهي اللعبة وتنحفظ إذا انلعب منها شيء
  async finish() {
    const { room } = this;
    const { id, type, names, s } = room.game;
    await this.wipeChat();
    if (!s.log.length) {
      room.game = null;
      return;
    }
    room.game.over = true;
    await this.ctx.storage.put(`past:${id}`, { id, type, names, over: true, s: viewFor(type, { ...s, phase: "end" }, 0) });
    room.history.unshift({ id, type, names, scores: s.scores });
    for (const old of room.history.splice(MAX_PAST)) await this.ctx.storage.delete(`past:${old.id}`);
  }
  playing() {
    return Boolean(this.room.game && !this.room.game.over);
  }
  // الشات ينمسح مع نهاية اللعبة، واللي ينكتب بعدها ينمسح إذا طلع الاثنين
  async wipeChat() {
    if (!this.chat.length) return;
    this.chat = [];
    await this.ctx.storage.delete("chat");
    for (const w of this.ctx.getWebSockets()) {
      if (w.readyState === WebSocket.OPEN && w.deserializeAttachment()?.chat) w.send(JSON.stringify({ t: "chat", list: [] }));
    }
  }
  online(i, except) {
    return this.ctx.getWebSockets().some((w) => w !== except && w.readyState === WebSocket.OPEN && this.seat(w) === i);
  }
  stateFor(me, ack, except, old = false) {
    const { code, pin, players } = this.room;
    const known = (g) => g && !(old && NEW_GAMES.includes(g.type));
    const game = known(this.room.game) ? this.room.game : null;
    const history = this.room.history.filter(known);
    return {
      t: "state",
      me,
      code,
      pin,
      history,
      ack,
      players: players.map((p, i) => ({ name: p.name, online: this.online(i, except) })),
      game: game && { ...game, s: viewFor(game.type, game.s, me) }
    };
  }
  broadcast(from, ack, except) {
    for (const ws of this.ctx.getWebSockets()) {
      const me = this.seat(ws);
      if (me < 0 || ws === except || ws.readyState !== WebSocket.OPEN) continue;
      ws.send(JSON.stringify(this.stateFor(me, ws === from ? ack : void 0, except, ws.deserializeAttachment().v !== 2)));
    }
  }
  async webSocketClose(ws) {
    if (!this.room) return;
    if (!this.playing() && !this.online(0, ws) && !this.online(1, ws)) await this.wipeChat();
    this.broadcast(null, void 0, ws);
  }
  webSocketError(ws) {
    return this.webSocketClose(ws);
  }
};
export {
  Room,
  index_default as default
};
