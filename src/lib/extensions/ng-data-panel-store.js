/**
 * «البيانات» — the window the data blocks open.
 *
 * A block runs inside the VM, the window is a React component in the editor's
 * tree, and the two must agree on one thing only: which table is on screen. A
 * module-level store with a `subscribe` is the smallest bridge that does that
 * without putting a new field in the GUI reducer (the reducer is shared with
 * upstream, and this window is ours alone).
 *
 * `openPanel` is called from `ng-data.js`, and the panel component subscribes
 * once. Nothing else in the editor reads this state, so an open project never
 * leaks a table name into a saved project.
 */

let state = {open: false, table: ''};

const listeners = new Set();

const emit = () => {
    for (const listener of listeners) listener(state);
};

/**
 * @param {*} table the table the block asked for; blank falls back to the
 * first table the project has, which the panel decides
 */
const openPanel = table => {
    const name = String(table === undefined || table === null ? '' : table).trim();
    state = {open: true, table: name};
    emit();
};

const closePanel = () => {
    if (!state.open) return;
    state = {open: false, table: ''};
    emit();
};

/**
 * @returns {boolean} whether the window is on screen
 */
const isOpen = () => state.open;

/**
 * @param {function} listener called with the new state after every change
 * @returns {function} call it to stop listening
 */
const subscribe = listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

/**
 * @returns {{open: boolean, table: string}} the current state
 */
const snapshot = () => state;

export {openPanel, closePanel, isOpen, subscribe, snapshot};
