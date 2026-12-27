/**
 * «استشعار الوجوه» — where faces are, how big and how tilted, never who.
 *
 * It uses the BlazeFace-style tiny detector that ships (weights included) with
 * @vladmandic/face-api, so there is no CDN, no API key and no network request,
 * and it works in a classroom with no internet. There is no recognition model
 * and no stored descriptor, so identifying a child is impossible by
 * construction — the blocks only report geometry.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import NgCore from './ng-core';
import NgVision from './ng-vision';

class NgFaceBlocks extends NgCore {
    getInfo () {
        return {
            id: 'ngFaces',
            name: 'استشعار الوجوه',
            color1: '#8E44AD',
            color2: '#71368A',
            color3: '#5B2C6F',
            blocks: [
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
            ],
            menus: {
                axis: {
                    acceptReporters: false,
                    items: ['س', 'ص']
                }
            }
        };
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

export default NgFaceBlocks;
