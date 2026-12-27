/**
 * Ng file store — named text files that live on the child's device.
 *
 * No server, no directory listing, no paths: a file is a name and a string, kept
 * in the browser's local storage. That is enough for the classroom cases that
 * matter (a diary, a score table, a word list built by the project itself) and it
 * cannot touch anything of the child's computer, which is the point.
 *
 * `localStorage` is replaced by a plain Map when the code runs outside a browser
 * (unit tests), so the store is testable without a DOM.
 */

const PREFIX = 'ng-files:';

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

const keyOf = name => `${PREFIX}${String(name === undefined || name === null ? '' : name).trim()}`;

/**
 * @param {string} name name the child typed
 * @returns {boolean} whether a file with that name exists
 */
const has = name => {
    const key = keyOf(name);
    return key !== PREFIX && storage().getItem(key) !== null;
};

/**
 * @param {string} name file name
 * @returns {string} the file body, or an empty string
 */
const read = name => {
    const value = storage().getItem(keyOf(name));
    return value === null || value === undefined ? '' : String(value);
};

/**
 * @param {string} name file name
 * @param {string} text new body
 */
const write = (name, text) => {
    if (keyOf(name) === PREFIX) return;
    storage().setItem(keyOf(name), text === undefined || text === null ? '' : String(text));
};

/**
 * @param {string} name file name
 * @param {string} text text to append
 */
const append = (name, text) => {
    write(name, read(name) + (text === undefined || text === null ? '' : String(text)));
};

/**
 * @param {string} name file name
 */
const remove = name => {
    if (keyOf(name) === PREFIX) return;
    storage().removeItem(keyOf(name));
};

/**
 * Every name the project saved, in the order the backend returns them.
 * @returns {string[]} file names
 */
const names = () => {
    const out = [];
    const found = storage();
    const count = found.length || 0;
    for (let i = 0; i < count; i++) {
        const key = found.key(i);
        if (key && key.startsWith(PREFIX)) out.push(key.slice(PREFIX.length));
    }
    return out;
};

/** Forget everything, used by the tests. */
const reset = () => {
    memory.clear();
    backend = null;
};

export {
    has,
    read,
    write,
    append,
    remove,
    names,
    reset
};
