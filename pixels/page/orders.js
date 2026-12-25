// Turns what the person chose into one clear message. The person sends it themselves, so it is always their own word.
export const MODELS = { opus: 'claude-opus-5-6', sonnet: 'claude-sonnet-5-6', haiku: 'claude-haiku-5-5' };
const NAME = { opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku' };
export const TEAMS = {
  en: { game: ['Game team', 'senior game designer, senior gameplay programmer, senior game animator, senior game tester'], video: ['Video team', 'senior video director, senior motion designer, senior sound editor'], web: ['Website team', 'senior UX designer, senior front-end developer, senior copywriter'], figma: ['Figma team', 'senior product designer, senior design system designer'] },
  ar: { game: ['فريق ألعاب', 'مصمّم ألعاب خبير، مبرمج ألعاب خبير، محرّك رسوم خبير، مختبِر ألعاب خبير'], video: ['فريق فيديو', 'مخرج فيديو خبير، مصمّم موشن خبير، مهندس صوت خبير'], web: ['فريق مواقع', 'مصمّم تجربة مستخدم خبير، مطوّر واجهات خبير، كاتب محتوى خبير'], figma: ['فريق فيغما', 'مصمّم منتجات خبير، مصمّم أنظمة تصميم خبير'] },
};
const ids = Object.entries(MODELS).map(([k, v]) => `${NAME[k]} = ${v}`).join(', ');
const T = {
  en: {
    model: (m) => `Switch this thread to ${m}.`, job: (j) => `From now on, work as a ${j}. Follow the "Job card" part of the pixels skill.`,
    pause: 'Pause: finish the step you are in, save the work, tell me in one line where you stopped, and wait for my next message.', go: 'Stop this work. Save what is finished, tell me in one line what is left, then resolve this thread.',
    hire: 'Pixels: hire a worker. Follow the "Hire" part of the pixels skill.', team: 'Pixels: hire a team. Follow the "Hire" part of the pixels skill.', roles: (r) => `Team: ${r}. Start only the ones this work needs.`, task: 'What to do', role: 'Job', level: 'Model',
    auto: `choose by how hard the work is: Opus for hard work, Sonnet for normal work, Haiku for easy work. Start on the smallest one that can do it, and move up one step only if the work fails its check. You may switch the worker's model for this (${ids}).`, check: 'Before I see the result, one separate checker looks at it as a senior in the same job, and the worker fixes what it finds. You may start one helper for this.',
  },
  ar: {
    model: (m) => `بدّل هذه المحادثة إلى ${m}.`, job: (j) => `من الآن اعمل بصفة: ${j}. اتبع قسم "Job card" في مهارة pixels.`,
    pause: 'توقّف مؤقتًا: أنهِ الخطوة الحالية، احفظ العمل، قل لي في سطر واحد أين توقفت، وانتظر رسالتي التالية.', go: 'أوقف هذا العمل. احفظ ما انتهى، وقل لي في سطر واحد ما بقي، ثم أغلق هذه المحادثة (resolve).',
    hire: 'Pixels: وظّف عاملًا جديدًا. اتبع قسم "Hire" في مهارة pixels.', team: 'Pixels: وظّف فريقًا. اتبع قسم "Hire" في مهارة pixels.', roles: (r) => `الفريق: ${r}. ابدأ فقط بمن يحتاجه هذا العمل.`, task: 'المطلوب', role: 'الوظيفة', level: 'النموذج',
    auto: `اختره حسب صعوبة العمل: Opus للصعب، وSonnet للعادي، وHaiku للسهل. ابدأ بأصغر نموذج يقدر على العمل، وانتقل درجة إلى أعلى فقط إذا لم ينجح العمل في الفحص. يمكنك تبديل نموذج العامل لهذا السبب (${ids}).`, check: 'قبل أن أرى النتيجة، يفحصها مدقّق مستقل بخبرة عالية في الوظيفة نفسها، ويصلح العامل ما يجده. يمكنك تشغيل مساعد واحد لهذا.',
  },
};
const full = (m) => (MODELS[m] ? `${NAME[m]} (${MODELS[m]})` : '');
export function order(kind, f, lang) {
  const t = T[lang] || T.en; const text = String(f.text || '').trim(); const job = String(f.job || '').trim(); const team = (TEAMS[lang] || TEAMS.en)[f.team]; const lines = (...x) => x.filter(Boolean).join('\n');
  if (kind === 'hire') return text ? lines(team ? t.team : t.hire, `${t.task}: ${text}`, team ? t.roles(team[1]) : job && `${t.role}: ${job}`, `${t.level}: ${full(f.model) || t.auto}`, f.check && t.check) : '';
  if (kind === 'boss') return text;
  if (f.then === 'pause' || f.then === 'go') return lines(text, t[f.then]);
  return lines(text, job && t.job(job), full(f.model) && t.model(full(f.model)));
}
