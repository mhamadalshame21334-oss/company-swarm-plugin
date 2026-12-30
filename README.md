# Company

Every project gets its own company building. You pick how it is built, who works there and with which AI. Claude asks you the right questions, then the team builds while you walk through the floors. It runs inside **Claude Code**, on **your own Claude plan**. There is no API key.

![The square: one building for each project, around a fountain](public/site/village.webp)

[العربية في الأسفل](#الشركة)

## Install it

1. Install the terminal version of [Claude Code](https://code.claude.com/docs/en/quickstart). The Claude app alone is not enough for this step.
   - Windows, in PowerShell: `irm https://claude.ai/install.ps1 | iex`
   - Mac, in Terminal: `curl -fsSL https://claude.ai/install.sh | bash`

   Close the window, open a new one, type `claude` and sign in with your Claude account. Then install [Node.js](https://nodejs.org) (choose LTS) and [Git](https://git-scm.com/downloads). Undo needs Git.
2. Open Terminal (Mac) or PowerShell (Windows) and paste these two lines. You do this once, and it works in every project on this computer:

   ```
   claude plugin marketplace add mhamadalshame21334-oss/company-swarm-plugin
   claude plugin install company@company-village
   ```

3. Go to your project folder and start Claude Code:

   ```
   cd my-project
   claude
   ```

4. Type this, and open the link you get:

   ```
   /company:company
   ```

## Your first project

1. **Pick the company.** What kind of project it is, and how it is built: one builder, a builder and a checker, a line, or whole floors.
2. **Pick the people.** How many work there, which AI each one uses, and how many work at the same time.
3. **Write your idea and answer the questions.** Claude looks at your folder and asks what it could get wrong. You choose how deep the questions go.
4. **Look at the plan and press Start.** Nothing is made before that.
5. **Watch, or go away.** Keep the Claude Code window open. The team asks before the things you chose, such as deleting files. At the end, look at the result and write what you want to change.

## Add a project from anywhere

- **On the page:** press **Companies**, then **New company**. It makes the folder and gives you a button that opens Claude Desktop there, with the command already typed.
- **In any Claude Code window:** type `/company:company`. Outside a project folder it shows the square with all your companies.
- **In Claude Desktop:** use a Code session on your own computer. If the command is not there, press **+** next to the message box, choose **Plugins** and add it. It does not run in cloud sessions, because the page needs your computer.

## Which AI does what

| AI | Work |
| --- | --- |
| Opus | The plan, and the one hardest part, so the others can follow it |
| Sonnet | The main work |
| Haiku | Release, texts and small fixes |

This is the balanced start, and you can change the AI of every person. The plugin keeps to it: a plan that gives Opus too much is sent back, nobody starts with another AI than you picked, and a step that fails its check twice moves up to a stronger AI.

## What is in the company

- **Your own eyes:** you walk through the square and the floors in first person. Every floor is a department, with desks, screens and the people who really work there. Nobody else.
- **Light cables:** gold gives work, blue hands on a result, violet talks. **Who with whom** shows all of them at once.
- **Nothing is shared between projects:** each company keeps its people, plan and notes in its own folder, so two projects can not get in each other's way.
- **Ask me first, spending limit, receipt, undo, see the result, while you were away, team memory, compare with one agent.**
- **English and Arabic**, with a full right to left layout.

Walk with W A S D or the arrow keys, or click where you want to go. Hold Shift to run, press E to talk to someone, use a door or take the lift, and drag to look around. On a phone, use the round stick or tap.

## Your Claude projects and their threads

A project on claude.ai already has a coordinator and threads, so the company does not put a second team on top. There it does two things: it helps the thread follow the same rules, and it can show the project as a building on a private online page, with its threads at the desks. Ask Claude in that project to show it as a company. Claude can not list your projects by itself, so each project writes its own card.

## If something does not work

| What you see | What to do |
| --- | --- |
| `claude` is not found | Install Claude Code, close the window and open a new one. |
| Nothing happens after `/company:company` | Close Claude Code and start it again. Check that `node --version` shows v20 or higher. |
| The page says Claude Code is closed | Open Claude Code in the same folder and type `/company:company`. Your plan is still there. |
| Update | `claude plugin update company@company-village` |
| Remove | `claude plugin uninstall company@company-village` |

## Other apps

Cursor, Windsurf, Codex and Antigravity still use the older office. Download this project, then run `./install.sh --platform cursor` (or `windsurf`, `codex`, `antigravity`). On Windows, run `.\install.ps1 -Platform cursor`.

## For people who want to look inside

- `skills/company`, `agents/`: what Claude does. `hooks/`, `scripts/village-hook.mjs`: how your choices are kept.
- `server/village`, `mcp/village-mcp.mjs`: the small local server. It answers only your own computer, and keeps its notes in `.company/` in your project.
- `public/village`: the 3D page. `public/village/structure.js`: people, structures, AI rules and cables. `scripts/pack-online.mjs`: packs the page for claude.ai. `public/index.html`: the front page.
- `server/office-server.mjs`, `mcp/company-mcp.mjs`, `platforms/`, `public/campus.html`: the older office for other apps.
- `npm test` runs the tests.

---

<div dir="rtl">

# الشركة

لكل مشروع مبنى شركة خاص به. أنت تختار شكل الشركة ومن يعمل فيها وبأي ذكاء. يسألك Claude الأسئلة المهمة، ثم يبني الفريق وأنت تتجوّل بين الطوابق. تعمل داخل **Claude Code** على **اشتراكك أنت في Claude**، بلا مفتاح API.

## التثبيت

1. ثبّت نسخة Terminal من [Claude Code](https://code.claude.com/docs/en/quickstart). تطبيق Claude وحده لا يكفي لهذه الخطوة.
   - على ويندوز، في PowerShell: <span dir="ltr">`irm https://claude.ai/install.ps1 | iex`</span>
   - على ماك، في Terminal: <span dir="ltr">`curl -fsSL https://claude.ai/install.sh | bash`</span>

   أغلق النافذة وافتح نافذة جديدة، واكتب `claude` وسجّل الدخول بحسابك في Claude. ثم ثبّت [Node.js](https://nodejs.org) (اختر LTS) و[Git](https://git-scm.com/downloads). التراجع يحتاج إلى Git.
2. افتح Terminal على ماك أو PowerShell على ويندوز، والصق هذين السطرين. تفعل هذا مرة واحدة، وتعمل في كل مشروع على هذا الجهاز:

</div>

```
claude plugin marketplace add mhamadalshame21334-oss/company-swarm-plugin
claude plugin install company@company-village
```

<div dir="rtl">

3. انتقل إلى مجلد مشروعك وشغّل Claude Code:

</div>

```
cd my-project
claude
```

<div dir="rtl">

4. اكتب هذا، ثم افتح الرابط الذي يظهر لك:

</div>

```
/company:company
```

<div dir="rtl">

## مشروعك الأول

1. **اختر شكل الشركة:** نوع المشروع، وكيف تُبنى: شخص واحد يبني، أو من يبني ومن يفحص، أو خط عمل، أو طوابق كاملة.
2. **اختر الأشخاص:** كم شخصاً يعمل، وأي ذكاء يستخدم كل واحد، وكم شخصاً يعمل في الوقت نفسه.
3. **اكتب فكرتك وأجب عن الأسئلة:** ينظر Claude إلى مجلدك ويسألك عما قد يخطئ فيه. وأنت تختار عمق الأسئلة.
4. **راجع الخطة واضغط ابدأ:** لا يُصنع شيء قبل ذلك.
5. **شاهد، أو اذهب وارجع:** اترك نافذة Claude Code مفتوحة. يسألك الفريق قبل الأشياء التي اخترتها، مثل حذف الملفات. وفي النهاية شاهد النتيجة واكتب ما تريد تغييره.

## أضف مشروعاً من أي مكان

- **من الصفحة:** اضغط **الشركات** ثم **شركة جديدة**. تصنع المجلد وتعطيك زراً يفتح Claude Desktop فيه والأمر مكتوب مسبقاً.
- **من أي نافذة Claude Code:** اكتب <span dir="ltr">`/company:company`</span>. خارج مجلد مشروع تعرض لك الساحة وفيها كل شركاتك.
- **من Claude Desktop:** استخدم جلسة Code على جهازك. إذا لم يظهر الأمر فاضغط **+** بجانب مربع الكتابة واختر **Plugins** وأضفها. لا تعمل في الجلسات السحابية، لأن الصفحة تحتاج إلى جهازك.

## أي ذكاء يفعل ماذا

- **Opus:** الخطة، وأصعب جزء واحد ليتبعه الآخرون.
- **Sonnet:** العمل الأساسي.
- **Haiku:** النشر والنصوص والإصلاحات الصغيرة.

هذه هي البداية المتوازنة، ويمكنك تغيير ذكاء كل شخص. وتلتزم بها الإضافة: تُرفض الخطة التي تعطي Opus أكثر من اللازم، ولا يبدأ أحد بذكاء غير الذي اخترته، والخطوة التي تفشل في الفحص مرتين تنتقل إلى ذكاء أقوى.

## ماذا يوجد في الشركة

- **ترى بعينيك:** تتجوّل في الساحة والطوابق من منظور الشخص الأول. كل طابق قسم فيه مكاتب وشاشات والأشخاص الذين يعملون فعلاً، ولا أحد غيرهم.
- **كابلات مضيئة:** الذهبي يعطي العمل، والأزرق يسلّم النتيجة، والبنفسجي يتحدث. وتعرضها كلها صفحة **من مع من**.
- **لا شيء مشترك بين المشاريع:** تحفظ كل شركة أشخاصها وخطتها وملاحظاتها في مجلدها، فلا يعطّل مشروع مشروعاً آخر.
- **اسألني أولاً، وحد الاستهلاك، وكشف الاستهلاك، والتراجع، وشاهد النتيجة، وأثناء غيابك، وذاكرة الفريق، والمقارنة مع وكيل واحد.**

امشِ بالمفاتيح W A S D أو الأسهم، أو انقر حيث تريد الذهاب. اضغط Shift مطولاً لتركض، وE لتتحدث مع شخص أو تستخدم باباً أو المصعد، واسحب لتنظر حولك. على الهاتف استخدم العصا الدائرية أو المس المكان.

## مشاريع Claude ومحادثاتها

لمشروعك على claude.ai منسّق ومحادثات، لذلك لا تضع الشركة فريقاً ثانياً فوقهم. هناك تفعل شيئين: تساعد المحادثة على اتباع القواعد نفسها، ويمكنها أن تعرض المشروع كمبنى في صفحة خاصة على الإنترنت ومحادثاته على المكاتب. اطلب من Claude داخل ذلك المشروع أن يعرضه كشركة. لا يستطيع Claude أن يسرد مشاريعك وحده، لذلك يكتب كل مشروع بطاقته بنفسه.

## إذا لم يعمل شيء ما

- **رسالة أن claude غير موجود:** ثبّت Claude Code، ثم أغلق النافذة وافتح نافذة جديدة.
- **لا يحدث شيء بعد الأمر:** أغلق Claude Code وشغّله من جديد، وتأكد أن Node.js بإصدار 20 أو أعلى.
- **تقول الصفحة إن Claude Code مغلق:** افتحه في المجلد نفسه واكتب الأمر من جديد. خطتك ما زالت هناك.

</div>
