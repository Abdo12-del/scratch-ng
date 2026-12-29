/**
 * «الفيزياء» — objects that fall, bump, roll and pile up, in Arabic.
 *
 * The card names the subject, because that is the word a parent or a teacher
 * searches for; the **blocks name what a child sees**. Nobody can watch
 * «الفيزياء», but everybody can watch a ball fall, hit the floor and come to
 * rest, so the palette says «اجعل الكرة يسقط» and «جمّد العالم» — a picture, not
 * a lesson.
 *
 * What is deliberately NOT here, so the category never repeats the editor:
 *
 * - **no movement blocks** — «تحرّك»، «اذهب إلى»، «انزلق» already exist, and while
 *   a sprite is a body the engine owns its place anyway;
 * - **no «هل يلمس؟»** — the official sensing block answers that; ours answers the
 *   question that one cannot: «ماذا لمس؟» returns the *name* of the thing;
 * - **no position reporters** — «موضع x» and «موضع y» are official;
 * - **no speed setting** — you push, you do not teleport.
 *
 * Ten blocks, one picture each: world on / world frozen / back to the start, a
 * body falls / a body is ground, how heavy, what it is made of, push, spin, a
 * magnet, how fast, how fast it turns, and what did I touch.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import categoryIconURI from '../libraries/extensions/ng-physics/small.svg';
import * as physics from './ng-physics-world';

const DEFAULT_TARGET = 'الكرة';

const nameOf = args => {
    const name = String(args.TARGET === undefined || args.TARGET === null ? '' : args.TARGET).trim();
    return name || DEFAULT_TARGET;
};

/**
 * @param {object} runtime the VM's runtime
 * @param {*} value a sprite name typed by the child
 * @returns {*} the sprite target, or null
 */
const targetOf = (runtime, value) => {
    const name = String(value === undefined || value === null ? '' : value).trim();
    if (!runtime || !name) return null;
    if (typeof runtime.getSpriteTargetByName === 'function') {
        return runtime.getSpriteTargetByName(name);
    }
    const targets = runtime.targets || [];
    return targets.find(target =>
        typeof target.getName === 'function' && target.getName() === name) || null;
};

