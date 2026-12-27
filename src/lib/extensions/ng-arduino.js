/**
 * «الأردوينو» — a virtual Uno, driven by blocks, drawn with the real parts.
 *
 * The category is deliberately small: a pin, an LED, a servo, a buzzer, a knob
 * and a distance sensor. Everything else an Arduino lesson would need (a
 * variable, a loop, a condition, «بثّ», a timer) already exists in the official
 * palette, so it is not repeated here.
 *
 * The board is not simulated cycle by cycle — there is no AVR core and no
 * compiler, which is what keeps the category offline, instant and small. Each
 * block writes the pin it owns and the window draws the result; «أظهر الشيفرة
 * المكافئة» shows the Arduino sketch those blocks stand for, so a child who
 * moves to a real board finds the same lines waiting.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import categoryIconURI from '../libraries/extensions/ng-arduino/small.svg';
import NgCore from './ng-core';
import {boardFor, DIGITAL_PINS, ANALOG_PINS} from './ng-arduino-board';

const PIN_CHOICES = DIGITAL_PINS.concat(ANALOG_PINS);

class NgArduinoBlocks extends NgCore {
    constructor (runtime) {
        super(runtime);
        // The board outlives a single block call: the window draws the same
        // instance the blocks write to.
        this._runtime = runtime;
    }

    get board () {
        return boardFor(this._runtime);
    }

    getInfo () {
        return {
            id: 'ngArduino',
            name: 'الأردوينو',
            color1: '#00979D',
            color2: '#007A80',
            color3: '#006468',
            blockIconURI: categoryIconURI,
            blocks: [
                {
                    opcode: 'power',
                    blockType: BlockType.COMMAND,
                    text: '[ACTION] اللوحة',
                    arguments: {
                        ACTION: {
                            type: ArgumentType.STRING,
                            menu: 'power',
                            defaultValue: 'شغّل'
                        }
                    }
                },
                {
                    opcode: 'isRunning',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل اللوحة تعمل؟'
                },
                '---',
                {
                    opcode: 'setPin',
                    blockType: BlockType.COMMAND,
                    text: 'اجعل الطرف [PIN] [LEVEL]',
                    arguments: {
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'pin',
                            defaultValue: '13'
                        },
                        LEVEL: {
                            type: ArgumentType.STRING,
                            menu: 'level',
                            defaultValue: 'مرتفعًا'
                        }
                    }
                },
                {
                    opcode: 'readDigital',
                    blockType: BlockType.REPORTER,
                    text: 'الطرف [PIN] الرقمي',
                    arguments: {
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'pin',
                            defaultValue: '2'
                        }
                    }
                },
                {
                    opcode: 'readAnalog',
                    blockType: BlockType.REPORTER,
                    text: 'الطرف [PIN] التناظري',
                    arguments: {
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'analogPin',
                            defaultValue: 'A0'
                        }
                    }
                },
                '---',
                {
                    opcode: 'setLed',
                    blockType: BlockType.COMMAND,
                    text: '[ACTION] المصباح على الطرف [PIN]',
                    arguments: {
                        ACTION: {
                            type: ArgumentType.STRING,
                            menu: 'ledAction',
                            defaultValue: 'أضِئ'
                        },
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'pin',
                            defaultValue: '13'
                        }
                    }
                },
                {
                    opcode: 'setServo',
                    blockType: BlockType.COMMAND,
                    text: 'حرّك المؤازر إلى [ANGLE] درجة',
                    arguments: {
                        ANGLE: {
                            type: ArgumentType.NUMBER,
                            defaultValue: '90'
                        }
                    }
                },
                {
                    opcode: 'playTone',
                    blockType: BlockType.COMMAND,
                    text: 'شغّل نغمة [NOTE] هرتز على الطرف [PIN] لـ [SECONDS] ثانية',
                    arguments: {
                        NOTE: {
                            type: ArgumentType.NUMBER,
                            defaultValue: '523'
                        },
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'pin',
                            defaultValue: '8'
                        },
                        SECONDS: {
                            type: ArgumentType.NUMBER,
                            defaultValue: '0.5'
                        }
                    }
                },
                '---',
                {
                    opcode: 'measure',
                    blockType: BlockType.REPORTER,
                    text: 'المسافة أمام الحساس (سم)'
                },
                {
                    opcode: 'potValue',
                    blockType: BlockType.REPORTER,
                    text: 'قيمة المقاومة المتغيّرة'
                },
                '---',
                {
                    opcode: 'serial',
                    blockType: BlockType.COMMAND,
                    text: 'سجّل في المراقب [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'مرحبًا'
                        }
                    }
                },
                {
                    opcode: 'showCode',
                    blockType: BlockType.COMMAND,
                    text: 'أظهر الشيفرة المكافئة'
                }
            ],
            menus: {
                power: {
                    acceptReporters: false,
                    items: ['شغّل', 'أوقف']
                },
                level: {
                    acceptReporters: false,
                    items: ['مرتفعًا', 'منخفضًا']
                },
                ledAction: {
                    acceptReporters: false,
                    items: ['أضِئ', 'أطفئ']
                },
                pin: {
                    acceptReporters: true,
                    items: 'pinMenu'
                },
                analogPin: {
                    acceptReporters: true,
                    items: ANALOG_PINS.slice()
                }
            }
        };
    }

    /**
     * كل الأطراف في قائمة واحدة، عدا الطرفين 0 و 1 لأن المنفذ التسلسلي
     * يستعملهما في اللوحة الحقيقية.
     * @returns {Array<string>} أسماء الأطراف
     */
    pinMenu () {
        return PIN_CHOICES.filter(pin => pin !== '0' && pin !== '1');
    }

    /**
     * @param {object} args block arguments
     * @returns {boolean} هل اللوحة تعمل؟
     */
    power (args) {
        return this.board.power(args.ACTION);
    }

    /**
     * @returns {boolean} هل اللوحة تعمل؟
     */
    isRunning () {
        return this.board.running;
    }

    /**
     * @param {object} args block arguments
     * @returns {number} القيمة المكتوبة
     */
    setPin (args) {
        return this.board.setPin(args.PIN, args.LEVEL);
    }

    /**
     * @param {object} args block arguments
     * @returns {number} 0 أو 1
     */
    readDigital (args) {
        return this.board.readDigital(args.PIN);
    }

    /**
     * @param {object} args block arguments
     * @returns {number} 0..1023
     */
    readAnalog (args) {
        return this.board.readAnalog(args.PIN);
    }

    /**
     * @param {object} args block arguments
     * @returns {boolean} هل المصباح مضيء؟
     */
    setLed (args) {
        return this.board.setLed(args.PIN, args.ACTION);
    }

    /**
     * @param {object} args block arguments
     * @returns {number} الزاوية
     */
    setServo (args) {
        return this.board.setServo(this.board.servo.pin, args.ANGLE);
    }

    /**
     * @param {object} args block arguments
     * @returns {number} التردّد الذي رنّ
     */
    playTone (args) {
        return this.board.playTone(args.NOTE, args.PIN, args.SECONDS);
    }

    /**
     * @returns {number} المسافة بالسنتيمتر
     */
    measure () {
        return this.board.measure();
    }

    /**
     * @returns {number} 0..1023
     */
    potValue () {
        return this.board.potValue();
    }

    /**
     * @param {object} args block arguments
     * @returns {string} ما طُبع
     */
    serial (args) {
        return this.board.serial(args.TEXT);
    }

    showCode () {
        this.board.open('code');
    }
}

export default NgArduinoBlocks;
