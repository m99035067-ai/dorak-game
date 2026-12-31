// يحط أسئلة questions.json داخل page.html ويطلع index.html الجاهز للنشر
import { readFileSync, writeFileSync } from 'node:fs';

const file = (name) => new URL(name, import.meta.url);
const MARK = '/*QUESTIONS*/[]';
const MAX_TEXT = 300; // حد السؤال في الخادم

const decks = JSON.parse(readFileSync(file('questions.json'), 'utf8'));
const seen = new Set();
for (const { label, cards } of decks) {
  for (const q of cards) {
    if (!q.trim() || q.length > MAX_TEXT) throw new Error(`سؤال فاضي أو طويل في ${label}: ${q}`);
    if (seen.has(q)) throw new Error(`سؤال مكرر في ${label}: ${q}`);
    seen.add(q);
  }
}

const page = readFileSync(file('page.html'), 'utf8');
if (page.split(MARK).length !== 2) throw new Error('مكان الأسئلة مو موجود في page.html');
const POLICY_MARK = '/*POLICY*/[]';
if (page.split(POLICY_MARK).length !== 2) throw new Error('مكان السياسة مو موجود في page.html');
const policy = JSON.stringify(readFileSync(file('policy.txt'), 'utf8').trim().split('\n')).replaceAll('<', '\\u003c');
const data = JSON.stringify(decks).replaceAll('<', '\\u003c');
writeFileSync(file('index.html'), page.replace(MARK, () => data).replace(POLICY_MARK, () => policy));
console.log(decks.map((d) => `${d.label}: ${d.cards.length}`).join('\n'));
console.log(`المجموع: ${seen.size}`);
