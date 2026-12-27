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

### The Ng block categories · فئات الكتل الخمس

The editor ships **five** Ng extensions, 68 blocks in all, and they live in
**«الإضافات»** — the same library as القلم والموسيقى وترجمة. Each card adds one
category, so the palette stays as short as the lesson: a child who is not using
the camera never sees camera blocks.

They are builtin extensions (registered in `src/reducers/vm.js`), so a card works
with no internet, no account and no model download, and a saved project stores
only an extension id, never a URL.

![The five Ng cards in the extension library](docs/ng-extension-cards.png)

The split is by *sense*, not by technology: one category for everything the
camera sees (faces, colours, motion), one for the microphone, one for Arabic
text, one for the robot, and one for the model that learns from examples. A child
who wants «the camera» has exactly one place to look.

| Category | Blocks | Code | What it is |
| --- | --- | --- | --- |
| الذكاء الاصطناعي | 14 | `ng-ai.js` + `ng-core.js` | a model the class trains with its own examples (text and pictures) |
| الكاميرا | 21 | `ng-camera.js` | switching it on, and everything it sees: faces, colours, motion |
| الصوت والكلام | 10 | `ng-voice.js` | the microphone, and words the child teaches by voice |
| اللغة العربية | 12 | `ng-arabic.js` | the shape of an Arabic sentence, read by rules |
| الروبوت | 11 | `ng-robot.js` | priorities, walls and the devices a classroom owns |

They share one context (`ng-context.js`): one camera, one microphone, one class
list per VM. Two categories can never open the camera twice or disagree about
what it sees, and «درّب على» (text) and «التقط مثالًا» (pictures) feed the same
classifier.

#### الذكاء الاصطناعي · the model (14)

| Block | What it does |
| --- | --- |
| `عندما يُصنَّف [نص] كـ [تصنيف]` | hat: runs its script when that text starts being classified as that class |
| `أضف تصنيفًا [اسم]` | declares a class («مهذب», «فاكهة», …) |
| `درّب على [نص] في التصنيف [اسم]` | adds one training example (creates the class if needed) |
| `صنّف [نص]` | reports the closest class name, or empty when nothing is trained |
| `نسبة التأكد من [نص]` | 0–100: how similar the text is to the closest example the child gave |
| `أقرب مثال إلى [نص]` | the example itself, in the child's own words, that the answer came from |
| `الفارق بين الأول والثاني في [نص]` | 0–100: how clearly the first class beat the second |
| `دقة التصنيف على أمثلتي` | leave-one-out accuracy over the child's own examples — «هل حفظتَ أم فهمتَ؟» |
| `عدد الأمثلة في التصنيف [اسم]` | how much data that class holds (text + pictures) |
| `امسح كل التدريب` | forgets everything, so the class can start over |
| `التقط مثالًا للتصنيف [اسم]` | keeps the current camera picture as an example of that class |
| `صنّف الصورة الآن` | classifies the current camera picture |
| `نسبة تأكد الصورة` | 0–100 for that picture |
| `عندما تتعرّف الكاميرا على [تصنيف]` | hat: runs when the picture is that class right now |

How it understands without a model: every sentence is put in one shape (no
tashkeel, one alef/ya/ta-marbuta, no punctuation), then turned into features —
whole words weighted 2, three-letter fragments weighted 0.5 — and compared with
every example by cosine similarity. The class with the highest total wins.
Pictures go through the same vote, using a 4×4 colour-histogram fingerprint of
the frame instead of words.

The blocks are honest about the difference between *remembering* and
*understanding*: `نسبة التأكد` is the similarity to the nearest example, `دقة
التصنيف` says how well the model reproduces the child's own labels, and the
examples live in memory for the session, exactly like a real classroom model
that has to be taught again each lesson.

#### الكاميرا · the camera (21)

| Block | What it does |
| --- | --- |
| `شغّل الكاميرا` · `أوقف الكاميرا` · `هل الكاميرا تعمل؟` | the switch, and whether frames are arriving |
| `أظهر ما ترى الكاميرا` · `أخفِ ما ترى الكاميرا` | the preview behind the stage |
| `عندما يظهر وجه` / `عندما يختفي الوجه` | hats: once per appearance, once per disappearance |
| `هل يوجد وجه؟` / `عدد الوجوه` | presence and count |
| `موضع الوجه [س]` / `حجم الوجه` / `ميل الوجه` | geometry of the biggest face |
| `اتبع الوجه` | moves the sprite to the face's centre |
| `عندما يظهر اللون [أحمر]` | hat: runs once when that colour enters the frame |
| `هل يظهر اللون [أحمر]؟` | whether the colour is on screen right now |
| `حجم اللون [أحمر]` / `موضع اللون [أحمر] [س]` | how much of the frame it fills, and where its centre is |
| `اتبع اللون [أحمر]` | moves the sprite to the colour's centre |
| `عندما تتوقف الحركة` | hat: runs once when the frame stops changing |
| `موضع الحركة [س]` / `اتبع الحركة` | where the movement is, and a sprite that follows it |

