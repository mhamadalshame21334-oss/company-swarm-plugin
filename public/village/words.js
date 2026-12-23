// Every word on the screen, in English and Arabic. Data that comes from the company (roles,
// buildings, stories) is looked up here by id and falls back to its own English text.
const en = {
  dir: 'ltr', locale: 'en', other: 'العربية', opening: 'Opening the village…',
  noScene: 'This device cannot show the moving scene, so you see the still picture. Everything else works.',
  demo: 'Demo', demoHint: 'Practice data. No real AI is running and these numbers are not real.', live: 'Live',
  done: (a, b) => `${a} of ${b} steps done`, light: 'Light', day: 'Day', golden: 'Sunset', night: 'Night', sound: 'Sound', on: 'On', off: 'Off', close: 'Close', back: 'Back', next: 'Next', cancel: 'Cancel',
  dock: { village: 'Village', project: 'New project', plan: 'Plan', result: 'Result', team: 'Team', build: 'Buildings', memory: 'Memory', rules: 'Ask me', cost: 'Usage', news: 'News', connect: 'Install' },
  square: 'The village', run: 'Play', pause: 'Pause', finished: 'All steps are done. Well played, team!',
  // interview
  ask: 'Question', of: 'of', choose: 'Choose the rest for me', needIdea: 'Write a few words about your idea first.',
  q: {
    goal: ['What do you want to build?', 'Say it in your own words. The team turns it into a plan.'],
    projectType: ['What kind of project is it?', 'This decides which buildings open.'],
    deliverables: ['What should you have at the end?', 'Pick as many as you like.'],
    scope: ['How finished should it be?', 'You can always go further later.'],
    budget: ['How much of your Claude plan can the team use?', 'Stronger AI does better work and uses your plan faster.'],
    leadership: ['Who should lead the team?', 'Leaders plan and check. Builders make things.'],
  },
  placeholder: 'A website for my coffee shop, with a menu and a booking page',
  ideas: ['A website for my coffee shop', 'A cozy jumping game with a trailer', 'A to-do app for my family'],
  o: {
    software: ['Website or app', 'Something people use'], game: ['Game', 'Something people play'], video: ['Video', 'Something people watch'], design: ['Design and brand', 'Logo, colours and screens'], full_launch: ['Everything together', 'All four teams on one launch'],
    mvp: ['Quick first version', 'Only the most important parts'], production: ['Ready for real users', 'All main parts, fully checked'], flagship: ['Best we can make', 'The biggest team and the most polish'],
    lean: ['Go easy on my plan', 'Mostly quick AI'], balanced: ['Balanced', 'Strong leaders, quick builders'], full: ['Full power', 'The strongest AI for most people'],
    shared_hq: ['Elena and Maya lead everyone', 'Best for most projects'], dept_leads: ['A leader in each building', 'For big projects'], minimal: ['Almost no leaders', 'Faster, with less checking'],
    web_app: ['A working app', ''], backend_api: ['Accounts and data', ''], ui_design_system: ['A design kit', ''], playable_game: ['A playable game', ''], '3d_art_levels': ['3D art and levels', ''], promo_video: ['A promo video', ''], audio_post: ['Music and sound', ''], security_audit: ['A safety check', ''],
  },
  review: 'Your plan', reviewHint: 'Change anything you like. Nothing starts until you press Start.', projectName: 'Project name', people: 'People', steps: 'Steps', step: 'Step', peopleN: (n) => `${n} ${n === 1 ? 'person' : 'people'}`, estimate: (s) => `Uses ${{ s: 'a little', m: 'a medium amount', l: 'a lot' }[s]} of your Claude plan. No API key.`,
  start: 'Start the project', started: 'The team is on it!', addStep: 'Add a step', newStep: 'New step', remove: 'Remove', always: 'Always open', tooMany: 'The village fits 20 people. Untick a few.',
  // plan
  planTitle: 'Plan board', col: { backlog: 'To do', in_progress: 'Working on it', qa: 'Being checked', done: 'Done' }, doneWhen: 'Done when', empty: 'Nothing here yet',
  // team
  teamTitle: 'Your team', teamHint: (n, m) => `${n} of ${m} places used`, letGoMany: (n) => `Let go ${n} selected`, select: 'Select',
  status: { working: 'Working', war_room: 'In a meeting', waiting: 'On a break', idle: 'Free', blocked: 'Needs you', done: 'Finished' },
  hireTitle: 'Hire someone', hireHint: 'Give them a job and a place to work.', name: 'Name', role: 'Job', where: 'Building', power: 'AI strength', brief: 'What should they do first?', briefEx: 'Write the menu page', looks: 'Choose how they look', hireNow: 'Hire', hired: (n) => `${n} joined the team`, needName: 'Give them a name first.',
  tier: { quick: 'Quick', balanced: 'Balanced', strong: 'Strongest' }, tierHint: 'Quick uses the least of your plan. Strongest is best for hard work.',
  villager: 'Villager', villagerHint: 'Free to join your team', hireThem: 'Hire this villager',
  // worker
  tabs: { chat: 'Chat', work: 'Work', usage: 'Usage' }, screen: 'On their screen now', write: (n) => `Write to ${n}`, send: 'Send', quick: ['What are you doing?', 'Are you stuck?', 'Show me your screen'],
  actions: { war_room: 'Call to a meeting', desk: 'Back to work', lounge: 'Take a break' }, moveTo: 'Move to another building', talkTo: 'Talk to a teammate', go: 'Go', letGo: 'Let them go', sure: 'Are you sure? Press again', left: (n) => `${n} left the team`, history: 'What they did',
  reply: { doing: (a) => `Right now: ${a}`, fine: 'All good here, nothing is blocking me.', stuck: 'Yes, I am waiting for your answer. Look at the card.', hello: (n, b) => `Hi, I'm ${n}. I work in ${b}. Ask me anything about my work.` },
  // buildings
  buildTitle: 'Buildings', openNow: 'Open now', canOpen: 'You can open', enter: 'Go inside', closeB: 'Close', openB: 'Open', noPlot: 'All 6 plots are used. Close a building first.', opened: (n) => `${n} is open`, closed: (n) => `${n} closed`,
  // costs
  costTitle: 'Plan usage', noKey: 'Everything runs on your own Claude plan. There is no API key and no extra bill from this village.', five: 'This session (5 hours)', week: 'This week', share: 'of the team', tokens: 'Tokens', tokensHint: 'A token is a small piece of text the AI reads or writes.', tools: 'Tool uses', byBuilding: 'By building', byPerson: 'By person', former: 'left',
  newsTitle: 'News', newsEmpty: 'No news yet. Start a project and it shows up here.', stepWord: { start: 'Started', check: 'Ready to check', done: 'Checked and done' },
  installTitle: 'Install in your project', installHint: 'Three small steps. It uses your own Claude plan, so there is no API key.', copy: 'Copy', copied: 'Copied', others: 'Other apps',
  // how things are
  state: { demo: 'Practice', live: 'Working', ask: 'Needs you', ready: 'Ready', resting: 'Resting', plan: 'Plan limit', closed: 'Closed' }, noPlan: 'No project yet',
  tell: {
    opening: 'Go back to Claude Code. The village connects by itself in a moment.', closed: 'Claude Code is closed. Open it in your project and type /company to bring the village back.',
    plan: (t) => `Your Claude plan reached its limit, so the team is resting.${t ? ` It opens again at ${t}.` : ''} After that, write "continue" in Claude Code.`,
    error: 'Claude Code stopped with a problem. Write "continue" in its window.', resting: 'Claude Code is resting. Write "continue" in its window, and the team goes on.',
  },
  failed: 'That did not work. Please try again.',
  act: { start: () => 'Getting started', write: (f) => `Writing ${f}`, read: (f) => `Reading ${f}`, run: (f) => (f ? `Running: ${f}` : 'Running a command'), search: (f) => `Looking for ${f}`, web: () => 'Looking on the web', tool: () => 'Using a tool', lead: (f) => `Giving out work: ${f}`, finished: () => 'Finished', ask: () => 'Waiting for your answer' },
  news: { joined: () => 'Joined the team', started: () => 'The project started', sent: (t) => `Got a job: ${t}`, file: (t) => `Made ${t}`, say: (t) => t, asked: (t) => `Asked you: ${t}`, 'finished-job': (t) => t, finished: () => 'Everything is finished', learned: (t) => `The team will remember: ${t}` },
  // ask me first
  asks: { question: 'has a question', permission: 'asks before going on', limit: 'has a message about your limit' },
  risk: { delete: 'May I delete something?', install: 'May I install something?', online: 'May I send something online?', outside: 'May I change something outside this project?', claude: 'May I do this?', limit: 'Your limit is reached', any: 'May I go on?' },
  yes: 'Yes, go on', no: 'No', ownAnswer: 'Or write your own answer', limitAsk: (n) => `The team reached your limit (${n}). Stop here?`, more: (n) => `Go on, ${n} more`, stop: 'Stop here',
  rulesTitle: 'Ask me first', rulesHint: 'The team stops and asks you before it does these things.', rulesNote: 'You can change this at any time. It counts from the next thing the team does.',
  askFor: { delete: ['Delete files', 'So nothing disappears by surprise'], install: ['Install things', 'Extra tools and packages'], online: ['Send things online', 'Upload, publish or push code'], outside: ['Leave this project', 'Change files in other folders'] },
  // limit
  limitTitle: 'Spending limit', limitTokens: 'Stop after', limitFive: 'Stop when my 5 hours reach', noLimit: 'No limit', limitHint: 'When the team gets there, it stops and asks you.', resets: (t) => `Fresh again: ${t}`, noPlanBar: 'Your plan bar is not connected yet. In Claude Code, say "show my plan usage in the village".',
  // result
  resultTitle: 'Result', resultDone: 'Made by your team. Look at it, then ask for changes.', resultNone: 'Your finished project shows up here.', openBig: 'Open in a new tab', filesTitle: 'Files the team made', askChange: 'Ask for a change', nextProject: 'New project',
  // away
  awayTitle: 'While you were away', awayHint: (m) => (m < 90 ? `You were gone for ${m} minutes.` : `You were gone for ${Math.round(m / 60)} hours.`), awayDone: 'steps done', awayFiles: 'files changed', awayAsk: (n) => (n === 1 ? 'One question is waiting for you.' : `${n} questions are waiting for you.`), awayQuiet: 'It was quiet. Nothing big happened.', okay: 'Okay',
  // teams and memory
  readyTitle: 'Or start with a ready made team', readyHint: 'Pick one to skip the other questions.', seePlan: 'See the plan', saveTeam: 'Save this team', teamSaved: (n) => `Team "${n}" is saved. You find it under New project.`,
  memoryTitle: 'Team memory', memoryHint: 'What the team remembers about you and this project. They read it before every job.', memoryEmpty: 'Nothing yet. The team adds notes here when you correct them.', note: 'Note', newNote: 'New note', noteEx: 'Always use simple words', add: 'Add', memoryWhere: 'Saved in your project as .company/memory.md. Never write passwords here.',
  sent: { sent: 'Sent. They read it after their next step', read: 'Read' },
  inst: ['Paste this in your terminal, once', 'Open Claude Code in your project folder', 'Type this, and the village opens'], instHelp: 'You need Claude Code, signed in with your own plan. Nothing else to buy and no key to copy.', guide: 'Read the full guide', othersHint: 'Cursor, Windsurf, Codex and Antigravity get the older text version for now. The living village works with Claude Code.',
  view: { left: 'Turn left', right: 'Turn right', in: 'Closer', out: 'Further', rest: 'Back to the start', hint: 'Drag to look around. Scroll or pinch to come closer.' },
  walk: { you: 'You', youHint: 'Choose how you look in the village.', how: 'How to get around', out: 'Go outside', board: 'Notice board', readBoard: 'Read the plan', plot: 'Open a building here', start: 'Start a project', talk: (n) => `Talk to ${n}`, go: (n) => `Go into ${n}`, busy: (n) => `${n} working`, needs: (n) => (n === 1 ? '1 needs you' : `${n} need you`),
    keys: [['W A S D', 'or the arrow keys: walk'], ['Shift', 'hold it to run'], ['E', 'talk, or open a door'], ['+ -', 'or the mouse wheel: closer and further']], hint: 'Walk with W A S D or the arrow keys, or click where you want to go. Drag to look around.', touch: 'On a phone: use the round stick to walk, or tap where you want to go. Drag to look around.' },
};
const ar = {
  dir: 'rtl', locale: 'ar-u-nu-latn', other: 'English', opening: 'نفتح القرية…',
  noScene: 'هذا الجهاز لا يعرض المشهد المتحرك، لذلك ترى الصورة الثابتة. كل شيء آخر يعمل.',
  demo: 'تجربة', demoHint: 'بيانات للتجربة. لا يعمل ذكاء اصطناعي حقيقي الآن وهذه الأرقام ليست حقيقية.', live: 'مباشر',
  done: (a, b) => `اكتمل ${a} من ${b} خطوات`, light: 'الإضاءة', day: 'نهار', golden: 'غروب', night: 'ليل', sound: 'الصوت', on: 'يعمل', off: 'متوقف', close: 'إغلاق', back: 'رجوع', next: 'التالي', cancel: 'إلغاء',
  dock: { village: 'القرية', project: 'مشروع جديد', plan: 'الخطة', result: 'النتيجة', team: 'الفريق', build: 'المباني', memory: 'الذاكرة', rules: 'اسألني', cost: 'الاستهلاك', news: 'الأخبار', connect: 'التثبيت' },
  square: 'القرية', run: 'شغّل', pause: 'أوقف', finished: 'اكتملت كل الخطوات. أحسنتم!',
  ask: 'السؤال', of: 'من', choose: 'اختر الباقي عني', needIdea: 'اكتب بضع كلمات عن فكرتك أولاً.',
  q: {
    goal: ['ماذا تريد أن تبني؟', 'اكتبها بكلماتك، والفريق يحوّلها إلى خطة.'],
    projectType: ['ما نوع المشروع؟', 'هذا يحدد المباني التي ستفتح.'],
    deliverables: ['ماذا تريد أن تستلم في النهاية؟', 'اختر ما تشاء.'],
    scope: ['إلى أي درجة يكون مكتملاً؟', 'يمكنك التوسع لاحقاً دائماً.'],
    budget: ['كم يستخدم الفريق من اشتراكك في Claude؟', 'الذكاء الأقوى يعمل أفضل ويستهلك اشتراكك أسرع.'],
    leadership: ['من يقود الفريق؟', 'القادة يخططون ويراجعون، والبقية ينفذون.'],
  },
  placeholder: 'موقع لمقهاي فيه قائمة وصفحة حجز',
  ideas: ['موقع لمقهاي', 'لعبة قفز لطيفة مع إعلان', 'تطبيق مهام لعائلتي'],
  o: {
    software: ['موقع أو تطبيق', 'شيء يستخدمه الناس'], game: ['لعبة', 'شيء يلعبه الناس'], video: ['فيديو', 'شيء يشاهده الناس'], design: ['تصميم وهوية', 'شعار وألوان وشاشات'], full_launch: ['كل شيء معاً', 'الفرق الأربعة في إطلاق واحد'],
    mvp: ['نسخة أولى سريعة', 'الأجزاء الأهم فقط'], production: ['جاهز لمستخدمين حقيقيين', 'كل الأجزاء الرئيسية مع فحص كامل'], flagship: ['أفضل ما يمكن', 'أكبر فريق وأعلى إتقان'],
    lean: ['استهلاك قليل', 'أغلبه ذكاء سريع'], balanced: ['متوازن', 'قادة أقوياء ومنفذون سريعون'], full: ['القوة الكاملة', 'أقوى ذكاء لأغلب الفريق'],
    shared_hq: ['إيلينا ومايا تقودان الجميع', 'الأفضل لأغلب المشاريع'], dept_leads: ['قائد في كل مبنى', 'للمشاريع الكبيرة'], minimal: ['شبه بلا قادة', 'أسرع مع مراجعة أقل'],
    web_app: ['تطبيق يعمل', ''], backend_api: ['الحسابات والبيانات', ''], ui_design_system: ['مجموعة تصميم', ''], playable_game: ['لعبة قابلة للعب', ''], '3d_art_levels': ['رسوم ومراحل ثلاثية الأبعاد', ''], promo_video: ['فيديو ترويجي', ''], audio_post: ['موسيقى وصوت', ''], security_audit: ['فحص الأمان', ''],
  },
  review: 'خطتك', reviewHint: 'غيّر ما تشاء. لا يبدأ شيء قبل أن تضغط ابدأ.', projectName: 'اسم المشروع', people: 'الأشخاص', steps: 'الخطوات', step: 'خطوة', peopleN: (n) => (n === 1 ? 'شخص واحد' : n === 2 ? 'شخصان' : n <= 10 ? `${n} أشخاص` : `${n} شخصاً`), estimate: (s) => `يستخدم ${{ s: 'القليل', m: 'قدراً متوسطاً', l: 'الكثير' }[s]} من اشتراكك. بلا مفتاح API.`,
  start: 'ابدأ المشروع', started: 'بدأ الفريق العمل!', addStep: 'أضف خطوة', newStep: 'خطوة جديدة', remove: 'حذف', always: 'مفتوح دائماً', tooMany: 'القرية تتسع لـ 20 شخصاً. ألغِ اختيار بعضهم.',
  planTitle: 'لوحة الخطة', col: { backlog: 'لم تبدأ', in_progress: 'قيد العمل', qa: 'قيد الفحص', done: 'اكتملت' }, doneWhen: 'تكتمل عندما', empty: 'لا شيء هنا بعد',
  teamTitle: 'فريقك', teamHint: (n, m) => `${n} من ${m} مكاناً مستخدم`, letGoMany: (n) => `الاستغناء عن ${n}`, select: 'اختيار',
  status: { working: 'يعمل', war_room: 'في اجتماع', waiting: 'في استراحة', idle: 'متفرغ', blocked: 'يحتاجك', done: 'انتهى' },
  hireTitle: 'وظّف شخصاً', hireHint: 'أعطه عملاً ومكاناً.', name: 'الاسم', role: 'الوظيفة', where: 'المبنى', power: 'قوة الذكاء', brief: 'ماذا يفعل أولاً؟', briefEx: 'كتابة صفحة القائمة', looks: 'اختر شكله', hireNow: 'توظيف', hired: (n) => `انضم ${n} إلى الفريق`, needName: 'اكتب الاسم أولاً.',
  tier: { quick: 'سريع', balanced: 'متوازن', strong: 'الأقوى' }, tierHint: 'السريع يستهلك الأقل، والأقوى للأعمال الصعبة.',
  villager: 'من أهل القرية', villagerHint: 'متاح للانضمام إلى فريقك', hireThem: 'وظّف هذا الشخص',
  tabs: { chat: 'محادثة', work: 'العمل', usage: 'الاستهلاك' }, screen: 'على الشاشة الآن', write: (n) => `اكتب إلى ${n}`, send: 'إرسال', quick: ['ماذا تفعل الآن؟', 'هل تحتاج مساعدة؟', 'أرني شاشتك'],
  actions: { war_room: 'دعوة إلى اجتماع', desk: 'العودة للعمل', lounge: 'استراحة' }, moveTo: 'نقل إلى مبنى آخر', talkTo: 'تحدث مع زميل', go: 'اذهب', letGo: 'الاستغناء عنه', sure: 'متأكد؟ اضغط مرة أخرى', left: (n) => `غادر ${n} الفريق`, history: 'ما تم إنجازه',
  reply: { doing: (a) => `الآن: ${a}`, fine: 'كل شيء بخير، لا يوجد ما يوقفني.', stuck: 'نعم، أنتظر جوابك. انظر إلى البطاقة.', hello: (n, b) => `مرحباً، اسمي ${n} وأعمل في ${b}. اسألني عن عملي.` },
  buildTitle: 'المباني', openNow: 'مفتوحة الآن', canOpen: 'يمكنك فتحها', enter: 'ادخل', closeB: 'إغلاق', openB: 'افتح', noPlot: 'كل الأماكن الستة مستخدمة. أغلق مبنى أولاً.', opened: (n) => `فُتح ${n}`, closed: (n) => `أُغلق ${n}`,
  costTitle: 'استهلاك الاشتراك', noKey: 'كل شيء يعمل باشتراكك في Claude. لا يوجد مفتاح API ولا فاتورة إضافية من هذه القرية.', five: 'هذه الجلسة (5 ساعات)', week: 'هذا الأسبوع', share: 'من الفريق', tokens: 'الرموز', tokensHint: 'الرمز جزء صغير من النص يقرؤه الذكاء أو يكتبه.', tools: 'استخدام الأدوات', byBuilding: 'حسب المبنى', byPerson: 'حسب الشخص', former: 'غادر',
  newsTitle: 'الأخبار', newsEmpty: 'لا أخبار بعد. ابدأ مشروعاً وستظهر هنا.', stepWord: { start: 'بدأ العمل على', check: 'جاهز للفحص', done: 'تم الفحص والاكتمال' },
  installTitle: 'ثبّته في مشروعك', installHint: 'ثلاث خطوات صغيرة. يستخدم اشتراكك في Claude، بلا مفتاح API.', copy: 'نسخ', copied: 'تم النسخ', others: 'تطبيقات أخرى',
  state: { demo: 'للتجربة', live: 'يعمل', ask: 'يحتاجك', ready: 'جاهز', resting: 'مستريح', plan: 'حد الاشتراك', closed: 'مغلق' }, noPlan: 'لا يوجد مشروع بعد',
  tell: {
    opening: 'عد إلى Claude Code، وستتصل القرية وحدها بعد لحظة.', closed: 'برنامج Claude Code مغلق. افتحه في مشروعك واكتب ‎/company لتعود القرية.',
    plan: (t) => `وصل اشتراكك في Claude إلى حده، لذلك يستريح الفريق.${t ? ` يعود الساعة ${t}.` : ''} بعدها اكتب continue في Claude Code.`,
    error: 'توقف Claude Code بسبب مشكلة. اكتب continue في نافذته.', resting: 'برنامج Claude Code مستريح. اكتب continue في نافذته ليكمل الفريق.',
  },
  failed: 'لم ينجح ذلك. حاول مرة أخرى.',
  act: { start: () => 'يستعد للعمل', write: (f) => `يكتب ${f}`, read: (f) => `يقرأ ${f}`, run: (f) => (f ? `يشغّل: ${f}` : 'يشغّل أمراً'), search: (f) => `يبحث عن ${f}`, web: () => 'يبحث في الإنترنت', tool: () => 'يستخدم أداة', lead: (f) => `يوزع العمل: ${f}`, finished: () => 'انتهى', ask: () => 'ينتظر جوابك' },
  news: { joined: () => 'انضم إلى الفريق', started: () => 'بدأ المشروع', sent: (t) => `استلم عملاً: ${t}`, file: (t) => `أنشأ ${t}`, say: (t) => t, asked: (t) => `سألك: ${t}`, 'finished-job': (t) => t, finished: () => 'اكتمل كل شيء', learned: (t) => `سيتذكر الفريق: ${t}` },
  asks: { question: 'لديه سؤال', permission: 'يسألك قبل أن يكمل', limit: 'رسالة عن الحد الذي وضعته' },
  risk: { delete: 'هل أحذف شيئاً؟', install: 'هل أثبّت شيئاً؟', online: 'هل أرسل شيئاً إلى الإنترنت؟', outside: 'هل أغيّر شيئاً خارج هذا المشروع؟', claude: 'هل أفعل هذا؟', limit: 'وصلت إلى الحد', any: 'هل أكمل؟' },
  yes: 'نعم، أكمل', no: 'لا', ownAnswer: 'أو اكتب جوابك', limitAsk: (n) => `وصل الفريق إلى الحد الذي وضعته (${n}). هل نتوقف هنا؟`, more: (n) => `أكمل، ${n} إضافية`, stop: 'توقف هنا',
  rulesTitle: 'اسألني أولاً', rulesHint: 'يتوقف الفريق ويسألك قبل أن يفعل هذه الأشياء.', rulesNote: 'يمكنك تغيير هذا في أي وقت، ويسري من الخطوة التالية.',
  askFor: { delete: ['حذف الملفات', 'حتى لا يختفي شيء فجأة'], install: ['تثبيت أشياء', 'أدوات وحزم إضافية'], online: ['الإرسال إلى الإنترنت', 'رفع أو نشر أو إرسال الكود'], outside: ['الخروج من هذا المشروع', 'تغيير ملفات في مجلدات أخرى'] },
  limitTitle: 'حد الاستهلاك', limitTokens: 'توقف بعد', limitFive: 'توقف عندما تصل ساعاتي الخمس إلى', noLimit: 'بلا حد', limitHint: 'عندما يصل الفريق إلى الحد يتوقف ويسألك.', resets: (t) => `يتجدد: ${t}`, noPlanBar: 'شريط اشتراكك غير متصل بعد. قل في Claude Code: أظهر استهلاك اشتراكي في القرية.',
  resultTitle: 'النتيجة', resultDone: 'من صنع فريقك. شاهدها ثم اطلب ما تريد تغييره.', resultNone: 'يظهر مشروعك المكتمل هنا.', openBig: 'افتح في صفحة جديدة', filesTitle: 'ملفات أنشأها الفريق', askChange: 'اطلب تغييراً', nextProject: 'مشروع جديد',
  awayTitle: 'أثناء غيابك', awayHint: (m) => (m < 90 ? `غبت ${m} دقيقة.` : `غبت ${Math.round(m / 60)} ساعة.`), awayDone: 'خطوات اكتملت', awayFiles: 'ملفات تغيرت', awayAsk: (n) => (n === 1 ? 'سؤال واحد ينتظرك.' : `${n} أسئلة تنتظرك.`), awayQuiet: 'كان الوقت هادئاً. لم يحدث شيء كبير.', okay: 'حسناً',
  readyTitle: 'أو ابدأ بفريق جاهز', readyHint: 'اختر فريقاً لتتخطى بقية الأسئلة.', seePlan: 'شاهد الخطة', saveTeam: 'احفظ هذا الفريق', teamSaved: (n) => `حُفظ فريق "${n}". تجده في مشروع جديد.`,
  memoryTitle: 'ذاكرة الفريق', memoryHint: 'ما يتذكره الفريق عنك وعن هذا المشروع. يقرؤونه قبل كل عمل.', memoryEmpty: 'لا شيء بعد. يضيف الفريق ملاحظات هنا عندما تصحح لهم.', note: 'ملاحظة', newNote: 'ملاحظة جديدة', noteEx: 'استخدموا كلمات بسيطة دائماً', add: 'أضف', memoryWhere: 'محفوظة في مشروعك باسم ‎.company/memory.md. لا تكتب كلمات مرور هنا.',
  sent: { sent: 'أُرسلت، ويقرؤها بعد خطوته التالية', read: 'قُرئت' },
  inst: ['الصق هذا في الطرفية مرة واحدة', 'افتح Claude Code في مجلد مشروعك', 'اكتب هذا لتفتح القرية'], instHelp: 'تحتاج إلى Claude Code مسجلاً باشتراكك. لا شيء آخر تشتريه ولا مفتاح تنسخه.', guide: 'اقرأ الدليل الكامل', othersHint: 'تحصل Cursor وWindsurf وCodex وAntigravity على النسخة النصية القديمة حالياً. القرية الحية تعمل مع Claude Code.',
  view: { left: 'لف يساراً', right: 'لف يميناً', in: 'اقترب', out: 'ابتعد', rest: 'العودة للبداية', hint: 'اسحب لتنظر حولك، وقرّب بالعجلة أو بإصبعين.' },
  walk: { you: 'أنت', youHint: 'اختر شكلك في القرية.', how: 'كيف تتحرك', out: 'اخرج إلى القرية', board: 'لوحة الإعلانات', readBoard: 'اقرأ الخطة', plot: 'افتح مبنى هنا', start: 'ابدأ مشروعاً', talk: (n) => `تحدث مع ${n}`, go: (n) => `ادخل ${n}`, busy: (n) => (n === 1 ? 'شخص يعمل' : n === 2 ? 'شخصان يعملان' : `${n} يعملون`), needs: (n) => (n === 1 ? 'شخص يحتاجك' : n === 2 ? 'شخصان يحتاجانك' : `${n} يحتاجونك`),
    keys: [['W A S D', 'أو الأسهم: للمشي'], ['Shift', 'اضغطه مطولاً لتركض'], ['E', 'لتتحدث أو تفتح باباً'], ['+ -', 'أو عجلة الفأرة: للاقتراب والابتعاد']], hint: 'امشِ بمفاتيح W A S D أو الأسهم، أو انقر حيث تريد الذهاب. اسحب لتنظر حولك.', touch: 'على الهاتف: امشِ بالعصا الدائرية أو المس المكان الذي تريده، واسحب لتنظر حولك.' },
};
export const WORDS = { en, ar };

