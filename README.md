# Company village

Write your idea, and a small village of AI workers plans it, designs it, builds it and checks it while you watch. It runs inside **Claude Code**, on **your own Claude plan**. There is no API key.

![The village: you stand on the square, with the office, the bakery and the greenhouse around the fountain](public/site/village.webp)

[العربية في الأسفل](#قرية-الشركة)

## Install it

1. Install [Claude Code](https://claude.com/claude-code) and sign in. Install [Node.js](https://nodejs.org) (choose LTS).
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
2. Look at the plan. Change the people, the steps or the spending limit, then press **Start**. Nothing starts before that.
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
- **Spending limit:** see how much of your plan is used by person and by building, and where the team must stop.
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

# قرية الشركة

اكتب فكرتك، وقرية صغيرة من عمّال الذكاء الاصطناعي تخطّطها وتصمّمها وتبنيها وتفحصها وأنت تشاهد. تعمل داخل **Claude Code** على **اشتراكك أنت في Claude**، بلا مفتاح API.

## التثبيت

1. ثبّت [Claude Code](https://claude.com/claude-code) وسجّل الدخول. ثم ثبّت [Node.js](https://nodejs.org) (اختر LTS).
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
2. راجع الخطة، وغيّر الأشخاص أو الخطوات أو حد الاستخدام، ثم اضغط **ابدأ**. لا يبدأ شيء قبل ذلك.
3. امشِ إلى أي مبنى وادخله لترى فريقه يعمل، أو اذهب وارجع. اترك نافذة Claude Code مفتوحة.
4. أجب عن البطاقات. يسألك الفريق قبل الأشياء التي اخترتها، مثل حذف الملفات أو إرسال شيء إلى الإنترنت.
5. شاهد النتيجة في القرية واكتب ما تريد تغييره.

## تجوّل في القرية

- **على الكمبيوتر:** المفاتيح W A S D أو الأسهم، أو انقر حيث تريد الذهاب. اضغط Shift مطولاً لتركض، وE لتتحدث مع شخص أو تفتح باباً. اسحب لتنظر حولك.
- **على الهاتف:** استخدم العصا الدائرية أو المس المكان الذي تريده.
- صورتك الصغيرة في الأسفل تغيّر شكلك، والصور على الجانب تنقلك مباشرة إلى أي مبنى.

## إذا لم يعمل شيء ما

- **رسالة أن claude غير موجود:** ثبّت Claude Code، ثم أغلق النافذة وافتح نافذة جديدة.
- **لا يحدث شيء بعد الأمر:** أغلق Claude Code وشغّله من جديد، وتأكد أن Node.js بإصدار 20 أو أعلى.
- **تقول القرية إن Claude Code مغلق:** افتحه في المجلد نفسه واكتب الأمر من جديد. خطتك ما زالت هناك.

</div>
