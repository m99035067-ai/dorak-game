// يحول جولات اللعبة إلى صفوف مفهومة في سجل D1
import decks from "./questions.json";

export const GAME_NAMES = { ask: "سؤال وجواب", dare: "حكم الخسران", xo: "إكس أو", twin: "نفس التفكير", lies: "كذبة وحقيقتين" };
const CARDS = new Map(decks.flatMap((d) => d.cards.map((q) => [q, d.label])));
const VERDICTS = { laugh: "😂 ضحكني", love: "❤️ عجبني", dodge: "🤨 تهرّب", right: "✅ صح", wrong: "❌ غلط", skip: "🙈 تخطّى", timeout: "⏰ خلص الوقت" };
const HOWS = { done: "نفّذ", shield: "عفو", none: "بدون حكم" };

const time = (ms) => new Date(ms + 3 * 3600 * 1e3).toISOString().slice(0, 19).replace("T", " ");

export function answerRows(type, names, entry) {
  const row = (player, question, answer, result, asked_by = "", source = "") => ({ player: names[player], question, answer, result, asked_by, source });
  switch (type) {
    case "ask":
      return [row(entry.by, entry.q, entry.a, VERDICTS[entry.verdict], names[entry.asker] ?? "", CARDS.get(entry.q) ?? "من كتابتهم")];
    case "dare":
      return [row(entry.who, entry.text, "", HOWS[entry.how])];
    case "twin":
      return [0, 1].map((i) => row(i, entry.q, entry.a[i], entry.match ? "تطابق" : entry.same ? "نفس المعنى" : "ما تطابق", "", "من اللعبة"));
    case "lies":
      return [row(1 - entry.by, entry.items.map((t, i) => `${i === entry.lie ? "كذبة" : "حقيقة"}: ${t}`).join(" | "), entry.items[entry.pick], entry.pick === entry.lie ? "صاد الكذبة" : "انخدع", names[entry.by], "من كتابتهم")];
    default:
      return [];
  }
}

// from: أول جولة ما انحفظت للحين
export function statements(db, game, from, status, now = Date.now()) {
  const { id, type, names, s, startedAt, timesBefore } = game;
  const out = [db.prepare(
    `INSERT INTO games VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
     last_move_at=excluded.last_move_at, minutes=excluded.minutes, score1=excluded.score1, score2=excluded.score2,
     rounds_done=excluded.rounds_done, status=excluded.status`
  ).bind(id, time(startedAt), time(now), Math.round((now - startedAt) / 6e3) / 10, GAME_NAMES[type], names[0], names[1], s.scores[0], s.scores[1], s.log.length, s.total, status, timesBefore)];
  s.log.slice(from).forEach((entry, k) => {
    for (const r of answerRows(type, names, entry)) {
      out.push(db.prepare("INSERT OR REPLACE INTO answers VALUES (?,?,?,?,?,?,?,?,?,?)")
        .bind(id, from + k + 1, r.player, GAME_NAMES[type], r.asked_by, r.question, r.source, r.answer, r.result, time(now)));
    }
  });
  return out;
}