// Buildings by template: [English name, English purpose, Arabic name, Arabic purpose]
export const BUILDINGS = {
  product_hq: ['Main office', 'Plans the project and builds the software', 'المكتب الرئيسي', 'يخطط للمشروع ويبني البرنامج'],
  ui_ux_agency: ['Design bakery', 'Bakes the look: colours, screens and brand', 'مخبز التصميم', 'يصنع الشكل: الألوان والشاشات والهوية'],
  game_dev_studio: ['Game greenhouse', 'Grows games: rules, code and art', 'بيت الألعاب الزجاجي', 'ينمّي الألعاب: القواعد والبرمجة والرسم'],
  video_dev_studio: ['Video station', 'Scripts, films, cuts and adds sound', 'محطة الفيديو', 'كتابة ومونتاج وصوت'],
  security_firm: ['Safety observatory', 'Looks for weak spots and risks', 'مرصد الأمان', 'يبحث عن نقاط الضعف والمخاطر'],
  marketing_studio: ['Marketing cottage', 'Tells the world about your project', 'كوخ التسويق', 'يعرّف العالم بمشروعك'],
  ai_research_lab: ['Research greenhouse', 'Tests ideas and compares AI answers', 'مختبر الأبحاث', 'يختبر الأفكار ويقارن إجابات الذكاء'],
  devops_ops: ['Launch station', 'Puts your project online and keeps it running', 'محطة الإطلاق', 'ينشر مشروعك ويبقيه يعمل'],
  custom: ['Your own cottage', 'Any team you like', 'كوخك الخاص', 'أي فريق تريده'],
};
// Jobs: [English, plain meaning, Arabic, plain meaning]
export const JOBS = {
  pm: ['Product Manager', 'Keeps everyone on the same plan', 'مدير المنتج', 'يبقي الجميع على خطة واحدة'],
  po: ['Product Owner', 'Decides what matters most', 'مالك المنتج', 'يقرر ما هو الأهم'],
  architect: ['Tech Lead', 'Decides how it is built', 'القائد التقني', 'يقرر طريقة البناء'],
  'frontend-dev': ['Frontend Developer', 'Builds what people see and tap', 'مطوّر الواجهات', 'يبني ما يراه الناس ويضغطونه'],
  'backend-dev': ['Backend Developer', 'Builds the part behind the screen', 'مطوّر الخلفية', 'يبني ما وراء الشاشة'],
  'qa-verifier': ['Quality Checker', 'Tests everything before it is done', 'فاحص الجودة', 'يختبر كل شيء قبل اكتماله'],
  designer: ['Design Lead', 'Designs the screens', 'قائد التصميم', 'يصمم الشاشات'],
  'agency-creative': ['Brand Designer', 'Picks the colours and style', 'مصمم الهوية', 'يختار الألوان والأسلوب'],
  specialist: ['Specialist', 'Helps with one special skill', 'مختص', 'يساعد بمهارة خاصة'],
  worker: ['Helper', 'Does small tasks anywhere', 'مساعد', 'ينجز المهام الصغيرة'],
  'overflow-dev': ['Extra Developer', 'Joins when there is a lot to build', 'مطوّر إضافي', 'ينضم عندما يكثر العمل'],
  'game-designer': ['Game Designer', 'Makes the rules fun', 'مصمم ألعاب', 'يجعل القواعد ممتعة'],
  'gameplay-dev': ['Game Programmer', 'Makes the game move', 'مبرمج ألعاب', 'يجعل اللعبة تتحرك'],
  'game-artist': ['Game Artist', 'Makes the characters and places', 'فنان ألعاب', 'يرسم الشخصيات والأماكن'],
  'video-director': ['Video Director', 'Writes and directs the video', 'مخرج الفيديو', 'يكتب الفيديو ويخرجه'],
  'vfx-editor': ['Video Editor', 'Cuts the video and adds effects', 'محرر الفيديو', 'يقص الفيديو ويضيف المؤثرات'],
  'sound-producer': ['Sound Producer', 'Makes music and sound', 'منتج الصوت', 'يصنع الموسيقى والصوت'],
};
export const TITLES = { chihiro: ['Motion Designer', 'Makes the screens move', 'مصمم الحركة', 'يحرّك الشاشات'] };
export const NAMES = { Elena: 'إيلينا', Maya: 'مايا', Marcus: 'ماركوس', Leo: 'ليو', Devon: 'ديفون', Nora: 'نورا', Sora: 'سورا', Kiki: 'كيكي', Chihiro: 'شيهيرو', Haku: 'هاكو', Pazu: 'بازو', Mei: 'مي', Howl: 'هاول', Sophie: 'صوفي', Fio: 'فيو', Ashitaka: 'أشيتاكا', San: 'سان', Marco: 'ماركو', Lin: 'لين', Nausicaa: 'ناوسيكا', Curtis: 'كورتيس', Sheeta: 'شيتا', Yubaba: 'يوبابا', Arrietty: 'أرييتي' };
// The built in steps, by the start of their English title: [plain English, Arabic, done when (English), done when (Arabic)]
export const STEPS = [
  ['Agree on the coffee', 'Agree on the coffee shop plan', 'اتفق على خطة المقهى', ['The first version is clear', 'Everyone knows their job'], ['النسخة الأولى واضحة', 'الجميع يعرف عمله']],
  ['Choose colours', 'Choose colours, letters and logo', 'اختر الألوان والخطوط والشعار', ['Main screens are approved'], ['الشاشات الرئيسية معتمدة']],
  ['Build the menu', 'Build the menu and booking pages', 'ابنِ صفحتي القائمة والحجز', ['You can book a table', 'It works on a phone'], ['يمكنك حجز طاولة', 'تعمل على الهاتف']],
  ['Make a small', 'Make a small coffee game', 'اصنع لعبة قهوة صغيرة', ['You can win and lose'], ['يمكنك الفوز والخسارة']],
  ['Film a 30', 'Film a 30 second opening video', 'اصنع فيديو افتتاح مدته 30 ثانية', ['The final video is saved'], ['الفيديو النهائي محفوظ']],
  ['Check everything', 'Check everything before opening day', 'افحص كل شيء قبل يوم الافتتاح', ['All tests pass'], ['كل الاختبارات ناجحة']],
  ['Scope PRD', 'Write down what we build and what we skip', 'اكتب ما سنبنيه وما سنتركه', ['The first version is clear', 'Every building knows its job'], ['النسخة الأولى واضحة', 'كل مبنى يعرف عمله']],
  ['Architecture', 'Decide how the parts fit together', 'قرر كيف تترابط الأجزاء', ['Nobody works on the same file', 'Shared pieces are agreed'], ['لا أحد يعمل على الملف نفسه', 'الأجزاء المشتركة متفق عليها']],
  ['Design system', 'Design the look and a clickable sample', 'صمم الشكل ونموذجاً قابلاً للنقر', ['Colours and letters are chosen', 'Main screens are approved'], ['الألوان والخطوط مختارة', 'الشاشات الرئيسية معتمدة']],
  ['Core application', 'Build the main parts', 'ابنِ الأجزاء الرئيسية', ['The main path works start to end', 'No errors while using it'], ['المسار الرئيسي يعمل من البداية للنهاية', 'لا أخطاء أثناء الاستخدام']],
  ['Playable core', 'Make the game playable', 'اجعل اللعبة قابلة للعب', ['You can win and lose', 'The first level looks finished'], ['يمكنك الفوز والخسارة', 'المرحلة الأولى تبدو مكتملة']],
  ['Script, motion', 'Make the video with sound', 'اصنع الفيديو مع الصوت', ['The scenes are approved', 'The final video is saved'], ['المشاهد معتمدة', 'الفيديو النهائي محفوظ']],
  ['Full QA', 'Check everything before you get it', 'افحص كل شيء قبل التسليم', ['All tests pass', 'It looks and works right'], ['كل الاختبارات ناجحة', 'يبدو ويعمل كما يجب']],
];

