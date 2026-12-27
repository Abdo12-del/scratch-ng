/**
 * Ng AI blocks — «الذكاء الاصطناعي», a classroom-friendly machine learning
 * category for Scratch NG.
 *
 * The idea is the one used by "teachable machine" tools: the student gives
 * examples, the computer works out the rule. There is no cloud, no account and
 * no network request: the examples stay in the browser and a small k-nearest
 * neighbours classifier runs in plain JavaScript, so it works offline on weak
 * classroom devices.
 *
 * It is registered as a builtin extension in src/reducers/vm.js, so the category
 * is always in the palette and projects never store a URL for it.
 *
 * Training lives in memory for the length of the session. A project therefore
 * trains itself from its own script (see «امسح كل التدريب» in the README); the
 * .sb3 file does not carry the examples, exactly like a real classroom model
 * that has to be taught again each time.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import NgVision from './ng-vision';
import FaceTracker from './ng-face';
import SoundSense from './ng-sound';
import Language from './ng-language';
import RobotControl from './ng-robot';

// A whole class of 30 students writing sentences by hand will not go past this.
// The cap keeps the per-frame cost of the «عندما يُصنَّف» hat negligible.
const MAX_EXAMPLES = 2000;

// نسبة التأكد صارت رقمًا واحدًا صادقًا: تشابه الجملة مع أقرب مثال أعطاه الطفل
// (0..100) — يقدر الطفل أن يقارنه بنفسه. ومدى وضوح القرار له كتلة مستقلة
// («الفارق بين الأول والثاني») بدل خلطة من رقمين لا يستطيع أحد تفسيرها.

/**
 * Put Arabic text in a form that compares fairly: no diacritics (tashkeel), no
 * tatweel, one shape of alef/ya/ta-marbuta, single spaces, no punctuation.
 * @param {*} value any value the student typed
 * @returns {string} normalized text
 */
const normalizeText = value => String(value === undefined || value === null ? '' : value)
    .normalize('NFKC')
    .replace(/\p{M}/gu, '')
    .replace(/\u0640/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N} ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/**
 * Turn a sentence into the features the classifier compares.
 * Whole words carry the meaning, so they weigh more; three-letter fragments add
 * tolerance for different word endings (كتاب / الكتاب / كتب).
 * @param {string} normalizedText text from normalizeText
 * @returns {Map<string, number>} feature -> weight
 */
const featuresOf = normalizedText => {
    const features = new Map();
    const add = (key, weight) => {
        features.set(key, (features.get(key) || 0) + weight);
    };
    for (const word of normalizedText.split(' ')) {
        if (!word) continue;
        add(`w:${word}`, 2);
        const padded = `^${word}$`;
        for (let i = 0; i + 3 <= padded.length; i++) {
            add(`c:${padded.slice(i, i + 3)}`, 0.5);
        }
    }
    return features;
};

/**
 * Cosine similarity between two sparse feature maps.
 * @param {Map<string, number>} a first features
 * @param {Map<string, number>} b second features
 * @returns {number} similarity between 0 and 1
 */
const similarity = (a, b) => {
    let dot = 0;
    let lengthA = 0;
    let lengthB = 0;
    for (const weight of a.values()) lengthA += weight * weight;
    for (const weight of b.values()) lengthB += weight * weight;
    if (lengthA === 0 || lengthB === 0) return 0;
    const [small, large] = a.size <= b.size ? [a, b] : [b, a];
    for (const [key, weight] of small) {
        const other = large.get(key);
        if (other) dot += weight * other;
    }
    return dot / (Math.sqrt(lengthA) * Math.sqrt(lengthB));
};

