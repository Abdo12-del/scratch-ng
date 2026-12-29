/**
 * The Ng categories, as they are actually handed to the VM.
 *
 * These tests exist to keep four promises that are easy to break by accident:
 * every card adds exactly one category, no opcode is defined twice, every block
 * a child sees is written in Arabic, and the two storage categories keep the
 * words they were given.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import NgAiBlocks from '../src/lib/extensions/ng-ai';
import NgCameraBlocks from '../src/lib/extensions/ng-camera';
import NgVoiceBlocks from '../src/lib/extensions/ng-voice';
import NgArabicBlocks from '../src/lib/extensions/ng-arabic';
import NgRobotBlocks from '../src/lib/extensions/ng-robot';
import NgFilesBlocks from '../src/lib/extensions/ng-files';
import NgClipboardBlocks from '../src/lib/extensions/ng-clipboard';
import NgArduinoBlocks from '../src/lib/extensions/ng-arduino';
import NgDataBlocks from '../src/lib/extensions/ng-data';
import NgPhysicsBlocks from '../src/lib/extensions/ng-physics';
import * as fileStore from '../src/lib/extensions/ng-file-store';
import {ARDUINO_EXTENSION_ID, FIRMWARE_URL} from '../src/lib/extensions/ng-arduino-board';
import {statusOf, ARDUINO_MESSAGES} from '../src/lib/extensions/ng-arduino-status';
import {digitalWrite, servoWrite, toneWrite, subscribeAnalog, subscribeDigital,
    subscribeDistance, printText, parseLine} from '../src/lib/extensions/ng-arduino-link';
import addAdditionalTranslations from '../src/lib/tw-translations/index.js';

const expectedBlockCounts = {
    ngAI: 14,
    ngCamera: 21,
    ngVoice: 10,
    ngArabic: 12,
    ngRobot: 11,
    ngFiles: 8,
    ngClipboard: 4,
    ngArduino: 12,
    ngData: 18,
    ngPhysics: 10
};

const classes = {
    ngAI: NgAiBlocks,
    ngCamera: NgCameraBlocks,
    ngVoice: NgVoiceBlocks,
    ngArabic: NgArabicBlocks,
    ngRobot: NgRobotBlocks,
    ngFiles: NgFilesBlocks,
    ngClipboard: NgClipboardBlocks,
    ngArduino: NgArduinoBlocks,
    ngData: NgDataBlocks,
    ngPhysics: NgPhysicsBlocks
};

const infoOf = id => new classes[id]({}).getInfo();

const blocksOf = info => info.blocks.filter(block => typeof block === 'object');

const hasArabic = text => /[\u0600-\u06FF]/.test(text);

test('every category reports the id it is registered under', () => {
    for (const id of Object.keys(classes)) {
        const info = infoOf(id);
        assert.equal(info.id, id);
        assert.ok(hasArabic(info.name), `${id} name is not Arabic: ${info.name}`);
        assert.match(info.color1, /^#[0-9A-F]{6}$/i);
    }
});

test('the palette holds 120 blocks, spread over ten categories', () => {
    let total = 0;
    for (const [id, expected] of Object.entries(expectedBlockCounts)) {
        const blocks = blocksOf(infoOf(id));
        assert.equal(blocks.length, expected, `${id} block count`);
        total += blocks.length;
    }
    assert.equal(total, 120);
});

test('no opcode is defined twice anywhere in the palette', () => {
    const seen = new Map();
    for (const id of Object.keys(classes)) {
        for (const block of blocksOf(infoOf(id))) {
            assert.ok(block.opcode, `${id} has a block without an opcode`);
            const where = seen.get(block.opcode);
            assert.equal(where, undefined, `${block.opcode} is defined in ${where} and ${id}`);
            seen.set(block.opcode, id);
        }
    }
});

test('every block text is Arabic, and every argument in it is declared', () => {
    for (const id of Object.keys(classes)) {
        for (const block of blocksOf(infoOf(id))) {
            assert.ok(hasArabic(block.text), `${id}.${block.opcode} text is not Arabic: ${block.text}`);
            for (const [, argument] of block.text.matchAll(/\[([A-Z0-9_]+)\]/g)) {
                assert.ok(
                    block.arguments && block.arguments[argument],
                    `${id}.${block.opcode} uses [${argument}] without declaring it`
                );
            }
        }
    }
});

test('files remember what they were given', () => {
    fileStore.reset();
    assert.equal(fileStore.has('مذكراتي'), false);
    fileStore.write('مذكراتي', 'السطر الأول');
    assert.equal(fileStore.has('مذكراتي'), true);
    assert.equal(fileStore.read('مذكراتي'), 'السطر الأول');
    fileStore.append('مذكراتي', '\nالسطر الثاني');
    assert.equal(fileStore.read('مذكراتي'), 'السطر الأول\nالسطر الثاني');
    fileStore.write('نتائج', '٧ من ١٠');
    assert.deepEqual(fileStore.names().sort(), ['نتائج', 'مذكراتي'].sort());
    fileStore.remove('مذكراتي');
    assert.equal(fileStore.has('مذكراتي'), false);
    assert.equal(fileStore.read('مذكراتي'), '');
    fileStore.reset();
});

test('the files category keeps each save on its own line', () => {
    fileStore.reset();
    const files = new NgFilesBlocks();
    files.save({TEXT: 'الاثنين', NAME: 'يوميات'});
    files.addTo({TEXT: 'الثلاثاء', NAME: 'يوميات'});
    files.addTo({TEXT: 'الأربعاء', NAME: 'يوميات'});
    assert.equal(files.content({NAME: 'يوميات'}), 'الاثنين\nالثلاثاء\nالأربعاء');
    assert.equal(files.exists({NAME: 'يوميات'}), true);
    assert.equal(files.filesList(), 'يوميات');
    files.delete({NAME: 'يوميات'});
    assert.equal(files.exists({NAME: 'يوميات'}), false);
    fileStore.reset();
});

test('clipboard copies, answers, and forgets', () => {
    const clipboard = new NgClipboardBlocks();
    assert.equal(clipboard.paste(), '');
    assert.equal(clipboard.hasText(), false);
    clipboard.copy({TEXT: 'مرحبًا'});
    assert.equal(clipboard.paste(), 'مرحبًا');
    assert.equal(clipboard.hasText(), true);
    clipboard.clear();
    assert.equal(clipboard.paste(), '');
    assert.equal(clipboard.hasText(), false);
});

test('the Arduino tab watches the id the category actually registers', () => {
    // The tab strip appears on EXTENSION_ADDED when the id matches this one.
    assert.equal(ARDUINO_EXTENSION_ID, 'ngArduino');
    assert.equal(new NgArduinoBlocks({}).getInfo().id, ARDUINO_EXTENSION_ID);
    // والبورة التي يعطيها اللوح للطفل هي الملف الذي يقرؤه السكتش فعلًا.
    assert.equal(FIRMWARE_URL, '/firmware/ng-arduino.ino');
    assert.equal(fs.existsSync(path.join(process.cwd(), 'static', FIRMWARE_URL)), true);
});

test('the line protocol is what the sketch on the board expects', () => {
    assert.equal(digitalWrite('13', 1), 'W 13 1');
    assert.equal(digitalWrite('A0', 0), 'W A0 0');
    assert.equal(servoWrite('9', 90), 'S 9 90');
    assert.equal(toneWrite('8', 523, 500), 'T 8 523 500');
    assert.equal(subscribeAnalog('a0'), 'V A0');
    assert.equal(subscribeDigital('2'), 'G 2');
    assert.equal(subscribeDistance(), 'D');
    assert.equal(printText('مرحبا\nبعالمنا'), 'M مرحبا بعالمنا');

    assert.deepEqual(parseLine('G 13 1'), {type: 'digital', pin: '13', value: 1});
    assert.deepEqual(parseLine('V A0 512'), {type: 'analog', pin: 'A0', value: 512});
    assert.deepEqual(parseLine('V A0 4000'), {type: 'analog', pin: 'A0', value: 1023});
    assert.deepEqual(parseLine('D 63'), {type: 'distance', value: 63});
    assert.deepEqual(parseLine('L NG Arduino جاهز'), {type: 'text', text: 'NG Arduino جاهز'});
    // A sketch that prints plainly (not our prefix) still reaches the monitor.
    assert.deepEqual(parseLine('hello'), {type: 'text', text: 'hello'});
    assert.equal(parseLine('   '), null);
});

test('with no cable nothing is invented: no lines, no pins, no angles', async () => {
    const blocks = new NgArduinoBlocks({});
    const board = blocks.board;
    assert.equal(blocks.isConnected(), false, 'nothing is plugged in a test runner');

    // لا لوحة هنا: الاتصال يفشل بهدوء ويقول السبب بدل أن يتظاهر بالنجاح.
    const connected = await blocks.power({ACTION: 'اتصل'});
    assert.equal(connected, false);
    assert.equal(board.snapshot().supported, false);
    assert.equal(board.snapshot().error, 'unsupported');

    // كل كتلة تُرفض بسببها: لا سطر في المراقب، ولا طرف يتغيّر، ولا زاوية.
    blocks.setLed({PIN: '13', ACTION: 'أضِئ'});
    blocks.setPin({PIN: '12', LEVEL: 'مرتفعًا'});
    blocks.setServo({ANGLE: 90});
    blocks.playTone({NOTE: 523, PIN: '8', SECONDS: 0.5});
    blocks.serial({TEXT: 'مرحبا'});

    const snap = board.snapshot();
    assert.deepEqual(snap.log, [], 'المراقب يعرض ما مشى في السلك فقط');
    assert.deepEqual(snap.pins, {}, 'لا طرف مرتفع من عندنا');
    assert.deepEqual(snap.analog, {}, 'no analog value is guessed');
    assert.equal(snap.servoAngle, null, 'لا زاوية افتراضية للمؤازر');
    assert.equal(snap.distance, null, 'لا مسافة صفر مخترعة');
    assert.equal(snap.tone, null);
    assert.match(snap.notice, /لا لوحة موصولة/);

    // والمصدّرات لا تخترع صفرًا ولا قيمة: تقول «لا قراءة».
    assert.equal(blocks.readDigital({PIN: '13'}), '');
    assert.equal(blocks.readAnalog({PIN: 'A0'}), '');
    assert.equal(blocks.measure(), '');
    assert.equal(blocks.potValue(), '');

    // الشيفرة المكافئة تبقى تُكتب: هي وصفٌ للبرنامج لا محاكاةٌ للوحة.
    const sketch = board.snapshot().code;
    assert.match(sketch, /void setup\(\)/);
    assert.match(sketch, /Servo servo9;/);
    assert.match(sketch, /Servo servo12;|digitalWrite\(12, HIGH\)/);

    // التبويب يطلب ظهوره من الكتل، لا العكس.
    const beforeCode = board.tabRequest;
    blocks.showCode();
    assert.equal(board.tabRequest > beforeCode, true);
    assert.equal(board.snapshot().view, 'code');
    board.setView('board');
});

test('with a cable every number comes back from the board', () => {
    const blocks = new NgArduinoBlocks({});
    const board = blocks.board;
    const sent = [];
    board.link = {connected: true, send: line => sent.push(line), disconnect: async () => {}};

    // الكتابة تخرج على السلك ثم نطلب بثّ الطرف: المستوى يصل من العتاد.
    blocks.setLed({PIN: '13', ACTION: 'أضِئ'});
    assert.deepEqual(sent.slice(0, 2), ['W 13 1', 'G 13']);
    assert.deepEqual(board.snapshot().pins, {}, 'لم نصل إلى مستوى قبل أن تبثّه اللوحة');
    board._onLinkEvent({type: 'digital', pin: '13', value: 1});
    assert.equal(board.snapshot().pins['13'], 1);
    assert.equal(blocks.readDigital({PIN: '13'}), 1);

    // Analog: السؤال يخرج على السلك، والجواب من البثّ.
    assert.equal(blocks.readAnalog({PIN: 'A0'}), '', 'no value before the board answers');
    assert.equal(sent[sent.length - 1], 'V A0');
    board._onLinkEvent({type: 'analog', pin: 'A0', value: 700});
    assert.equal(blocks.readAnalog({PIN: 'A0'}), 700);

    // المسافة والمؤازر.
    assert.equal(blocks.measure(), '');
    assert.equal(sent[sent.length - 1], 'D');
    board._onLinkEvent({type: 'distance', value: 63});
    assert.equal(blocks.measure(), 63);
    assert.equal(blocks.setServo({ANGLE: 120}), 120);
    assert.equal(board.snapshot().servoAngle, 120);

    // المراقب لا يكتب سطرًا حتى تعيده اللوحة.
    blocks.serial({TEXT: 'الطرف 13 مرتفع'});
    assert.equal(sent[sent.length - 1], 'M الطرف 13 مرتفع');
    assert.equal(board.snapshot().log.length, 0);
    board._onLinkEvent({type: 'text', text: 'الطرف 13 مرتفع'});
    const lines = board.snapshot().log;
    assert.match(lines[0].clock, /^\d{2}:\d{2}$/);
    assert.equal(lines[0].text, 'الطرف 13 مرتفع');

    // وعند فصل السلك يُمحى كل شيء: لا حالة قديمة تُعرض كأنها حاضرة.
    board._onLinkEvent({type: 'disconnected'});
    const snap = board.snapshot();
    assert.deepEqual(snap.pins, {});
    assert.equal(snap.servoAngle, null);
    assert.equal(snap.distance, null);
    assert.match(snap.notice, /انفصل السلك/);
});

test('the firmware the teacher uploads speaks the same protocol', () => {
    const ino = fs.readFileSync(
        path.join(process.cwd(), 'static/firmware/ng-arduino.ino'),
        'utf8'
    );
    for (const command of ['"W"', '"S"', '"T"', '"V"', '"G"', '"D"', '"M"']) {
        assert.ok(ino.includes(command), `the sketch does not handle ${command}`);
    }
    assert.ok(ino.includes('9600'), 'the sketch must use the baud rate the editor opens');
    assert.ok(ino.includes('Serial.print("V A")'), 'the sketch must stream analog pins');
});

test('nothing in the extension library is fetched from the internet', () => {
    const files = [
        'src/containers/extension-library.jsx',
        'src/lib/libraries/extensions/index.jsx'
    ];
    for (const file of files) {
        const source = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
        assert.equal(
            /fetch\(|extensions\.turbowarp\.org|extensions-v0\.json/.test(source),
            false,
            `${file} must not reach the network`
        );
    }
});

test('the TurboWarp additions have Arabic, and the editor has no fallback left', () => {
    const arabic = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), 'src/lib/tw-translations/ng-tw-ar.json'), 'utf8')
    );
    const required = [
        'tw.customReporters.name',
        'tw.customReporters.description',
        'tw.twExtension.name',
        'tw.twExtension.description',
        'tw.customExtension.name',
        'tw.customExtension.description',
        'tw.blocks.lastKeyPressed',
        'tw.blocks.buttonIsDown',
        'tw.blocks.mouseButton.primary',
        'tw.blocks.mouseButton.middle',
        'tw.blocks.mouseButton.secondary',
        'tw.pen.stageSelected'
    ];
    for (const id of required) {
        assert.ok(arabic[id], `${id} has no Arabic`);
    }

    // And they actually reach the editor: the merge that runs at boot must leave
    // them in the Arabic bundle, or the cards fall back to English again.
    const editorMessages = {ar: {}, en: {}, 'es-419': {}};
    addAdditionalTranslations(editorMessages);
    for (const id of required) {
        assert.equal(editorMessages.ar[id], arabic[id], `${id} did not survive the merge`);
    }
});

test('the chip at the top says grey, green, or nothing at all', () => {
    // لا إضافة ⇒ لا أيقونة: المحرّر يبقى كما هو لمن لا يستعمل الأردوينو.
    assert.equal(statusOf({connected: false}, false).visible, false);

    // إضافة بلا سلك: رمادية، وإجراءها «اختر جهازًا».
    const off = statusOf({connected: false, supported: true}, true);
    assert.equal(off.visible, true);
    assert.equal(off.tone, 'off');
    assert.equal(off.action, 'اختر جهازًا');
    assert.equal(off.canChoose, true);
    assert.match(off.hint, /تتحوّل الأيقونة إلى الأخضر/);

    // منفذ مفتوح: خضراء، وإجراءها «افصل»، ولا اختيار جهاز جديد فوق اتصال قائم.
    const on = statusOf({connected: true, supported: true}, true);
    assert.equal(on.tone, 'on');
    assert.equal(on.action, 'افصل اللوحة');
    assert.equal(on.canChoose, false);
    assert.equal(on.label, 'الأردوينو موصول');

    // متصفّح لا يدعم Web Serial: لا زرّ اختيار، والسبب مكتوب.
    const unsupported = statusOf({connected: false, supported: false, error: 'unsupported'}, true);
    assert.equal(unsupported.canChoose, false);
    assert.equal(unsupported.detail, ARDUINO_MESSAGES.unsupported);

    // أثناء انتظار النافذة: مشغولة، والسبب «ننتظر اختيارك».
    const waiting = statusOf({connected: false, supported: true, connecting: true}, true);
    assert.equal(waiting.busy, true);
    assert.match(waiting.detail, /ننتظر/);

    // الاختيار الملغى له جملة، لا صمت.
    assert.match(ARDUINO_MESSAGES.cancelled, /لم تختر جهازًا/);
});

test('the board tab keeps no connection UI of its own', () => {
    const panel = fs.readFileSync(
        path.join(process.cwd(), 'src/components/ng-arduino-panel/ng-arduino-panel.jsx'),
        'utf8'
    );
    // لا زرّ اتصال ولا حالة سلك في الأسفل: المكان الوحيد هو الأيقونة أعلى المسرح.
    for (const forbidden of [
        'اختر جهازًا', 'لا لوحة موصولة', '_onConnect', 'أيقونة الأردوينو أعلى الشاشة',
        // ولا تكرار لسبب الفشل: البطاقة تقوله مرة واحدة
        'ARDUINO_MESSAGES', 'لم تختر جهازًا', 'footerText'
    ]) {
        assert.equal(panel.includes(forbidden), false, `the panel still carries «${forbidden}»`);
    }
    // ويبقى ما يخصّ التبويب فعلًا: الشيفرة المكافئة والمراقب والسكتش.
    for (const kept of ['الشيفرة المكافئة', 'المراقب التسلسلي', 'ng-arduino.ino']) {
        assert.ok(panel.includes(kept), `the panel lost «${kept}»`);
    }
});

test('the connection chip lives in the stage header, not in a panel', () => {
    const header = fs.readFileSync(
        path.join(process.cwd(), 'src/components/stage-header/stage-header.jsx'),
        'utf8'
    );
    const menuBar = fs.readFileSync(
        path.join(process.cwd(), 'src/components/menu-bar/menu-bar.jsx'),
        'utf8'
    );
    assert.ok(header.includes('<NgArduinoStatus'), 'the chip must be in the stage header');
    assert.equal(menuBar.includes('NgArduinoStatus'), false, 'and only there');
});

test('a reason is said once, then cleared instead of hanging in the window', () => {
    const blocks = new NgArduinoBlocks({});
    const board = blocks.board;

    board.error = 'cancelled';
    assert.equal(board.snapshot().error, 'cancelled');
    board.acknowledgeError();
    assert.equal(board.snapshot().error, '', 'قراءة السبب تمحوه');
    assert.equal(board.snapshot().log.length, 0, 'ولا تكتب شيئًا في المراقب');

    // ونصّ الامتناع يدلّ على الأيقونة، لا على زرّ «اتصل» لم يبق له وجود.
    blocks.setPin({PIN: '13', LEVEL: 'مرتفعًا'});
    const notice = board.snapshot().notice;
    assert.match(notice, /أيقونة الأردوينو بجانب العلم الأخضر/);
    assert.equal(notice.includes('«اتصل باللوحة»'), false);
});
