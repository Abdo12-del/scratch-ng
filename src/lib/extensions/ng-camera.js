/**
 * «الكاميرا» — the one camera category: switching it on, and everything it sees.
 *
 * This is the half of camera work that machine learning is not needed for: one
 * HSV pass sorts every pixel into nine colours a child can name, and frame
 * differencing says how much moved and where, and a tiny face detector reports
 * where a face is, how big and how tilted — never who. Everything the camera
 * can tell a project lives here, in one category, read from one stream. It reads
 * the same stream as the
 * official «استشعار الفيديو» category, so a project never opens a second camera:
 * switch the camera on and off with that category's blocks, and ask about colour
 * and position with these. The camera is enabled the first time a sensing block
 * runs, the way the official «الضجيج» block opens the microphone by itself.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import categoryIconURI from '../libraries/extensions/ng-camera/small.svg';
import NgCore from './ng-core';
import NgVision from './ng-vision';

class NgCameraBlocks extends NgCore {
    getInfo () {
        return {
            id: 'ngCamera',
            name: 'الكاميرا',
            color1: '#2E86C1',
            color2: '#2471A3',
            blockIconURI: categoryIconURI,
            color3: '#1B4F72',
            blocks: [
                {
                    opcode: 'cameraOn',
                    blockType: BlockType.COMMAND,
                    text: 'شغّل الكاميرا'
                },
                {
                    opcode: 'cameraOff',
                    blockType: BlockType.COMMAND,
                    text: 'أوقف الكاميرا'
                },
                {
                    opcode: 'cameraIsOn',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل الكاميرا تعمل؟'
                },
                {
                    opcode: 'showCamera',
                    blockType: BlockType.COMMAND,
                    text: 'أظهر ما ترى الكاميرا'
                },
                {
                    opcode: 'hideCamera',
                    blockType: BlockType.COMMAND,
                    text: 'أخفِ ما ترى الكاميرا'
                },
                '---',
                {
                    opcode: 'whenFaceAppears',
                    blockType: BlockType.HAT,
                    text: 'عندما يظهر وجه'
                },
                {
                    opcode: 'whenFaceDisappears',
                    blockType: BlockType.HAT,
                    text: 'عندما يختفي الوجه'
                },
                {
                    opcode: 'facePresent',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل يوجد وجه؟'
                },
                {
                    opcode: 'faceCount',
                    blockType: BlockType.REPORTER,
                    text: 'عدد الوجوه'
                },
                {
                    opcode: 'facePosition',
                    blockType: BlockType.REPORTER,
                    text: 'موضع الوجه [AXIS]',
                    arguments: {
                        AXIS: {
                            type: ArgumentType.STRING,
                            menu: 'axis',
                            defaultValue: 'س'
                        }
                    }
                },
                {
                    opcode: 'faceSize',
                    blockType: BlockType.REPORTER,
                    text: 'حجم الوجه'
                },
                {
                    opcode: 'faceTilt',
                    blockType: BlockType.REPORTER,
                    text: 'ميل الوجه'
                },
                {
                    opcode: 'followFace',
                    blockType: BlockType.COMMAND,
                    text: 'اتبع الوجه'
                },
            
                '---',
                {
                    opcode: 'whenColorAppears',
                    blockType: BlockType.HAT,
                    text: 'عندما يظهر اللون [COLOR]',
                    arguments: {
                        COLOR: {
                            type: ArgumentType.STRING,
                            menu: 'color',
                            defaultValue: 'أحمر'
                        }
                    }
                },
                {
                    opcode: 'colorSeen',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل يظهر اللون [COLOR]؟',
                    arguments: {
                        COLOR: {
                            type: ArgumentType.STRING,
                            menu: 'color',
                            defaultValue: 'أحمر'
                        }
                    }
                },
                {
                    opcode: 'colorSize',
                    blockType: BlockType.REPORTER,
                    text: 'حجم اللون [COLOR]',
                    arguments: {
                        COLOR: {
                            type: ArgumentType.STRING,
                            menu: 'color',
                            defaultValue: 'أحمر'
                        }
                    }
                },
                {
                    opcode: 'colorPosition',
                    blockType: BlockType.REPORTER,
                    text: 'موضع اللون [COLOR] [AXIS]',
                    arguments: {
                        COLOR: {
                            type: ArgumentType.STRING,
                            menu: 'color',
                            defaultValue: 'أحمر'
                        },
                        AXIS: {
                            type: ArgumentType.STRING,
                            menu: 'axis',
                            defaultValue: 'س'
                        }
                    }
                },
                {
                    opcode: 'followColor',
                    blockType: BlockType.COMMAND,
                    text: 'اتبع اللون [COLOR]',
                    arguments: {
                        COLOR: {
                            type: ArgumentType.STRING,
                            menu: 'color',
                            defaultValue: 'أحمر'
                        }
                    }
                },
                '---',
                {
                    opcode: 'whenMotionStops',
                    blockType: BlockType.HAT,
                    text: 'عندما تتوقف الحركة'
                },
                {
                    opcode: 'motionPosition',
                    blockType: BlockType.REPORTER,
                    text: 'موضع الحركة [AXIS]',
                    arguments: {
                        AXIS: {
                            type: ArgumentType.STRING,
                            menu: 'axis',
                            defaultValue: 'س'
                        }
                    }
                },
                {
                    opcode: 'followMotion',
                    blockType: BlockType.COMMAND,
                    text: 'اتبع الحركة'
                },
            ],
            menus: {
                color: {
                    acceptReporters: false,
                    items: NgVision.COLOR_NAMES
                },
                axis: {
                    acceptReporters: false,
                    items: ['س', 'ص']
                }
            }
        };
    }

    /**
     * @param {object} args block arguments
     * @returns {number} stage coordinate of the movement
     */
    motionPosition (args) {
        return this.vision.motionPosition(args.AXIS);
    }

    /**
     * Move the sprite to where the movement is.
     * @param {object} args block arguments
     * @param {object} util block utility
     * @returns {void}
     */
    followMotion (args, util) {
        this.vision.analyse();
        if (this.vision.motion <= 2) return;
        NgVision.follow(util.target, this.vision.motionX, this.vision.motionY);
    }

    /**
     * @returns {boolean} true while the picture is still
     */
    whenMotionStops () {
        this.vision.analyse();
        return this.vision.motion <= 1;
    }

    /**
     * @param {object} args block arguments
     * @returns {boolean} whether that colour covers enough of the frame
     */
    colorSeen (args) {
        return this.vision.colorInfo(args.COLOR).size >= NgVision.COLOR_MIN_SIZE;
    }

    /**
     * @param {object} args block arguments
     * @returns {number} 0..100: how much of the frame that colour covers
     */
    colorSize (args) {
        return this.vision.colorInfo(args.COLOR).size;
    }

    /**
     * @param {object} args block arguments
     * @returns {number} stage coordinate of that colour
     */
    colorPosition (args) {
        const info = this.vision.colorInfo(args.COLOR);
        return args.AXIS === 'ص' ? Math.round(info.y) : Math.round(info.x);
    }

    /**
     * Move the sprite to that colour.
     * @param {object} args block arguments
     * @param {object} util block utility
     * @returns {void}
     */
    followColor (args, util) {
        const info = this.vision.colorInfo(args.COLOR);
        if (info.size < NgVision.COLOR_MIN_SIZE) return;
        NgVision.follow(util.target, info.x, info.y);
    }

    /**
     * @param {object} args block arguments
     * @returns {boolean} whether that colour is visible right now
     */
    whenColorAppears (args) {
        return this.vision.colorInfo(args.COLOR).size >= NgVision.COLOR_MIN_SIZE;
    }
    /**
     * Ask for the camera; the browser may prompt for permission here.
     * @returns {void}
     */
    cameraOn () {
        this.vision.start();
    }

    /**
     * @returns {void}
     */
    cameraOff () {
        this.vision.stop();
    }

    /**
     * @returns {boolean} whether frames are arriving right now
     */
    cameraIsOn () {
        return this.vision.isOn();
    }

    /**
     * @returns {void}
     */
    showCamera () {
        this.vision.setPreviewVisible(true);
    }

    /**
     * @returns {void}
     */
    hideCamera () {
        this.vision.setPreviewVisible(false);
    }

    /**
     * @returns {boolean} whether at least one face is in front of the camera
     */
    facePresent () {
        this.faceTracker.start();
        return this.faceTracker.all.length > 0;
    }

    /**
     * @returns {number} how many faces are visible
     */
    faceCount () {
        this.faceTracker.start();
        return this.faceTracker.all.length;
    }

    /**
     * @param {object} args block arguments
     * @returns {number} stage coordinate of the biggest face
     */
    facePosition (args) {
        this.faceTracker.start();
        const face = this.faceTracker.biggest;
        if (!face) return 0;
        return args.AXIS === 'ص' ? face.y : face.x;
    }

    /**
     * @returns {number} 0..100: how much of the frame the face fills
     */
    faceSize () {
        this.faceTracker.start();
        const face = this.faceTracker.biggest;
        return face ? face.size : 0;
    }

    /**
     * @returns {number} tilt in degrees, 0 when the head is straight
     */
    faceTilt () {
        this.faceTracker.start();
        const face = this.faceTracker.biggest;
        return face ? face.tilt : 0;
    }

    /**
     * Move the sprite onto the face (a hat on the head, a mask, a sticker…).
     * @param {object} args block arguments
     * @param {object} util block utility
     * @returns {void}
     */
    followFace (args, util) {
        this.faceTracker.start();
        const face = this.faceTracker.biggest;
        if (!face) return;
        NgVision.follow(util.target, face.x, face.y);
    }

    /**
     * @returns {boolean} true while a face is visible
     */
    whenFaceAppears () {
        this.faceTracker.start();
        return this.faceTracker.all.length > 0;
    }

    /**
     * @returns {boolean} true while no face is visible (and the model is ready,
     * so a project does not fire before the camera has even started)
     */
    whenFaceDisappears () {
        this.faceTracker.start();
        return this.faceTracker.isReady && this.faceTracker.all.length === 0;
    }
}

export default NgCameraBlocks;
