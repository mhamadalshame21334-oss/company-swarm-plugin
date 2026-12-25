// Everything a person reads, in English and Arabic. Change both together.
export const WORDS = {
  en: {
    dir: 'ltr', other: 'العربية', title: 'Pixels', boss: 'Coordinator', room: 'This project',
    working: 'Working', waiting: 'Needs you', resting: 'Free', quiet: 'No news', done: 'Finished', stopped: 'Stopped',
    nWorking: (n) => `${n} working`, nWaiting: (n) => (n === 1 ? '1 needs you' : `${n} need you`), nOther: (n) => `${n} not busy`,
    write: (w) => (w ? `Writing ${w}` : 'Writing'), read: (w) => (w ? `Reading ${w}` : 'Reading'), run: (w) => (w ? `Running: ${w}` : 'Running a command'), search: () => 'Searching the files', web: (w) => (w ? `On the web: ${w}` : 'On the web'), helper: (w) => (w ? `Calling a helper: ${w}` : 'Waiting for the helpers'), talk: (w) => (w ? `Using ${w}` : 'Writing a message'), think: () => 'Thinking',
    asks: 'Waits for your answer', look: 'Ready for you to look at', free: 'Has nothing to do now', finished: 'The work is finished', broke: 'Stopped before it was done', noNews: (t) => `Last heard from ${t}`, limit: 'Reached the usage limit',
    steps: (a, b) => `${a} of ${b} steps done`, open: 'Open', helpers: 'Helpers', since: (t) => t,
    loop: (n) => `Got the same answer ${n} times from one command`, unchecked: (n) => (n === 1 ? 'Changed 1 code file and ran nothing after it' : `Changed ${n} code files and ran nothing after them`), heavy: (k) => `Long memory (${k}k). For new work, a fresh one uses less`,
    live: 'Live', asOf: (t) => `Last checked: ${t}`, lost: 'No connection. This is the last news',
    empty: 'Nobody is here yet', emptyText: 'People appear when Claude starts to work. Leave this page open.', emptyShelf: 'Write /pixels in any Claude project, and its people appear here.', refused: 'This page may not read the project files', refusedText: 'Load the page again and allow it, or type /pixels again.', loading: 'Opening the door',
  },
  ar: {
    dir: 'rtl', other: 'English', title: 'بكسلز', boss: 'المنسّق', room: 'هذا المشروع',
    working: 'يعمل', waiting: 'يحتاجك', resting: 'متفرّغ', quiet: 'لا أخبار', done: 'انتهى', stopped: 'توقّف',
    nWorking: (n) => `يعمل الآن: ${n}`, nWaiting: (n) => `يحتاجك: ${n}`, nOther: (n) => `غير مشغول: ${n}`,
    write: (w) => (w ? `يكتب ${w}` : 'يكتب'), read: (w) => (w ? `يقرأ ${w}` : 'يقرأ'), run: (w) => (w ? `يشغّل: ${w}` : 'يشغّل أمرًا'), search: () => 'يبحث في الملفات', web: (w) => (w ? `على الإنترنت: ${w}` : 'على الإنترنت'), helper: (w) => (w ? `يستدعي مساعدًا: ${w}` : 'ينتظر المساعدين'), talk: (w) => (w ? `يستخدم ${w}` : 'يكتب رسالة'), think: () => 'يفكّر',
    asks: 'ينتظر جوابك', look: 'جاهز لتلقي نظرة', free: 'ليس لديه عمل الآن', finished: 'انتهى العمل', broke: 'توقّف قبل أن ينتهي', noNews: (t) => `آخر خبر منه ${t}`, limit: 'وصل إلى حد الاستخدام',
    steps: (a, b) => `الخطوات المنجزة: ${a} من ${b}`, open: 'افتح', helpers: 'المساعدون', since: (t) => t,
    loop: (n) => `حصل على الجواب نفسه من أمر واحد، عدد المرات: ${n}`, unchecked: (n) => `عدّل ملفات برمجية ولم يشغّل شيئًا بعدها، عددها: ${n}`, heavy: (k) => `ذاكرته طويلة (${k} ألف). لعمل جديد، البدء من جديد يستهلك أقل`,
    live: 'مباشر', asOf: (t) => `آخر تحقق: ${t}`, lost: 'لا يوجد اتصال. هذه آخر الأخبار',
    empty: 'لا أحد هنا بعد', emptyText: 'تظهر الشخصيات عندما يبدأ كلود العمل. اترك هذه الصفحة مفتوحة.', emptyShelf: 'اكتب ‎/pixels في أي مشروع في كلود، فتظهر شخصياته هنا.', refused: 'لا يُسمح لهذه الصفحة بقراءة ملفات المشروع', refusedText: 'أعد تحميل الصفحة واسمح لها، أو اكتب ‎/pixels مرة أخرى.', loading: 'نفتح الباب',
  },
};
