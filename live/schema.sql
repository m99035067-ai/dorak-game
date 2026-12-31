-- سجل الألعاب في D1، يشوفه صاحب حساب Cloudflare فقط
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  played_at TEXT NOT NULL,      -- توقيت السعودية
  last_move_at TEXT NOT NULL,
  minutes REAL NOT NULL,
  game TEXT NOT NULL,
  player1 TEXT NOT NULL,
  player2 TEXT NOT NULL,
  score1 INTEGER NOT NULL,
  score2 INTEGER NOT NULL,
  rounds_done INTEGER NOT NULL,
  rounds_total INTEGER NOT NULL,
  status TEXT NOT NULL,
  times_before INTEGER NOT NULL -- كم مرة لعبوا نفس اللعبة قبلها في نفس الغرفة
);
CREATE INDEX IF NOT EXISTS games_played_at ON games (played_at);
CREATE TABLE IF NOT EXISTS answers (
  game_id TEXT NOT NULL,
  round INTEGER NOT NULL,
  player TEXT NOT NULL,         -- اللي جاوب
  game TEXT NOT NULL,
  asked_by TEXT NOT NULL,
  question TEXT NOT NULL,
  source TEXT NOT NULL,         -- من بطاقاتنا أو من كتابتهم
  answer TEXT NOT NULL,
  result TEXT NOT NULL,
  answered_at TEXT NOT NULL,
  PRIMARY KEY (game_id, round, player)
);
CREATE VIEW IF NOT EXISTS question_stats AS
  SELECT game, question, source, result, COUNT(*) AS times
  FROM answers GROUP BY game, question, source, result ORDER BY times DESC;
