// Every word on the screen, in English and Arabic. Data that comes from the company (roles,
// buildings, stories) is looked up here by id and falls back to its own English text.
const en = {
  dir: 'ltr', locale: 'en', other: 'العربية', opening: 'Opening the village…',
  noScene: 'This device cannot show the moving scene, so you see the still picture. Everything else works.',
  demo: 'Demo', demoHint: 'Practice data. No real AI is running and these numbers are not real.', live: 'Live',
  done: (a, b) => `${a} of ${b} steps done`, light: 'Light', day: 'Day', golden: 'Sunset', night: 'Night', sound: 'Sound', on: 'On', off: 'Off', close: 'Close', back: 'Back', next: 'Next', cancel: 'Cancel',
  dock: { village: 'Village', project: 'New project', plan: 'Plan', team: 'Team', hire: 'Hire', build: 'Buildings', cost: 'Usage', news: 'News', connect: 'Install' },
  square: 'Village square', run: 'Play demo', pause: 'Pause demo', finished: 'All steps are done. Well played, team!',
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
  status: { working: 'Working', war_room: 'In a meeting', waiting: 'On a break', idle: 'Free', blocked: 'Needs help', done: 'Finished' },
  hireTitle: 'Hire someone', hireHint: 'Give them a job and a place to work.', name: 'Name', role: 'Job', where: 'Building', power: 'AI strength', brief: 'What should they do first?', briefEx: 'Write the menu page', looks: 'Choose how they look', hireNow: 'Hire', hired: (n) => `${n} joined the team`, needName: 'Give them a name first.',
  tier: { quick: 'Quick', balanced: 'Balanced', strong: 'Strongest' }, tierHint: 'Quick uses the least of your plan. Strongest is best for hard work.',
  villager: 'Villager', villagerHint: 'Free to join your team', hireThem: 'Hire this villager',
  // worker
  tabs: { chat: 'Chat', work: 'Work', usage: 'Usage' }, screen: 'On their screen now', write: (n) => `Write to ${n}`, send: 'Send', asTask: 'Save as a task for later', queued: 'Saved as a task', quick: ['What are you doing?', 'Are you stuck?', 'Show me your screen'],
  actions: { war_room: 'Call to a meeting', desk: 'Back to work', lounge: 'Take a break' }, moveTo: 'Move to another building', talkTo: 'Talk to a teammate', go: 'Go', letGo: 'Let them go', sure: 'Are you sure? Press again', left: (n) => `${n} left the team`, history: 'What they did',
  reply: { doing: (a) => `Right now: ${a}`, fine: 'All good here, nothing is blocking me.', cost: (t, c) => `So far I used ${t} tokens. That is ${c}% of what the team used.` , hello: (n, b) => `Hi, I'm ${n}. I work in ${b}. Ask me anything about my work.` },
  // buildings
  buildTitle: 'Buildings', openNow: 'Open now', canOpen: 'You can open', enter: 'Go inside', closeB: 'Close', openB: 'Open', noPlot: 'All 6 plots are used. Close a building first.', opened: (n) => `${n} is open`, closed: (n) => `${n} closed`,
  // costs
  costTitle: 'Plan usage', noKey: 'Everything runs on your own Claude plan. There is no API key and no extra bill from this village.', five: 'This session (5 hours)', week: 'This week', share: 'of the team', tokens: 'Tokens', tokensHint: 'A token is a small piece of text the AI reads or writes.', tools: 'Tool uses', byBuilding: 'By building', byPerson: 'By person', former: 'left',
  newsTitle: 'News', newsEmpty: 'Press Play demo to see the team at work.', stepWord: { in_progress: 'Started', qa: 'Ready to check', done: 'Checked and done' }, ago: 'ago',
  installTitle: 'Install in your project', installHint: 'It uses your Claude plan, so there is no API key. You need Claude Code and Node.js on your computer. Paste this in your terminal, then type /company inside your project.', copy: 'Copy', copied: 'Copied', others: 'Other apps', soon: 'An easier install with one command comes with the final version.',
  view: { left: 'Turn left', right: 'Turn right', in: 'Closer', out: 'Further', rest: 'Back to the start', hint: 'Drag to look around. Scroll or pinch to come closer.' },
};
const ar = {
  dir: 'rtl', locale: 'ar-u-nu-latn', other: 'English', opening: 'نفتح القرية…',
  noScene: 'هذا الجهاز لا يعرض المشهد المتحرك، لذلك ترى الصورة الثابتة. كل شيء آخر يعمل.',
  demo: 'تجربة', demoHint: 'بيانات للتجربة. لا يعمل ذكاء اصطناعي حقيقي الآن وهذه الأرقام ليست حقيقية.', live: 'مباشر',
  done: (a, b) => `اكتمل ${a} من ${b} خطوات`, light: 'الإضاءة', day: 'نهار', golden: 'غروب', night: 'ليل', sound: 'الصوت', on: 'يعمل', off: 'متوقف', close: 'إغلاق', back: 'رجوع', next: 'التالي', cancel: 'إلغاء',
  dock: { village: 'القرية', project: 'مشروع جديد', plan: 'الخطة', team: 'الفريق', hire: 'توظيف', build: 'المباني', cost: 'الاستهلاك', news: 'الأخبار', connect: 'التثبيت' },
  square: 'ساحة القرية', run: 'شغّل التجربة', pause: 'أوقف التجربة', finished: 'اكتملت كل الخطوات. أحسنتم!',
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
  status: { working: 'يعمل', war_room: 'في اجتماع', waiting: 'في استراحة', idle: 'متفرغ', blocked: 'يحتاج مساعدة', done: 'انتهى' },
  hireTitle: 'وظّف شخصاً', hireHint: 'أعطه عملاً ومكاناً.', name: 'الاسم', role: 'الوظيفة', where: 'المبنى', power: 'قوة الذكاء', brief: 'ماذا يفعل أولاً؟', briefEx: 'كتابة صفحة القائمة', looks: 'اختر شكله', hireNow: 'توظيف', hired: (n) => `انضم ${n} إلى الفريق`, needName: 'اكتب الاسم أولاً.',
  tier: { quick: 'سريع', balanced: 'متوازن', strong: 'الأقوى' }, tierHint: 'السريع يستهلك الأقل، والأقوى للأعمال الصعبة.',
  villager: 'من أهل القرية', villagerHint: 'متاح للانضمام إلى فريقك', hireThem: 'وظّف هذا الشخص',
  tabs: { chat: 'محادثة', work: 'العمل', usage: 'الاستهلاك' }, screen: 'على الشاشة الآن', write: (n) => `اكتب إلى ${n}`, send: 'إرسال', asTask: 'احفظها كمهمة لاحقة', queued: 'حُفظت كمهمة', quick: ['ماذا تفعل الآن؟', 'هل تحتاج مساعدة؟', 'أرني شاشتك'],
  actions: { war_room: 'دعوة إلى اجتماع', desk: 'العودة للعمل', lounge: 'استراحة' }, moveTo: 'نقل إلى مبنى آخر', talkTo: 'تحدث مع زميل', go: 'اذهب', letGo: 'الاستغناء عنه', sure: 'متأكد؟ اضغط مرة أخرى', left: (n) => `غادر ${n} الفريق`, history: 'ما تم إنجازه',
  reply: { doing: (a) => `الآن: ${a}`, fine: 'كل شيء بخير، لا يوجد ما يوقفني.', cost: (t, c) => `استخدمت حتى الآن ${t} رمزاً، أي ${c}% من استهلاك الفريق.`, hello: (n, b) => `مرحباً، اسمي ${n} وأعمل في ${b}. اسألني عن عملي.` },
  buildTitle: 'المباني', openNow: 'مفتوحة الآن', canOpen: 'يمكنك فتحها', enter: 'ادخل', closeB: 'إغلاق', openB: 'افتح', noPlot: 'كل الأماكن الستة مستخدمة. أغلق مبنى أولاً.', opened: (n) => `فُتح ${n}`, closed: (n) => `أُغلق ${n}`,
  costTitle: 'استهلاك الاشتراك', noKey: 'كل شيء يعمل باشتراكك في Claude. لا يوجد مفتاح API ولا فاتورة إضافية من هذه القرية.', five: 'هذه الجلسة (5 ساعات)', week: 'هذا الأسبوع', share: 'من الفريق', tokens: 'الرموز', tokensHint: 'الرمز جزء صغير من النص يقرؤه الذكاء أو يكتبه.', tools: 'استخدام الأدوات', byBuilding: 'حسب المبنى', byPerson: 'حسب الشخص', former: 'غادر',
  newsTitle: 'الأخبار', newsEmpty: 'اضغط شغّل التجربة لترى الفريق يعمل.', stepWord: { in_progress: 'بدأ العمل على', qa: 'جاهز للفحص', done: 'تم الفحص والاكتمال' }, ago: '',
  installTitle: 'ثبّته في مشروعك', installHint: 'يستخدم اشتراكك في Claude، بلا مفتاح API. تحتاج إلى Claude Code و Node.js على جهازك. الصق هذا في الطرفية، ثم اكتب ‎/company داخل مشروعك.', copy: 'نسخ', copied: 'تم النسخ', others: 'تطبيقات أخرى', soon: 'تثبيت أسهل بأمر واحد يأتي مع النسخة النهائية.',
  view: { left: 'لف يساراً', right: 'لف يميناً', in: 'اقترب', out: 'ابتعد', rest: 'العودة للبداية', hint: 'اسحب لتنظر حولك، وقرّب بالعجلة أو بإصبعين.' },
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
