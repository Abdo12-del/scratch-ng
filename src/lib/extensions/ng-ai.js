/**
 * «الذكاء الاصطناعي» — the model: teach it with examples, then ask.
 *
 * The blocks here are the two halves of one idea: the answer («صنّف»,
 * «نسبة التأكد») and the evidence that lets a child explain it («أقرب مثال»,
 * «الفارق بين الأول والثاني», «دقة التصنيف على أمثلتي»). Nothing is generated
 * and nothing decides for the child.
 *
 * The classifier itself lives in ng-core.js, because every other Ng category
 * extends it and shares its camera, microphone and class list.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import categoryIconURI from '../libraries/extensions/ng-ai/small.svg';
import NgCore from './ng-core';

class NgAiBlocks extends NgCore {
    getInfo () {
        return {
            id: 'ngAI',
            name: 'الذكاء الاصطناعي',
            color1: '#00A99D',
            color2: '#00877D',
            blockIconURI: categoryIconURI,
            color3: '#006F66',
            blocks: [
                {
                    opcode: 'whenClassified',
                    blockType: BlockType.HAT,
                    text: 'عندما يُصنَّف [TEXT] كـ [CLASS]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'جوابي'
                        },
                        CLASS: {
                            type: ArgumentType.STRING,
                            defaultValue: 'مهذب'
                        }
                    }
                },
                {
                    opcode: 'addClass',
                    blockType: BlockType.COMMAND,
                    text: 'أضف تصنيفًا [CLASS]',
                    arguments: {
                        CLASS: {
                            type: ArgumentType.STRING,
                            defaultValue: 'مهذب'
                        }
                    }
                },
                {
                    opcode: 'train',
                    blockType: BlockType.COMMAND,
                    text: 'درّب على [TEXT] في التصنيف [CLASS]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'شكرًا يا أستاذ'
                        },
                        CLASS: {
                            type: ArgumentType.STRING,
                            defaultValue: 'مهذب'
                        }
                    }
                },
                {
                    opcode: 'classify',
                    blockType: BlockType.REPORTER,
                    text: 'صنّف [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'جوابي'
                        }
                    }
                },
                {
                    opcode: 'confidence',
                    blockType: BlockType.REPORTER,
                    text: 'نسبة التأكد من [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'جوابي'
                        }
                    }
                },
                {
                    opcode: 'nearestExample',
                    blockType: BlockType.REPORTER,
                    text: 'أقرب مثال إلى [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أنا أحب المدرسة'
                        }
                    }
                },
                {
                    opcode: 'classMargin',
                    blockType: BlockType.REPORTER,
                    text: 'الفارق بين الأول والثاني في [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أنا أحب المدرسة'
                        }
                    }
                },
                {
                    opcode: 'selfAccuracy',
                    blockType: BlockType.REPORTER,
                    text: 'دقة التصنيف على أمثلتي'
                },
                {
                    opcode: 'countExamples',
                    blockType: BlockType.REPORTER,
                    text: 'عدد الأمثلة في التصنيف [CLASS]',
                    arguments: {
                        CLASS: {
                            type: ArgumentType.STRING,
                            defaultValue: 'مهذب'
                        }
                    }
                },
                {
                    opcode: 'clearTraining',
                    blockType: BlockType.COMMAND,
                    text: 'امسح كل التدريب'
                },
                '---',
                {
                    opcode: 'trainImage',
                    blockType: BlockType.COMMAND,
                    text: 'التقط مثالًا للتصنيف [CLASS]',
                    arguments: {
                        CLASS: {
                            type: ArgumentType.STRING,
                            defaultValue: 'قلم'
                        }
                    }
                },
                {
                    opcode: 'classifyImage',
                    blockType: BlockType.REPORTER,
                    text: 'صنّف الصورة الآن'
                },
                {
                    opcode: 'imageConfidence',
                    blockType: BlockType.REPORTER,
                    text: 'نسبة تأكد الصورة'
                },
                {
                    opcode: 'whenCameraSees',
                    blockType: BlockType.HAT,
                    text: 'عندما تتعرّف الكاميرا على [CLASS]',
                    arguments: {
                        CLASS: {
                            type: ArgumentType.STRING,
                            defaultValue: 'قلم'
                        }
                    }
                },
            ]
        };
    }
}

export default NgAiBlocks;
