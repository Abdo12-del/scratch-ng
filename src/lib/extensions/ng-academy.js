/**
 * Ng academy blocks — the academy's own extension category.
 *
 * A small classroom toolkit used by the academy's lessons: points, attempts,
 * expected answers, encouragement and Arabic-Indic digits.
 *
 * It is registered as a builtin extension in src/reducers/vm.js, so it is
 * always available in the palette and projects never store a URL for it.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

// Plain Arabic text: the stage font has no emoji, so anything else would show
// up as empty boxes in the speech bubble.
const ENCOURAGEMENTS = [
    'أحسنت!',
    'رائع جدًا!',
    'ممتاز، واصل!',
    'فكرة جميلة!',
    'أنت تبلي بلاءً حسنًا!',
    'محاولة جيدة، جرّب مرة أخرى!'
];

/**
 * Compare two answers without being unfair to the student: ignore spacing,
 * Arabic diacritics (tashkeel), tatweel and the different shapes of alef,
 * ya and ta marbuta.
 * @param {*} value an answer
 * @returns {string} normalized answer
 */
const normalizeAnswer = value => String(value === undefined || value === null ? '' : value)
    .normalize('NFKC')
    .replace(/\p{M}/gu, '')
    .replace(/\u0640/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

class NgAcademyExtension {
    constructor () {
        this.points = 0;
        this.attempts = 0;
        this.expectedAnswer = '';
    }

    getInfo () {
        return {
            id: 'ngAcademy',
            name: 'أكاديمية NG',
            color1: '#00A9E6',
            color2: '#0089C4',
            color3: '#0071A0',
            blocks: [
                {
                    opcode: 'addPoints',
                    blockType: BlockType.COMMAND,
                    text: 'أضف [POINTS] نقطة',
                    arguments: {
                        POINTS: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 1
                        }
                    }
                },
                {
                    opcode: 'setPoints',
                    blockType: BlockType.COMMAND,
                    text: 'اجعل النقاط [POINTS]',
                    arguments: {
                        POINTS: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 0
                        }
                    }
                },
                {
                    opcode: 'getPoints',
                    blockType: BlockType.REPORTER,
                    text: 'النقاط'
                },
                '---',
                {
                    opcode: 'addAttempt',
                    blockType: BlockType.COMMAND,
                    text: 'أضف محاولة'
                },
                {
                    opcode: 'getAttempts',
                    blockType: BlockType.REPORTER,
                    text: 'المحاولات'
                },
                {
                    opcode: 'reset',
                    blockType: BlockType.COMMAND,
                    text: 'ابدأ من جديد (النقاط والمحاولات)'
                },
                '---',
                {
                    opcode: 'setExpectedAnswer',
                    blockType: BlockType.COMMAND,
                    text: 'اجعل الإجابة الصحيحة [ANSWER]',
                    arguments: {
                        ANSWER: {
                            type: ArgumentType.STRING,
                            defaultValue: 'الإجابة'
                        }
                    }
                },
                {
                    opcode: 'isCorrect',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل [ANSWER] هي الإجابة الصحيحة؟',
                    arguments: {
                        ANSWER: {
                            type: ArgumentType.STRING,
                            defaultValue: 'الإجابة'
                        }
                    }
                },
                {
                    opcode: 'encourage',
                    blockType: BlockType.COMMAND,
                    text: 'شجّع الطالب'
                },
                {
                    opcode: 'getArabicNumber',
                    blockType: BlockType.REPORTER,
                    text: 'أرقام عربية لـ [NUMBER]',
                    arguments: {
                        NUMBER: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 123
                        }
                    }
                }
            ]
        };
    }

    addPoints (args) {
        this.points += Number(args.POINTS) || 0;
    }

    setPoints (args) {
        this.points = Number(args.POINTS) || 0;
    }

    getPoints () {
        return this.points;
    }

    addAttempt () {
        this.attempts += 1;
    }

    getAttempts () {
        return this.attempts;
    }

    reset () {
        this.points = 0;
        this.attempts = 0;
        this.expectedAnswer = '';
    }

    setExpectedAnswer (args) {
        this.expectedAnswer = String(args.ANSWER === undefined ? '' : args.ANSWER);
    }

    isCorrect (args) {
        const expected = normalizeAnswer(this.expectedAnswer);
        if (!expected) return false;
        return normalizeAnswer(args.ANSWER) === expected;
    }

    encourage (args, util) {
        const message = ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)];
        // Say it through the looks extension so it looks exactly like the "say"
        // block (same bubble, same 2 second lifetime).
        const runtime = util && util.runtime;
        const say = runtime && typeof runtime.getOpcodeFunction === 'function' ?
            runtime.getOpcodeFunction('looks_say') :
            null;
        if (say) {
            say({MESSAGE: message}, util);
        }
        return message;
    }

    getArabicNumber (args) {
        return String(args.NUMBER === undefined ? '' : args.NUMBER)
            .replace(/[0-9]/g, digit => ARABIC_DIGITS[Number(digit)]);
    }
}

export default NgAcademyExtension;
