// Every word on the screen, in both languages.
export const WORDS = {
  en: {
    dir: 'ltr', other: 'العربية', loading: 'Opening the village…', failed: 'The 3D village could not open on this device. You can still try the steps.',
    title: 'What do you want to build?', intro: 'Say it in your own words. A small AI team will plan it and build it with you.',
    placeholder: 'A website for my coffee shop, with a menu and a booking page', next: 'Next', back: 'Back',
    ideasLabel: 'Or start from one of these', ideas: ['A website for my coffee shop', 'A to-do app for my family', 'A small jumping game'],
    needIdea: 'Write a few words first, or pick an idea below.',
    question: (n, total) => `Question ${n} of ${total}`,
    questions: [
      { id: 'type', ask: 'What kind of thing is it?', options: [['web', 'A website', 'People open it in a browser'], ['app', 'An app', 'People sign in and use it often'], ['game', 'A game', 'Something to play'], ['video', 'A video', 'Something to watch']] },
      { id: 'who', ask: 'Who is it for?', options: [['me', 'Just me', ''], ['customers', 'My customers', ''], ['everyone', 'Anyone on the internet', '']] },
      { id: 'size', ask: 'How big should the first version be?', options: [['small', 'Small and quick', 'Only the most important part'], ['full', 'Complete', 'All the main parts, takes longer']] },
    ],
    planTitle: 'Here is the plan', planIntro: 'Nothing starts until you press Start.', team: 'Your team', steps: 'What they will do', openHouses: 'Buildings that open',
    start: 'Start building', change: 'Change my answers',
    working: 'Your team is working', workingHint: 'Tap a worker to see what they are doing.', done: 'Your first version is ready', doneHint: 'This is where you would open it and ask for changes.',
    again: 'Try another idea', stop: 'Stop', close: 'Close', message: (n) => `Message to ${n}`, send: 'Send', sent: 'In this preview, messages are not sent yet.',
    sample: 'Preview: this shows how it will work. No real AI is running yet.', finished: 'Finished', now: 'Now', later: 'Next', waiting: 'Waiting for their turn',
    houses: { software: 'Software', design: 'Design', game: 'Games', video: 'Video' },
    roles: { lead: 'Team lead', planner: 'Planner', front: 'Screens', back: 'Behind the scenes', test: 'Tester', design: 'Designer', play: 'Game maker', art: 'Artist', director: 'Director', editor: 'Editor', sound: 'Sound' },
    names: { Elena: 'Elena', Marcus: 'Marcus', Leo: 'Leo', Devon: 'Devon', Nora: 'Nora', Sora: 'Sora', Sam: 'Sam', Maya: 'Maya' },
    jobs: {
      lead: 'Writing down what you asked for', planner: 'Deciding how the parts fit together', front: 'Making the pages you will see', back: 'Saving the information safely', test: 'Trying everything to find mistakes',
      design: 'Choosing colours and drawing the look', play: 'Making it fun to play', art: 'Drawing the characters and places', director: 'Writing the story, scene by scene', editor: 'Putting the scenes together', sound: 'Adding music and voices',
    },
  },
  ar: {
    dir: 'rtl', other: 'English', loading: 'نفتح القرية…', failed: 'تعذّر فتح القرية ثلاثية الأبعاد على هذا الجهاز. ما زال بإمكانك تجربة الخطوات.',
    title: 'ماذا تريد أن تبني؟', intro: 'اكتب فكرتك بكلماتك. فريق صغير من الذكاء الاصطناعي سيخطط لها ويبنيها معك.',
    placeholder: 'موقع لمقهاي، فيه قائمة المشروبات وصفحة للحجز', next: 'التالي', back: 'رجوع',
    ideasLabel: 'أو ابدأ بواحدة من هذه', ideas: ['موقع لمقهاي', 'تطبيق مهام لعائلتي', 'لعبة قفز صغيرة'],
    needIdea: 'اكتب بضع كلمات أولاً، أو اختر فكرة من الأسفل.',
    question: (n, total) => `سؤال ${n} من ${total}`,
    questions: [
      { id: 'type', ask: 'ما نوع الشيء الذي تريده؟', options: [['web', 'موقع', 'يفتحه الناس في المتصفح'], ['app', 'تطبيق', 'يسجّل الناس الدخول ويستخدمونه كثيراً'], ['game', 'لعبة', 'شيء للّعب'], ['video', 'فيديو', 'شيء للمشاهدة']] },
      { id: 'who', ask: 'لمن هو؟', options: [['me', 'لي فقط', ''], ['customers', 'لزبائني', ''], ['everyone', 'لأي شخص على الإنترنت', '']] },
      { id: 'size', ask: 'كم تريد حجم النسخة الأولى؟', options: [['small', 'صغيرة وسريعة', 'أهم جزء فقط'], ['full', 'كاملة', 'كل الأجزاء الرئيسية، وتأخذ وقتاً أطول']] },
    ],
    planTitle: 'هذه هي الخطة', planIntro: 'لن يبدأ شيء قبل أن تضغط «ابدأ البناء».', team: 'فريقك', steps: 'ماذا سيفعلون', openHouses: 'المباني التي ستفتح',
    start: 'ابدأ البناء', change: 'غيّر إجاباتي',
    working: 'فريقك يعمل الآن', workingHint: 'اضغط على أي عامل لترى ماذا يفعل.', done: 'نسختك الأولى جاهزة', doneHint: 'من هنا ستفتحها وتطلب التعديلات.',
    again: 'جرّب فكرة أخرى', stop: 'إيقاف', close: 'إغلاق', message: (n) => `رسالة إلى ${n}`, send: 'إرسال', sent: 'في هذه المعاينة، الرسائل لا تُرسل بعد.',
    sample: 'معاينة: هذا يوضح كيف سيعمل. لا يوجد ذكاء اصطناعي يعمل الآن.', finished: 'انتهى', now: 'الآن', later: 'لاحقاً', waiting: 'ينتظر دوره',
    houses: { software: 'البرمجة', design: 'التصميم', game: 'الألعاب', video: 'الفيديو' },
    roles: { lead: 'قيادة الفريق', planner: 'التخطيط', front: 'الشاشات', back: 'ما خلف الشاشات', test: 'الاختبار', design: 'التصميم', play: 'صنع اللعبة', art: 'الرسم', director: 'الإخراج', editor: 'المونتاج', sound: 'الصوت' },
    names: { Elena: 'إيلينا', Marcus: 'ماركوس', Leo: 'ليو', Devon: 'ديفون', Nora: 'نورا', Sora: 'سورا', Sam: 'سام', Maya: 'مايا' },
    jobs: {
      lead: 'كتابة ما طلبته بوضوح', planner: 'ترتيب الأجزاء معاً', front: 'صنع الصفحات التي ستراها', back: 'حفظ المعلومات بأمان', test: 'تجربة كل شيء لإيجاد الأخطاء',
      design: 'اختيار الألوان ورسم الشكل', play: 'جعل اللعب ممتعاً', art: 'رسم الشخصيات والأماكن', director: 'كتابة القصة مشهداً بمشهد', editor: 'تركيب المشاهد معاً', sound: 'إضافة الموسيقى والأصوات',
    },
  },
};

