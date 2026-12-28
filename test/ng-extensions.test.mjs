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
import * as fileStore from '../src/lib/extensions/ng-file-store';
import {ARDUINO_EXTENSION_ID} from '../src/lib/extensions/ng-arduino-board';
import addAdditionalTranslations from '../src/lib/tw-translations/index.js';

const expectedBlockCounts = {
    ngAI: 14,
    ngCamera: 21,
    ngVoice: 10,
    ngArabic: 12,
    ngRobot: 11,
    ngFiles: 8,
    ngClipboard: 4,
    ngArduino: 12
};

const classes = {
    ngAI: NgAiBlocks,
    ngCamera: NgCameraBlocks,
    ngVoice: NgVoiceBlocks,
    ngArabic: NgArabicBlocks,
    ngRobot: NgRobotBlocks,
    ngFiles: NgFilesBlocks,
    ngClipboard: NgClipboardBlocks,
    ngArduino: NgArduinoBlocks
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

test('the palette holds 92 blocks, spread over eight categories', () => {
    let total = 0;
    for (const [id, expected] of Object.entries(expectedBlockCounts)) {
        const blocks = blocksOf(infoOf(id));
        assert.equal(blocks.length, expected, `${id} block count`);
        total += blocks.length;
    }
    assert.equal(total, 92);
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
});

test('the board keeps the pin a part owns, and writes the sketch with it', () => {
    const blocks = new NgArduinoBlocks({});
    const board = blocks.board;
    assert.equal(blocks.isRunning(), false);
    const before = board.tabRequest;
    assert.equal(blocks.power({ACTION: 'شغّل'}), true);
    assert.equal(blocks.isRunning(), true);
    assert.equal(board.tabRequest > before, true, 'starting the board brings its tab up');

    // وكتلة «أظهر الشيفرة المكافئة» تطلب اللوح نفسه، على صفحة الشيفرة.
    const beforeCode = board.tabRequest;
    blocks.showCode();
    assert.equal(board.tabRequest > beforeCode, true);
    assert.equal(board.snapshot().view, 'code');
    board.setView('board');

    // الطرف 13 مصباح: الكتابة عليه تترك البصلة مضيئة، والقراءة تعيد ما كُتب.
    assert.equal(blocks.setLed({PIN: '13', ACTION: 'أضِئ'}), true);
    assert.equal(blocks.readDigital({PIN: '13'}), 1);
    assert.equal(board.snapshot().ledOn, true);
    assert.equal(blocks.setLed({PIN: '13', ACTION: 'أطفئ'}), false);
    assert.equal(blocks.readDigital({PIN: '13'}), 0);

    // المؤازر لا يقبل زاوية خارج 0..180.
    assert.equal(blocks.setServo({ANGLE: 240}), 180);
    assert.equal(board.snapshot().servoAngle, 180);

    // المقاومة المتغيّرة تُقرأ على A0، والحساس يعطي المسافة التي ضبطناها.
    board.setPot(700);
    assert.equal(blocks.readAnalog({PIN: 'A0'}), 700);
    board.setDistance(63);
    assert.equal(blocks.measure(), 63);

    // السجل والمراقب يقيسان الوقت من لحظة التشغيل.
    blocks.serial({TEXT: 'الطرف 13 مرتفع'});
    const lines = board.snapshot().log;
    assert.match(lines[lines.length - 1].clock, /^\d{2}:\d{2}$/);
    assert.equal(lines[lines.length - 1].text, 'الطرف 13 مرتفع');

    // الشيفرة المكافئة تحمل ما كتبناه، بأسماء أردوينو لا بأسمائنا.
    const sketch = board.snapshot().code;
    assert.match(sketch, /void setup\(\)/);
    assert.match(sketch, /Serial\.begin\(9600\)/);
    assert.match(sketch, /digitalWrite\(13, LOW\)/);
    assert.match(sketch, /servo9\.write\(180\)/);

    assert.equal(blocks.power({ACTION: 'أوقف'}), false);
    assert.equal(blocks.isRunning(), false);
    assert.equal(blocks.readDigital({PIN: '13'}), 0, 'stopping the board clears its pins');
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
