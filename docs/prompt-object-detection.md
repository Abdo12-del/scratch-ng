# بروميت جاهز: إكمال «التعرّف على الأشياء» (COCO-SSD)

انسخ النص الذي بين السطرين وأعطه لأي وكيل/مساعد يعمل على نفس المستودع **بجهاز متصل بالإنترنت**.
المطلوب منه خطوتان: (١) تنزيل ملفات النموذج وتثبيتها داخل المستودع، (٢) كتابة الكتل واختبارها.

---

## Prompt (copy from here)

You are working in the Git repository **`scratch-ng`** — an Arabic-first fork of TurboWarp/scratch-gui (GPL, branding-only fork). Work only on the current branch (`arena/c8d443df-scratch-ng`), commit and push to it, and do not open or merge a pull request unless asked.

### What already exists (read it before writing code)

- `src/lib/extensions/ng-ai.js` — the builtin extension that powers the palette category «الذكاء الاصطناعي» (registered in `src/reducers/vm.js` via `addBuiltinExtension('ngAI', ...)` + `loadExtensionIdSync`). It contains four sections so far: text classification (kNN), camera on/off, motion + colour sensing, picture training, and face detection.
- `src/lib/extensions/ng-vision.js` — the camera pipeline: reads `runtime.ioDevices.video` frames at 96×72, computes motion percentage/centre and nine colours, exposes `features()` (a 4×4 colour-share grid) and the static helper `NgVision.follow(target, x, y)`.
- `src/lib/extensions/ng-face.js` — **the pattern to copy**: a lazy `import(/* webpackChunkName */ ...)` of a heavy ML library, model weights served from `static/vision/` resolved with `new URL('vision/', document.baseURI).href`, a polling loop (~8 fps) that never overlaps detections, mirrored x mapping `stageX = (0.5 - centreX) * 480`, `stageY = 180 - centreY * 360`, and no frame stored or uploaded.
- Models are committed under `static/vision/` (webpack copies `static/` to the build root, so `vision/x.bin` is served at `<app-root>/vision/x.bin`).

### Task A — bring the COCO-SSD weights into the repo (needs internet, do it once)

1. Download the **lite_mobilenet_v2** COCO-SSD graph model:
   `https://storage.googleapis.com/tfjs-models/savedmodel/ssdlite_mobilenet_v2/model.json`
2. Parse `weightsManifest[].paths` **inside that JSON** and download every referenced shard from the same base URL (do not hardcode shard names/count).
3. Save all files, unchanged names, into `static/vision/coco-ssd/`.
4. Write `static/vision/coco-ssd/SOURCE.md` with: source URLs, download date, per-file size and sha256, and the attribution **“COCO-SSD, TensorFlow.js models, Apache-2.0”**.
5. Add the npm dependencies `@tensorflow/tfjs` and `@tensorflow-models/coco-ssd`, and make loading **fully offline**: `cocoSsd.load({base: 'lite_mobilenet_v2', modelUrl: new URL('vision/coco-ssd/model.json', document.baseURI).href})`. Nothing may be fetched from `storage.googleapis.com`, `tfhub.dev` or any CDN at runtime.

### Task B — implementation

Create `src/lib/extensions/ng-objects.js` (mirroring `ng-face.js`):

- lazy webpack chunk (`webpackChunkName: 'ng-objects'`), loaded only the first time an object block is used;
- detect on the editor's own camera element `runtime.ioDevices.video.provider.video`, at most every ~250 ms, skipping when a detection is still running;
- keep only these **20 Arabic classes** and translate the COCO labels to them:
  كتاب book · كأس cup · زجاجة bottle · كرسي chair · طاولة dining table · حاسوب laptop · لوحة مفاتيح keyboard · فأرة mouse · هاتف cell phone · مقص scissors · حقيبة backpack · ساعة clock · موزة banana · تفاحة apple · برتقالة orange · كرة sports ball · قطة cat · كلب dog · شخص person · دبّ اللعبة teddy bear
  (COCO has **no** “قلم”; do not invent one — a pen belongs to the picture-training blocks);
- expose per class `{count, x, y, size}` where `size` is 0–100 (box height ÷ frame height), plus “biggest object”;
- mirror the x axis exactly as `ng-face.js` does; reuse `NgVision.follow` for the follow block.

Add a new `'---'` section to the `getInfo().blocks` of `ng-ai.js` with a menu `object` (`acceptReporters: false`, the 20 Arabic names) and these Arabic labels, exactly:

| opcode | blockType | text |
| --- | --- | --- |
| `whenObjectSeen` | HAT | `عندما ترى [OBJECT]` |
| `objectSeen` | BOOLEAN | `هل ترى [OBJECT]؟` |
| `objectCount` | REPORTER | `عدد [OBJECT]` |
| `objectPosition` | REPORTER | `موضع [OBJECT] [AXIS]` (reuse the existing `axis` menu: س، ص) |
| `objectSize` | REPORTER | `حجم [OBJECT]` |
| `biggestObject` | REPORTER | `ما أكبر شيء تراه؟` |
| `followObject` | COMMAND | `اتبع [OBJECT]` |

Rules: kid-friendly wording, no exposed thresholds (pick sensible internal ones), Arabic-first, primitives must stay synchronous and read the last detection result. Privacy: never store, save or upload a frame; no identity recognition of any kind.

### Task C — verification (automated, not by eye)

The face stage was verified with a **real photo replayed as a fake webcam in Chromium**; do the same:

1. Build a Y4M file from a test photo containing a known object from the list (e.g. a bottle or a cup), then launch Chromium with
   `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-video-capture=<file>.y4m`.
2. Through `window.vm.runtime._primitives` assert that `ngAI_objectCount` / `ngAI_objectSeen` return the expected class, that position/size are within stage bounds, and that a real script (`event_whenflagclicked` → `ngAI_cameraOn` and a second script `ngAI_whenObjectSeen` → `data_setvariableto`) fires on green flag and writes the expected value into a variable.
3. Assert: page errors = 0; **no** network request to `googleapis.com`/`tfhub.dev` during the whole run (log them); the `ng-objects` chunk is not requested until the first object block runs; a saved `.sb3` contains `"extensions": ["ngAI"]` and no `extensionURLs`.
4. `npx eslint src` clean and `npm run build` succeeds (report the chunk size).

### Task D — documentation and commit

- Add the new block table to the «Camera · الكاميرا» section of `README.md`, plus a line stating the weights are Apache-2.0 COCO-SSD, committed under `static/vision/coco-ssd/`, and that nothing is fetched at runtime.
- Commit in one or two focused commits, push to the current branch, and report: files changed, model size, chunk size, and the exact verification numbers.

---

## بعد أن ينتهي

أعطني ما يلي وأكمل أنا الباقي (مراجعة، لقطة توثيق، ضبط الأسماء العربية، وربط الدروس):

1. اسم الفرع والإيداع (commit) الذي دفعَه.
2. حجم `static/vision/coco-ssd/` وحجم chunk `ng-objects`.
3. أرقام التحقق: الصنف المكتشف، `عدد`، `موضع`، `حجم`، وهل أطلقت القبعة السكربت أم لا.
