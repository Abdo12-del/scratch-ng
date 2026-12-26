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

// A whole class of 30 students writing sentences by hand will not go past this.
// The cap keeps the per-frame cost of the «عندما يُصنَّف» hat negligible.
const MAX_EXAMPLES = 2000;

// Confidence: how dominant the winning class is, scaled by how close the
// nearest example actually was. Measured on classroom sentences: a real match
// shares a whole word and lands well above 0.1, a loose one stays under 0.05.
const SIMILARITY_FOR_FULL_CONFIDENCE = 0.1;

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
    constructor () {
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
                }
            ]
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
        const example = {classKey: classInfo.key, text, features: featuresOf(text)};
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
        return classInfo ? classInfo.examples.length : 0;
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

    _ensureClass (rawName) {
        const name = String(rawName === undefined || rawName === null ? '' : rawName).trim() || 'بدون اسم';
        const key = normalizeText(name) || 'بدون اسم';
        let classInfo = this.classes.get(key);
        if (!classInfo) {
            classInfo = {key, name, examples: []};
            this.classes.set(key, classInfo);
            this._changed();
        }
        return classInfo;
    }

    _changed () {
        this.version += 1;
        this.cache.clear();
    }

    /**
     * Nearest-neighbour vote over every example.
     * @param {*} rawText text to classify
     * @returns {{key: string, name: string, confidence: number}} result
     */
    _classify (rawText) {
        const text = normalizeText(rawText);
        if (!text || this.examples.length === 0) return {key: '', name: '', confidence: 0};

        const cacheKey = `${this.version}|${text}`;
        const cached = this.cache.get(cacheKey);
        if (cached) return cached;

        const query = featuresOf(text);
        const scores = new Map();
        let bestSimilarity = 0;
        for (const example of this.examples) {
            const score = similarity(query, example.features);
            if (score <= 0) continue;
            if (score > bestSimilarity) bestSimilarity = score;
            scores.set(example.classKey, (scores.get(example.classKey) || 0) + (score * score));
        }

        let result = {key: '', name: '', confidence: 0};
        let total = 0;
        for (const score of scores.values()) total += score;
        if (total > 0) {
            let bestKey = '';
            let bestScore = 0;
            for (const [key, score] of scores) {
                if (score > bestScore) {
                    bestScore = score;
                    bestKey = key;
                }
            }
            const classInfo = this.classes.get(bestKey);
            const dominance = bestScore / total;
            const strength = Math.min(1, bestSimilarity / SIMILARITY_FOR_FULL_CONFIDENCE);
            result = {
                key: bestKey,
                name: classInfo ? classInfo.name : '',
                confidence: Math.round(100 * dominance * strength)
            };
        }

        // Keep the cache from growing without bound in a long lesson.
        if (this.cache.size > 200) this.cache.clear();
        this.cache.set(cacheKey, result);
        return result;
    }
}

export default NgAiExtension;
