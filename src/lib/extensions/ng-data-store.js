/**
 * «البيانات» — the engine under the data category: named keys, and tables made
 * of records and fields.
 *
 * Two levels live here on purpose, because they teach two different ideas:
 *
 * - a **key** answers «what is my highest score?» — one value, remembered by
 *   name, which is the smallest possible database and the first one a child
 *   meets (App Inventor calls it TinyDB);
 * - a **table** answers «who passed, sorted by grade?» — records (rows) and
 *   fields (columns), which is what a real app stores (App Lab calls it table
 *   data storage).
 *
 * Everything stays on the device: `localStorage` holds the tables as JSON, and a
 * plain Map stands in when there is no browser (unit tests). No server, no
 * account, nothing leaves the child's machine.
 *
 * Reading never throws. A table that was never created is an empty list, an
 * unknown field is an empty cell, and a record number past the end is an empty
 * card, because a red error block in a nine-year-old's project teaches nothing.
 */

const PREFIX = 'ng-data:';
const TABLE_PREFIX = `${PREFIX}table:`;
const KEY_PREFIX = `${PREFIX}key:`;
const TABLE_INDEX = `${PREFIX}__tables`;
const KEY_INDEX = `${PREFIX}__keys`;

// Enough for a classroom project, small enough that one runaway loop cannot
// fill the browser's storage and break every other project on the device.
const LIMITS = {
    tables: 12,
    rows: 500,
    fields: 12
};

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

const memory = new Map();

const memoryBackend = () => ({
    getItem: key => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, String(value)),
    removeItem: key => memory.delete(key),
    get length () {
        return memory.size;
    },
    key: index => {
        const keys = Array.from(memory.keys());
        return index < keys.length ? keys[index] : null;
    }
});

let backend = null;

const storage = () => {
    if (backend) return backend;
    try {
        if (typeof localStorage !== 'undefined' && localStorage) {
            backend = localStorage;
            return backend;
        }
    } catch (e) {
        // Private mode can throw on access; fall back to memory.
    }
    backend = memoryBackend();
    return backend;
};

const clean = value => String(value === undefined || value === null ? '' : value).trim();

const textOf = value => String(value === undefined || value === null ? '' : value);

/**
 * Children type ٩ as often as 9, and a list separated by «،» as often as by a
 * comma. Both are accepted everywhere a number or a list is expected.
 * @param {*} value anything the child typed
 * @returns {string} the same text with western digits
 */
const normalizeDigits = value => textOf(value)
    .replace(/[٠-٩]/g, digit => String(ARABIC_DIGITS.indexOf(digit)))
    .replace(/٫/g, '.');

/**
 * @param {*} value a cell
 * @returns {number|null} the number it holds, or null when it is not a number
 */
const toNumber = value => {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    const text = normalizeDigits(value).replace(/\s/g, '');
    if (!text || !/^-?(\d+(\.\d+)?|\.\d+)$/.test(text)) return null;
    return Number(text);
};

const collator = new Intl.Collator('ar', {numeric: true, sensitivity: 'base'});

/**
 * A record that was stored before a field existed has no value for it; the
 * palette shows an empty text rather than `undefined`.
 * @param {object} row one record
 * @param {string} column field name
 * @returns {*} the cell
 */
const cellOf = (row, column) => (row[column] === undefined ? '' : row[column]);

/**
 * Numbers compare as numbers, everything else as Arabic text, so «١٠ أكبر من ٩»
 * holds and «ليلى» comes before «نور».
 * @param {*} a left cell
 * @param {*} b right cell
 * @returns {number} -1, 0 or 1
 */
const compare = (a, b) => {
    const left = toNumber(a);
    const right = toNumber(b);
    if (left !== null && right !== null) return left === right ? 0 : (left < right ? -1 : 1);
    return collator.compare(textOf(a), textOf(b));
};

const rawOf = key => {
    try {
        const found = storage().getItem(key);
        return found === undefined ? null : found;
    } catch (e) {
        return null;
    }
};

