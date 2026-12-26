import VM from 'scratch-vm';
import storage from '../lib/storage';
import {MAXIMUM_CLOUD_VARIABLES} from '../lib/tw-cloud-limits';
import NgAcademyExtension from '../lib/extensions/ng-academy';

const SET_VM = 'scratch-gui/vm/SET_VM';
const defaultVM = new VM();
defaultVM.runtime.setMaxListeners(0);
defaultVM.setCompatibilityMode(true);
defaultVM.runtime.cloudOptions.limit = MAXIMUM_CLOUD_VARIABLES;
defaultVM.attachStorage(storage);

// The academy's own blocks are part of the editor: registered as a builtin
// so they are always in the palette and projects never store a URL for them.
defaultVM.extensionManager.addBuiltinExtension('ngAcademy', NgAcademyExtension);
defaultVM.extensionManager.loadExtensionIdSync('ngAcademy');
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
