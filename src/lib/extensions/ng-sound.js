/**
 * Ng Sound — «الصوت»: الميكروفون وتمييز الكلمات المنطوقة داخل فئة
 * «الذكاء الاصطناعي».
 *
 * لماذا لا نعتمد على تحويل الكلام إلى نص؟
 * كل خدمات تحويل الكلام إلى نص في المتصفح إمّا سحابية (يخرج صوت الطفل من
 * الجهاز، ولا تعمل بلا إنترنت) أو تحتاج نموذجًا بحجم عشرات الميجابايت. أما
 * تمييز كلمة أمر فيمكن أن يتعلّمه الطفل نفسه: نسجّل مثالًا أو مثالين للكلمة،
 * نستخرج «بصمة» من شكل الطيف، ثم نقارن كل ما نسمعه بالأمثلة. هذا يعمل بلا
 * إنترنت، وبأي لهجة (فصحى أو دارجة)، وبلا أي نموذج جاهز.
 *
 * الخصوصية: لا نحتفظ بالصوت الخام. الإطارات تُقرأ من المحلّل (AnalyserNode)
 * وتُستبدل فورًا ببصمة صغيرة (22 رقمًا). لا تسجيل على القرص ولا إرسال
 * للشبكة ولا تعرّف على هوية المتكلّم.
 */

// نافذة التحليل: 1024 عيّنة ≈ 21 مللي ثانية عند 48 ك.هيرتز.
const FFT_SIZE = 1024;
// نقرأ إطارًا كل 25 مللي ثانية: يكفي لالتقاط مقاطع الكلمة العربية.
const FRAME_MS = 25;
// نطاقات التردّد (هيرتز). متقاربة في الأسفل (نبرة الصوت) وواسعة في الأعلى
// (الخشخشة التي تفرّق «س» عن «ش»).
const BAND_EDGES = [120, 200, 320, 500, 800, 1300, 2100, 3400, 5500];
const BANDS = BAND_EDGES.length - 1;
// عدد نقاط منحنى الطاقة: يجعل البصمة حساسة لعدد المقاطع («اف» مقابل «افتح»).
const CONTOUR_BINS = 6;
// أطول مقطع نعتبره كلمة واحدة؛ وما بعده جملة نتجاهلها.
const MAX_SPEECH_MS = 2200;
// أقصر مقطع: أقل من ذلك يكون طقطقة أو نفسًا، لا كلمة.
const MIN_SPEECH_MS = 220;
// عدد الإطارات الهادئة التي تُنهي المقطع.
const SILENCE_FRAMES = 7;
// نحتفظ بآخر 6 ثوان من الإطارات فقط.
const MAX_FRAMES = Math.ceil(6000 / FRAME_MS);
// قبل استخدام أي كلمة درّبها الطفل، نطلب هذا القدر من التشابه.
const MATCH_FLOOR = 0.72;
// وإذا كانت هناك كلمة ثانية بنفس الدرجة تقريبًا، لا نخمّن.
const MATCH_MARGIN = 0.02;
// المدة الافتراضية للتسجيل الواحد.
const TRAIN_MS = 1800;
const LISTEN_MS = 1800;

const keyOf = label => String(label === undefined || label === null ? '' : label).trim();

/**
 * متوسط طاقة كل نطاق في إطار واحد، بالسنتيبل (dB).
 * @param {Float32Array} spectrum نتيجة getFloatFrequencyData
 * @param {number} binsPerBand عدد الحُزم لكل هيرتز
 * @returns {Float32Array} BANDS قيم
 */
const bandEnergies = (spectrum, binsPerBand) => {
    const out = new Float32Array(BANDS);
    for (let band = 0; band < BANDS; band++) {
        const from = Math.max(1, Math.round(BAND_EDGES[band] * binsPerBand));
        const to = Math.min(spectrum.length - 1, Math.round(BAND_EDGES[band + 1] * binsPerBand));
        if (to <= from) {
            out[band] = spectrum[Math.min(from, spectrum.length - 1)];
            continue;
        }
        let sum = 0;
        for (let bin = from; bin <= to; bin++) {
            sum += Math.max(-100, spectrum[bin]);
        }
        out[band] = sum / (to - from + 1);
    }
    return out;
};

