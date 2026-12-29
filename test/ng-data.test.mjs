/**
 * «البيانات» — keys, tables and records.
 *
 * The promises these tests keep:
 *
 * 1. a table is idempotent: running the green flag again never wipes a class'
 *    records, it only adds the fields that were missing;
 * 2. every read hands back a plain Scratch list, so the palette needs no new
 *    display or loop blocks;
 * 3. numbers compare as numbers even when the child typed ٩ or ١٠, and Arabic
 *    text sorts by `Intl.Collator`, not by code point;
 * 4. nothing throws: an unknown table, field or record number answers with an
 *    empty list, an empty cell or an empty card.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import NgDataBlocks from '../src/lib/extensions/ng-data';
import * as data from '../src/lib/extensions/ng-data-store';
import * as panel from '../src/lib/extensions/ng-data-panel-store';

const fresh = () => {
    data.reset();
    return new NgDataBlocks();
};

const seed = blocks => {
    blocks.createTable({TABLE: 'طلاب', FIELDS: 'الاسم، الدرجة'});
    blocks.addRecord({TABLE: 'طلاب', VALUES: 'ليلى، 9'});
    blocks.addRecord({TABLE: 'طلاب', VALUES: 'سامي، ٦'});
    blocks.addRecord({TABLE: 'طلاب', VALUES: 'نور، 8'});
};

test('the category is called البيانات and holds eighteen blocks', () => {
    const info = fresh().getInfo();
    assert.equal(info.id, 'ngData');
    assert.equal(info.name, 'البيانات');
    assert.match(info.color1, /^#[0-9A-F]{6}$/i);
    const blocks = info.blocks.filter(block => typeof block === 'object');
    assert.equal(blocks.length, 18);
    for (const block of blocks) {
        assert.match(block.text, /[\u0600-\u06FF]/, `${block.opcode} is not Arabic`);
        assert.equal(typeof new NgDataBlocks()[block.opcode], 'function', `${block.opcode} has no method`);
    }
});

test('the two menus offer the choices a record needs, and nothing more', () => {
    const {menus} = fresh().getInfo();
    assert.deepEqual(menus.OP.items.map(item => item.value), ['eq', 'neq', 'gt', 'lt', 'contains', 'starts']);
    assert.deepEqual(menus.ORDER.items.map(item => item.value), ['asc', 'desc']);
    for (const menu of Object.values(menus)) {
        for (const item of menu.items) {
            assert.match(item.text, /[\u0600-\u06FF]/, `${item.value} is not Arabic`);
        }
    }
});

test('a key remembers a value, answers a fallback, and forgets on request', () => {
    const blocks = fresh();
    assert.equal(blocks.hasKey({KEY: 'أعلى نتيجة'}), false);
    assert.equal(blocks.valueOf({KEY: 'أعلى نتيجة', FALLBACK: 'لا شيء'}), 'لا شيء');
    blocks.saveValue({KEY: 'أعلى نتيجة', VALUE: '12'});
    assert.equal(blocks.hasKey({KEY: 'أعلى نتيجة'}), true);
    assert.equal(blocks.valueOf({KEY: 'أعلى نتيجة', FALLBACK: '0'}), '12');
    blocks.saveValue({KEY: 'اللاعب', VALUE: 'ليلى'});
    assert.deepEqual(blocks.keyList().sort(), ['أعلى نتيجة', 'اللاعب'].sort());
    blocks.deleteKey({KEY: 'أعلى نتيجة'});
    assert.equal(blocks.hasKey({KEY: 'أعلى نتيجة'}), false);
    assert.deepEqual(blocks.keyList(), ['اللاعب']);
    data.reset();
});

test('a key keeps numbers as numbers, so a score comes back to math', () => {
    const blocks = fresh();
    blocks.saveValue({KEY: 'أعلى نتيجة', VALUE: 12});
    assert.equal(blocks.valueOf({KEY: 'أعلى نتيجة', FALLBACK: '0'}), 12);
    blocks.saveValue({KEY: 'قائمة', VALUE: ['أ', 'ب']});
    assert.deepEqual(blocks.valueOf({KEY: 'قائمة', FALLBACK: ''}), ['أ', 'ب']);
    data.reset();
});

test('creating a table twice keeps its records and adds the missing field', () => {
    const blocks = fresh();
    blocks.createTable({TABLE: 'طلاب', FIELDS: 'الاسم، الدرجة'});
    blocks.addRecord({TABLE: 'طلاب', VALUES: 'ليلى، 9'});
    blocks.createTable({TABLE: 'طلاب', FIELDS: 'الاسم، الدرجة، الفصل'});
    assert.equal(blocks.countRecords({TABLE: 'طلاب'}), 1);
    blocks.addRecord({TABLE: 'طلاب', VALUES: 'سامي، 6، ب'});
    assert.deepEqual(data.records('طلاب'), [['ليلى', '9', ''], ['سامي', '6', 'ب']]);
    data.reset();
});

test('records come back as a list of lists, in the order of the fields', () => {
    const blocks = fresh();
    seed(blocks);
    // ٦ is stored as 6: digits are normalised on the way in, so math works.
    assert.deepEqual(blocks.records({TABLE: 'طلاب'}), [['ليلى', '9'], ['سامي', '6'], ['نور', '8']]);
    assert.equal(blocks.countRecords({TABLE: 'طلاب'}), 3);
    assert.equal(Array.isArray(blocks.records({TABLE: 'طلاب'})[0]), true);
    data.reset();
});

test('a column is one flat list, ready for a list monitor or a loop', () => {
    const blocks = fresh();
    seed(blocks);
    assert.deepEqual(blocks.columnOf({TABLE: 'طلاب', FIELD: 'الدرجة'}), ['9', '6', '8']);
    assert.deepEqual(blocks.columnOf({TABLE: 'طلاب', FIELD: 'لا يوجد'}), []);
    data.reset();
});

test('where filters by number, by text, and by «contains»', () => {
    const blocks = fresh();
    seed(blocks);
    assert.deepEqual(blocks.find({TABLE: 'طلاب', FIELD: 'الدرجة', OP: 'gt', VALUE: '7'}),
        [['ليلى', '9'], ['نور', '8']]);
    assert.deepEqual(blocks.find({TABLE: 'طلاب', FIELD: 'الدرجة', OP: 'eq', VALUE: '٦'}),
        [['سامي', '6']]);
    assert.deepEqual(blocks.find({TABLE: 'طلاب', FIELD: 'الاسم', OP: 'contains', VALUE: 'و'}),
        [['نور', '8']]);
    assert.deepEqual(blocks.find({TABLE: 'طلاب', FIELD: 'الاسم', OP: 'starts', VALUE: 'ل'}),
        [['ليلى', '9']]);
    assert.deepEqual(blocks.find({TABLE: 'طلاب', FIELD: 'الاسم', OP: 'neq', VALUE: 'ليلى'}),
        [['سامي', '6'], ['نور', '8']]);
    assert.deepEqual(blocks.find({TABLE: 'طلاب', FIELD: 'لا يوجد', OP: 'eq', VALUE: 'x'}), []);
    data.reset();
});

test('ten is bigger than nine, even when the child typed ٩', () => {
    assert.equal(data.compare('١٠', '9'), 1);
    assert.equal(data.compare('9', 10), -1);
    assert.equal(data.compare('٫٥', '0.5'), 0);
    assert.equal(data.toNumber('ليلى'), null);
    assert.equal(data.toNumber('١٢٣'), 123);
    data.reset();
});

test('sorting is numeric where it can be, and Arabic where it cannot', () => {
    const blocks = fresh();
    seed(blocks);
    blocks.addRecord({TABLE: 'طلاب', VALUES: 'آمنة، 10'});
    assert.deepEqual(blocks.sortedRecords({TABLE: 'طلاب', FIELD: 'الدرجة', ORDER: 'desc'}),
        [['آمنة', '10'], ['ليلى', '9'], ['نور', '8'], ['سامي', '6']]);
    assert.deepEqual(blocks.sortedRecords({TABLE: 'طلاب', FIELD: 'الدرجة', ORDER: 'asc'}),
        [['سامي', '6'], ['نور', '8'], ['ليلى', '9'], ['آمنة', '10']]);
    // آمنة، سامي، ليلى، نور: Arabic collation puts the alef forms first.
    assert.deepEqual(
        blocks.sortedRecords({TABLE: 'طلاب', FIELD: 'الاسم', ORDER: 'asc'}).map(row => row[0]),
        ['آمنة', 'سامي', 'ليلى', 'نور'].slice().sort((a, b) => new Intl.Collator('ar').compare(a, b))
    );
    data.reset();
});

test('a record is counted from one, like a Scratch list', () => {
    const blocks = fresh();
    seed(blocks);
    assert.equal(blocks.fieldOfRecord({TABLE: 'طلاب', FIELD: 'الاسم', ROW: 1}), 'ليلى');
    assert.equal(blocks.fieldOfRecord({TABLE: 'طلاب', FIELD: 'الاسم', ROW: '٢'}), 'سامي');
    assert.equal(blocks.fieldOfRecord({TABLE: 'طلاب', FIELD: 'الاسم', ROW: 9}), '');
    assert.equal(blocks.fieldOfRecord({TABLE: 'طلاب', FIELD: 'الاسم', ROW: 0}), '');
    assert.equal(blocks.recordCard({TABLE: 'طلاب', ROW: 3}), 'الاسم: نور · الدرجة: 8');
    assert.equal(blocks.recordCard({TABLE: 'طلاب', ROW: 99}), '');
    data.reset();
});

test('changing a cell keeps the record in place, and deleting shifts the rest', () => {
    const blocks = fresh();
    seed(blocks);
    blocks.setFieldOfRecord({TABLE: 'طلاب', FIELD: 'الدرجة', ROW: 1, VALUE: '10'});
    assert.equal(blocks.fieldOfRecord({TABLE: 'طلاب', FIELD: 'الدرجة', ROW: 1}), '10');
    // A field the child typed that the table did not have yet is added, so a
    // corrected header never silently loses the value.
    blocks.setFieldOfRecord({TABLE: 'طلاب', FIELD: 'الفصل', ROW: 2, VALUE: 'ب'});
    assert.equal(blocks.fieldOfRecord({TABLE: 'طلاب', FIELD: 'الفصل', ROW: 2}), 'ب');
    assert.equal(blocks.fieldOfRecord({TABLE: 'طلاب', FIELD: 'الاسم', ROW: 2}), 'سامي');
    blocks.deleteRecord({TABLE: 'طلاب', ROW: 1});
    assert.equal(blocks.countRecords({TABLE: 'طلاب'}), 2);
    assert.equal(blocks.fieldOfRecord({TABLE: 'طلاب', FIELD: 'الاسم', ROW: 1}), 'سامي');
    data.reset();
});

test('nothing is invented for a table that was never created', () => {
    const blocks = fresh();
    assert.deepEqual(blocks.records({TABLE: 'لا يوجد'}), []);
    assert.deepEqual(blocks.columnOf({TABLE: 'لا يوجد', FIELD: 'الاسم'}), []);
    assert.deepEqual(blocks.find({TABLE: 'لا يوجد', FIELD: 'الاسم', OP: 'eq', VALUE: 'x'}), []);
    assert.deepEqual(blocks.sortedRecords({TABLE: 'لا يوجد', FIELD: 'الاسم', ORDER: 'asc'}), []);
    assert.equal(blocks.countRecords({TABLE: 'لا يوجد'}), 0);
    assert.equal(blocks.recordCard({TABLE: 'لا يوجد', ROW: 1}), '');
    // Adding to a table that does not exist is refused rather than guessed.
    assert.equal(data.addRecord('لا يوجد', 'ليلى، 9'), 0);
    data.reset();
});

test('a blank name falls back to the default table, and never makes a hidden key', () => {
    const blocks = fresh();
    // A child who empties the name field gets «طلاب», the same table the other
    // blocks default to, rather than a table with no name on it.
    blocks.createTable({TABLE: '   ', FIELDS: 'الاسم'});
    assert.deepEqual(data.tables(), ['طلاب']);
    // The engine itself refuses a blank name, which is what keeps the storage
    // free of unnamed leftovers.
    assert.equal(data.createTable('   ', 'الاسم'), false);
    assert.equal(data.saveValue('   ', 'x'), false);
    blocks.saveValue({KEY: '  ', VALUE: 'x'});
    assert.deepEqual(blocks.keyList(), []);
    data.reset();
});

test('the caps on tables, fields and records are enforced quietly', () => {
    const blocks = fresh();
    for (let i = 0; i < data.LIMITS.tables; i++) {
        blocks.createTable({TABLE: `جدول${i}`, FIELDS: 'الاسم'});
    }
    blocks.createTable({TABLE: 'جدول إضافي', FIELDS: 'الاسم'});
    assert.equal(data.tables().length, data.LIMITS.tables);

    const fields = [];
    for (let i = 0; i < data.LIMITS.fields + 3; i++) fields.push(`ح${i}`);
    blocks.createTable({TABLE: 'كبير', FIELDS: fields.join('، ')});
    assert.equal(data.tables().includes('كبير'), false, 'the table cap is already reached');

    blocks.dropTable({TABLE: 'جدول0'});
    blocks.createTable({TABLE: 'كبير', FIELDS: fields.join('، ')});
    assert.equal(data.column('كبير', 'ح0').length, 0);
    blocks.addRecord({TABLE: 'كبير', VALUES: fields.map((field, index) => `${index}`).join('، ')});
    assert.equal(data.records('كبير')[0].length, data.LIMITS.fields);
    data.reset();
});

test('a table and a key can be dropped without touching their neighbours', () => {
    const blocks = fresh();
    seed(blocks);
    blocks.createTable({TABLE: 'مهامي', FIELDS: 'المهمة، تمّت؟'});
    blocks.dropTable({TABLE: 'طلاب'});
    assert.deepEqual(data.tables(), ['مهامي']);
    assert.equal(blocks.countRecords({TABLE: 'مهامي'}), 0);
    blocks.saveValue({KEY: 'أ', VALUE: '1'});
    blocks.saveValue({KEY: 'ب', VALUE: '2'});
    blocks.deleteKey({KEY: 'أ'});
    assert.deepEqual(blocks.keyList(), ['ب']);
    data.reset();
});

test('«اعرض جدول» opens the window on the table the block names', () => {
    const blocks = fresh();
    assert.equal(panel.isOpen(), false);
    blocks.showTable({TABLE: 'نتائج'});
    assert.deepEqual(panel.snapshot(), {open: true, table: 'نتائج'});
    panel.closePanel();
    assert.equal(panel.isOpen(), false);
    // An emptied name field falls back to the default table, like every other
    // block in the category.
    blocks.showTable({TABLE: '  '});
    assert.equal(panel.snapshot().table, 'طلاب');
    panel.closePanel();
    assert.deepEqual(panel.snapshot(), {open: false, table: ''});
});

test('the window wakes the editor once per change, and stops when asked', () => {
    const seen = [];
    const stop = panel.subscribe(next => seen.push(next.open));
    panel.openPanel('طلاب');
    panel.closePanel();
    panel.closePanel();
    stop();
    panel.openPanel('طلاب');
    panel.closePanel();
    assert.deepEqual(seen, [true, false]);
});

test('the window is mounted over the editor, in the project\'s own modal style', () => {
    const gui = fs.readFileSync(path.join(process.cwd(), 'src/components/gui/gui.jsx'), 'utf8');
    assert.match(gui, /import NgDataPanel from '\.\.\/ng-data-panel\/ng-data-panel\.jsx'/);
    assert.match(gui, /<NgDataPanel \/>/);
    const component = fs.readFileSync(
        path.join(process.cwd(), 'src/components/ng-data-panel/ng-data-panel.jsx'), 'utf8');
    assert.match(component, /from '\.\.\/modal\/modal\.jsx'/, 'the window reuses the project modal');
    assert.match(component, /dir="rtl"/);
    assert.match(component, /subscribe\(/);
});
