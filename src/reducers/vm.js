import VM from 'scratch-vm';
import storage from '../lib/storage';
import {MAXIMUM_CLOUD_VARIABLES} from '../lib/tw-cloud-limits';
import NgAiExtension from '../lib/extensions/ng-ai';

const SET_VM = 'scratch-gui/vm/SET_VM';
const defaultVM = new VM();
defaultVM.runtime.setMaxListeners(0);
defaultVM.setCompatibilityMode(true);
defaultVM.runtime.cloudOptions.limit = MAXIMUM_CLOUD_VARIABLES;
defaultVM.attachStorage(storage);

// The academy's AI blocks («الذكاء الاصطناعي») are part of the editor itself:
// registered as a builtin so the category is always in the palette, works
// offline, and projects never store a URL for it.
defaultVM.extensionManager.addBuiltinExtension('ngAI', NgAiExtension);
defaultVM.extensionManager.loadExtensionIdSync('ngAI');
const initialState = defaultVM;

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case SET_VM:
        return action.vm;
    default:
        return state;
    }
};
const setVM = function (vm) {
    return {
        type: SET_VM,
        vm: vm
    };
};

export {
    reducer as default,
    initialState as vmInitialState,
    setVM
};