// Buildings that can open: [painting style, starter people as [name, job]]
export const HOUSES = {
  product_hq: ['loft_hq', []], ui_ux_agency: ['bakery_cafe', [['Sora', 'designer'], ['Kiki', 'agency-creative'], ['Chihiro', 'specialist']]], game_dev_studio: ['greenhouse', [['Haku', 'game-designer'], ['Pazu', 'gameplay-dev'], ['Mei', 'game-artist']]],
  video_dev_studio: ['train_station', [['Howl', 'video-director'], ['Sophie', 'vfx-editor'], ['Fio', 'sound-producer']]], security_firm: ['observatory', [['Ashitaka', 'qa-verifier'], ['San', 'specialist']]], marketing_studio: ['studio_cottage', [['Lin', 'pm'], ['Nausicaa', 'agency-creative']]],
  ai_research_lab: ['greenhouse', [['Yubaba', 'architect'], ['Sheeta', 'specialist']]], devops_ops: ['train_station', [['Marco', 'backend-dev'], ['Curtis', 'worker']]], custom: ['studio_cottage', [['Arrietty', 'agency-creative']]],
};
// Ready made teams: the questions are already answered, only the idea is missing
const crew = (...ids) => ids.map((id) => ({ id }));
export const READY = [
  { id: 'small-site', name: ['Small website', 'موقع صغير'], answers: { projectType: 'software', deliverables: ['web_app', 'ui_design_system'], scope: 'mvp' }, people: crew('pm', 'frontend-dev', 'qa-verifier', 'designer') },
  { id: 'app', name: ['App with accounts', 'تطبيق بحسابات'], answers: { projectType: 'software', deliverables: ['web_app', 'backend_api', 'ui_design_system'], scope: 'production' }, people: crew('pm', 'architect', 'frontend-dev', 'backend-dev', 'qa-verifier', 'designer') },
  { id: 'game', name: ['Small game', 'لعبة صغيرة'], answers: { projectType: 'game', deliverables: ['playable_game', '3d_art_levels', 'audio_post'], scope: 'production' }, people: crew('pm', 'qa-verifier', 'game-designer', 'gameplay-dev', 'game-artist', 'sound-producer') },
  { id: 'video', name: ['Short video', 'فيديو قصير'], answers: { projectType: 'video', deliverables: ['promo_video', 'audio_post'], scope: 'mvp' }, people: crew('pm', 'video-director', 'vfx-editor', 'sound-producer') },
];