const T = {
  lead: ['lead', 'Elena', 'pm'], planner: ['planner', 'Marcus', 'architect'], front: ['front', 'Leo', 'frontend-dev'], back: ['back', 'Devon', 'backend-dev'], test: ['test', 'Nora', 'qa-verifier'],
  design: ['design', 'Sora', 'designer'], play: ['play', 'Leo', 'frontend-dev'], art: ['art', 'Sora', 'designer'], director: ['director', 'Maya', 'po'], editor: ['editor', 'Sam', 'worker'], sound: ['sound', 'Devon', 'backend-dev'],
};
const team = (...ids) => ids.map((i) => ({ id: T[i][0], name: T[i][1], model: T[i][2] }));

// Which people and buildings each kind of project needs. A small first version uses fewer people.
export function planFor({ type, size }) {
  const small = size === 'small';
  const all = {
    web: { houses: ['software', 'design'], team: small ? team('lead', 'design', 'front', 'test') : team('lead', 'design', 'front', 'back', 'test') },
    app: { houses: ['software', 'design'], team: small ? team('lead', 'front', 'back', 'test') : team('lead', 'design', 'front', 'back', 'test') },
    game: { houses: ['game', 'design'], team: small ? team('lead', 'play', 'art', 'test') : team('lead', 'planner', 'play', 'art', 'test') },
    video: { houses: ['video', 'design'], team: small ? team('director', 'design', 'editor') : team('lead', 'director', 'design', 'editor', 'sound') },
  }[type];
  return small && type === 'app' ? { ...all, houses: ['software'] } : all;
}
