/**
 * «رؤية الكاميرا» — what the camera sees, without a model: colour and motion.
 *
 * This is the half of camera work that machine learning is not needed for: one
 * HSV pass sorts every pixel into nine colours a child can name, and frame
 * differencing says how much moved and where. It reads the same stream as the
 * official «استشعار الفيديو» category, so a project never opens a second camera:
 * switch the camera on and off with that category's blocks, and ask about colour
 * and position with these. The camera is enabled the first time a sensing block
 * runs, the way the official «الضجيج» block opens the microphone by itself.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import NgCore from './ng-core';
import NgVision from './ng-vision';

class NgCameraBlocks extends NgCore {
    getInfo () {
        return {
            id: 'ngCamera',
            name: 'رؤية الكاميرا',
            color1: '#2E86C1',
            color2: '#2471A3',
            color3: '#1B4F72',
            blocks: [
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
}

export default NgCameraBlocks;
