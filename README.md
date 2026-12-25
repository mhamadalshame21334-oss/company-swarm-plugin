# Company village

Write your idea, and a small village of AI workers plans it, designs it, builds it and checks it while you watch. It runs inside **Claude Code**, on **your own Claude plan**. There is no API key.

![The village: you stand on the square, with the office, the bakery and the greenhouse around the fountain](public/site/village.webp)

[العربية في الأسفل](#قرية-الشركة)

## Install it

1. Install the terminal version of [Claude Code](https://code.claude.com/docs/en/quickstart). The Claude app alone is not enough for this step.
   - Windows, in PowerShell: `irm https://claude.ai/install.ps1 | iex`
   - Mac, in Terminal: `curl -fsSL https://claude.ai/install.sh | bash`

   Close the window, open a new one, type `claude` and sign in with your Claude account. Then install [Node.js](https://nodejs.org) (choose LTS) and [Git](https://git-scm.com/downloads). Undo needs Git.
2. Open Terminal (Mac) or PowerShell (Windows) and paste these two lines:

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

1. Press **New project**, write your idea in your own words and answer a few easy questions. Or start with a ready made team.
2. Claude looks at your project and writes the plan. Look at it, and change the people, the steps or the spending limit, then press **Start**. Nothing is made before that.
3. Walk to a building and go in to see that team at work, or go away and come back. Keep the Claude Code window open.
4. Answer the cards. The team asks before it does the things you chose, such as deleting files or sending something online.
5. Look at the result in the village and write what you want to change.

## Walk around

- **Computer:** W A S D or the arrow keys, or click where you want to go. Hold Shift to run. Press E to talk to someone or open a door. Drag to look around.
- **Phone:** use the round stick, or tap where you want to go.
- The small picture of you at the bottom changes how you look. The pictures at the side take you straight to a building.

## What is in the village

- **Real 3D places you can walk through:** the square, the main office, the bakery (design), the greenhouse (games), the station (video) and the observatory. Only the ones your project needs are open.
- **Real work on the screens:** each worker's screen shows the file or command they are really using.
- **Ask me first:** you choose what needs your yes.
- **The smallest team that does it well:** a small idea gets one builder. More people join only when parts can be built side by side.
- **Spending limit:** a new project may use 25% of your 5 hours. Then the team stops and asks. You can change it.
- **Receipt:** what the project really used, by person, and where the extra use went.
- **Undo:** a copy of your project is saved on your computer before each step. Take a step back, or bring it back again.
- **Compare with one agent:** build a small idea twice, and see which way is better and what each one used.
- **See the result, While you were away, Ready made teams, Team memory.**
- **English and Arabic**, with a full right to left layout.

## If something does not work

| What you see | What to do |
| --- | --- |
| `claude` is not found | Install Claude Code, close the window and open a new one. |
| Nothing happens after `/company:company` | Close Claude Code and start it again. Check that `node --version` shows v20 or higher. |
| The village says Claude Code is closed | Open Claude Code in the same folder and type `/company:company`. Your plan is still there. |
| Update | `claude plugin update company@company-village` |
| Remove | `claude plugin uninstall company@company-village` |

## Other apps

Cursor, Windsurf, Codex and Antigravity still use the older office. Download this project, then run `./install.sh --platform cursor` (or `windsurf`, `codex`, `antigravity`). On Windows, run `.\install.ps1 -Platform cursor`.

## For people who want to look inside

- `skills/company`, `agents/worker.md`: what Claude does. `hooks/`, `scripts/village-hook.mjs`: how your choices are kept.
- `server/village`, `mcp/village-mcp.mjs`: the small local server. It answers only your own computer, and keeps its notes in `.company/` in your project.
- `public/village`: the 3D village. `public/index.html`: the front page.
- `server/office-server.mjs`, `mcp/company-mcp.mjs`, `platforms/`, `public/campus.html`: the older office for other apps.
- `npm test` runs the tests.

---

<div dir="rtl">

## Pixels: only watch

A much smaller second skill with one job: it shows your Claude projects, the coordinator, the threads and their helpers as pixel people, and what each one is doing now.

![Pixel people at their desks in a small office: one is free, one asks a question, one has stopped](public/site/pixels.png)

- **On your computer:** paste `claude plugin install pixels@company-village` after step 2 above. Then type `/pixels:pixels` in Claude Code. It shows every Claude Code on this computer.
- **In Claude projects:** open [your plugins](https://claude.ai/customize/plugins), press **Add**, then **Add marketplace**, and give `mhamadalshame21334-oss/company-swarm-plugin`. Add **Pixels**. In a project, write `/pixels`. Threads that start after this show their work live.

Watching uses nothing from your plan. Only opening it with `/pixels` is one short message. When Claude runs the same command three times and gets the same answer, it gets one short hint to stop. The page also shows who changed code without running anything after it, and who carries a long memory. Your commands are never saved, only their short description.

# قرية الشركة

اكتب فكرتك، وقرية صغيرة من عمّال الذكاء الاصطناعي تخطّطها وتصمّمها وتبنيها وتفحصها وأنت تشاهد. تعمل داخل **Claude Code** على **اشتراكك أنت في Claude**، بلا مفتاح API.

## التثبيت

1. ثبّت نسخة Terminal من [Claude Code](https://code.claude.com/docs/en/quickstart). تطبيق Claude وحده لا يكفي لهذه الخطوة.
   - على ويندوز، في PowerShell: <span dir="ltr">`irm https://claude.ai/install.ps1 | iex`</span>
   - على ماك، في Terminal: <span dir="ltr">`curl -fsSL https://claude.ai/install.sh | bash`</span>

   أغلق النافذة وافتح نافذة جديدة، واكتب `claude` وسجّل الدخول بحسابك في Claude. ثم ثبّت [Node.js](https://nodejs.org) (اختر LTS) و[Git](https://git-scm.com/downloads). التراجع يحتاج إلى Git.
2. افتح Terminal على ماك أو PowerShell على ويندوز، والصق هذين السطرين:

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

1. اضغط على **مشروع جديد**، واكتب فكرتك بكلماتك وأجب عن أسئلة سهلة. أو ابدأ بفريق جاهز.
2. ينظر Claude إلى مشروعك ويكتب الخطة. راجعها وغيّر الأشخاص أو الخطوات أو حد الاستخدام، ثم اضغط **ابدأ**. لا يبدأ شيء قبل ذلك.
3. امشِ إلى أي مبنى وادخله لترى فريقه يعمل، أو اذهب وارجع. اترك نافذة Claude Code مفتوحة.
4. أجب عن البطاقات. يسألك الفريق قبل الأشياء التي اخترتها، مثل حذف الملفات أو إرسال شيء إلى الإنترنت.
5. شاهد النتيجة في القرية واكتب ما تريد تغييره.

## ماذا يوجد في القرية

- **أماكن ثلاثية الأبعاد:** يُفتح منها ما يحتاجه مشروعك فقط، وتعرض الشاشات العمل الحقيقي.
- **اسألني أولاً:** أنت تختار ما يحتاج إلى موافقتك.
- **أصغر فريق يكفي:** الفكرة الصغيرة يبنيها شخص واحد. وينضم آخرون فقط عندما يمكن بناء الأجزاء في الوقت نفسه.
- **حد الاستهلاك:** يستخدم المشروع الجديد حتى 25% من ساعاتك الخمس، ثم يتوقف الفريق ويسألك. يمكنك تغيير ذلك.
- **كشف الاستهلاك:** ما استهلكه المشروع فعلاً، لكل شخص، وأين ذهب الاستهلاك الإضافي.
- **التراجع:** تُحفظ نسخة من مشروعك على جهازك قبل كل خطوة. تراجع عن خطوة، أو أعدها.
- **المقارنة مع وكيل واحد:** ابنِ فكرة صغيرة مرتين، وشاهد أي طريقة أفضل وكم استهلكت كل واحدة.
- **شاهد النتيجة، وأثناء غيابك، وفرق جاهزة، وذاكرة الفريق.**

## تجوّل في القرية

- **على الكمبيوتر:** المفاتيح W A S D أو الأسهم، أو انقر حيث تريد الذهاب. اضغط Shift مطولاً لتركض، وE لتتحدث مع شخص أو تفتح باباً. اسحب لتنظر حولك.
- **على الهاتف:** استخدم العصا الدائرية أو المس المكان الذي تريده.
- صورتك الصغيرة في الأسفل تغيّر شكلك، والصور على الجانب تنقلك مباشرة إلى أي مبنى.

## إذا لم يعمل شيء ما

- **رسالة أن claude غير موجود:** ثبّت Claude Code، ثم أغلق النافذة وافتح نافذة جديدة.
- **لا يحدث شيء بعد الأمر:** أغلق Claude Code وشغّله من جديد، وتأكد أن Node.js بإصدار 20 أو أعلى.
- **تقول القرية إن Claude Code مغلق:** افتحه في المجلد نفسه واكتب الأمر من جديد. خطتك ما زالت هناك.

</div>

## بكسلز: للمشاهدة فقط

مهارة ثانية أصغر بكثير، لها هدف واحد: تعرض مشاريعك في كلود والمنسّق والمحادثات ومساعديها كشخصيات بكسل، وماذا يفعل كل واحد الآن.

- **على جهازك:** الصق `claude plugin install pixels@company-village` بعد الخطوة 2 أعلاه، ثم اكتب `/pixels:pixels` في Claude Code. تعرض كل نوافذ Claude Code على هذا الجهاز.
- **في مشاريع كلود:** افتح [إضافاتك](https://claude.ai/customize/plugins)، اضغط **Add** ثم **Add marketplace**، واكتب `mhamadalshame21334-oss/company-swarm-plugin`، ثم أضف **Pixels**. اكتب `/pixels` داخل المشروع. المحادثات التي تبدأ بعد ذلك تعرض عملها مباشرة.

المشاهدة لا تستهلك شيئًا من خطتك. فتحها فقط بكتابة `/pixels` رسالة قصيرة واحدة. إذا شغّل كلود الأمر نفسه ثلاث مرات وحصل على الجواب نفسه، يصله تنبيه قصير واحد ليتوقف. وتبيّن الصفحة من عدّل ملفات برمجية ولم يشغّل شيئًا بعدها، ومن صارت ذاكرته طويلة. أوامرك لا تُحفظ أبدًا، بل وصفها القصير فقط.