const readJSON = (key, fallback) => {
    const raw = rawOf(key);
    if (raw === null) return fallback;
    try {
        const parsed = JSON.parse(raw);
        return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (e) {
        return fallback;
    }
};

const writeJSON = (key, value) => {
    try {
        storage().setItem(key, JSON.stringify(value));
        return true;
    } catch (e) {
        // A full disk in private mode, or a value too large: keep the project
        // running rather than throwing at a child.
        return false;
    }
};

/* ------------------------------------------------------------------ keys --- */

/**
 * @param {*} key the name the child typed
 * @returns {string} the storage key, or an empty string for a blank name
 */
const storageKeyOf = key => {
    const name = clean(key);
    return name ? `${KEY_PREFIX}${name}` : '';
};

/**
 * @returns {string[]} every key the project saved
 */
const keys = () => {
    const found = readJSON(KEY_INDEX, []);
    return Array.isArray(found) ? found.map(String) : [];
};

const rememberKey = name => {
    const all = keys();
    if (all.includes(name)) return;
    writeJSON(KEY_INDEX, all.concat([name]));
};

/**
 * @param {*} key name of the value
 * @param {*} value anything JSON can hold: number, text, list, table row
 * @returns {boolean} whether it was stored
 */
const saveValue = (key, value) => {
    const name = clean(key);
    if (!name) return false;
    if (!writeJSON(storageKeyOf(name), value)) return false;
    rememberKey(name);
    return true;
};

/**
 * @param {*} key name of the value
 * @param {*} fallback answer when the key was never saved
 * @returns {*} the saved value, or the fallback
 */
const valueOf = (key, fallback) => {
    const name = clean(key);
    if (!name) return fallback;
    const stored = rawOf(storageKeyOf(name));
    if (stored === null) return fallback;
    return readJSON(storageKeyOf(name), fallback);
};

/**
 * @param {*} key name of the value
 * @returns {boolean} whether the key has something saved under it
 */
const hasKey = key => {
    const name = clean(key);
    return Boolean(name) && rawOf(storageKeyOf(name)) !== null;
};

/**
 * @param {*} key name of the value
 */
const deleteKey = key => {
    const name = clean(key);
    if (!name) return;
    try {
        storage().removeItem(storageKeyOf(name));
    } catch (e) {
        // Nothing to remove if the browser refuses the call.
    }
    writeJSON(KEY_INDEX, keys().filter(each => each !== name));
};

/* ---------------------------------------------------------------- tables --- */

/**
 * Split «الاسم، الدرجة» into fields. Accepts an actual list too.
 * @param {*} input a list or a separated string
 * @returns {string[]} unique, trimmed, non-empty names
 */
const splitList = input => {
    const parts = Array.isArray(input) ?
        input.map(clean) :
        normalizeDigits(input).split(/[،,;\n]+/).map(clean);
    const out = [];
    for (const part of parts) {
        if (part && !out.includes(part)) out.push(part);
    }
    return out;
};

const tableKey = name => `${TABLE_PREFIX}${clean(name)}`;

/**
 * @returns {string[]} every table the project has
 */
const tables = () => {
    const found = readJSON(TABLE_INDEX, []);
    return Array.isArray(found) ? found.map(String) : [];
};

const rememberTable = name => {
    const all = tables();
    if (all.includes(name)) return;
    writeJSON(TABLE_INDEX, all.concat([name]));
};

const blankTable = columns => ({
    columns: columns.slice(0, LIMITS.fields),
    rows: []
});

/**
 * The table as stored. Never null: an unknown name gives an empty table so the
 * reading blocks can answer instead of failing.
 * @param {*} name table name
 * @returns {{columns: string[], rows: object[]}} the stored table
 */
const table = name => {
    const stored = readJSON(tableKey(name), null);
    if (!stored || !Array.isArray(stored.columns) || !Array.isArray(stored.rows)) return blankTable([]);
    return stored;
};

const saveTable = (name, value) => writeJSON(tableKey(name), value);

/**
 * Create a table, or add the missing fields to one that already exists. Running
 * the green flag twice must not wipe a class' records, so this is idempotent.
 * @param {*} name table name
 * @param {*} fields a list or «الاسم، الدرجة»
 * @returns {boolean} whether the table exists afterwards
 */
const createTable = (name, fields) => {
    const tableName = clean(name);
    if (!tableName) return false;
    const columns = splitList(fields);
    const existing = tables().includes(tableName) ? table(tableName) : null;
    if (existing) {
        for (const column of columns) {
            if (!existing.columns.includes(column) && existing.columns.length < LIMITS.fields) {
                existing.columns.push(column);
            }
        }
        return saveTable(tableName, existing);
    }
    if (tables().length >= LIMITS.tables || columns.length === 0) return false;
    if (!saveTable(tableName, blankTable(columns))) return false;
    rememberTable(tableName);
    return true;
};

/**
 * @param {*} name table name
 */
const dropTable = name => {
    const tableName = clean(name);
    if (!tableName) return;
    try {
        storage().removeItem(tableKey(tableName));
    } catch (e) {
        // Nothing to remove if the browser refuses the call.
    }
    writeJSON(TABLE_INDEX, tables().filter(each => each !== tableName));
};

/**
 * @param {*} name table name
 * @param {*} values a list or «ليلى، 9», matched to the fields in order
 * @returns {number} the record number (1, 2, 3 …), or 0 when nothing was added
 */
const addRecord = (name, values) => {
    const tableName = clean(name);
    if (!tableName || !tables().includes(tableName)) return 0;
    const current = table(tableName);
    if (current.columns.length === 0 || current.rows.length >= LIMITS.rows) return 0;
    const cells = Array.isArray(values) ? values : splitList(values);
    const record = {};
    current.columns.forEach((column, index) => {
        record[column] = index < cells.length ? cells[index] : '';
    });
    current.rows.push(record);
    if (!saveTable(tableName, current)) return 0;
    return current.rows.length;
};

/**
 * @param {*} name table name
 * @returns {Array<Array<*>>} every record as a list of its cells
 */
const records = name => {
    const current = table(name);
    return current.rows.map(row => current.columns.map(column => cellOf(row, column)));
};

/**
 * @param {*} name table name
 * @returns {number} how many records it holds
 */
const count = name => table(name).rows.length;

/**
 * @param {*} name table name
 * @param {*} field column name
 * @returns {Array<*>} that column, top to bottom
 */
const column = (name, field) => {
    const columnName = clean(field);
    const current = table(name);
    if (!current.columns.includes(columnName)) return [];
    return current.rows.map(row => (row[columnName] === undefined ? '' : row[columnName]));
};

const MATCHES = {
    eq: (cell, value) => compare(cell, value) === 0,
    neq: (cell, value) => compare(cell, value) !== 0,
    gt: (cell, value) => compare(cell, value) > 0,
    lt: (cell, value) => compare(cell, value) < 0,
    contains: (cell, value) => textOf(cell).toLowerCase().includes(textOf(value).toLowerCase()),
    starts: (cell, value) => textOf(cell).toLowerCase().startsWith(textOf(value).toLowerCase())
};

/**
 * Records where one field matches a value — the «where» of a real query.
 * @param {*} name table name
 * @param {*} field column name
 * @param {string} op one of eq, neq, gt, lt, contains, starts
 * @param {*} value what to compare with
 * @returns {Array<Array<*>>} the matching records, as lists
 */
const find = (name, field, op, value) => {
    const current = table(name);
    const columnName = clean(field);
    const test = MATCHES[op] || MATCHES.eq;
    if (!current.columns.includes(columnName)) return [];
    return current.rows
        .filter(row => test(cellOf(row, columnName), value))
        .map(row => current.columns.map(each => cellOf(row, each)));
};

/**
 * @param {*} name table name
 * @param {*} row record number, counting from 1 like a Scratch list
 * @param {*} field column name
 * @returns {*} that cell, or an empty text
 */
const cell = (name, row, field) => {
    const current = table(name);
    const columnName = clean(field);
    const index = Math.round(Number(normalizeDigits(row))) - 1;
    if (!current.columns.includes(columnName)) return '';
    if (!Number.isFinite(index) || index < 0 || index >= current.rows.length) return '';
    const value = current.rows[index][columnName];
    return value === undefined ? '' : value;
};

/**
 * @param {*} name table name
 * @param {*} row record number, counting from 1
 * @param {*} field column name
 * @param {*} value the new cell
 * @returns {boolean} whether the record was found and saved
 */
const setCell = (name, row, field, value) => {
    const tableName = clean(name);
    const current = table(tableName);
    const columnName = clean(field);
    const index = Math.round(Number(normalizeDigits(row))) - 1;
    if (!tableName || !columnName) return false;
    if (!Number.isFinite(index) || index < 0 || index >= current.rows.length) return false;
    if (!current.columns.includes(columnName)) {
        if (current.columns.length >= LIMITS.fields) return false;
        current.columns.push(columnName);
    }
    current.rows[index][columnName] = Array.isArray(value) ? value.join('، ') : textOf(value);
    return saveTable(tableName, current);
};

/**
 * @param {*} name table name
 * @param {*} row record number, counting from 1
 * @returns {boolean} whether a record was there to delete
 */
const deleteRecord = (name, row) => {
    const tableName = clean(name);
    const current = table(tableName);
    const index = Math.round(Number(normalizeDigits(row))) - 1;
    if (!tableName || !Number.isFinite(index) || index < 0 || index >= current.rows.length) return false;
    current.rows.splice(index, 1);
    return saveTable(tableName, current);
};

/**
 * The same records, ordered by one field.
 * @param {*} name table name
 * @param {*} field column name
 * @param {string} order 'asc' or 'desc'
 * @returns {Array<Array<*>>} the sorted records, as lists
 */
const sorted = (name, field, order) => {
    const current = table(name);
    const columnName = clean(field);
    if (!current.columns.includes(columnName)) return [];
    const direction = order === 'desc' ? -1 : 1;
    const rows = current.rows.slice().sort((a, b) =>
        direction * compare(cellOf(a, columnName), cellOf(b, columnName)));
    return rows.map(row => current.columns.map(column => cellOf(row, column)));
};

/**
 * One record written the way a person reads it, ready for «قُل».
 * @param {*} name table name
 * @param {*} row record number, counting from 1
 * @returns {string} «الاسم: ليلى · الدرجة: 9», or an empty text
 */
const card = (name, row) => {
    const current = table(name);
    const index = Math.round(Number(normalizeDigits(row))) - 1;
    if (!Number.isFinite(index) || index < 0 || index >= current.rows.length) return '';
    return current.columns
        .map(column => `${column}: ${cellOf(current.rows[index], column)}`)
        .join(' · ');
};

/** Forget every table and key this project stored. */
const reset = () => {
    try {
        const found = storage();
        const count = found.length || 0;
        const found_keys = [];
        for (let i = 0; i < count; i++) {
            const key = found.key(i);
            if (key && key.startsWith(PREFIX)) found_keys.push(key);
        }
        for (const key of found_keys) found.removeItem(key);
    } catch (e) {
        // A backend that cannot be listed is a backend that holds nothing.
    }
    memory.clear();
    backend = null;
};

export {
    LIMITS,
    ARABIC_DIGITS,
    normalizeDigits,
    toNumber,
    compare,
    keys,
    saveValue,
    valueOf,
    hasKey,
    deleteKey,
    tables,
    table,
    createTable,
    dropTable,
    addRecord,
    records,
    count,
    column,
    find,
    cell,
    setCell,
    deleteRecord,
    sorted,
    card,
    reset
};