const rmsOf = samples => {
    let sum = 0;
    for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
    return Math.sqrt(sum / samples.length);
};

const normalize = vector => {
    let length = 0;
    for (let i = 0; i < vector.length; i++) length += vector[i] * vector[i];
    length = Math.sqrt(length);
    if (!length) return null;
    const out = new Float32Array(vector.length);
    for (let i = 0; i < vector.length; i++) out[i] = vector[i] / length;
    return out;
};

const cosine = (a, b) => {
    let dot = 0;
    let lengthA = 0;
    let lengthB = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        lengthA += a[i] * a[i];
        lengthB += b[i] * b[i];
    }
    if (!lengthA || !lengthB) return 0;
    return dot / (Math.sqrt(lengthA) * Math.sqrt(lengthB));
};

export default class SoundSense {
    /**
     * @param {Runtime} runtime محرّك المشروع
     */
    constructor (runtime) {
        this.runtime = runtime;
        this.ctx = null;
        this.stream = null;
        this.source = null;
        this.analyser = null;
        this.timer = null;
        this.spectrum = null;
        this.timeData = null;

        this.frames = []; // {bands, rms, time}
        this.noiseFloor = 0.006;
        this.burst = null;
        this.quiet = 0;

        this.commands = new Map(); // key -> {name, examples: [Float32Array]}
        this.heard = null; // {label, score, time, consumed}
        this.lastError = '';
        this.pending = null; // وعد تشغيل الميكروفون
    }

    /**
     * @returns {boolean} هل الميكروفون مفتوح وجاهز؟
     */
    isReady () {
        return Boolean(this.analyser && this.stream);
    }

    /**
     * هل الميكروفون يعمل الآن؟ مع إعادة المحاولة إذا كان التشغيل جاريًا.
     * @returns {boolean} الحالة
     */
    isOn () {
        return Boolean(this.stream);
    }

