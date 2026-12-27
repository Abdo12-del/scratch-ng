/**
 * «الروبوت» — tasks with priorities, walls, and the devices a classroom owns.
 *
 * State and events stay with the official blocks: «اجعل [وضع] مساويًا» for the
 * mode, «بثّ» + «عندما أتلقى» for the behaviour change, «ارتد إذا كنت عند
 * الحافة» for bouncing. This category adds only what the palette does not have:
 * a priority queue, the distance to the stage edge, a distance keeper, a
 * gamepad, a phone's tilt and its vibration motor.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import categoryIconURI from '../libraries/extensions/ng-robot/small.svg';
import NgCore from './ng-core';

class NgRobotBlocks extends NgCore {
    getInfo () {
        return {
            id: 'ngRobot',
            name: 'الروبوت',
            color1: '#546E7A',
            color2: '#435964',
            blockIconURI: categoryIconURI,
            color3: '#33454D',
            blocks: [
                {
                    opcode: 'addTask',
                    blockType: BlockType.COMMAND,
                    text: 'أضف مهمة [TASK] بأولوية [PRIORITY]',
                    arguments: {
                        TASK: {
                            type: ArgumentType.STRING,
                            defaultValue: 'توقّف'
                        },
                        PRIORITY: {
                            type: ArgumentType.NUMBER,
                            defaultValue: '5'
                        }
                    }
                },
                {
                    opcode: 'topTask',
                    blockType: BlockType.REPORTER,
                    text: 'المهمة الأهم'
                },
                {
                    opcode: 'popTask',
                    blockType: BlockType.COMMAND,
                    text: 'نفّذ المهمة الأهم'
                },
                {
                    opcode: 'clearTasks',
                    blockType: BlockType.COMMAND,
                    text: 'امسح المهام'
                },
                '---',
                {
                    opcode: 'wallDistance',
                    blockType: BlockType.REPORTER,
                    text: 'المسافة إلى الحائط [SIDE]',
                    arguments: {
                        SIDE: {
                            type: ArgumentType.STRING,
                            menu: 'side',
                            defaultValue: 'يمين'
                        }
                    }
                },
                {
                    opcode: 'keepDistance',
                    blockType: BlockType.COMMAND,
                    text: 'حافظ على مسافة [DISTANCE] من [TARGET]',
                    arguments: {
                        DISTANCE: {
                            type: ArgumentType.NUMBER,
                            defaultValue: '100'
                        },
                        TARGET: {
                            type: ArgumentType.STRING,
                            menu: 'target',
                            defaultValue: 'مؤشر الفأرة'
                        }
                    }
                },
                '---',
                {
                    opcode: 'padConnected',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل يد التحكّم موصولة؟'
                },
                {
                    opcode: 'padStick',
                    blockType: BlockType.REPORTER,
                    text: 'مقدار عصا اليد [AXIS]',
                    arguments: {
                        AXIS: {
                            type: ArgumentType.STRING,
                            menu: 'axis',
                            defaultValue: 'س'
                        }
                    }
                },
                {
                    opcode: 'padButton',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل زر اليد [BUTTON] مضغوط؟',
                    arguments: {
                        BUTTON: {
                            type: ArgumentType.STRING,
                            menu: 'button',
                            defaultValue: 'A'
                        }
                    }
                },
                {
                    opcode: 'deviceTilt',
                    blockType: BlockType.REPORTER,
                    text: 'ميل الجهاز [AXIS]',
                    arguments: {
                        AXIS: {
                            type: ArgumentType.STRING,
                            menu: 'axis',
                            defaultValue: 'س'
                        }
                    }
                },
                {
                    opcode: 'vibrateDevice',
                    blockType: BlockType.COMMAND,
                    text: 'اهتزّ الجهاز [MILLISECONDS] مللي ثانية',
                    arguments: {
                        MILLISECONDS: {
                            type: ArgumentType.NUMBER,
                            defaultValue: '200'
                        }
                    }
                },
            ],
            menus: {
                axis: {
                    acceptReporters: false,
                    items: ['س', 'ص']
                },
                side: {
                    acceptReporters: false,
                    items: ['يمين', 'يسار', 'أعلى', 'أسفل']
                },
                button: {
                    acceptReporters: false,
                    items: ['A', 'B', 'X', 'Y', 'L1', 'R1', 'بداية']
                },
                target: {
                    acceptReporters: true,
                    items: 'targetMenu'
                }
            }
        };
    }

    /**
     * أهداف «حافظ على مسافة»: مؤشر الفأرة وكل كائنات المشروع.
     * @returns {Array<string>} الأهداف
     */
    targetMenu () {
        const names = ['مؤشر الفأرة'];
        const targets = (this.runtime && this.runtime.targets) || [];
        for (const target of targets) {
            if (target.isOriginal && !target.isStage && target.sprite && target.sprite.name) {
                names.push(target.sprite.name);
            }
        }
        return names;
    }

    /**
     * @param {object} args block arguments
     * @returns {void}
     */
    addTask (args) {
        this.robot.addTask(args);
    }

    /**
     * @returns {string} المهمة الأهم
     */
    topTask () {
        return this.robot.topTask();
    }

    /**
     * @returns {string} المهمة المنفّذة
     */
    popTask () {
        return this.robot.popTask();
    }

    /**
     * @returns {void}
     */
    clearTasks () {
        this.robot.clearTasks();
    }

    /**
     * @param {object} args block arguments
     * @param {object} util block utility
     * @returns {number} المسافة إلى الحائط
     */
    wallDistance (args, util) {
        return this.robot.wallDistance(args.SIDE, util);
    }

    /**
     * @param {object} args block arguments
     * @param {object} util block utility
     * @returns {void}
     */
    keepDistance (args, util) {
        this.robot.keepDistance(args, util);
    }

    /**
     * @returns {boolean} هل يد التحكّم موصولة؟
     */
    padConnected () {
        return this.robot.padConnected();
    }

    /**
     * @param {object} args block arguments
     * @returns {number} -100..100
     */
    padStick (args) {
        return this.robot.padStick(args.AXIS);
    }

    /**
     * @param {object} args block arguments
     * @returns {boolean} هل الزر مضغوط؟
     */
    padButton (args) {
        return this.robot.padButton(args.BUTTON);
    }

    /**
     * @param {object} args block arguments
     * @returns {number} -100..100
     */
    deviceTilt (args) {
        return this.robot.tilt(args.AXIS);
    }

    /**
     * @param {object} args block arguments
     * @returns {number} مدة الاهتزاز
     */
    vibrateDevice (args) {
        return this.robot.vibrate(args);
    }
}

export default NgRobotBlocks;
