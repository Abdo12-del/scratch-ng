# Scratch NG · الجيل الجديد

**Scratch NG** is a kid-friendly, Arabic-first Scratch editor by **Ng academy**.
The name and the owl emblem keep the two things that make it recognisable: it is
Scratch, and it is the academy's own build. This is a branding-only fork of
[TurboWarp](https://turbowarp.org/)'s `scratch-gui`: the project format, the VM,
the compiler and the addons are untouched.

Based on TurboWarp / Scratch. Distributed under the GNU General Public License
v3.0 — all original license and credit notices are kept (see [License](#license)
below and `credits.html` inside the editor).

Scratch is a project of the Scratch Foundation, in collaboration with the
Lifelong Kindergarten group at the MIT Media Lab. Scratch NG is an independent,
unofficial editor and is not affiliated with, endorsed by, or supported by the
Scratch Foundation or MIT.

## Brand

| Token | Value | Used for |
| --- | --- | --- |
| Sky blue | `#00A9E6` | menu bar, primary buttons, motion category chrome |
| Deep blue | `#075FAD` | text, borders, selected states, modal headers |
| Sunny yellow | `#FFD91F` | small accents only: primary CTA, focus ring, splash tassel |
| Surface | `#FFFFFF` | panels, dialogs, popovers |

The theme is defined in `src/lib/themes/accent/brand.js`,
`src/lib/themes/gui/light.js` and `src/lib/themes/blocks/three.js`.

### Where the artwork lives

Every academy image has one official home — nothing here is decorative or unused:

| Asset | Files | Official placement |
| --- | --- | --- |
| Owl badge (transparent, 512×512) | `static/images/ng-academy-logo.png` | menu bar (32 px, next to the wordmark), loading splash (150 px, above the stacked wordmark), credits header (96 px) |
| Favicon (badge on white) | `static/favicon.svg`, `static/favicon.ico` | browser tab and bookmarks |
| App icon (badge on sky blue) | `static/images/192.png`, `static/images/512.png`, `static/images/apple-touch-icon.png` | installed app icon (192/512) and iOS home screen |
| Maskable app icon | `static/images/maskable-512.png` | Android adaptive icon; the badge is kept inside the 80 % safe zone |
| Characters | `src/lib/libraries/ng-academy/{girl,boy,owl}.png` | sprite library cards (the three at the top) and, for the owl, the default project sprite |
| Character poses | `src/lib/libraries/ng-academy/` (see below) | costumes of the corresponding sprite |

### Character poses

The three academy sprites ship with a full costume set, so children can animate
them by switching costumes instead of drawing new ones:

| Sprite | Costumes (name in the editor) |
| --- | --- |
| طالبة (girl) | فتاة (standing) · تحية (wave) · تشير (point) · تفكر (think) |
| طالب (boy) | ولد (standing) · تحية (wave) · ممتاز (thumbs up) |
| بومة (owl) | بومة (standing) · تحية (wave) · تحلق (fly) · تقرأ (read) |

![The Scratch NG pose set](docs/ng-academy-poses.png)

Every costume of a character shares the same canvas and is aligned on the same
feet baseline, so switching costumes does not make the sprite jump. They are
stored at 2x resolution (`bitmapResolution: 2`), so a 400 px costume is 200 stage
units tall at 100 %. Details and regeneration notes are in
[`src/lib/libraries/ng-academy/README.md`](src/lib/libraries/ng-academy/README.md).

### AI blocks · الذكاء الاصطناعي

The palette has a tenth category, «الذكاء الاصطناعي», for classroom machine
learning: the student gives examples and the editor works out the rule. It is a
builtin extension (`src/lib/extensions/ng-ai.js`, registered in
`src/reducers/vm.js`), so it is always in the palette, it needs no internet, no
account and no model download, and a saved project stores only the extension id
(`"extensions": ["ngAI"]`), never a URL.

![The AI category in the palette](docs/ng-ai-blocks.png)

| Block | What it does |
| --- | --- |
| `عندما يُصنَّف [نص] كـ [تصنيف]` | hat: runs its script when `[نص]` starts being classified as that class |
| `أضف تصنيفًا [اسم]` | declares a class («مهذب», «فاكهة», …) |
| `درّب على [نص] في التصنيف [اسم]` | adds one training example (creates the class if needed) |
| `صنّف [نص]` | reports the closest class name, or empty when nothing is trained |
| `نسبة التأكد من [نص]` | reports 0–100: how similar the text is to the closest example the child gave — one number, explainable |
| `أقرب مثال إلى [نص]` | the example itself (in the child's own words) that the answer came from |
| `الفارق بين الأول والثاني في [نص]` | 0–100: how clear the decision was; a small number means two classes are fighting |
| `عدد الأمثلة في التصنيف [اسم]` | reports how many examples that class has |
| `دقة التصنيف على أمثلتي` | 0–100: how many of the child's own examples come back to their own class — 100 here means «it memorised», which is the first step of the memorising-vs-understanding lesson |
| `امسح كل التدريب` | forgets everything, ready for a new experiment |

Under the hood it is a small k-nearest-neighbours classifier in plain
JavaScript: Arabic text is normalized first (no tashkeel, no tatweel, one shape
of alef/ya/ta-marbuta, no punctuation), then compared as whole words plus
three-letter fragments, so «كتاب» and «الكتاب» help each other. Everything stays
in the browser tab; nothing is uploaded anywhere.

Because training lives in memory, a project teaches itself each time it runs:
the training script («امسح كل التدريب» → loop of «اسأل وانتظر» + «درّب على») is
part of the project, and the model is rebuilt from it. `نسبة التأكد` is the similarity to the nearest example, so it can be read
literally: near 100 means «this is almost one of my sentences», single digits
mean «nothing I taught looks like this» — which is exactly the lesson about data
quality the category is meant to teach.

### Camera · الكاميرا

The same category has a camera half (`src/lib/extensions/ng-vision.js`), so a
project sees, follows and recognises what is in front of the webcam. It uses the
editor's own camera stream (`runtime.ioDevices.video`), which means one camera,
the usual preview behind the stage, and no second permission prompt.

![The camera blocks in the palette](docs/ng-ai-camera-blocks.png)

| Group | Blocks |
| --- | --- |
| الكاميرا | `شغّل الكاميرا` · `أوقف الكاميرا` · `هل الكاميرا تعمل؟` · `أظهر ما ترى الكاميرا` · `أخفِ ما ترى الكاميرا` |
| الحركة | `عندما تبدأ الحركة` (قبعة) · `عندما تتوقف الحركة` (قبعة) · `نسبة الحركة` · `موضع الحركة [س/ص]` · `اتبع الحركة` |
| الألوان | `عندما يظهر اللون [أحمر]` (قبعة) · `هل يظهر اللون [أحمر]؟` · `حجم اللون [أحمر]` · `موضع اللون [أحمر] [س/ص]` · `اتبع اللون [أحمر]` |
| التعلّم من الصور | `عندما تتعرّف الكاميرا على [قلم]` (قبعة) · `التقط مثالًا للتصنيف [قلم]` · `صنّف الصورة الآن` · `نسبة تأكد الصورة` |
| الوجوه | `عندما يظهر وجه` (قبعة) · `عندما يختفي الوجه` (قبعة) · `هل يوجد وجه؟` · `عدد الوجوه` · `موضع الوجه [س/ص]` · `حجم الوجه` · `ميل الوجه` · `اتبع الوجه` |

How it works, and why it is cheap enough for a classroom laptop:

- the frame is read at **96×72** about **14 times a second**, in the same tab;
- **motion** is frame differencing: a percentage plus the centre of the moving
  area, which is what `اتبع الحركة` uses (`اتبع اللون` uses the centre of that
  colour);
- **colour** is one HSV pass that sorts every pixel into the nine colours a
  child can name, with a size and a centre for each;
- **picture training** reuses the very same k-nearest-neighbours classifier as
  the text blocks: the frame becomes a 4×4 grid of colour shares, so
  «قلم أحمر» and «قلم أزرق» land in different classes without any model file.

![The face blocks, with the camera preview behind the stage](docs/ng-ai-face-blocks.png)

Face detection is the one place that needs a model: the tiny BlazeFace-style
detector (190 KB) and the 76 KB landmark model ship in `static/vision/`, and the
1.3 MB library (`@vladmandic/face-api`, tfjs included) is a **separate webpack
chunk** that is only fetched the first time a project uses a face block — so a
project that never looks at faces stays as light as before. It reports presence,
count, position, size and head tilt; it has no recognition model and stores no
descriptor, so it cannot tell *who* is in front of the camera. Detection runs
~8 times a second and the blocks read the last result, so they never block the
project.

Privacy, by construction: nothing is uploaded, no frame is ever stored — only
the last down-scaled frame lives in memory and it is overwritten in place. The
camera is only opened by `شغّل الكاميرا` (the browser asks the child first) and
`أوقف الكاميرا` releases it immediately. Face **identity** recognition is
deliberately not offered. 80-class object detection (COCO-SSD) is still
to come: its weights are not shipped inside any npm package, so they have to be
fetched once on a machine with internet access and then committed under
`static/vision/`.

### Voice · الصوت

The category also hears. A child trains it on their own words — in Arabic, in
dialect, in any language — and the sprite reacts to what they say
(`src/lib/extensions/ng-sound.js`).

![The voice blocks in the palette](docs/ng-ai-sound-blocks.png)

| Group | Blocks |
| --- | --- |
| الميكروفون | `شغّل الميكروفون` · `أوقف الميكروفون` · `هل الميكروفون يعمل؟` |
| الأوامر | `عندما أسمع [كلمة]` (قبعة) · `درّب على كلمة [كلمة]` · `اسمع كلمة الآن` · `آخر كلمة سمعتها` · `نسبة تأكد الكلمة` · `عدد أمثلة الكلمة [كلمة]` · `امسح كل الكلمات` |

The dropdown of `عندما أسمع` is filled from the words the child trained: train
«افتح», and «افتح» is there the next time the menu opens.

How it hears, and why it fits a classroom:

- the microphone is opened with `getUserMedia` and read through an
  `AnalyserNode` (`fftSize` 1024, one frame every 25 ms) — the same tab, no
  service, no model file, no download;
- a frame becomes **8 log-spaced band energies** (120 Hz – 5.5 kHz), and a word
  becomes a **22-number fingerprint**: the average spectral shape, its variation
  over the word, and a six-point loudness contour. Loudness is subtracted, so a
  quiet «ارقص» and a loud one match the same example;
- the fingerprint is compared with the child's examples by cosine similarity and
  needs a clear winner; `نسبة تأكد الكلمة` shows how clear. Two or three
  recordings per word are enough;
- each `درّب على كلمة` and `اسمع كلمة الآن` records **1.8 s**, keeps the loud
  part, and closes the microphone when it is done. Recording starts the mic
  itself, so a one-block project works: `شغّل الميكروفون` then `عندما أسمع
  [افتح]` → move.

Why not speech-to-text? The browser's own recognisers are cloud services: the
child's voice leaves the device, they need internet, and Firefox has none —
which rules them out for a classroom that must work offline. An on-device model
large enough to transcribe Arabic (Whisper `tiny`, 8-bit) is 39 MB, too heavy to
fetch on a school laptop for a five-minute lesson, and its Arabic is still weak
compared to a word the child taught the class themselves. Command recognition by
example needs no model, works in dialect, and is the honest version of «recognise
my voice». Full speech-to-text can be added later as an opt-in path; the standard
`انطق` block also needs the Scratch cloud, so offline text-to-speech is on the
same list.

Privacy, by construction: the microphone is opened only by `شغّل الميكروفون` (or
by the listen/train block itself, which the script asked for; the browser shows
its own recording indicator), `أوقف الميكروفون` releases it immediately, and no
audio is ever stored — the 25 ms frame is turned into a fingerprint and dropped,
so what is kept in memory is 22 numbers per example and nothing else. Words are
forgotten by `امسح كل الكلمات` and when the page closes. There is no speaker
recognition: the blocks never ask *who* is talking.

### Language · اللغة

The third half of the category reads Arabic (`src/lib/extensions/ng-language.js`):
feelings, words, sentence type, numbers. It needs no example and no model — the
child writes a sentence and the blocks answer.

![The language blocks in the palette](docs/ng-ai-language-blocks.png)

| Block | What it does |
| --- | --- |
| `الشعور في [نص]` | reports فرح / حزن / غضب / خوف / محايد |
| `نسبة الإيجابية في [نص]` | 0–100, neutrality is 50 — compare it with the official `> 50` / `< 50` blocks instead of a dedicated boolean |
| `عدد كلمات [نص]` | words, with tashkeel and punctuation ignored (letters have the official `طول [نص]`) |
| `الكلمة رقم [n] في [نص]` | that word, or empty when the sentence is shorter |
| `أهم كلمة في [نص]` | the most repeated meaningful word («في», «من», «هو» are skipped) |
| `نوع الجملة [نص]` | سؤال / أمر / خبر |
| — (not offered) | «does the text contain…» is the official `[نص] تحتوي [نص]؟` in Operators |
| `الرقم في [نص]` | the first number, Arabic-Indic digits included (`٣` → `3`) |
| `[نص] بدون تشكيل` | «الْكِتَابُ» → «الكتاب» — for comparing two sentences |
| `أصل الكلمة [كلمة]` | «الكتاب» → «كتاب», «يكتبون» → «يكتب» (a classroom rule, not a grammar engine) |
| `الكلمات المؤثرة في [نص]` | the words the judgement actually used, each with its sign (`+مبسوط`, `−تعبان`) |
| `أضف كلمة [كلمة] إلى المعجم [إيجابي]` | the class extends the lexicon with its own dialect words, and the effect is immediate |
| `عدد كلماتي في المعجم` · `امسح كلماتي` | what the class added, and how to start over |

How it understands without a model: every word is first put in one shape (no
tashkeel, one alef, one ya, ta-marbuta as ha, Arabic digits as Latin), then
compared with a hand-written lexicon of about 300 words — positive, negative and
four feelings — that includes classroom dialect («مبسوط», «زعلان», «مليح»,
«خايب», «متغشش»). A negation within two words flips the meaning, so «مش مبسوط»
counts as negative and «مش فرحان» as sadness. Sentence type comes from the
question mark, the question words a child uses, and the classroom command verbs.
Everything runs in the tab in microseconds: no network, no model file, nothing
sent anywhere.

The lexicon is **not fixed**: `أضف كلمة` grows it at runtime, so a class can add
«قرمش», «مليح», «متغشش» — words of their own street — and watch «الشعور» change in
the same run. `الكلمات المؤثرة` then shows *which* word decided, the same window
the classifier has. This turns the sentiment block from a verdict into a rival:
*can your class beat the built-in lexicon?*

Honest limits, worth a lesson of their own: it reads short, direct sentences
well; it does not understand sarcasm («يا سلام، يوم جميل!»), and a word that is
not in the lexicon simply does not count — which is the same lesson the text
classifier teaches about data: give examples, or write words the computer knows.

### Robot · الروبوت

The last group turns a sprite into a robot: it has a task list with priorities,
it knows how far the walls are, and it obeys the devices the classroom already
owns (`src/lib/extensions/ng-robot.js`). State and events stay with the official
Variables and Events blocks.

![The robot blocks in the palette](docs/ng-ai-robot-blocks.png)

| Group | Blocks |
| --- | --- |
| المهام | `أضف مهمة [توقّف] بأولوية [5]` · `المهمة الأهم` · `نفّذ المهمة الأهم` · `امسح المهام` |
| التحكّم الذكي | `المسافة إلى الحائط [يمين]` · `حافظ على مسافة [100] من [مؤشر الفأرة]` |
| الأجهزة | `هل يد التحكّم موصولة؟` · `مقدار عصا اليد [س]` · `هل زر اليد [A] مضغوط؟` · `ميل الجهاز [س]` · `اهتزّ الجهاز [200] مللي ثانية` |

How a real robot thinks, and how these blocks say it:

- **a mode is a variable**, and this category does not reinvent it: the child
  uses «اجعل [وضع] مساويًا [بحث]» for the state, «بثّ» + «عندما أتلقى» for the
  behaviour change, and the official blocks keep teaching what they always
  taught;
- **a priority list decides**. Tasks are kept sorted by priority, ties run in the
  order they were added, and `نفّذ المهمة الأهم` returns the winner and removes
  it — that is how a robot picks «توقّف» over «تقدّم» when the wall is close;
- **the stage is the world**. `المسافة إلى الحائط` is measured from the sprite to
  the edge of the stage (it follows any stage size) and is the missing half of
  the official «ارتد إذا كنت عند الحافة»: one reports *how close the wall is*,
  the other *bounces*. `حافظ على مسافة` approaches or retreats six units per
  call to hold the wanted gap, facing its target while it moves;
- **devices**: the gamepad uses the standard mapping (left stick → -100…100 with
  a 0.15 dead zone, buttons A/B/X/Y/L1/R1/start), the phone or tablet tilt comes
  from the `deviceorientation` sensor (γ → س, β − 45° → ص, both -100…100), and
  `اهتزّ الجهاز` uses `navigator.vibrate`. All three are optional: on a desktop
  with no pad and no sensor the blocks report 0 and false instead of failing.

Honest limits: this is the *brain* of the robot, not a driver for Arduino or
micro:bit boards — those need Web Serial or Web Bluetooth plus a different
driver per board, and they would break the offline, one-file project promise.
The devices here are the ones in a real classroom: a USB gamepad, a tablet's
tilt, a phone's vibration. A physical robot can still be driven later by sending
the mode and the decision through a variable.

A five-minute lesson: `شغّل` a forever loop → `حافظ على مسافة [100] من [مؤشر
الفأرة]` → decide with `المسافة إلى الحائط` and the official `> 60` block → set
the variable «وضع» and broadcast it, so «عندما أتلقى [توقّف]» runs exactly once.

### Design rules · قواعد التصميم

The category is meant to stay an instrument of thought, not a shelf of magic
buttons, so the whole set follows five rules:

1. **Every understanding block has an evidence twin.** «صنّف» answers,
   «أقرب مثال» and «الفارق بين الأول والثاني» say *why*; «نسبة الإيجابية»
   answers, «الكلمات المؤثرة» say *which words* made it so. A child must be able to explain the
   answer to a classmate.
2. **Every hidden threshold has a visible measure.** The hats keep friendly
   defaults (a wiggle of 6 %, a face at 35 % score), but the numbers behind them
   are reporters (`نسبة الحركة`, `حجم اللون`, `المسافة إلى الحائط`), so a child can
   build their own condition and beat the default.
3. **No invented numbers.** A percentage is either a measurement (similarity,
   share of the frame) or it is not offered. `نسبة التأكد` used to multiply
   dominance by a saturation constant nobody could explain; it is now the plain
   similarity to the nearest example, and clarity has its own block.
4. **Nothing generates, nothing decides for the child.** There is no block that
   writes text, draws a picture or picks a solution. The blocks measure, compare
   and report; the decision, the labels, the priorities and the script stay with
   the child. Identity recognition is deliberately absent: a child is not a class.
5. **Nothing the official palette already does.** A new block must add a
   capability; if an official block does the job, the project links to it instead
   of re-wording it (see the audit below).

A useful test before adding any block: *if this block disappeared, what would
the child do?* If they would build it from other blocks, it is a shortcut — keep
it. If they would do nothing at all, it is an authority — open it up instead.

#### The audit: what was removed, and what stayed

A block earns its place only if the official palette cannot already do the job.
Seven blocks failed that test and are gone:

| Removed | The official block that already does it |
| --- | --- |
| `عدد حروف [نص]` | `طول [نص]` — Operators |
| `هل يحتوي [نص] على [كلمة]؟` | `[نص] تحتوي [نص]؟` — Operators |
| `هل الشعور في [نص] [إيجابي]؟` | `نسبة الإيجابية` compared with `> 50` / `< 50` / `= 50` — Operators |
| `بدّل الوضع إلى [وضع]` | `اجعل [وضع] مساويًا …` — Variables |
| `الوضع الحالي` | the variable reporter itself — Variables |
| `عندما يدخل الوضع [وضع]` | `بثّ` + `عندما أتلقى [وضع]` — Events |
| `تجنّب الحواف` | `ارتد إذا كنت عند الحافة` — Motion, together with `المسافة إلى الحائط` |

What stayed, and why it is not a duplicate:

| Block | Closest official block | Why it is still a new capability |
| --- | --- | --- |
| `شغّل / أوقف الميكروفون` | `الضجيج` opens the microphone by itself | the official block opens it *silently*; an explicit on/off is the privacy control |
| `المسافة إلى الحائط [جهة]` | `المسافة إلى [كائن]` | the official one needs another sprite; nothing reports the distance to the stage edge |
| `حافظ على مسافة [n] من [كائن]` | `اتجه نحو …` + `تحرك` | it also retreats when the target is too close: sign logic plus a dead band, which two blocks cannot express |
| `أضف مهمة … بأولوية` · `المهمة الأهم` · `نفّذ …` | lists | the priority stays with each task; no list operation sorts by a second value |
| `ميل الجهاز` · `عصا اليد` · `زر اليد` · `اهتزّ الجهاز` | keyboard and mouse sensing | the palette has no tilt sensor, no gamepad and no vibration |
| the whole AI, voice and language half | — | nothing official trains a model, listens for a trained word, reads a feeling or counts the words of a sentence |

Typography is **Cairo** (Arabic + Latin), self-hosted through `@fontsource/cairo`
— see `src/lib/fonts.js`. Arabic (`ar`) is the default editor language; the
language picker in Settings still lets anyone switch.

## Setup

See https://docs.turbowarp.org/development/getting-started to setup the complete TurboWarp environment.

If you just want to play with the GUI then it's the same process as upstream scratch-gui:

```
npm ci
npm start   # editor on http://localhost:8601
npm run build
```

`npm ci` also runs `scripts/patch-brand-deps.js`, which recolors the hardcoded
accent icons inside the `scratch-paint` dependency to the academy blue (the rest
of scratch-paint already follows the GUI's `--paint-*` theme variables).

## License

TurboWarp's modifications to Scratch are licensed under the GNU General Public License v3.0. See LICENSE or https://www.gnu.org/licenses/ for details.

The following is the original license for scratch-gui, which we are required to retain. This is NOT the license of this project.

```
Copyright (c) 2016, Massachusetts Institute of Technology
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

The default sprite and the academy characters are custom artwork made for Ng academy / Scratch NG.

<!--

# scratch-gui
#### Scratch GUI is a set of React components that comprise the interface for creating and running Scratch 3.0 projects

## Installation
This requires you to have Git and Node.js installed.

In your own node environment/application:
```bash
npm install https://github.com/LLK/scratch-gui.git
```
If you want to edit/play yourself:
```bash
git clone https://github.com/LLK/scratch-gui.git
cd scratch-gui
npm install
```

**You may want to add `--depth=1` to the `git clone` command because there are some [large files in the git repository history](https://github.com/LLK/scratch-gui/issues/5140).**

## Getting started
Running the project requires Node.js to be installed.

## Running
Open a Command Prompt or Terminal in the repository and run:
```bash
npm start
```
Then go to [http://localhost:8601/](http://localhost:8601/) - the playground outputs the default GUI component

## Developing alongside other Scratch repositories

### Getting another repo to point to this code


If you wish to develop `scratch-gui` alongside other scratch repositories that depend on it, you may wish
to have the other repositories use your local `scratch-gui` build instead of fetching the current production
version of the scratch-gui that is found by default using `npm install`.

Here's how to link your local `scratch-gui` code to another project's `node_modules/scratch-gui`.

#### Configuration

1. In your local `scratch-gui` repository's top level:
    1. Make sure you have run `npm install`
    2. Build the `dist` directory by running `BUILD_MODE=dist npm run webpack`
    3. Establish a link to this repository by running `npm link`

2. From the top level of each repository (such as `scratch-www`) that depends on `scratch-gui`:
    1. Make sure you have run `npm install`
    2. Run `npm link scratch-gui`
    3. Build or run the repository

#### Using `npm run watch`

Instead of `BUILD_MODE=dist npm run webpack`, you can use `BUILD_MODE=dist npm run watch` instead. This will watch for changes to your `scratch-gui` code, and automatically rebuild when there are changes. Sometimes this has been unreliable; if you are having problems, try going back to `BUILD_MODE=dist npm run webpack` until you resolve them.

#### Oh no! It didn't work!

If you can't get linking to work right, try:
* Follow the recipe above step by step and don't change the order. It is especially important to run `npm install` _before_ `npm link` as installing after the linking will reset the linking.
* Make sure the repositories are siblings on your machine's file tree, like `.../.../MY_SCRATCH_DEV_DIRECTORY/scratch-gui/` and `.../.../MY_SCRATCH_DEV_DIRECTORY/scratch-www/`.
* Consistent node.js version: If you have multiple Terminal tabs or windows open for the different Scratch repositories, make sure to use the same node version in all of them.
* If nothing else works, unlink the repositories by running `npm unlink` in both, and start over.

## Testing
### Documentation

You may want to review the documentation for [Jest](https://facebook.github.io/jest/docs/en/api.html) and [Enzyme](http://airbnb.io/enzyme/docs/api/) as you write your tests.

See [jest cli docs](https://facebook.github.io/jest/docs/en/cli.html#content) for more options.

### Running tests

*NOTE: If you're a Windows user, please run these scripts in Windows `cmd.exe`  instead of Git Bash/MINGW64.*

Before running any tests, make sure you have run `npm install` from this (scratch-gui) repository's top level.

#### Main testing command

To run linter, unit tests, build, and integration tests, all at once:
```bash
npm test
```

#### Running unit tests

To run unit tests in isolation:
```bash
npm run test:unit
```

To run unit tests in watch mode (watches for code changes and continuously runs tests):
```bash
npm run test:unit -- --watch
```

You can run a single file of integration tests (in this example, the `button` tests):

```bash
$(npm bin)/jest --runInBand test/unit/components/button.test.jsx
```

#### Running integration tests

Integration tests use a headless browser to manipulate the actual HTML and javascript that the repo
produces. You will not see this activity (though you can hear it when sounds are played!).

Note that integration tests require you to first create a build that can be loaded in a browser:

```bash
npm run webpack
```

Then, you can run all integration tests:

```bash
npm run test:integration
```

Or, you can run a single file of integration tests (in this example, the `backpack` tests):

```bash
$(npm bin)/jest --runInBand test/integration/backpack.test.js
```

If you want to watch the browser as it runs the test, rather than running headless, use:

```bash
USE_HEADLESS=no $(npm bin)/jest --runInBand test/integration/backpack.test.js
```

_Note: If you are seeing failed tests related to `chromedriver` being incompatible with your version of Chrome, you may need to update `chromedriver` with:_

```bash
npm install chromedriver@{version}
```

## Troubleshooting

### Ignoring optional dependencies

When running `npm install`, you can get warnings about optional dependencies:

```
npm WARN optional Skipping failed optional dependency /chokidar/fsevents:
npm WARN notsup Not compatible with your operating system or architecture: fsevents@1.2.7
```

You can suppress them by adding the `no-optional` switch:

```
npm install --no-optional
```

Further reading: [Stack Overflow](https://stackoverflow.com/questions/36725181/not-compatible-with-your-operating-system-or-architecture-fsevents1-0-11)

### Resolving dependencies

When installing for the first time, you can get warnings that need to be resolved:

```
npm WARN eslint-config-scratch@5.0.0 requires a peer of babel-eslint@^8.0.1 but none was installed.
npm WARN eslint-config-scratch@5.0.0 requires a peer of eslint@^4.0 but none was installed.
npm WARN scratch-paint@0.2.0-prerelease.20190318170811 requires a peer of react-intl-redux@^0.7 but none was installed.
npm WARN scratch-paint@0.2.0-prerelease.20190318170811 requires a peer of react-responsive@^4 but none was installed.
```

You can check which versions are available:

```
npm view react-intl-redux@0.* version
```

You will need to install the required version:

```
npm install  --no-optional --save-dev react-intl-redux@^0.7
```

The dependency itself might have more missing dependencies, which will show up like this:

```
user@machine:~/sources/scratch/scratch-gui (491-translatable-library-objects)$ npm install  --no-optional --save-dev react-intl-redux@^0.7
scratch-gui@0.1.0 /media/cuideigin/Linux/sources/scratch/scratch-gui
├── react-intl-redux@0.7.0
└── UNMET PEER DEPENDENCY react-responsive@5.0.0
```

You will need to install those as well:

```
npm install  --no-optional --save-dev react-responsive@^5.0.0
```

Further reading: [Stack Overflow](https://stackoverflow.com/questions/46602286/npm-requires-a-peer-of-but-all-peers-are-in-package-json-and-node-modules)

## Troubleshooting

If you run into npm install errors, try these steps:
1. run `npm cache clean --force`
2. Delete the node_modules directory
3. Delete package-lock.json
4. run `npm install` again

## Publishing to GitHub Pages
You can publish the GUI to github.io so that others on the Internet can view it.
[Read the wiki for a step-by-step guide.](https://github.com/LLK/scratch-gui/wiki/Publishing-to-GitHub-Pages)

## Understanding the project state machine

Since so much code throughout scratch-gui depends on the state of the project, which goes through many different phases of loading, displaying and saving, we created a "finite state machine" to make it clear which state it is in at any moment. This is contained in the file src/reducers/project-state.js .

It can be hard to understand the code in src/reducers/project-state.js . There are several types of data and functions used, which relate to each other:

### Loading states

These include state constant strings like:

* `NOT_LOADED` (the default state),
* `ERROR`,
* `FETCHING_WITH_ID`,
* `LOADING_VM_WITH_ID`,
* `REMIXING`,
* `SHOWING_WITH_ID`,
* `SHOWING_WITHOUT_ID`,
* etc.

### Transitions

These are names for the action which causes a state change. Some examples are:

* `START_FETCHING_NEW`,
* `DONE_FETCHING_WITH_ID`,
* `DONE_LOADING_VM_WITH_ID`,
* `SET_PROJECT_ID`,
* `START_AUTO_UPDATING`,

### How transitions relate to loading states

Like this diagram of the project state machine shows, various transition actions can move us from one loading state to another:

![Project state diagram](docs/project_state_diagram.svg)

_Note: for clarity, the diagram above excludes states and transitions relating to error handling._

#### Example

Here's an example of how states transition.

Suppose a user clicks on a project, and the page starts to load with URL https://scratch.mit.edu/projects/123456 .

Here's what will happen in the project state machine:

![Project state example](docs/project_state_example.png)

1. When the app first mounts, the project state is `NOT_LOADED`.
2. The `SET_PROJECT_ID` redux action is dispatched (from src/lib/project-fetcher-hoc.jsx), with `projectId` set to `123456`. This transitions the state from `NOT_LOADED` to `FETCHING_WITH_ID`.
3. The `FETCHING_WITH_ID` state. In src/lib/project-fetcher-hoc.jsx, the `projectId` value `123456` is used to request the data for that project from the server.
4. When the server responds with the data, src/lib/project-fetcher-hoc.jsx dispatches the `DONE_FETCHING_WITH_ID` action, with `projectData` set. This transitions the state from `FETCHING_WITH_ID` to `LOADING_VM_WITH_ID`.
5. The `LOADING_VM_WITH_ID` state. In src/lib/vm-manager-hoc.jsx, we load the `projectData` into Scratch's virtual machine ("the vm").
6. When loading is done, src/lib/vm-manager-hoc.jsx dispatches the `DONE_LOADING_VM_WITH_ID` action. This transitions the state from `LOADING_VM_WITH_ID` to `SHOWING_WITH_ID`
7. The `SHOWING_WITH_ID` state. Now the project appears normally and is playable and editable.

## Donate
We provide [Scratch](https://scratch.mit.edu) free of charge, and want to keep it that way! Please consider making a [donation](https://www.scratchfoundation.org/donate) to support our continued engineering, design, community, and resource development efforts. Donations of any size are appreciated. Thank you!
-->
