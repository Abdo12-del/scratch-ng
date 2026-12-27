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
import * as fileStore from '../src/lib/extensions/ng-file-store';
import addAdditionalTranslations from '../src/lib/tw-translations/index.js';

const expectedBlockCounts = {
    ngAI: 14,
    ngCamera: 21,
    ngVoice: 10,
    ngArabic: 12,
    ngRobot: 11,
    ngFiles: 8,
    ngClipboard: 4
};

const classes = {
    ngAI: NgAiBlocks,
    ngCamera: NgCameraBlocks,
    ngVoice: NgVoiceBlocks,
    ngArabic: NgArabicBlocks,
    ngRobot: NgRobotBlocks,
    ngFiles: NgFilesBlocks,
    ngClipboard: NgClipboardBlocks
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

test('the palette holds 80 blocks, spread over seven categories', () => {
    let total = 0;
    for (const [id, expected] of Object.entries(expectedBlockCounts)) {
        const blocks = blocksOf(infoOf(id));
        assert.equal(blocks.length, expected, `${id} block count`);
        total += blocks.length;
    }
    assert.equal(total, 80);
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