class NgAiExtension {
    constructor (runtime) {
        // The camera half of the category: motion and colour sensing that share
        // the editor's own camera stream (see ng-vision.js).
        this.vision = new NgVision(runtime);
        // Face detection is lazy: the 1.3 MB library and the 265 KB of model
        // weights are only fetched when a project actually uses a face block.
        this.faceTracker = new FaceTracker(runtime);
        // الأوامر الصوتية: ميكروفون + بصمات كلمات يدرّبها الطفل بنفسه.
        this.sound = new SoundSense(runtime);
        // الروبوت: الأوضاع والمهام والأجهزة (يد التحكّم، ميل الهاتف).
        this.robot = new RobotControl(runtime);
        this.classes = new Map(); // normalized name -> {name, examples}
        this.examples = []; // {classKey, features}
        this.version = 0; // bumped on every change, used to invalidate the cache
        this.cache = new Map();
    }

    getInfo () {
        return {
            id: 'ngAI',
            name: 'الذكاء الاصطناعي',
            color1: '#00A99D',
            color2: '#00877D',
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
                '---',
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
                '---',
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
                '---',
                {
                    opcode: 'clearTraining',
                    blockType: BlockType.COMMAND,
                    text: 'امسح كل التدريب'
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
                    opcode: 'classSimilarity',
                    blockType: BlockType.REPORTER,
                    text: 'تشابه [TEXT] مع التصنيف [CLASS]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أنا أحب المدرسة'
                        },
                        CLASS: {
                            type: ArgumentType.STRING,
                            defaultValue: 'مهذب'
                        }
                    }
                },
                {
                    opcode: 'selfAccuracy',
                    blockType: BlockType.REPORTER,
                    text: 'دقة التصنيف على أمثلتي'
                },
                '---',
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
                    opcode: 'whenMotionStarts',
                    blockType: BlockType.HAT,
                    text: 'عندما تبدأ الحركة'
                },
                {
                    opcode: 'whenMotionStops',
                    blockType: BlockType.HAT,
                    text: 'عندما تتوقف الحركة'
                },
                {
                    opcode: 'motionAmount',
                    blockType: BlockType.REPORTER,
                    text: 'نسبة الحركة'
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
                    opcode: 'micOn',
                    blockType: BlockType.COMMAND,
                    text: 'شغّل الميكروفون'
                },
                {
                    opcode: 'micOff',
                    blockType: BlockType.COMMAND,
                    text: 'أوقف الميكروفون'
                },
                {
                    opcode: 'micIsOn',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل الميكروفون يعمل؟'
                },
                '---',
                {
                    opcode: 'whenWordHeard',
                    blockType: BlockType.HAT,
                    text: 'عندما أسمع [COMMAND]',
                    arguments: {
                        COMMAND: {
                            type: ArgumentType.STRING,
                            menu: 'command',
                            defaultValue: 'افتح'
                        }
                    }
                },
                {
                    opcode: 'trainWord',
                    blockType: BlockType.COMMAND,
                    text: 'درّب على كلمة [COMMAND]',
                    arguments: {
                        COMMAND: {
                            type: ArgumentType.STRING,
                            menu: 'command',
                            defaultValue: 'افتح'
                        }
                    }
                },
                {
                    opcode: 'listenWord',
                    blockType: BlockType.COMMAND,
                    text: 'اسمع كلمة الآن'
                },
                {
                    opcode: 'heardWord',
                    blockType: BlockType.REPORTER,
                    text: 'آخر كلمة سمعتها'
                },
                {
                    opcode: 'wordConfidence',
                    blockType: BlockType.REPORTER,
                    text: 'نسبة تأكد الكلمة'
                },
                {
                    opcode: 'countWordExamples',
                    blockType: BlockType.REPORTER,
                    text: 'عدد أمثلة الكلمة [COMMAND]',
                    arguments: {
                        COMMAND: {
                            type: ArgumentType.STRING,
                            menu: 'command',
                            defaultValue: 'افتح'
                        }
                    }
                },
                {
                    opcode: 'clearWords',
                    blockType: BlockType.COMMAND,
                    text: 'امسح كل الكلمات'
                },
                '---',
                {
                    opcode: 'emotionOf',
                    blockType: BlockType.REPORTER,
                    text: 'الشعور في [TEXT]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أنا سعيد اليوم'
                        }
                    }
                },
                {
                    opcode: 'isMood',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل الشعور في [TEXT] [MOOD]؟',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أنا سعيد اليوم'
                        },
                        MOOD: {
                            type: ArgumentType.STRING,
                            menu: 'mood',
                            defaultValue: 'إيجابي'
                        }
                    }
                },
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
                    opcode: 'textLetterCount',
                    blockType: BlockType.REPORTER,
                    text: 'عدد حروف [TEXT]',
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
                    opcode: 'textContains',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل يحتوي [TEXT] على [WORD]؟',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'الكتاب جديد'
                        },
                        WORD: {
                            type: ArgumentType.STRING,
                            defaultValue: 'كتاب'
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
                '---',
                {
                    opcode: 'whenRobotMode',
                    blockType: BlockType.HAT,
                    text: 'عندما يدخل الوضع [MODE]',
                    arguments: {
                        MODE: {
                            type: ArgumentType.STRING,
                            menu: 'mode',
                            defaultValue: 'تقدّم'
                        }
                    }
                },
                {
                    opcode: 'setRobotMode',
                    blockType: BlockType.COMMAND,
                    text: 'بدّل الوضع إلى [MODE]',
                    arguments: {
                        MODE: {
                            type: ArgumentType.STRING,
                            menu: 'mode',
                            defaultValue: 'بحث'
                        }
                    }
                },
                {
                    opcode: 'robotMode',
                    blockType: BlockType.REPORTER,
                    text: 'الوضع الحالي'
                },
                '---',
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
                {
                    opcode: 'avoidEdges',
                    blockType: BlockType.COMMAND,
                    text: 'تجنّب الحواف'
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
                }
            ],
            menus: {
                axis: {
                    acceptReporters: false,
                    items: ['س', 'ص']
                },
                color: {
                    acceptReporters: false,
                    items: NgVision.COLOR_NAMES
                },
                // الكلمات التي درّبها الطفل هي وحدها التي تظهر في القائمة.
                command: {
                    acceptReporters: true,
                    items: 'wordMenu'
                },
                mood: {
                    acceptReporters: false,
                    items: ['إيجابي', 'سلبي', 'محايد']
                },
                polarity: {
                    acceptReporters: false,
                    items: ['إيجابي', 'سلبي']
                },
                mode: {
                    acceptReporters: false,
                    items: ['تقدّم', 'توقّف', 'بحث', 'عودة', 'هروب']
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
     * @param {object} args block arguments
     * @returns {string} the class name as the student wrote it, or '' if empty
     */
    addClass (args) {
        return this._ensureClass(args.CLASS).name;
    }

    /**
     * Teach one example. Adding an example to a class that does not exist yet
     * creates it, so a student can start with «درّب على» alone.
     * @param {object} args block arguments
     * @returns {string} the class the example went into
     */
    train (args) {
        const classInfo = this._ensureClass(args.CLASS);
        const text = normalizeText(args.TEXT);
        if (!text) return classInfo.name;
        if (this.examples.length >= MAX_EXAMPLES) return classInfo.name;
        if (classInfo.examples.some(example => example.text === text)) return classInfo.name;
        // نحتفظ بالنص كما كتبه الطفل، ليظهر في «أقرب مثال» بخطّه لا بعد التوحيد.
        const example = {classKey: classInfo.key, text, raw: String(args.TEXT).trim(), features: featuresOf(text)};
        classInfo.examples.push(example);
        this.examples.push(example);
        this._changed();
        return classInfo.name;
    }

    /**
     * @param {object} args block arguments
     * @returns {string} the closest class name, or '' when nothing is trained
     */
    classify (args) {
        return this._classify(args.TEXT).name;
    }

    /**
     * @param {object} args block arguments
     * @returns {number} 0..100
     */
    confidence (args) {
        return this._classify(args.TEXT).confidence;
    }

    /**
     * @param {object} args block arguments
     * @returns {number} how many examples that class has
     */
    countExamples (args) {
        const classInfo = this.classes.get(normalizeText(args.CLASS));
        if (!classInfo) return 0;
        return classInfo.examples.length + classInfo.imageExamples.length;
    }

    clearTraining () {
        this.classes.clear();
        this.examples = [];
        this._changed();
    }

    /**
     * The hat is evaluated by the VM every frame; it fires when the answer
     * changes into this class.
     * @param {object} args block arguments
     * @returns {boolean} whether the text is classified as CLASS right now
     */
    whenClassified (args) {
        const result = this._classify(args.TEXT);
        return result.key !== '' && result.key === normalizeText(args.CLASS);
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
     * @returns {number} 0..100
     */
    motionAmount () {
        this.vision.analyse();
        return this.vision.motion;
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
     * @returns {boolean} true while something in front of the camera moves
     */
    whenMotionStarts () {
        this.vision.analyse();
        return this.vision.motion >= 6;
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
     * Keep one picture as an example of a class.
     * @param {object} args block arguments
     * @returns {string} the class the picture went into
     */
    trainImage (args) {
        const classInfo = this._ensureClass(args.CLASS);
        const features = this.vision.features();
        if (!features || features.size === 0) return classInfo.name;
        if (this.imageExamples().length >= MAX_EXAMPLES) return classInfo.name;
        // Two captures of a still object are the same example, not two: keep the
        // training set honest so «عدد الأمثلة» means something.
        const signature = Array.from(features.entries())
            .map(([key, value]) => `${key}=${Math.round(value * 20)}`)
            .join(',');
        if (classInfo.imageExamples.some(example => example.signature === signature)) return classInfo.name;
        classInfo.imageExamples.push({classKey: classInfo.key, signature, features});
        this._changed();
        return classInfo.name;
    }

    /**
     * @returns {string} the class the camera picture belongs to
     */
    classifyImage () {
        return this._classifyPicture().name;
    }

    /**
     * @returns {number} 0..100
     */
    imageConfidence () {
        return this._classifyPicture().confidence;
    }

    /**
     * @param {object} args block arguments
     * @returns {boolean} whether the camera picture is that class right now
     */
    whenCameraSees (args) {
        const result = this._classifyPicture();
        return result.key !== '' && result.key === normalizeText(args.CLASS);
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

    /**
     * @param {object} args block arguments
     * @returns {string} فرح / حزن / غضب / خوف / محايد
     */
    emotionOf (args) {
        return Language.emotionOf(args.TEXT);
    }

    /**
     * @param {object} args block arguments
     * @returns {boolean} هل النص بهذا الطبع؟
     */
    isMood (args) {
        return Language.isMood(args.TEXT, args.MOOD);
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
     * @returns {number} عدد الكلمات
     */
    textWordCount (args) {
        return Language.wordCount(args.TEXT);
    }

    /**
     * @param {object} args block arguments
     * @returns {number} عدد الحروف
     */
    textLetterCount (args) {
        return Language.letterCount(args.TEXT);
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
     * @returns {boolean} هل الكلمة موجودة؟
     */
    textContains (args) {
        return Language.contains(args.TEXT, args.WORD);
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
     * @returns {boolean} هل دخلنا هذا الوضع الآن؟
     */
    whenRobotMode (args) {
        return this.robot.whenMode(args.MODE);
    }

    /**
     * @param {object} args block arguments
     * @returns {string} الوضع الحالي
     */
    setRobotMode (args) {
        return this.robot.setMode(args.MODE);
    }

    /**
     * @returns {string} الوضع الحالي
     */
    robotMode () {
        return this.robot.currentMode();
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
     * @param {object} args block arguments
     * @param {object} util block utility
     * @returns {void}
     */
    avoidEdges (args, util) {
        this.robot.avoidEdges(util);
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

    /**
     * قائمة الكلمات في كتلة «عندما أسمع»: لا تظهر إلا الكلمات المدرَّبة.
     * المحرّك يقرأ هذه القائمة في كل مرة يفتحها الطفل، فتظهر الكلمة الجديدة
     * فور تدريبها بلا إعادة تحميل الصفحة.
     * @returns {Array<string>} الكلمات
     */
    wordMenu () {
        const words = this.sound.words();
        return words.length ? words : ['افتح'];
    }

    /**
     * فتح الميكروفون (يسأل المتصفح عن الإذن أول مرة).
     * @returns {Promise<string>} 'on' أو رسالة الخطأ
     */
    micOn () {
        return this.sound.start().then(ready => (ready ? 'on' : this.sound.lastError));
    }

    /**
     * @returns {void}
     */
    micOff () {
        this.sound.stop();
    }

    /**
     * @returns {boolean} هل الميكروفون مفتوح؟
     */
    micIsOn () {
        return this.sound.isOn();
    }

    /**
     * تسجيل مثال واحد لكلمة. يقف السكربت ثانيتين ويسمع الطفل كلمته.
     * @param {object} args block arguments
     * @returns {Promise<string>} الكلمة أو '' إذا كان الصف صامتًا
     */
    trainWord (args) {
        return this.sound.train(args.COMMAND);
    }

    /**
     * @returns {Promise<string>} الكلمة التي سُمعت، أو ''
     */
    listenWord () {
        return this.sound.listen();
    }

    /**
     * @returns {string} آخر كلمة سُمعت
     */
    heardWord () {
        return this.sound.lastWord();
    }

    /**
     * @returns {number} 0..100
     */
    wordConfidence () {
        return this.sound.lastConfidence();
    }

    /**
     * @param {object} args block arguments
     * @returns {number} عدد الأمثلة
     */
    countWordExamples (args) {
        return this.sound.countExamples(args.COMMAND);
    }

    /**
     * @returns {void}
     */
    clearWords () {
        this.sound.clear();
    }

    /**
     * القبعة تُطلق مرة واحدة لكل كلمة تُسمع.
     * @param {object} args block arguments
     * @returns {boolean} هل سُمعت الكلمة الآن؟
     */
    whenWordHeard (args) {
        return this.sound.consume(args.COMMAND);
    }

    /**
     * أقرب مثال كتبه الطفل إلى هذا النص: نافذة على سبب القرار.
     * @param {object} args block arguments
     * @returns {string} نص المثال أو ''
     */
    nearestExample (args) {
        return this._classify(args.TEXT).nearest;
    }

    /**
     * @param {object} args block arguments
     * @returns {number} 0..100 — كم كان الفارق بين التصنيف الأول والثاني
     */
    classMargin (args) {
        return this._classify(args.TEXT).margin;
    }

    /**
     * التشابه الحقيقي بين النص وتصنيف معيّن (أقرب مثال فيه).
     * @param {object} args block arguments
     * @returns {number} 0..100
     */
    classSimilarity (args) {
        const classInfo = this.classes.get(normalizeText(args.CLASS));
        if (!classInfo || !classInfo.examples.length) return 0;
        const query = featuresOf(normalizeText(args.TEXT));
        let best = 0;
        for (const example of classInfo.examples) {
            best = Math.max(best, similarity(query, example.features));
        }
        return Math.round(100 * best);
    }

    /**
     * كم من أمثلة الطفل يصنّفها النموذج في محلها؟ رقم 100 هنا لا يعني أنه
     * يفهم، بل أنه حفظ — وهي أول خطوة في درس «الحفظ مقابل الفهم».
     * @returns {number} 0..100
     */
    selfAccuracy () {
        if (this._accuracy && this._accuracy.version === this.version) return this._accuracy.value;
        const tests = this.examples.slice(0, 300);
        if (!tests.length) return 0;
        let correct = 0;
        for (const test of tests) {
            let bestKey = '';
            let bestScore = 0;
            for (const other of this.examples) {
                if (other === test) continue;
                const score = similarity(test.features, other.features);
                if (score > bestScore) {
                    bestScore = score;
                    bestKey = other.classKey;
                }
            }
            if (bestKey === test.classKey) correct++;
        }
        const value = Math.round(100 * correct / tests.length);
        this._accuracy = {version: this.version, value};
        return value;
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

    _ensureClass (rawName) {
        const name = String(rawName === undefined || rawName === null ? '' : rawName).trim() || 'بدون اسم';
        const key = normalizeText(name) || 'بدون اسم';
        let classInfo = this.classes.get(key);
        if (!classInfo) {
            classInfo = {key, name, examples: [], imageExamples: []};
            this.classes.set(key, classInfo);
            this._changed();
        }
        return classInfo;
    }

    _changed () {
        this.version += 1;
        this.cache.clear();
        this._accuracy = null;
    }

    /**
     * Nearest-neighbour vote over every example.
     * @param {*} rawText text to classify
     * @returns {{key: string, name: string, confidence: number}} result
     */
    _classify (rawText) {
        const text = normalizeText(rawText);
        if (!text) return {key: '', name: '', confidence: 0};
        return this._classifyQuery(featuresOf(text), this.examples, `${this.version}|${text}`);
    }

    /**
     * Classify one picture taken from the camera, using the examples the child
     * captured with «التقط مثالًا».
     * @returns {{key: string, name: string, confidence: number}} result
     */
    _classifyPicture () {
        const features = this.vision.features();
        return this._classifyQuery(features, this.imageExamples(), null);
    }

    /**
     * @returns {Array} every picture example, in capture order
     */
    imageExamples () {
        const all = [];
        for (const classInfo of this.classes.values()) {
            for (const example of classInfo.imageExamples) all.push(example);
        }
        return all;
    }

    /**
     * Nearest-neighbour vote over a set of examples.
     * @param {Map<string, number>|null} query features of what to classify
     * @param {Array} examples examples to compare against
     * @param {?string} cacheKey key to reuse a previous answer, or null
     * @returns {{key: string, name: string, confidence: number}} result
     */
    _classifyQuery (query, examples, cacheKey) {
        const empty = {key: '', name: '', confidence: 0, margin: 0, second: '', nearest: '', nearestClass: ''};
        if (!query || query.size === 0 || examples.length === 0) return empty;

        if (cacheKey) {
            const cached = this.cache.get(cacheKey);
            if (cached) return cached;
        }

        const scores = new Map();
        let bestSimilarity = 0;
        let nearest = null;
        for (const example of examples) {
            const score = similarity(query, example.features);
            if (score <= 0) continue;
            if (score > bestSimilarity) {
                bestSimilarity = score;
                nearest = example;
            }
            scores.set(example.classKey, (scores.get(example.classKey) || 0) + (score * score));
        }

        let result = empty;
        if (scores.size) {
            let bestKey = '';
            let bestScore = 0;
            let secondKey = '';
            let secondScore = 0;
            for (const [key, score] of scores) {
                if (score > bestScore) {
                    secondKey = bestKey;
                    secondScore = bestScore;
                    bestKey = key;
                    bestScore = score;
                } else if (score > secondScore) {
                    secondKey = key;
                    secondScore = score;
                }
            }
            const classInfo = this.classes.get(bestKey);
            const secondInfo = this.classes.get(secondKey);
            const nearestInfo = nearest ? this.classes.get(nearest.classKey) : null;
            result = {
                key: bestKey,
                name: classInfo ? classInfo.name : '',
                // التشابه مع أقرب مثال: رقم واحد يستطيع الطفل تفسيره ومقارنته.
                confidence: Math.round(100 * bestSimilarity),
                // كم كان القرار واضحًا: الفارق بين التصنيف الأول والثاني.
                margin: bestScore > 0 ? Math.round(100 * ((bestScore - secondScore) / bestScore)) : 0,
                second: secondInfo ? secondInfo.name : '',
                nearest: nearest ? (nearest.raw || nearest.text || '') : '',
                nearestClass: nearestInfo ? nearestInfo.name : ''
            };
        }

        if (cacheKey) {
            // Keep the cache from growing without bound in a long lesson.
            if (this.cache.size > 200) this.cache.clear();
            this.cache.set(cacheKey, result);
        }
        return result;
    }
}

export default NgAiExtension;
