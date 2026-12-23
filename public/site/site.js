// The front page: what the village is, how to install it, the guide. English and Arabic.
const REPO = 'https://github.com/mhamadalshame21334-oss/company-swarm-plugin';
const ADD = 'claude plugin marketplace add mhamadalshame21334-oss/company-swarm-plugin\nclaude plugin install company@company-village';

const WORDS = {
  en: {
    name: 'Company village', other: 'العربية', copy: 'Copy', copied: 'Copied',
    title: 'Write your idea. The village builds it.',
    lead: 'A small village of AI workers plans, designs, builds and checks your project while you watch. It runs in Claude Code on your own Claude plan. There is no API key.',
    try: 'Try the practice village', get: 'Install it', office: 'The main office: six workers at their desks, each with a sign that says what they are doing now',
    install: 'Install it', installHint: 'You do this once. It takes a few minutes, and you do not need to know how to code.',
    steps: [
      ['Install Claude Code for the terminal', 'The Claude app alone is not enough for this step. Open PowerShell on Windows and paste this line. <a href="https://code.claude.com/docs/en/quickstart">On a Mac, use this page</a>. Then close the window, open a new one, type claude and sign in with your Claude account.', 'irm https://claude.ai/install.ps1 | iex'],
      ['Get two small programs', 'Install <a href="https://nodejs.org">Node.js</a> and choose the version called LTS. Install <a href="https://git-scm.com/downloads">Git</a> too. The village needs it to undo a step.'],
      ['Add the village', 'Open the Terminal app on a Mac, or PowerShell on Windows. Paste these two lines and press Enter.', ADD],
      ['Open your project', 'Make a new folder for your project, or use one you have. In the same window, go to that folder and start Claude Code. Change the name to your own folder.', 'cd my-project\nclaude'],
      ['Open the village', 'Type this in Claude Code. You get a link. Open it in your browser.', '/company:company'],
    ],
    first: 'Your first project', firstHint: 'After you opened the link, everything happens in the village.',
    guide: [
      ['Answer a few questions', 'Press New project, write your idea in your own words, and choose from easy answers. You can also start with a ready made team.'],
      ['Look at the plan and press Start', 'Claude looks at your project first and writes the plan. You see who works, what each step makes, and how much of your plan the team may use. Change anything you want. Nothing starts before you press Start.'],
      ['Watch, or go away', 'Walk through the village and go into a building to see its team work. Their screens show the real files. Click a person to write to them. Keep the Claude Code window open.'],
      ['Answer the cards', 'When the team needs you, a card appears. For example, they ask before they delete something or send something online.'],
      ['See the result', 'The finished project opens in the village. Write what you want to be different, and the team continues.'],
    ],
    plan: 'The plan board with four columns: to do, working on it, being checked, done',
    more: 'What you can do in the village',
    can: [
      ['rules', 'Ask me first', 'Choose what the team must ask you about: deleting, installing, sending online, or leaving the project folder.'],
      ['cost', 'Spending limit', 'See how much of your Claude plan is used, by person and by building. A new project stops at 25% of your 5 hours and asks. You choose the number.'],
      ['plan', 'Undo a step', 'A copy of your project is saved on your computer before each step. Take a step back, or bring it back again.'],
      ['cost', 'Receipt', 'At the end you see what the project really used, by person, and where the extra use went.'],
      ['hire', 'One agent or the team', 'Build a small idea both ways and see which is better and what each one used.'],
      ['result', 'See the result', 'Open the finished page or file next to the village and ask for changes.'],
      ['news', 'While you were away', 'Come back to a short list of what was done and what waits for you.'],
      ['team', 'Ready made teams', 'Start with a team for a website, a game, a video or a brand, or save your own.'],
      ['memory', 'Team memory', 'The team remembers what you like and uses it in the next project. You can change or delete every note.'],
    ],
    help: 'If something does not work',
    faq: [
      ['It says "claude" is not found', 'Claude Code is not installed yet, or the window was open before you installed it. Close the window, open a new one and try again.'],
      ['Nothing happens after /company:company', 'Close Claude Code and start it again in your project folder. New plugins load at the start. Also check that Node.js is installed: the line below must show v20 or higher.', 'node --version'],
      ['The village says that Claude Code is closed', 'The team works inside the Claude Code window. Open it again in the same folder and type /company:company. Your plan and your team are still there.'],
      ['What does it cost?', 'The village itself is free. The work uses your normal Claude plan, like any other work in Claude Code. More workers use more of it, so the village starts with the smallest team that does the work well. When your plan reaches its limit, the team rests.'],
      ['Where is my project saved?', 'In your own folder, on your own computer. The village keeps its notes in a small folder called .company inside it.'],
      ['How do I update or remove it?', 'Use the first line to update and the second to remove.', 'claude plugin update company@company-village\nclaude plugin uninstall company@company-village'],
      ['I use Cursor, Windsurf, Codex or Antigravity', 'These apps still use the older version of the office. The new village comes to them later. Download the project and choose your app: cursor, windsurf, codex or antigravity.', `git clone ${REPO}.git\ncd company-swarm-plugin\n./install.sh --platform cursor`],
    ],
    end: 'Look around first', endHint: 'The practice village runs in your browser with sample work. It needs no installation and uses none of your plan.', village: 'The village square with a cottage, a tree and the workshops around it',
  },
  ar: {
    name: 'قرية الشركة', other: 'English', copy: 'نسخ', copied: 'تم النسخ',
    title: 'اكتب فكرتك، والقرية تبنيها',
    lead: 'قرية صغيرة من عمّال الذكاء الاصطناعي تخطّط مشروعك وتصمّمه وتبنيه وتفحصه وأنت تشاهد. تعمل داخل Claude Code على اشتراكك أنت في Claude، بلا مفتاح API.',
    try: 'جرّب قرية التدريب', get: 'ثبّتها', office: 'المكتب الرئيسي: ستة عمّال على مكاتبهم، وفوق كل واحد لوحة تقول ماذا يفعل الآن',
    install: 'التثبيت', installHint: 'تفعل هذا مرة واحدة. يحتاج دقائق قليلة، ولا تحتاج إلى معرفة البرمجة.',
    steps: [
      ['ثبّت Claude Code لنافذة الأوامر', 'تطبيق Claude وحده لا يكفي لهذه الخطوة. افتح PowerShell على ويندوز والصق هذا السطر. <a href="https://code.claude.com/docs/en/quickstart">على ماك، استخدم هذه الصفحة</a>. ثم أغلق النافذة وافتح نافذة جديدة، واكتب claude وسجّل الدخول بحسابك في Claude.', 'irm https://claude.ai/install.ps1 | iex'],
      ['ثبّت برنامجين صغيرين', 'ثبّت <a href="https://nodejs.org">Node.js</a> واختر النسخة التي اسمها LTS. وثبّت <a href="https://git-scm.com/downloads">Git</a> أيضاً، فالقرية تحتاجه للتراجع عن خطوة.'],
      ['أضف القرية', 'افتح تطبيق Terminal على ماك، أو PowerShell على ويندوز. الصق هذين السطرين واضغط Enter.', ADD],
      ['افتح مشروعك', 'أنشئ مجلداً جديداً لمشروعك، أو استخدم مجلداً عندك. في النافذة نفسها، انتقل إلى المجلد وشغّل Claude Code. غيّر الاسم إلى اسم مجلدك.', 'cd my-project\nclaude'],
      ['افتح القرية', 'اكتب هذا في Claude Code. سيظهر لك رابط، افتحه في المتصفح.', '/company:company'],
    ],
    first: 'مشروعك الأول', firstHint: 'بعد فتح الرابط، كل شيء يحدث داخل القرية.',
    guide: [
      ['أجب عن أسئلة قليلة', 'اضغط على مشروع جديد، واكتب فكرتك بكلماتك، واختر من إجابات سهلة. ويمكنك أن تبدأ بفريق جاهز.'],
      ['راجع الخطة واضغط ابدأ', 'ينظر Claude إلى مشروعك أولاً ويكتب الخطة. ترى من يعمل، وماذا تنتج كل خطوة، وكم يستخدم الفريق من اشتراكك. غيّر ما تريد. لا يبدأ شيء قبل أن تضغط ابدأ.'],
      ['شاهد، أو اذهب وارجع', 'تجوّل في القرية وادخل أي مبنى لترى فريقه يعمل، وتعرض شاشاتهم الملفات الحقيقية. اضغط على أي شخص لتكتب له. اترك نافذة Claude Code مفتوحة.'],
      ['أجب عن البطاقات', 'عندما يحتاجك الفريق تظهر بطاقة. مثلاً، يسألونك قبل حذف شيء أو إرساله إلى الإنترنت.'],
      ['شاهد النتيجة', 'يفتح المشروع الجاهز داخل القرية. اكتب ما تريد تغييره، ويكمل الفريق.'],
    ],
    plan: 'لوحة الخطة بأربعة أعمدة: للعمل، قيد العمل، قيد الفحص، تم',
    more: 'ماذا يمكنك أن تفعل في القرية',
    can: [
      ['rules', 'اسألني أولاً', 'اختر ما يجب أن يسألك الفريق عنه: الحذف، أو التثبيت، أو الإرسال إلى الإنترنت، أو الخروج من مجلد المشروع.'],
      ['cost', 'حد الاستخدام', 'اعرف كم استُخدم من اشتراكك في Claude، لكل شخص ولكل مبنى. يتوقف المشروع الجديد عند 25% من ساعاتك الخمس ويسألك. وأنت تختار الرقم.'],
      ['plan', 'تراجع عن خطوة', 'تُحفظ نسخة من مشروعك على جهازك قبل كل خطوة. تراجع عن خطوة، أو أعدها.'],
      ['cost', 'كشف الاستهلاك', 'في النهاية ترى ما استهلكه المشروع فعلاً، لكل شخص، وأين ذهب الاستهلاك الإضافي.'],
      ['hire', 'وكيل واحد أم الفريق', 'ابنِ فكرة صغيرة بالطريقتين، وشاهد أيهما أفضل وكم استهلكت كل واحدة.'],
      ['result', 'شاهد النتيجة', 'افتح الصفحة أو الملف الجاهز بجانب القرية واطلب التعديلات.'],
      ['news', 'أثناء غيابك', 'ارجع إلى قائمة قصيرة بما تم وما ينتظرك.'],
      ['team', 'فرق جاهزة', 'ابدأ بفريق لموقع أو لعبة أو فيديو أو علامة تجارية، أو احفظ فريقك أنت.'],
      ['memory', 'ذاكرة الفريق', 'يتذكر الفريق ما تحب ويستخدمه في المشروع التالي. يمكنك تعديل كل ملاحظة أو حذفها.'],
    ],
    help: 'إذا لم يعمل شيء ما',
    faq: [
      ['تظهر رسالة أن claude غير موجود', 'لم يتم تثبيت Claude Code بعد، أو كانت النافذة مفتوحة قبل التثبيت. أغلق النافذة وافتح نافذة جديدة ثم حاول مرة أخرى.'],
      ['لا يحدث شيء بعد كتابة ‎/company:company', 'أغلق Claude Code وشغّله من جديد في مجلد مشروعك، فالإضافات الجديدة تعمل عند التشغيل. وتأكد أيضاً من تثبيت Node.js: يجب أن يعرض السطر التالي v20 أو أعلى.', 'node --version'],
      ['تقول القرية إن Claude Code مغلق', 'يعمل الفريق داخل نافذة Claude Code. افتحها من جديد في المجلد نفسه واكتب ‎/company:company. خطتك وفريقك ما زالا هناك.'],
      ['كم يكلّف؟', 'القرية نفسها مجانية. العمل يستخدم اشتراكك العادي في Claude مثل أي عمل آخر في Claude Code. كلما زاد العمّال زاد الاستخدام، لذلك تبدأ القرية بأصغر فريق يكفي للعمل. وعندما يصل اشتراكك إلى حدّه يرتاح الفريق.'],
      ['أين يُحفظ مشروعي؟', 'في مجلدك أنت، على جهازك. تحفظ القرية ملاحظاتها في مجلد صغير داخله اسمه ‎.company'],
      ['كيف أحدّثها أو أحذفها؟', 'السطر الأول للتحديث، والثاني للحذف.', 'claude plugin update company@company-village\nclaude plugin uninstall company@company-village'],
      ['أستخدم Cursor أو Windsurf أو Codex أو Antigravity', 'ما زالت هذه التطبيقات تستخدم النسخة القديمة من المكتب، والقرية الجديدة ستصل إليها لاحقاً. نزّل المشروع واختر تطبيقك: cursor أو windsurf أو codex أو antigravity.', `git clone ${REPO}.git\ncd company-swarm-plugin\n./install.sh --platform cursor`],
    ],
    end: 'تجوّل فيها أولاً', endHint: 'قرية التدريب تعمل في المتصفح بأعمال تجريبية. لا تحتاج إلى تثبيت ولا تستخدم شيئاً من اشتراكك.', village: 'ساحة القرية وفيها كوخ وشجرة والورش حولها',
  },
};

