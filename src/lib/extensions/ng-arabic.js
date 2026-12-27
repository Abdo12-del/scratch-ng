/**
 * «اللغة العربية» — the shape of a sentence, read by rules, no model.
 *
 * Feeling, positivity, the words that carried the judgement, the words of the
 * sentence, its type, its numbers, its roots, and a class lexicon the children
 * fill with their own dialect. Everything here is Arabic-aware rule work, so it
 * answers instantly, offline, and can be explained word by word.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import categoryIconURI from '../libraries/extensions/ng-arabic/small.svg';
import NgCore from './ng-core';
import Language from './ng-language';

class NgArabicBlocks extends NgCore {
    getInfo () {
        return {
            id: 'ngArabic',
            name: 'اللغة العربية',
            color1: '#C0392B',
            color2: '#962D22',
            blockIconURI: categoryIconURI,
            color3: '#71221A',
            blocks: [
                {
                    opcode: 'positivity',
                    blockType: BlockType.REPORTER,
                    text: 'نسبة الإيجابية في [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أنا سعيد اليوم'
                        }
                    }
                },
                {
                    opcode: 'matchedWords',
                    blockType: BlockType.REPORTER,
                    text: 'الكلمات المؤثرة في [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أنا مبسوط اليوم'
                        }
                    }
                },
                '---',
                {
                    opcode: 'addLexiconWord',
                    blockType: BlockType.COMMAND,
                    text: 'أضف كلمة [WORD] إلى المعجم [POLARITY]',
                    arguments: {
                        WORD: {
                            type: ArgumentType.STRING,
                            defaultValue: 'شباب'
                        },
                        POLARITY: {
                            type: ArgumentType.STRING,
                            menu: 'polarity',
                            defaultValue: 'إيجابي'
                        }
                    }
                },
                {
                    opcode: 'customWordCount',
                    blockType: BlockType.REPORTER,
                    text: 'عدد كلماتي في المعجم'
                },
                {
                    opcode: 'clearLexiconWords',
                    blockType: BlockType.COMMAND,
                    text: 'امسح كلماتي'
                },
                '---',
                {
                    opcode: 'textWordCount',
                    blockType: BlockType.REPORTER,
                    text: 'عدد كلمات [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أنا أحب القراءة'
                        }
                    }
                },
                {
                    opcode: 'wordNumber',
                    blockType: BlockType.REPORTER,
                    text: 'الكلمة رقم [INDEX] في [TEXT]',
                    arguments: {
                        INDEX: {
                            type: ArgumentType.NUMBER,
                            defaultValue: '1'
                        },
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أنا أحب القراءة'
                        }
                    }
                },
                {
                    opcode: 'textTopWord',
                    blockType: BlockType.REPORTER,
                    text: 'أهم كلمة في [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'القطة تأكل السمك والقطة تلعب'
                        }
                    }
                },
                {
                    opcode: 'textSentenceType',
                    blockType: BlockType.REPORTER,
                    text: 'نوع الجملة [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'هل تحب الرياضيات؟'
                        }
                    }
                },
                {
                    opcode: 'textNumber',
                    blockType: BlockType.REPORTER,
                    text: 'الرقم في [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'عندي ٣ أقلام'
                        }
                    }
                },
                {
                    opcode: 'textWithoutTashkeel',
                    blockType: BlockType.REPORTER,
                    text: '[TEXT] بدون تشكيل',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'الْكِتَابُ جَدِيدٌ'
                        }
                    }
                },
                {
                    opcode: 'textRoot',
                    blockType: BlockType.REPORTER,
                    text: 'أصل الكلمة [WORD]',
                    arguments: {
                        WORD: {
                            type: ArgumentType.STRING,
                            defaultValue: 'الكتاب'
                        }
                    }
                },
            ],
            menus: {
                polarity: {
                    acceptReporters: false,
                    items: ['إيجابي', 'سلبي']
                }
            }
        };
    }

    /**
     * @param {object} args block arguments
     * @returns {number} 0..100
     */
    positivity (args) {
        return Language.positivity(args.TEXT);
    }

    /**
     * @param {object} args block arguments
     * @returns {string} الكلمات التي استند إليها الحكم، مفصولة بفاصلة
     */
    matchedWords (args) {
        const found = Language.matchedWords(args.TEXT);
        return found.map(item => (item.positive ? '+' : '−') + item.word).join('، ');
    }

    /**
     * @param {object} args block arguments
     * @returns {string} الكلمة المضافة
     */
    addLexiconWord (args) {
        return Language.addWord(args.WORD, args.POLARITY);
    }

    /**
     * @returns {number} عدد كلمات الطفل في المعجم
     */
    customWordCount () {
        return Language.customWordCount();
    }

    /**
     * @returns {void}
     */
    clearLexiconWords () {
        Language.clearCustomWords();
    }

    /**
     * @param {object} args block arguments
     * @returns {number} عدد الكلمات
     */
    textWordCount (args) {
        return Language.wordCount(args.TEXT);
    }

    /**
     * @param {object} args block arguments
     * @returns {string} الكلمة المطلوبة
     */
    wordNumber (args) {
        return Language.wordAt(args.TEXT, args.INDEX);
    }

    /**
     * @param {object} args block arguments
     * @returns {string} أهم كلمة
     */
    textTopWord (args) {
        return Language.topWord(args.TEXT);
    }

    /**
     * @param {object} args block arguments
     * @returns {string} سؤال / أمر / خبر
     */
    textSentenceType (args) {
        return Language.sentenceType(args.TEXT);
    }

    /**
     * @param {object} args block arguments
     * @returns {string} أول رقم في النص أو ''
     */
    textNumber (args) {
        return Language.numberIn(args.TEXT);
    }

    /**
     * @param {object} args block arguments
     * @returns {string} النص بلا تشكيل
     */
    textWithoutTashkeel (args) {
        return Language.withoutTashkeel(args.TEXT);
    }

    /**
     * @param {object} args block arguments
     * @returns {string} أصل الكلمة
     */
    textRoot (args) {
        return Language.rootOf(args.WORD);
    }
}

export default NgArabicBlocks;
