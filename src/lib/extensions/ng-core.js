/**
 * Ng core — the trained model behind «الذكاء الاصطناعي», and the base class
 * every Ng category extends.
 *
 * The idea is the one used by "teachable machine" tools: the student gives
 * examples, the computer works out the rule. There is no cloud, no account and
 * no network request: the examples stay in the browser and a small k-nearest
 * neighbours classifier runs in plain JavaScript, so it works offline on weak
 * classroom devices.
 *
 * One model serves two senses: a class holds text examples (from «درّب على») and
 * picture examples (from «التقط مثالًا»), and either can be classified. Every
 * category reads the same camera, microphone and class list through the shared
 * context (see ng-context.js), so a project never opens the camera twice.
 *
 * Training lives in memory for the length of the session. A project therefore
 * trains itself from its own script (see «امسح كل التدريب» in the README); the
 * .sb3 file does not carry the examples, exactly like a real classroom model
 * that has to be taught again each time.
 */
import {contextFor} from './ng-context';

// A whole class of 30 students writing sentences by hand will not go past this.
// The cap keeps the per-frame cost of the «عندما يُصنَّف» hat negligible.
const MAX_EXAMPLES = 2000;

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

class NgCore {
    constructor (runtime) {
        // Every category of this extension reads and writes one shared context:
        // the camera, the microphone, the pad and the class list belong to the
        // VM, not to the palette section that happens to call them.
        this.ctx = contextFor(runtime);
    }

    get vision () {
        return this.ctx.vision;
    }

    get faceTracker () {
        return this.ctx.faceTracker;
    }

    get sound () {
        return this.ctx.sound;
    }

    get robot () {
        return this.ctx.robot;
    }

    get classes () {
        return this.ctx.classes;
    }

    get examples () {
        return this.ctx.examples;
    }

    set examples (value) {
        this.ctx.examples = value;
    }

    get version () {
        return this.ctx.version;
    }

    set version (value) {
        this.ctx.version = value;
    }

    get cache () {
        return this.ctx.cache;
    }

    get _accuracy () {
        return this.ctx.accuracy;
    }

    set _accuracy (value) {
        this.ctx.accuracy = value;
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

export default NgCore;