// The village itself remembers the language under the same name
const saved = () => { try { return JSON.parse(localStorage.getItem('village_lang')); } catch { return null; } };
let lang = saved() || (navigator.language?.startsWith('ar') ? 'ar' : 'en');

const code = (text, w) => (text ? `<div class="code"><pre>${text}</pre><button type="button" data-copy>${w.copy}</button></div>` : '');
const steps = (list, w) => `<ol class="steps">${list.map(([title, text, cmd]) => `<li><h3>${title}</h3><p>${text}</p>${code(cmd, w)}</li>`).join('')}</ol>`;

function draw() {
  const w = WORDS[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = w.name;
  document.getElementById('name').textContent = w.name;
  const other = document.getElementById('lang');
  other.textContent = w.other; other.lang = lang === 'ar' ? 'en' : 'ar';
  document.getElementById('page').innerHTML = `
    <div class="hero">
      <h1>${w.title}</h1><p>${w.lead}</p>
      <div class="go"><a class="btn main" href="./village/">${w.try}</a><a class="btn" href="#install">${w.get}</a></div>
      <img src="./site/office.webp" width="1600" height="900" alt="${w.office}">
    </div>
    <section id="install"><h2>${w.install}</h2><p>${w.installHint}</p>${steps(w.steps, w)}</section>
    <section id="guide"><h2>${w.first}</h2><p>${w.firstHint}</p>${steps(w.guide, w)}<img class="shot" src="./site/plan-${lang}.webp" width="1344" height="756" loading="lazy" alt="${w.plan}"></section>
    <section><h2>${w.more}</h2><div class="list">${w.can.map(([icon, title, text]) => `<div><img src="./village/art/i-${icon}.webp" alt=""><h3>${title}</h3><p>${text}</p></div>`).join('')}</div></section>
    <section id="help"><h2>${w.help}</h2>${w.faq.map(([q, a, cmd]) => `<details><summary>${q}</summary><p>${a}</p>${code(cmd, w)}</details>`).join('')}</section>
    <section class="end"><h2>${w.end}</h2><p>${w.endHint}</p><a class="btn main" href="./village/">${w.try}</a><a href="./village/" tabindex="-1" aria-hidden="true"><img class="shot" src="./site/village.webp" width="1200" height="675" loading="lazy" alt="${w.village}"></a></section>`;
}

document.getElementById('lang').addEventListener('click', () => {
  lang = lang === 'ar' ? 'en' : 'ar';
  try { localStorage.setItem('village_lang', JSON.stringify(lang)); } catch { /* private window */ }
  draw();
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const pre = b.previousElementSibling;
  try { await navigator.clipboard.writeText(pre.textContent); b.textContent = WORDS[lang].copied; setTimeout(() => { b.textContent = WORDS[lang].copy; }, 1600); }
  catch { getSelection().selectAllChildren(pre); }
});
draw();