class NgPhysicsBlocks {
    getInfo () {
        return {
            id: 'ngPhysics',
            name: 'الفيزياء',
            color1: '#7CB342',
            color2: '#558B2F',
            color3: '#33691E',
            blockIconURI: categoryIconURI,
            menus: {
                GRAVITY: {
                    acceptReporters: false,
                    items: [
                        {text: 'الأرض', value: 'earth'},
                        {text: 'القمر', value: 'moon'},
                        {text: 'بلا جاذبية', value: 'none'}
                    ]
                },
                SHAPE: {
                    acceptReporters: false,
                    items: [
                        {text: 'كرة', value: 'circle'},
                        {text: 'صندوق', value: 'box'}
                    ]
                },
                WEIGHT: {
                    acceptReporters: false,
                    items: [
                        {text: 'خفيفة', value: 'light'},
                        {text: 'عادية', value: 'normal'},
                        {text: 'ثقيلة', value: 'heavy'}
                    ]
                },
                MATERIAL: {
                    acceptReporters: false,
                    items: [
                        {text: 'مطّاط', value: 'rubber'},
                        {text: 'خشب', value: 'wood'},
                        {text: 'طين', value: 'clay'}
                    ]
                }
            },
            blocks: [
                {
                    opcode: 'startWorld',
                    blockType: BlockType.COMMAND,
                    text: 'شغّل العالم بجاذبية [GRAVITY]',
                    arguments: {
                        GRAVITY: {
                            type: ArgumentType.STRING,
                            menu: 'GRAVITY',
                            defaultValue: 'earth'
                        }
                    }
                },
                {
                    opcode: 'freezeWorld',
                    blockType: BlockType.COMMAND,
                    text: 'جمّد العالم'
                },
                {
                    opcode: 'resetWorld',
                    blockType: BlockType.COMMAND,
                    text: 'أعد العالم إلى البداية'
                },
                {
                    opcode: 'addFalling',
                    blockType: BlockType.COMMAND,
                    text: 'اجعل [TARGET] يسقط [SHAPE]',
                    arguments: {
                        TARGET: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TARGET
                        },
                        SHAPE: {
                            type: ArgumentType.STRING,
                            menu: 'SHAPE',
                            defaultValue: 'circle'
                        }
                    }
                },
                {
                    opcode: 'addGround',
                    blockType: BlockType.COMMAND,
                    text: 'اجعل [TARGET] أرضًا ثابتة',
                    arguments: {
                        TARGET: {
                            type: ArgumentType.STRING,
                            defaultValue: 'الأرض'
                        }
                    }
                },
                {
                    opcode: 'setWeight',
                    blockType: BlockType.COMMAND,
                    text: 'اجعل [TARGET] [WEIGHT]',
                    arguments: {
                        TARGET: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TARGET
                        },
                        WEIGHT: {
                            type: ArgumentType.STRING,
                            menu: 'WEIGHT',
                            defaultValue: 'heavy'
                        }
                    }
                },
                {
                    opcode: 'pushBody',
                    blockType: BlockType.COMMAND,
                    text: 'ادفع [TARGET] بقوة [STRENGTH] في اتجاه [ANGLE]',
                    arguments: {
                        TARGET: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TARGET
                        },
                        STRENGTH: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 300
                        },
                        ANGLE: {
                            type: ArgumentType.ANGLE,
                            defaultValue: 90
                        }
                    }
                },
                {
                    opcode: 'spinBody',
                    blockType: BlockType.COMMAND,
                    text: 'لفّ [TARGET] بقوة [STRENGTH]',
                    arguments: {
                        TARGET: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TARGET
                        },
                        STRENGTH: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 200
                        }
                    }
                },
                {
                    opcode: 'magnetAttract',
                    blockType: BlockType.COMMAND,
                    text: 'مغناطيس [MAGNET] يجذب [TARGET] بقوة [FORCE]',
                    arguments: {
                        MAGNET: {
                            type: ArgumentType.STRING,
                            defaultValue: 'المغناطيس'
                        },
                        TARGET: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TARGET
                        },
                        FORCE: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 600
                        }
                    }
                },
                {
                    opcode: 'setMaterial',
                    blockType: BlockType.COMMAND,
                    text: 'اجعل مادة [TARGET] [MATERIAL]',
                    arguments: {
                        TARGET: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TARGET
                        },
                        WEIGHT: {
                    acceptReporters: false,
                    items: [
                        {text: 'خفيفة', value: 'light'},
                        {text: 'عادية', value: 'normal'},
                        {text: 'ثقيلة', value: 'heavy'}
                    ]
                },
                MATERIAL: {
                            type: ArgumentType.STRING,
                            menu: 'MATERIAL',
                            defaultValue: 'rubber'
                        }
                    }
                },
                {
                    opcode: 'speedOf',
                    blockType: BlockType.REPORTER,
                    text: 'سرعة [TARGET]',
                    arguments: {
                        TARGET: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TARGET
                        }
                    }
                },
                {
                    opcode: 'spinOf',
                    blockType: BlockType.REPORTER,
                    text: 'دوران [TARGET]',
                    arguments: {
                        TARGET: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TARGET
                        }
                    }
                },
                {
                    opcode: 'touchedBy',
                    blockType: BlockType.REPORTER,
                    text: 'ماذا لمس [TARGET]؟',
                    arguments: {
                        TARGET: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TARGET
                        }
                    }
                }
            ]
        };
    }

    startWorld (args) {
        physics.start(args.GRAVITY);
    }

    freezeWorld () {
        physics.freeze();
    }

    resetWorld () {
        physics.reset();
    }

    addFalling (args) {
        physics.addBody(targetOf(this.runtime, nameOf(args)), 'dynamic', args.SHAPE);
    }

    addGround (args) {
        physics.addBody(targetOf(this.runtime, nameOf(args)), 'fixed', 'box');
    }

    setWeight (args) {
        physics.setWeight(targetOf(this.runtime, nameOf(args)), args.WEIGHT);
    }

    pushBody (args) {
        physics.push(targetOf(this.runtime, nameOf(args)), args.STRENGTH, args.ANGLE);
    }

    spinBody (args) {
        physics.spin(targetOf(this.runtime, nameOf(args)), args.STRENGTH);
    }

    magnetAttract (args) {
        physics.pull(
            targetOf(this.runtime, nameOf(args)),
            targetOf(this.runtime, args.MAGNET),
            args.FORCE
        );
    }

    setMaterial (args) {
        physics.material(targetOf(this.runtime, nameOf(args)), args.MATERIAL);
    }

    speedOf (args) {
        return physics.speedOf(targetOf(this.runtime, nameOf(args)));
    }

    spinOf (args) {
        return physics.spinOf(targetOf(this.runtime, nameOf(args)));
    }

    touchedBy (args) {
        return physics.touchedBy(targetOf(this.runtime, nameOf(args)));
    }
}

export default NgPhysicsBlocks;
