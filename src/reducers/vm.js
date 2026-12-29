import VM from 'scratch-vm';
import storage from '../lib/storage';
import {MAXIMUM_CLOUD_VARIABLES} from '../lib/tw-cloud-limits';
import NgAiBlocks from '../lib/extensions/ng-ai';
import NgCameraBlocks from '../lib/extensions/ng-camera';
import NgVoiceBlocks from '../lib/extensions/ng-voice';
import NgArabicBlocks from '../lib/extensions/ng-arabic';
import NgRobotBlocks from '../lib/extensions/ng-robot';
import NgFilesBlocks from '../lib/extensions/ng-files';
import NgClipboardBlocks from '../lib/extensions/ng-clipboard';
import NgArduinoBlocks from '../lib/extensions/ng-arduino';
import NgDataBlocks from '../lib/extensions/ng-data';
import NgPhysicsBlocks from '../lib/extensions/ng-physics';

const SET_VM = 'scratch-gui/vm/SET_VM';
const defaultVM = new VM();
defaultVM.runtime.setMaxListeners(0);
defaultVM.setCompatibilityMode(true);
defaultVM.runtime.cloudOptions.limit = MAXIMUM_CLOUD_VARIABLES;
defaultVM.attachStorage(storage);

// The academy's blocks ship with the editor: registered as builtins so the
// «الإضافات» library can add them with no internet and no URL, and a project
// stores only the id. They are not preloaded — the palette stays as short as
// the lesson — and each card in the library adds one category: the camera
// (faces, colours, motion), the model, the microphone, Arabic, the robot, the
// files, the clipboard, the board, the tables, and the world bodies fall in. The
// first five share one camera and one class list through ng-context.js; the files,
// the clipboard and the tables only touch the browser's own storage, the board
// keeps its pins in ng-arduino-board.js for the window to draw, and the physics
// keeps a single Box2D world in ng-physics-world.js.
const NG_CATEGORIES = [
    ['ngAI', NgAiBlocks],
    ['ngCamera', NgCameraBlocks],
    ['ngVoice', NgVoiceBlocks],
    ['ngArabic', NgArabicBlocks],
    ['ngRobot', NgRobotBlocks],
    ['ngFiles', NgFilesBlocks],
    ['ngClipboard', NgClipboardBlocks],
    ['ngArduino', NgArduinoBlocks],
    ['ngData', NgDataBlocks],
    ['ngPhysics', NgPhysicsBlocks]
];
for (const [id, extension] of NG_CATEGORIES) {
    defaultVM.extensionManager.addBuiltinExtension(id, extension);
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