One HSV pass sorts every pixel into the nine colours a child can name; frame
differencing says how much moved and where. No model, no network, one small
frame that is overwritten on every analysis.

The detector is the tiny BlazeFace-style model that ships with the editor
(190 KB detector + 76 KB landmarks in `static/vision/`, the 1.3 MB library is
downloaded as a separate chunk the first time a face block runs), so face
sensing works in a classroom with no internet. There is no recognition model and
no stored descriptor: the blocks report *where*, never *who*.

The palette's original `faceSensing` entry has been removed: it was loaded from
`extensions.turbowarp.org`, so it needed the internet, and it duplicated a
category that now works offline.

This card replaces the palette's official «استشعار الفيديو» entry: the two
drove the same `ioDevices.video`, so offering both meant two camera categories
that could fight over one device. Now there is one card, one category and one
camera, and it does the official block's job too (switch, preview, motion) next
to what the official one never had: colours and faces. A project saved with the
old category still loads it — projects are never broken, the palette simply
stops offering two doors to the same room.

**This is a decision, not an oversight.** Five of these blocks exist twice in the
codebase — once in `scratch-vm`'s `videoSensing`, once here (~40 lines) — because
a child should not have to add two camera categories to reach one camera. The
cost is accepted deliberately: the switch, the preview and the motion live here
so the camera has a single door, and a project saved with the old category still
loads it, which means such a project can show both categories side by side. The
palette never rewrites a child's project; it simply stops offering two doors to
the same room.

#### الصوت والكلام · voice (10)

| Block | What it does |
| --- | --- |
| `شغّل الميكروفون` / `أوقف الميكروفون` / `هل الميكروفون يعمل؟` | an explicit switch — the privacy control the official «الضجيج» block does not give |
| `درّب على كلمة [افتح]` | learns one command word from the child's own voice |
| `اسمع كلمة الآن` / `آخر كلمة سمعتها` / `نسبة تأكد الكلمة` | one listening pass, its answer, its 0–100 confidence |
| `عندما أسمع [افتح]` | hat: runs when that learned word is heard |
| `عدد أمثلة الكلمة [افتح]` / `امسح كل الكلمات` | how many examples that word has / forget every word |

