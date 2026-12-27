import VM from 'scratch-vm';
import storage from '../lib/storage';
import {MAXIMUM_CLOUD_VARIABLES} from '../lib/tw-cloud-limits';
import NgAiBlocks from '../lib/extensions/ng-ai';
import NgCameraBlocks from '../lib/extensions/ng-camera';
import NgFaceBlocks from '../lib/extensions/ng-faces';
import NgVoiceBlocks from '../lib/extensions/ng-voice';
import NgArabicBlocks from '../lib/extensions/ng-arabic';
import NgRobotBlocks from '../lib/extensions/ng-robot';

const SET_VM = 'scratch-gui/vm/SET_VM';
const defaultVM = new VM();
defaultVM.runtime.setMaxListeners(0);
defaultVM.setCompatibilityMode(true);
defaultVM.runtime.cloudOptions.limit = MAXIMUM_CLOUD_VARIABLES;
defaultVM.attachStorage(storage);

// The academy's blocks are part of the editor itself: registered as builtins so
// every category is always in the palette, works offline, and projects never
// store a URL for them. Each category is one file and one job — the model, the
// camera's colours and motion, faces, the microphone, Arabic and the robot —
// and they share one camera and one class list through ng-context.js.
const NG_CATEGORIES = [
    ['ngAI', NgAiBlocks],
    ['ngCamera', NgCameraBlocks],
    ['ngFaces', NgFaceBlocks],
    ['ngVoice', NgVoiceBlocks],
    ['ngArabic', NgArabicBlocks],
    ['ngRobot', NgRobotBlocks]
];
for (const [id, extension] of NG_CATEGORIES) {
    defaultVM.extensionManager.addBuiltinExtension(id, extension);
    defaultVM.extensionManager.loadExtensionIdSync(id);
}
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
