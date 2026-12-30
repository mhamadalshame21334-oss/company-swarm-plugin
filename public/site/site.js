// The front page: what the plugin is, how to install it, the guide. English and Arabic.
const REPO = 'https://github.com/mhamadalshame21334-oss/company-swarm-plugin';
const ADD = 'claude plugin marketplace add mhamadalshame21334-oss/company-swarm-plugin\nclaude plugin install company@company-village';

const WORDS = {
  en: {
    name: 'Company', other: 'العربية', copy: 'Copy', copied: 'Copied',
    title: 'Every project gets its own company.',
    lead: 'Pick how the company is built, who works there and with which AI. Claude asks you the right questions, then the team builds while you walk through the building. It runs in Claude Code on your own Claude plan. There is no API key.',
    try: 'Walk through a practice company', get: 'Install it', office: 'An office floor seen through your own eyes: two people at their desks, with light cables between those who work together',
    install: 'Install it', installHint: 'You do this once. It takes a few minutes, and you do not need to know how to code.',
    steps: [
      ['Install Claude Code for the terminal', 'The Claude app alone is not enough for this step. Open PowerShell on Windows and paste this line. <a href="https://code.claude.com/docs/en/quickstart">On a Mac, use this page</a>. Then close the window, open a new one, type claude and sign in with your Claude account.', 'irm https://claude.ai/install.ps1 | iex'],
      ['Get two small programs', 'Install <a href="https://nodejs.org">Node.js</a> and choose the version called LTS. Install <a href="https://git-scm.com/downloads">Git</a> too. It is needed to undo a step.'],
      ['Add the plugin', 'Open the Terminal app on a Mac, or PowerShell on Windows. Paste these two lines and press Enter. You do this once, and it works in every project on this computer.', ADD],
      ['Open your project', 'Make a new folder for your project, or use one you have. In the same window, go to that folder and start Claude Code. Change the name to your own folder.', 'cd my-project\nclaude'],
      ['Open the company', 'Type this in Claude Code. You get a link. Open it in your browser.', '/company:company'],
    ],
    first: 'Your first project', firstHint: 'After you opened the link, everything happens on that page.',
    guide: [
      ['Pick the company', 'Choose what kind of project it is and how the company is built: one builder, a builder and a checker, a line, or whole floors.'],
      ['Pick the people and their AI', 'Choose how many people work there and which AI each one uses. The balanced start gives Opus the plan and the hardest part, Sonnet the main work, and Haiku the release and easy work.'],
      ['Write your idea and answer the questions', 'Claude looks at your folder and asks what it could get wrong. You choose how deep the questions go. Then you see the plan, change what you want and press Start. Nothing is made before that.'],
      ['Watch, or go away', 'Take the lift to a floor and see its people work at their desks. The cables show who gives work to whom, who hands on a result, and who talks. Keep the Claude Code window open.'],
      ['Answer the cards and see the result', 'The team asks before it deletes something or sends something online. At the end, look at the result and write what you want to be different.'],
    ],
    plan: 'Picking the people of a new company, each with their own AI',
    more: 'What you can do',
    can: [
      ['village', 'All your projects on one square', 'Every project is a building of its own, with its own people, plan and files. Nothing is shared between them, so they never get in each other\'s way.'],
      ['project', 'Add a project from anywhere', 'Press New company, and Claude Desktop opens in the new folder with the command already typed.'],
      ['map', 'Who with whom', 'See every cable of the company at once: who gives work, who hands on a result, and who talks.'],
      ['build', 'Rules that save usage', 'Opus may only do the hardest part. A worker cannot start with another AI than you picked. A step that fails its check twice moves up to a stronger AI.'],
      ['rules', 'Ask me first', 'Choose what the team must ask you about: deleting, installing, sending online, or leaving the project folder.'],
      ['cost', 'Spending limit', 'See how much of your Claude plan is used, by person and by floor. A new project stops at 25% of your 5 hours and asks. You choose the number.'],
      ['plan', 'Undo a step', 'A copy of your project is saved on your computer before each step. Take a step back, or bring it back again.'],
      ['cost', 'Receipt', 'At the end you see what the project really used, by person, and where the extra use went.'],
      ['hire', 'One agent or the team', 'Build a small idea both ways and see which is better and what each one used.'],
      ['result', 'See the result', 'Open the finished page or file next to the company and ask for changes.'],
      ['news', 'While you were away', 'Come back to a short list of what was done and what waits for you.'],
      ['team', 'Ready made teams', 'Start with a team for a website, a game, a video or a brand, or save your own.'],
      ['memory', 'Team memory', 'The team remembers what you like and uses it in the next project. You can change or delete every note.'],
    ],
    help: 'If something does not work',
    faq: [
      ['It says "claude" is not found', 'Claude Code is not installed yet, or the window was open before you installed it. Close the window, open a new one and try again.'],
      ['Nothing happens after /company:company', 'Close Claude Code and start it again in your project folder. New plugins load at the start. Also check that Node.js is installed: the line below must show v20 or higher.', 'node --version'],
      ['The page says that Claude Code is closed', 'The team works inside the Claude Code window. Open it again in the same folder and type /company:company. Your plan and your team are still there.'],
      ['What does it cost?', 'The plugin itself is free. The work uses your normal Claude plan, like any other work in Claude Code. More people use more of it, so pick a small company for a small idea. When your plan reaches its limit, the team rests.'],
      ['Where is my project saved?', 'In your own folder, on your own computer. The company keeps its notes in a small folder called .company inside it.'],
      ['Can I use it in Claude Desktop?', 'Yes, in a Code session on your own computer. If the command is not there, press + next to the message box, choose Plugins and add it. It does not run in cloud sessions, because the page needs your own computer.'],
      ['Can I see my Claude projects and their threads?', 'Yes, on a private online page. Ask Claude in that project to show it as a company. Claude cannot list your projects by itself, so each project writes its own card.'],
      ['How do I update or remove it?', 'Use the first line to update and the second to remove.', 'claude plugin update company@company-village\nclaude plugin uninstall company@company-village'],
      ['I use Cursor, Windsurf, Codex or Antigravity', 'These apps still use the older version of the office. The new company comes to them later. Download the project and choose your app: cursor, windsurf, codex or antigravity.', `git clone ${REPO}.git\ncd company-swarm-plugin\n./install.sh --platform cursor`],
    ],
    end: 'Look around first', endHint: 'The practice company runs in your browser with sample work. It needs no installation and uses none of your plan.', village: 'The square with one building for each project, around a fountain',
  },
  ar: {
    name: 'الشركة', other: 'English', copy: 'نسخ', copied: 'تم النسخ',
    title: 'لكل مشروع شركته الخاصة',
    lead: 'اختر شكل الشركة ومن يعمل فيها وبأي ذكاء. يسألك Claude الأسئلة المهمة، ثم يبني الفريق وأنت تتجوّل في المبنى. تعمل داخل Claude Code على اشتراكك أنت في Claude، بلا مفتاح API.',
    try: 'تجوّل في شركة تجريبية', get: 'ثبّتها', office: 'طابق مكاتب تراه بعينيك: شخصان على مكتبيهما، وكابلات مضيئة بين من يعملون معاً',
    install: 'التثبيت', installHint: 'تفعل هذا مرة واحدة. يحتاج دقائق قليلة، ولا تحتاج إلى معرفة البرمجة.',
    steps: [
      ['ثبّت Claude Code لنافذة الأوامر', 'تطبيق Claude وحده لا يكفي لهذه الخطوة. افتح PowerShell على ويندوز والصق هذا السطر. <a href="https://code.claude.com/docs/en/quickstart">على ماك، استخدم هذه الصفحة</a>. ثم أغلق النافذة وافتح نافذة جديدة، واكتب claude وسجّل الدخول بحسابك في Claude.', 'irm https://claude.ai/install.ps1 | iex'],
      ['ثبّت برنامجين صغيرين', 'ثبّت <a href="https://nodejs.org">Node.js</a> واختر النسخة التي اسمها LTS. وثبّت <a href="https://git-scm.com/downloads">Git</a> أيضاً، فهو ضروري للتراجع عن خطوة.'],
      ['أضف الإضافة', 'افتح تطبيق Terminal على ماك، أو PowerShell على ويندوز. الصق هذين السطرين واضغط Enter. تفعل هذا مرة واحدة، وتعمل في كل مشروع على هذا الجهاز.', ADD],
      ['افتح مشروعك', 'أنشئ مجلداً جديداً لمشروعك، أو استخدم مجلداً عندك. في النافذة نفسها، انتقل إلى المجلد وشغّل Claude Code. غيّر الاسم إلى اسم مجلدك.', 'cd my-project\nclaude'],
      ['افتح الشركة', 'اكتب هذا في Claude Code. سيظهر لك رابط، افتحه في المتصفح.', '/company:company'],
    ],
    first: 'مشروعك الأول', firstHint: 'بعد فتح الرابط، كل شيء يحدث في تلك الصفحة.',
    guide: [
      ['اختر شكل الشركة', 'اختر نوع المشروع وكيف تُبنى الشركة: شخص واحد يبني، أو من يبني ومن يفحص، أو خط عمل، أو طوابق كاملة.'],
      ['اختر الأشخاص وذكاء كل واحد', 'اختر كم شخصاً يعمل وأي ذكاء يستخدم كل واحد. البداية المتوازنة تعطي Opus الخطة وأصعب جزء، وSonnet العمل الأساسي، وHaiku النشر والأعمال السهلة.'],
      ['اكتب فكرتك وأجب عن الأسئلة', 'ينظر Claude إلى مجلدك ويسألك عما قد يخطئ فيه، وأنت تختار عمق الأسئلة. ثم ترى الخطة وتغيّر ما تريد وتضغط ابدأ. لا يُصنع شيء قبل ذلك.'],
      ['شاهد، أو اذهب وارجع', 'خذ المصعد إلى أي طابق وشاهد الأشخاص يعملون على مكاتبهم. تعرض الكابلات من يعطي العمل لمن، ومن يسلّم النتيجة، ومن يتحدث. اترك نافذة Claude Code مفتوحة.'],
      ['أجب عن البطاقات وشاهد النتيجة', 'يسألك الفريق قبل حذف شيء أو إرساله إلى الإنترنت. وفي النهاية شاهد النتيجة واكتب ما تريد تغييره.'],
    ],
    plan: 'اختيار أشخاص شركة جديدة، ولكل واحد ذكاؤه',
    more: 'ماذا يمكنك أن تفعل',
    can: [
      ['village', 'كل مشاريعك في ساحة واحدة', 'لكل مشروع مبنى خاص به وأشخاصه وخطته وملفاته. لا شيء مشترك بينها، فلا يعطّل مشروع مشروعاً آخر.'],
      ['project', 'أضف مشروعاً من أي مكان', 'اضغط شركة جديدة، فيفتح Claude Desktop في المجلد الجديد والأمر مكتوب مسبقاً.'],
      ['map', 'من مع من', 'شاهد كل كابلات الشركة معاً: من يعطي العمل، ومن يسلّم النتيجة، ومن يتحدث.'],
      ['build', 'قواعد توفّر الاستهلاك', 'يعمل Opus على أصعب جزء فقط. ولا يبدأ أحد بذكاء غير الذي اخترته. والخطوة التي تفشل في الفحص مرتين تنتقل إلى ذكاء أقوى.'],
      ['rules', 'اسألني أولاً', 'اختر ما يجب أن يسألك الفريق عنه: الحذف، أو التثبيت، أو الإرسال إلى الإنترنت، أو الخروج من مجلد المشروع.'],
      ['cost', 'حد الاستخدام', 'اعرف كم استُخدم من اشتراكك في Claude، لكل شخص ولكل طابق. يتوقف المشروع الجديد عند 25% من ساعاتك الخمس ويسألك. وأنت تختار الرقم.'],
      ['plan', 'تراجع عن خطوة', 'تُحفظ نسخة من مشروعك على جهازك قبل كل خطوة. تراجع عن خطوة، أو أعدها.'],
      ['cost', 'كشف الاستهلاك', 'في النهاية ترى ما استهلكه المشروع فعلاً، لكل شخص، وأين ذهب الاستهلاك الإضافي.'],
      ['hire', 'وكيل واحد أم الفريق', 'ابنِ فكرة صغيرة بالطريقتين، وشاهد أيهما أفضل وكم استهلكت كل واحدة.'],
      ['result', 'شاهد النتيجة', 'افتح الصفحة أو الملف الجاهز بجانب الشركة واطلب التعديلات.'],
      ['news', 'أثناء غيابك', 'ارجع إلى قائمة قصيرة بما تم وما ينتظرك.'],
      ['team', 'فرق جاهزة', 'ابدأ بفريق لموقع أو لعبة أو فيديو أو علامة تجارية، أو احفظ فريقك أنت.'],
      ['memory', 'ذاكرة الفريق', 'يتذكر الفريق ما تحب ويستخدمه في المشروع التالي. يمكنك تعديل كل ملاحظة أو حذفها.'],
    ],
    help: 'إذا لم يعمل شيء ما',
    faq: [
      ['تظهر رسالة أن claude غير موجود', 'لم يتم تثبيت Claude Code بعد، أو كانت النافذة مفتوحة قبل التثبيت. أغلق النافذة وافتح نافذة جديدة ثم حاول مرة أخرى.'],
      ['لا يحدث شيء بعد كتابة ‎/company:company', 'أغلق Claude Code وشغّله من جديد في مجلد مشروعك، فالإضافات الجديدة تعمل عند التشغيل. وتأكد أيضاً من تثبيت Node.js: يجب أن يعرض السطر التالي v20 أو أعلى.', 'node --version'],
      ['تقول الصفحة إن Claude Code مغلق', 'يعمل الفريق داخل نافذة Claude Code. افتحها من جديد في المجلد نفسه واكتب ‎/company:company. خطتك وفريقك ما زالا هناك.'],
      ['كم يكلّف؟', 'الإضافة نفسها مجانية. العمل يستخدم اشتراكك العادي في Claude مثل أي عمل آخر في Claude Code. كلما زاد الأشخاص زاد الاستخدام، فاختر شركة صغيرة للفكرة الصغيرة. وعندما يصل اشتراكك إلى حدّه يرتاح الفريق.'],
      ['أين يُحفظ مشروعي؟', 'في مجلدك أنت، على جهازك. تحفظ الشركة ملاحظاتها في مجلد صغير داخله اسمه ‎.company'],
      ['هل أستخدمها في Claude Desktop؟', 'نعم، في جلسة Code على جهازك. إذا لم يظهر الأمر فاضغط + بجانب مربع الكتابة واختر Plugins وأضفها. لا تعمل في الجلسات السحابية، لأن الصفحة تحتاج إلى جهازك أنت.'],
      ['هل أرى مشاريع Claude ومحادثاتها؟', 'نعم، في صفحة خاصة على الإنترنت. اطلب من Claude داخل ذلك المشروع أن يعرضه كشركة. لا يستطيع Claude أن يسرد مشاريعك وحده، لذلك يكتب كل مشروع بطاقته بنفسه.'],
      ['كيف أحدّثها أو أحذفها؟', 'السطر الأول للتحديث، والثاني للحذف.', 'claude plugin update company@company-village\nclaude plugin uninstall company@company-village'],
      ['أستخدم Cursor أو Windsurf أو Codex أو Antigravity', 'ما زالت هذه التطبيقات تستخدم النسخة القديمة من المكتب، والشركة الجديدة ستصل إليها لاحقاً. نزّل المشروع واختر تطبيقك: cursor أو windsurf أو codex أو antigravity.', `git clone ${REPO}.git\ncd company-swarm-plugin\n./install.sh --platform cursor`],
    ],
    end: 'تجوّل فيها أولاً', endHint: 'الشركة التجريبية تعمل في المتصفح بأعمال تجريبية. لا تحتاج إلى تثبيت ولا تستخدم شيئاً من اشتراكك.', village: 'الساحة وفيها مبنى لكل مشروع حول النافورة',
  },
};

// The company page remembers the language under the same name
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
