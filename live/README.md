# دورك: النسخة المنشورة

مأخوذة من الـ Worker المنشور باسم `dawrak` على Cloudflare، ومختلفة عن الملف المضغوط `dorak-full-project.zip`.

- `questions.json`: كل الأسئلة. لإضافة سؤال زد سطرًا في `cards` تحت الفئة المناسبة.
- `page.html`: الصفحة بدون الأسئلة.
- `build.mjs`: يدمج الأسئلة في الصفحة ويوقف إذا لقى سؤال مكرر.
- `worker.js`: الخادم المنشور كما هو.

- `twin.json`: أسئلة «نفس التفكير».
- `log.js` و`schema.sql`: سجل الألعاب في قاعدة D1 باسم `dawrak-log`.

## السجل
من لوحة Cloudflare: Storage & Databases ← D1 ← `dawrak-log`.
- `games`: مين لعب، وأي لعبة، ومتى، والمدة، والنتيجة، وهل كملوا.
- `answers`: كل سؤال وجوابه، ومين جاوب، والتفاعل عليه.
- `question_stats`: تجميع لأداء كل سؤال.

ينحفظ السجل بس إذا الاثنين على الصفحة اللي فيها سياسة الخصوصية. إذا تغيّر اللي ينحفظ، عدّل نص السياسة في `policy.txt` (كل بند في سطر). الشات ما ينحفظ.

للنشر أول مرة: `npx wrangler d1 execute dawrak-log --remote --file schema.sql`

للنشر: `npx wrangler deploy` من هذا المجلد.