    /**
     * فتح الميكروفون. المتصفح قد يسأل عن الإذن هنا.
     * @returns {Promise<boolean>} هل نجح الفتح؟
     */
    start () {
        if (this.isReady()) return Promise.resolve(true);
        if (this.pending) return this.pending;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.lastError = 'المتصفح لا يسمح باستخدام الميكروفون';
            return Promise.resolve(false);
        }
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
            this.lastError = 'المتصفح لا يدعم تحليل الصوت';
            return Promise.resolve(false);
        }

        this.pending = navigator.mediaDevices.getUserMedia({
            audio: {
                // نُبقي الصوت خامًا: إلغاء الصدى وكتم الضجيج يغيّران البصمة
                // بين التدريب والاستخدام.
                echoCancellation: false,
                noiseSuppression: false,
                autoGainControl: false
            }
        }).then(stream => {
            this.stream = stream;
            const engine = this.runtime && this.runtime.audioEngine;
            this.ctx = (engine && engine.audioContext) || new AudioCtx();
            if (this.ctx.state === 'suspended') this.ctx.resume();
            this.source = this.ctx.createMediaStreamSource(stream);
            this.analyser = this.ctx.createAnalyser();
            this.analyser.fftSize = FFT_SIZE;
            this.analyser.smoothingTimeConstant = 0;
            // لا نوصل المحلّل بمكبّر الصوت: يمنع الصفير الناتج عن الرجوع.
            this.source.connect(this.analyser);
            this.spectrum = new Float32Array(this.analyser.frequencyBinCount);
            this.timeData = new Float32Array(this.analyser.fftSize);
            this.frames = [];
            this.burst = null;
            this.quiet = 0;
            this.timer = setInterval(() => this._tick(), FRAME_MS);
            this.pending = null;
            return true;
        }).catch(err => {
            this.pending = null;
            this.lastError = err && err.name === 'NotAllowedError' ?
                'لم يُسمح باستخدام الميكروفون' : 'تعذّر فتح الميكروفون';
            this.stop();
            return false;
        });
        return this.pending;
    }

    /**
     * إغلاق الميكروفون وإيقاف كل المسارات.
     * @returns {void}
     */
    stop () {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        if (this.stream) {
            for (const track of this.stream.getTracks()) track.stop();
        }
        this.stream = null;
        this.analyser = null;
        this.source = null;
        this.burst = null;
        this.quiet = 0;
        this.heard = null;
    }

    /**
     * قراءة إطار واحد من المحلّل.
     * @returns {{bands: Float32Array, rms: number, time: number}|null} الإطار
     */
    _readFrame () {
        if (!this.analyser) return null;
        this.analyser.getFloatFrequencyData(this.spectrum);
        this.analyser.getFloatTimeDomainData(this.timeData);
        const binsPerBand = this.analyser.fftSize / this.ctx.sampleRate;
        return {
            bands: bandEnergies(this.spectrum, binsPerBand),
            rms: rmsOf(this.timeData),
            time: performance.now()
        };
    }

    /**
     * الحلقة الدائمة: تجمع الإطارات، وتلتقط المقاطع الصوتية لتشغيل القبعة.
     * @returns {void}
     */
    _tick () {
        const frame = this._readFrame();
        if (!frame) return;
        this.frames.push(frame);
        if (this.frames.length > MAX_FRAMES) this.frames.splice(0, this.frames.length - MAX_FRAMES);
        this._track(frame);
    }

    /**
     * متابعة عتبة الضجيج وكشف بداية الكلمة ونهايتها.
     * @param {{bands: Float32Array, rms: number, time: number}} frame الإطار الجديد
     * @returns {void}
     */
    _track (frame) {
        const onset = Math.max(this.noiseFloor * 3, 0.02);
        if (!this.burst) {
            // العتبة تتبع ضجيج الصف ببطء شديد حتى لا تبتلع الكلام.
            this.noiseFloor = (this.noiseFloor * 0.97) + (Math.min(frame.rms, 0.05) * 0.03);
            if (frame.rms > onset) {
                this.burst = [frame];
                this.quiet = 0;
            }
            return;
        }
        this.burst.push(frame);
        if (frame.rms < this.noiseFloor * 1.8) this.quiet++;
        else this.quiet = 0;
        const duration = frame.time - this.burst[0].time;
        if (this.quiet >= SILENCE_FRAMES || duration > MAX_SPEECH_MS) {
            const segment = this.burst;
            this.burst = null;
            this.quiet = 0;
            if (segment.length >= 2) this._onSegment(segment);
        }
    }

    /**
     * مقطع انتهى للتو: نستخرج بصمته ونقارنها بالكلمات المدرَّبة.
     * @param {Array} segment إطارات المقطع
     * @returns {void}
     */
    _onSegment (segment) {
        const fingerprint = this.fingerprint(segment);
        if (!fingerprint) return;
        const result = this.match(fingerprint);
        if (!result.label) return;
        this.heard = {label: result.label, score: result.score, time: performance.now(), consumed: false};
    }

    /**
     * تسجيل مدة قصيرة وإرجاع إطاراتها.
     * @param {number} ms المدة بالمللي ثانية
     * @returns {Promise<Array>} الإطارات المسجّلة
     */
    record (ms) {
        return this.start().then(ready => {
            if (!ready) return [];
            const started = performance.now();
            return new Promise(resolve => {
                const check = () => {
                    if (performance.now() - started >= ms) {
                        // نختار بالزمن لا بالفهرس: المخزن الدائري يُسقط الأقدم.
                        resolve(this.frames.filter(frame => frame.time >= started));
                        return;
                    }
                    setTimeout(check, FRAME_MS);
                };
                setTimeout(check, FRAME_MS);
            });
        });
    }

    /**
     * تقليص إطارات إلى الجزء الذي فيه صوت فعلي.
     * @param {Array} frames الإطارات
     * @returns {Array} الجزء الصوتي
     */
    _speechPart (frames) {
        if (!frames || frames.length < 3) return frames || [];
        let peak = 0;
        for (const frame of frames) peak = Math.max(peak, frame.rms);
        if (peak < 0.012) return [];
        const gate = Math.max(this.noiseFloor * 2, peak * 0.25);
        let from = 0;
        let to = frames.length - 1;
        while (from < frames.length && frames[from].rms < gate) from++;
        while (to > from && frames[to].rms < gate) to--;
        // نُبقي هامشًا صغيرًا قبل الكلمة وبعدها: بداية الحرف جزء من الكلمة.
        from = Math.max(0, from - 2);
        to = Math.min(frames.length - 1, to + 3);
        return frames.slice(from, to + 1);
    }

    /**
     * بصمة الكلمة: شكل الطيف المتوسط، وتغيّره، ومنحنى الطاقة.
     * 8 + 8 + 6 = 22 رقمًا، مُطبَّعة الطول، لا تحتوي على الصوت نفسه.
     * @param {Array} frames إطارات المقطع
     * @returns {?Float32Array} البصمة أو null إن لم يكن هناك صوت
     */
    fingerprint (frames) {
        const speech = this._speechPart(frames);
        if (!speech || speech.length < 3) return null;
        const duration = speech[speech.length - 1].time - speech[0].time;
        if (duration < MIN_SPEECH_MS * 0.5) return null;
        if (duration > MAX_SPEECH_MS * 1.5) return null;

        const count = speech.length;
        const mean = new Float32Array(BANDS);
        for (const frame of speech) {
            // نطرح متوسط الإطار: يبقى شكل الطيف ويذهب ارتفاع الصوت،
            // فيتساوى الهمس مع الصوت العالي.
            let average = 0;
            for (let band = 0; band < BANDS; band++) average += frame.bands[band];
            average /= BANDS;
            for (let band = 0; band < BANDS; band++) mean[band] += frame.bands[band] - average;
        }
        for (let band = 0; band < BANDS; band++) mean[band] /= count;

        const spread = new Float32Array(BANDS);
        for (const frame of speech) {
            let average = 0;
            for (let band = 0; band < BANDS; band++) average += frame.bands[band];
            average /= BANDS;
            for (let band = 0; band < BANDS; band++) {
                const diff = (frame.bands[band] - average) - mean[band];
                spread[band] += diff * diff;
            }
        }
        for (let band = 0; band < BANDS; band++) spread[band] = Math.sqrt(spread[band] / count);

        let peak = 0;
        for (const frame of speech) peak = Math.max(peak, frame.rms);
        const contour = new Float32Array(CONTOUR_BINS);
        const perBin = count / CONTOUR_BINS;
        for (let bin = 0; bin < CONTOUR_BINS; bin++) {
            const from = Math.floor(bin * perBin);
            const to = Math.max(from + 1, Math.floor((bin + 1) * perBin));
            let sum = 0;
            for (let i = from; i < to && i < count; i++) sum += speech[i].rms;
            contour[bin] = (sum / (to - from)) / (peak || 1);
        }

        const vector = new Float32Array((BANDS * 2) + CONTOUR_BINS);
        vector.set(mean, 0);
        vector.set(spread, BANDS);
        // منحنى الطاقة مضروب في 0.5 حتى لا يطغى على شكل الطيف.
        for (let bin = 0; bin < CONTOUR_BINS; bin++) vector[(BANDS * 2) + bin] = contour[bin] * 0.5;
        return normalize(vector);
    }

    /**
     * أقرب كلمة مدرَّبة لهذه البصمة.
     * @param {Float32Array} fingerprint بصمة ما سُمع
     * @returns {{label: string, score: number, confidence: number}} النتيجة
     */
    match (fingerprint) {
        let best = {label: '', score: 0};
        let second = 0;
        for (const command of this.commands.values()) {
            for (const example of command.examples) {
                const score = cosine(fingerprint, example.features);
                if (score > best.score) {
                    if (best.label && best.label !== command.name) second = Math.max(second, best.score);
                    best = {label: command.name, score};
                } else if (command.name !== best.label) {
                    second = Math.max(second, score);
                }
            }
        }
        if (!best.label) return {label: '', score: 0, confidence: 0};
        const confident = best.score >= MATCH_FLOOR && (best.score - second) >= MATCH_MARGIN;
        const confidence = Math.max(0, Math.min(100, Math.round((best.score - 0.5) * 222)));
        return {label: confident ? best.label : '', score: best.score, confidence};
    }

    /**
     * تدريب كلمة: نأخذ مثالًا واحدًا من صوت الطفل.
     * @param {string} rawLabel الكلمة كما كتبها الطفل
     * @param {number} [ms] مدة التسجيل
     * @returns {Promise<string>} الكلمة، أو '' إذا لم يُسمع شيء
     */
    train (rawLabel, ms) {
        const name = keyOf(rawLabel);
        if (!name) return Promise.resolve('');
        if (this.commands.size >= 20 && !this.commands.has(name)) return Promise.resolve('');
        return this.record(ms || TRAIN_MS).then(frames => {
            const fingerprint = this.fingerprint(frames);
            if (!fingerprint) return '';
            let command = this.commands.get(name);
            if (!command) {
                command = {name, examples: []};
                this.commands.set(name, command);
            }
            if (command.examples.length >= 12) command.examples.shift();
            command.examples.push({features: fingerprint, time: Date.now()});
            return name;
        });
    }

    /**
     * الاستماع لكلمة واحدة الآن.
     * @param {number} [ms] مدة الاستماع
     * @returns {Promise<string>} الكلمة التي سُمعت أو ''
     */
    listen (ms) {
        return this.record(ms || LISTEN_MS).then(frames => {
            const fingerprint = this.fingerprint(frames);
            if (!fingerprint) return '';
            const result = this.match(fingerprint);
            if (!result.label) return '';
            this.heard = {label: result.label, score: result.score, time: performance.now(), consumed: false};
            return result.label;
        });
    }

    /**
     * @returns {string} آخر كلمة سُمعت (خلال آخر ثلاث ثوانٍ)
     */
    lastWord () {
        if (!this.heard) return '';
        if (performance.now() - this.heard.time > 3000) return '';
        return this.heard.label;
    }

    /**
     * @returns {number} نسبة التأكد من آخر كلمة، 0..100
     */
    lastConfidence () {
        if (!this.lastWord()) return 0;
        return Math.max(0, Math.min(100, Math.round((this.heard.score - 0.5) * 222)));
    }

    /**
     * القبعة تقرأ الكلمة مرة واحدة: بعدها تُستهلك حتى تُسمع من جديد.
     * @param {string} rawLabel الكلمة المطلوبة
     * @returns {boolean} هل سُمعت الآن؟
     */
    consume (rawLabel) {
        const name = keyOf(rawLabel);
        if (!name || !this.heard || this.heard.consumed) return false;
        if (performance.now() - this.heard.time > 2500) return false;
        if (keyOf(this.heard.label) !== name) return false;
        this.heard.consumed = true;
        return true;
    }

    /**
     * @param {string} rawLabel الكلمة
     * @returns {number} عدد الأمثلة المسجّلة لها
     */
    countExamples (rawLabel) {
        const command = this.commands.get(keyOf(rawLabel));
        if (!command) return 0;
        return command.examples.length;
    }

    /**
     * @returns {Array<string>} كل الكلمات المدرَّبة، بترتيب التدريب
     */
    words () {
        return Array.from(this.commands.keys());
    }

    /**
     * @returns {void}
     */
    clear () {
        this.commands.clear();
        this.heard = null;
    }
}