Why not speech-to-text? Every browser speech service is either in the cloud
(the child's voice leaves the device, and it does not work offline) or needs a
model of tens of megabytes. A command word can be learned instead: record an
example or two, keep a 22-number spectral fingerprint, and compare everything
heard afterwards with those examples. It works offline, in any dialect, with no
ready-made model, and the raw audio is never kept.

#### اللغة العربية · Arabic (12)

| Block | What it does |
| --- | --- |
| `نسبة الإيجابية في [نص]` | 0–100, with 50 as neutral |
| `الكلمات المؤثرة في [نص]` | the words the judgement came from, signed `+كلمة` / `−كلمة` |
| `أضف كلمة [كلمة] إلى المعجم [إيجابي]` · `عدد كلماتي في المعجم` · `امسح كلماتي` | the class lexicon: dialect words the children add themselves |
| `عدد كلمات [نص]` · `الكلمة رقم [n] في [نص]` · `أهم كلمة في [نص]` | the words of a sentence, and the most repeated one |
| `نوع الجملة [نص]` | سؤال / أمر / خبر |
| `الرقم في [نص]` | the first number, western or Arabic-Indic digits |
| `بدون تشكيل [نص]` · `أصل الكلمة [كلمة]` | the bare letters of a word, and its three-letter root |

All of it is Arabic-aware rule work, so it answers instantly and can be
explained word by word. Negation is honoured («مش فرحان» is not happy), and the
class lexicon is what makes the feeling detector usable in the local dialect.

#### الروبوت · robot (11)

| Block | What it does |
| --- | --- |
| `أضف مهمة [توقّف] بأولوية [5]` · `المهمة الأهم` · `نفّذ المهمة الأهم` · `امسح المهام` | a priority queue: the winner is returned and removed |
| `المسافة إلى الحائط [يمين]` | distance from the sprite to the stage edge (any stage size) |
| `حافظ على مسافة [100] من [مؤشر الفأرة]` | approaches or retreats to hold that gap, facing the target |
| `هل يد التحكّم موصولة؟` · `مقدار عصا اليد [س]` · `هل زر اليد [A] مضغوط؟` | the standard gamepad mapping |
| `ميل الجهاز [س]` · `اهتزّ الجهاز [200] مللي ثانية` | a phone's or tablet's tilt and its vibration motor |

State and events stay with the official blocks: «اجعل [وضع] مساويًا» for the
mode, «بثّ» + «عندما أتلقى» for the behaviour change, «ارتد إذا كنت عند الحافة»
for bouncing. This category adds only what the palette does not have.

### Design rules · قواعد التصميم

The categories are meant to stay an instrument of thought, not a shelf of magic
buttons, so the whole set follows six rules:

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
6. **One sense, one category, one device.** Faces, colours, motion, the
   microphone, Arabic and the robot each have a single home, and the camera and
   the microphone are opened once and shared (`ng-context.js`). Two categories
   that can disagree about the same sensor are a bug, not a feature.

A useful test before adding any block: *if this block disappeared, what would
the child do?* If they would build it from other blocks, it is a shortcut — keep
it. If they would do nothing at all, it is an authority — open it up instead.

#### The audit: what was removed, and what stayed

A block earns its place only if the official palette — **and the extension
gallery that ships with this editor** — cannot already do the job.

**First audit: the official palette.** Seven blocks failed that test and are
gone:

| Removed | The official block that already does it |
| --- | --- |
| `عدد حروف [نص]` | `طول [نص]` — Operators |
| `هل يحتوي [نص] على [كلمة]؟` | `[نص] تحتوي [نص]؟` — Operators |
| `هل الشعور في [نص] [إيجابي]؟` | `نسبة الإيجابية` compared with `> 50` / `< 50` / `= 50` — Operators |
| `بدّل الوضع إلى [وضع]` | `اجعل [وضع] مساويًا …` — Variables |
| `الوضع الحالي` | the variable reporter itself — Variables |
| `عندما يدخل الوضع [وضع]` | `بثّ` + `عندما أتلقى [وضع]` — Events |
| `تجنّب الحواف` | `ارتد إذا كنت عند الحافة` — Motion, together with `المسافة إلى الحائط` |

**Second audit: the extension gallery and the category itself.** Nine more
blocks failed once the *gallery* was part of the comparison — «استشعار الفيديو»
is built into the editor and the camera blocks were re-wording it:

| Removed | What already does it |
| --- | --- |
| `نسبة الحركة` | `حركة [الكائن]` — استشعار الفيديو |
| `عندما تبدأ الحركة` | `عندما حركة الفيديو > 10` — استشعار الفيديو |
| `تشابه [نص] مع [التصنيف]` | `نسبة التأكد` + `صنّف` already give that number |
| `الشعور في [نص]` | `نسبة الإيجابية` + `الكلمات المؤثرة` — two sentiment engines that could disagree are worse than one that explains itself |

`faceSensing` left the palette too: it is loaded from
`extensions.turbowarp.org`, so it needed the internet, and it duplicated the new
offline face blocks.

The five camera switches stayed — but *inside* the one camera card, next to the
official category's own job. There is a difference between re-wording a block
that is reachable somewhere else and owning the only door to a device: the first
is duplication, the second is a category.

What stayed, and why it is not a duplicate:

| Block | Closest official block | Why it is still a new capability |
| --- | --- | --- |
| `شغّل / أوقف الميكروفون` | `الضجيج` opens the microphone by itself | the official block opens it *silently*; an explicit on/off is the privacy control |
| `المسافة إلى الحائط [جهة]` | `المسافة إلى [كائن]` | the official one needs another sprite; nothing reports the distance to the stage edge |
| `حافظ على مسافة [n] من [كائن]` | `اتجه نحو …` + `تحرك` | it also retreats when the target is too close: sign logic plus a dead band, which two blocks cannot express |
| `أضف مهمة … بأولوية` · `المهمة الأهم` · `نفّذ …` | lists | the priority stays with each task; no list operation sorts by a second value |
| `ميل الجهاز` · `عصا اليد` · `زر اليد` · `اهتزّ الجهاز` | keyboard and mouse sensing | the palette has no tilt sensor, no gamepad and no vibration |
| `رؤية الكاميرا` (colours, colour position, motion position) | `حركة [الكائن]` | the official category has no colour sensing and no position |
| the face blocks | `faceSensing` (gallery) | that one needs a CDN; ours runs from files that ship with the editor |
| the model, the voice and the Arabic half | — | nothing official trains a model, listens for a trained word, reads a feeling or counts the words of a sentence |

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
