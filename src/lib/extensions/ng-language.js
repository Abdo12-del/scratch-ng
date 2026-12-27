/**
 * Ng Language — «اللغة»: تحليل النصوص العربية دون أي نموذج ولا إنترنت.
 *
 * الفكرة الصفية: الطفل يكتب جملة، والبرنامج يجيب عن أسئلة يفهمها طالب
 * الابتدائي — كم كلمة فيها؟ ما شعور كاتبها؟ هل هي سؤال أم أمر؟ ما أهم كلمة
 * فيها؟ كل ذلك بقواعد ومعجم صغيرين مكتوبين باليد، فيعمل بلا شبكة وبلا تنزيل
 * وبسرعة فورية على أي جهاز.
 *
 * لماذا لا نستخدم نموذجًا؟ لأن نموذج العربية الجاهز يزن مئات الميجابايت،
 * ويحتاج تنزيلًا مرة واحدة على الأقل. أما تحليل نص قصير فيصفه معجم من ~300
 * كلمة وقواعد نفي وبعض أدوات الاستفهام، وهو ما يكفي لدرس «المشاعر في النص»
 * و«نوع الجملة» و«أهم كلمة».
 */

// التشكيل والعلامات التي تُغيّر شكل الكلمة ولا معناها.
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

// أرقام عربية وهندية وفارسية → أرقام لاتينية، حتى يقرأها البرنامج.
const DIGITS = {'٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
    '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9'};

/**
 * شكل موحّد للمقارنة: بلا تشكيل، ألف واحدة، ياء واحدة، تاء مربوطة كالهاء،
 * بلا علامات ترقيم ولا مسافات مزدوجة.
 * @param {*} value أي نص كتبه الطفل
 * @returns {string} النص موحّدًا
 */
export const normalize = value => String(value === undefined || value === null ? '' : value)
    .normalize('NFKC')
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, digit => DIGITS[digit] || digit)
    .replace(MARKS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N} ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/**
 * إزالة التشكيل فقط مع الحفاظ على علامات الترقيم: للكتابة والطباعة.
 * @param {*} value أي نص
 * @returns {string} النص بلا تشكيل
 */
export const withoutTashkeel = value => String(value === undefined || value === null ? '' : value)
    .normalize('NFKC')
    .replace(MARKS, '')
    .replace(/[ \t]+/g, ' ')
    .trim();

/**
 * كلمات الجملة بعد التوحيد.
 * @param {*} value النص
 * @returns {Array<string>} الكلمات
 */
export const wordsOf = value => {
    const text = normalize(value);
    return text ? text.split(' ') : [];
};

// كلمات لا تحمل معنى وحدها: تُستبعد من «أهم كلمة» وحدها.
const STOPWORDS = new Set([
    'من', 'في', 'علي', 'الي', 'عن', 'ان', 'انه', 'انها', 'و', 'او', 'ثم', 'بل', 'لكن', 'حتي', 'اذا',
    'هو', 'هي', 'هم', 'هما', 'انت', 'انتم', 'انا', 'نحن', 'هذا', 'هذه', 'ذلك', 'تلك', 'هولاء',
    'الذي', 'التي', 'الذين', 'كان', 'كانت', 'يكون', 'قد', 'لقد', 'كل', 'بعض', 'غير', 'بين', 'عند',
    'مع', 'يا', 'اي', 'ايضا', 'جدا', 'فقط', 'هنا', 'هناك', 'الان', 'اليوم', 'دائما', 'ابدا',
    'ما', 'ماذا', 'لماذا', 'كيف', 'متي', 'اين', 'هل', 'كم', 'اي', 'مثل', 'بعد', 'قبل', 'حول',
    'the', 'and', 'is', 'a', 'to', 'of', 'it', 'in', 'i', 'you', 'we', 'my'
]);

// معجم المشاعر الإيجابية. التشكيل يزول عند التحميل، فالمفاتيح كما تُكتب بلا تشكيل.
const POSITIVE_WORDS = [
    'سعيد', 'سعيده', 'سعاده', 'فرح', 'فرحان', 'فرحانه', 'مبسوط', 'مبسوطه', 'مسرور', 'مرتاح', 'مرتاحه',
    'ممتاز', 'ممتازه', 'رائع', 'رائعه', 'جميل', 'جميله', 'حلو', 'حلوه', 'مبدع', 'مبدعه', 'ذهبي', 'مذهل',
    'جيد', 'جيده', 'طيب', 'طيبا', 'لطيف', 'لطيفه', 'رقيق', 'كريم', 'شجاع', 'قوي', 'قويه', 'ناجح',
    'نجاح', 'نجحت', 'نجحنا', 'فزت', 'فوز', 'فائز', 'بطل', 'احب', 'حب', 'محبوب', 'يعجبني', 'اعجبني',
    'اعجاب', 'شكرا', 'شكر', 'ممنون', 'افضل', 'احسن', 'سهل', 'سهله', 'هادي', 'هادئ', 'مريح', 'امان',
    'امن', 'سلام', 'سلامه', 'صديق', 'اصدقاء', 'صداقه', 'تعاون', 'مساعدة', 'ساعدني', 'كرم', 'عطاء',
    'امل', 'تفاؤل', 'ضحك', 'اضحك', 'نضحك', 'مرح', 'بخير', 'تمام', 'مليح', 'مليحه', 'باهي', 'شباب',
    'زين', 'زينه', 'روعه', 'تحفه', 'عظيم', 'عظيمه', 'مفيد', 'مفيده', 'نظيف', 'نظيفه', 'صحيح',
    'صحيحه', 'دقيق', 'سريع', 'قادر', 'استطيع', 'نستطيع', 'بدايه', 'انجاز', 'هديه', 'عيد',
    'نظاره', 'ورده', 'شمس', 'ربيع', 'حلوه', 'ممتعه', 'مثير', 'مسلي', 'مسليه', 'سعدت', 'اسعدني',
    'ارتحت', 'حبيت', 'يعجبنا', 'نحب', 'احيانا', 'راضي', 'راضيه', 'قناعه', 'ثقه', 'فخر', 'افتخر',
    'good', 'great', 'nice', 'happy', 'love', 'like', 'best', 'well', 'fun'
];

// معجم المشاعر السلبية، وفيه كلمات من الدارجة (الجزائرية والخليجية والمصرية).
const NEGATIVE_WORDS = [
    'حزين', 'حزينه', 'حزن', 'زعلان', 'زعلانه', 'زعل', 'تعبان', 'تعبانه', 'تعب', 'متعب', 'مريض',
    'مريضه', 'مرض', 'سيئ', 'سيئه', 'قبيح', 'قبيحه', 'خايب', 'خايبه', 'كره', 'اكره', 'نكره', 'بكاء',
    'ابكي', 'تبكي', 'دموع', 'خوف', 'خائف', 'خائفه', 'خايف', 'خايفه', 'رعب', 'قلق', 'قلقان', 'غاضب',
    'غاضبه', 'غضب', 'عصبي', 'عصبيه', 'زعاف', 'زعفان', 'متغشش', 'متغششه', 'غش', 'مشكله',
    'مشاكل', 'خطا', 'غلط', 'فشل', 'فشلت', 'خسرت', 'خساره', 'صعب', 'صعبه', 'الم', 'مؤلم',
    'مولم', 'وحيد', 'وحيده', 'وحده', 'ممل', 'ممله', 'ملل', 'قذر', 'وسخ', 'غبي', 'غبيه', 'خربان',
    'مكسور', 'حريق', 'خطر', 'خطير', 'مؤذي', 'ظلم', 'ظالم', 'كذاب', 'كذب', 'خيانة', 'خيانه', 'عنف',
    'ضرب', 'ضربني', 'صراخ', 'يصرخ', 'زحمه', 'تعبنا', 'ضايق', 'ضايقه', 'مضايق', 'كئيب', 'كئيبه',
    'يائس', 'ياس', 'احباط', 'محبط', 'محروم', 'فقر', 'جوع', 'عطش', 'برد', 'حر', 'تلوث', 'مرعب',
    'رهيب', 'مخيف', 'مخيفه', 'مزعج', 'مزعجه', 'ضايقني', 'نرفزني', 'قرف', 'مقرف', 'بشع', 'بشعه',
    'نكد', 'منرفز', 'bad', 'sad', 'angry', 'hate', 'worst', 'sick', 'pain', 'fear', 'ugly'
];

// كلمات النفي: تقلب معنى الكلمة التي بعدها («ما أنا سعيد» ≠ «أنا سعيد»).
const NEGATIONS = new Set([
    'لا', 'ما', 'مش', 'مو', 'مافي', 'مافيش', 'مست', 'ليس', 'ليست', 'لم', 'لن', 'غير', 'بدون',
    'ماكانش', 'ماكان', 'ماشي', 'لايوجد', 'not', 'no', 'never', 'dont'
]);

// أسماء المشاعر التي نعرضها للطفل، ولكل منها كلماتها.
const EMOTIONS = [
    {name: 'فرح', words: ['سعيد', 'سعيده', 'فرح', 'فرحان', 'فرحانه', 'مبسوط', 'مبسوطه', 'مسرور', 'مرتاح',
        'سعاده', 'ضحك', 'نضحك', 'مرح', 'احب', 'حبيت', 'فزت', 'فوز', 'نجحت', 'رائع', 'ممتاز', 'شكرا', 'happy', 'love']},
    {name: 'حزن', words: ['حزين', 'حزينه', 'حزن', 'زعلان', 'زعلانه', 'زعل', 'ابكي', 'تبكي', 'بكاء', 'دموع',
        'وحيد', 'وحيده', 'كئيب', 'ياس', 'احباط', 'فقدت', 'رحل', 'مات', 'sad', 'cry']},
    {name: 'غضب', words: ['غاضب', 'غاضبه', 'غضب', 'عصبي', 'زعاف', 'زعفان', 'متغشش', 'صراخ', 'يصرخ', 'ضرب',
        'ظلم', 'كره', 'اكره', 'نكد', 'مزعج', 'نرفزني', 'angry', 'hate']},
    {name: 'خوف', words: ['خوف', 'خائف', 'خايف', 'خايفه', 'رعب', 'مرعب', 'مخيف', 'قلق', 'قلقان',
        'خطر', 'حريق', 'فزع', 'فزعت', 'مذعور', 'fear', 'scared']}
];

// أفعال الأمر التي تبدأ بها تعليمات الصف عادة.
const COMMANDS = new Set([
    'افتح', 'اغلق', 'اذهب', 'تعال', 'قف', 'اجلس', 'اكتب', 'ارسم', 'اقرا', 'اسمع', 'انطق', 'قل', 'ارقص',
    'تحرك', 'انزل', 'اصعد', 'شغل', 'اوقف', 'اضغط', 'ارفع', 'ضع', 'خذ', 'اعطني', 'ساعدني', 'التقط',
    'صفق', 'ابتسم', 'كمل', 'اكمل', 'اجب', 'فكر', 'احسب', 'عد', 'نظف', 'رتب', 'اطبع', 'ابحث', 'جرب',
    'open', 'close', 'go', 'stop', 'run', 'jump', 'say', 'draw'
]);

// أدوات الاستفهام التي تبدأ بها الأسئلة.
const QUESTION_WORDS = new Set([
    'هل', 'ماذا', 'لماذا', 'كيف', 'متي', 'اين', 'من', 'كم', 'اي', 'ايش', 'وش', 'ليش', 'علاش', 'وين',
    'شكون', 'قداش', 'what', 'why', 'how', 'where', 'when', 'who', 'which'
]);

const POSITIVE = new Set(POSITIVE_WORDS.map(word => normalize(word)));
const NEGATIVE = new Set(NEGATIVE_WORDS.map(word => normalize(word)));

// معجم الصف: كلمات يضيفها الطفل بنفسه (لهجته، أسماء صفه، كلمات الدرس).
// لا يُحفظ على القرص، ويُمسح بـ«امسح كلماتي»، مثل بقية بيانات الفئة.
const CUSTOM = {positive: new Set(), negative: new Set()};
const has = (bag, word) => bag.has(word) || bag.has(rootOf(word));

/**
 * تجريد الكلمة من الزوائد: «الكتاب» → «كتاب»، «يكتبون» → «يكتب».
 * قاعدة بسيطة تُستخدم في الصف لدرس الزوائد، لا في محلّل صرفي كامل.
 * @param {*} value الكلمة
 * @returns {string} أصل الكلمة
 */
export const rootOf = value => {
    let word = normalize(value).split(' ')[0] || '';
    if (word.length < 4) return word;
    // «ال» ثم حروف الجر والعطف الملتصقة.
    word = word.replace(/^وال/, '').replace(/^بال/, '').replace(/^كال/, '').replace(/^لل/, '');
    if (word.length >= 4) word = word.replace(/^ال/, '');
    // لوائح اللاحقات من الأطول إلى الأقصر.
    for (const suffix of ['هما', 'هم', 'هن', 'كم', 'كن', 'نا', 'ها', 'ون', 'ين', 'ات', 'ان', 'ه', 'ي', 'ك', 'ا']) {
        if (word.endsWith(suffix) && word.length - suffix.length >= 3) {
            word = word.slice(0, -suffix.length);
            break;
        }
    }
    return word;
};

/**
 * مشاعر النص: أي كلمة إيجابية أو سلبية، مع احترام النفي.
 * @param {*} value النص
 * @returns {{positive: number, negative: number, words: Array<string>}} الحصيلة
 */
const scoreSentiment = value => {
    const list = wordsOf(value);
    let positive = 0;
    let negative = 0;
    let negated = 0;
    const hits = [];
    for (const word of list) {
        if (NEGATIONS.has(word)) {
            negated = 2;
            continue;
        }
        const isPositive = has(POSITIVE, word) || has(CUSTOM.positive, word);
        const isNegative = has(NEGATIVE, word) || has(CUSTOM.negative, word);
        if (!isPositive && !isNegative) {
            if (negated > 0) negated--;
            continue;
        }
        const flip = negated > 0 ? -1 : 1;
        negated = 0;
        if (isPositive) {
            if (flip > 0) positive++;
            else negative++;
            hits.push(word);
        } else {
            if (flip > 0) negative++;
            else positive++;
            hits.push(word);
        }
    }
    return {positive, negative, words: hits};
};

/**
 * الكلمات التي استند إليها الحكم، بترتيب ظهورها، مع إشارتها.
 * هذه هي «نافذة» الطفل على آلية الكتلة.
 * @param {*} value النص
 * @returns {Array<{word: string, positive: boolean}>} الكلمات المؤثرة
 */
export const matchedWords = value => {
    const list = wordsOf(value);
    const found = [];
    let negated = 0;
    for (const word of list) {
        if (NEGATIONS.has(word)) {
            negated = 2;
            continue;
        }
        const isPositive = has(POSITIVE, word) || has(CUSTOM.positive, word);
        const isNegative = has(NEGATIVE, word) || has(CUSTOM.negative, word);
        if (!isPositive && !isNegative) {
            if (negated > 0) negated--;
            continue;
        }
        const flip = negated > 0 ? -1 : 1;
        negated = 0;
        found.push({word, positive: isPositive ? flip > 0 : flip < 0});
    }
    return found;
};

/**
 * إضافة كلمة إلى معجم الصف.
 * @param {*} rawWord الكلمة
 * @param {string} mood إيجابي أو سلبي
 * @returns {string} الكلمة كما أضيفت، أو '' إن كانت فارغة
 */
export const addWord = (rawWord, mood) => {
    const word = normalize(rawWord).split(' ')[0] || '';
    if (word.length < 2 || STOPWORDS.has(word)) return '';
    if (String(mood).trim() === 'سلبي') {
        CUSTOM.negative.add(word);
        CUSTOM.positive.delete(word);
    } else {
        CUSTOM.positive.add(word);
        CUSTOM.negative.delete(word);
    }
    return word;
};

/**
 * @returns {number} عدد الكلمات التي أضافها الطفل
 */
export const customWordCount = () => CUSTOM.positive.size + CUSTOM.negative.size;

/**
 * @returns {void}
 */
export const clearCustomWords = () => {
    CUSTOM.positive.clear();
    CUSTOM.negative.clear();
};

/**
 * المشاعر الأربعة الكبيرة التي يفهمها الطفل.
 * @param {*} value النص
 * @returns {string} فرح / حزن / غضب / خوف / محايد
 */
export const emotionOf = value => {
    const list = wordsOf(value);
    const scores = new Map(EMOTIONS.map(emotion => [emotion.name, 0]));
    let negated = 0;
    for (const word of list) {
        if (NEGATIONS.has(word)) {
            negated = 2;
            continue;
        }
        let matched = '';
        for (const emotion of EMOTIONS) {
            const bag = new Set(emotion.words.map(item => normalize(item)));
            if (bag.has(word) || bag.has(rootOf(word))) {
                matched = emotion.name;
                break;
            }
        }
        if (!matched) {
            if (negated > 0) negated--;
            continue;
        }
        // «مش فرحان» = حزن، و«ما خفت» = فرح؛ الغضب والخوف يبقيان كما هما.
        let name = matched;
        if (negated > 0) {
            if (matched === 'فرح') name = 'حزن';
            else if (matched === 'حزن') name = 'فرح';
        }
        negated = 0;
        scores.set(name, scores.get(name) + 1);
    }
    let best = 'محايد';
    let bestScore = 0;
    for (const [name, score] of scores) {
        if (score > bestScore) {
            best = name;
            bestScore = score;
        }
    }
    return best;
};

/**
 * هل النص من هذا النوع؟
 * @param {*} value النص
 * @param {string} mood إيجابي / سلبي / محايد
 * @returns {boolean} النتيجة
 */
export const isMood = (value, mood) => {
    const {positive, negative} = scoreSentiment(value);
    const label = positive > negative ? 'إيجابي' : (negative > positive ? 'سلبي' : 'محايد');
    return label === String(mood === undefined ? '' : mood).trim();
};

/**
 * نسبة الإيجابية 0..100، والحياد = 50.
 * @param {*} value النص
 * @returns {number} النسبة
 */
export const positivity = value => {
    const {positive, negative} = scoreSentiment(value);
    if (!positive && !negative) return 50;
    return Math.round(50 + (50 * (positive - negative) / (positive + negative)));
};

/**
 * @param {*} value النص
 * @returns {number} عدد الكلمات
 */
export const wordCount = value => wordsOf(value).length;

/**
 * عدد الحروف: بلا مسافات ولا ترقيم ولا تشكيل.
 * @param {*} value النص
 * @returns {number} العدد
 */
export const letterCount = value => (normalize(value).replace(/ /g, '').replace(/[0-9]/g, '').length);

/**
 * الكلمة رقم n (يبدأ العدّ من 1) مع تشكيلها كما كتبها الطفل.
 * @param {*} value النص
 * @param {*} index رقم الكلمة
 * @returns {string} الكلمة أو ''
 */
export const wordAt = (value, index) => {
    const raw = withoutTashkeel(value).split(/\s+/).filter(Boolean);
    const position = Math.round(Number(index));
    if (!Number.isFinite(position) || position < 1 || position > raw.length) return '';
    return raw[position - 1].replace(/[^\p{L}\p{N}]/gu, '');
};

/**
 * أهم كلمة: الأكثر تكرارًا بعد استبعاد أدوات الربط والضمائر.
 * @param {*} value النص
 * @returns {string} الكلمة
 */
export const topWord = value => {
    const counts = new Map();
    const first = new Map();
    const shown = new Map();
    wordsOf(value).forEach((word, index) => {
        if (word.length < 2 || /^[0-9]+$/.test(word) || STOPWORDS.has(word)) return;
        // «والقطة» و«القطة» كلمة واحدة، و«ثم» ليست كلمة مفتاحية.
        const key = word.replace(/^[وف]/, '').length >= 3 ? word.replace(/^[وف]/, '') : word;
        if (STOPWORDS.has(key)) return;
        counts.set(key, (counts.get(key) || 0) + 1);
        if (!first.has(key)) {
            first.set(key, index);
            shown.set(key, word);
        }
    });
    let best = '';
    let bestCount = 0;
    for (const [key, count] of counts) {
        if (count > bestCount ||
            (count === bestCount && key.length > best.length) ||
            (count === bestCount && key.length === best.length && first.get(key) < first.get(best))) {
            best = key;
            bestCount = count;
        }
    }
    return best ? shown.get(best) : '';
};

/**
 * نوع الجملة من علامات الترقيم وأول كلمة.
 * @param {*} value النص
 * @returns {string} سؤال / أمر / خبر
 */
export const sentenceType = (value) => {
    const raw = withoutTashkeel(value);
    if (!raw) return 'خبر';
    const list = wordsOf(raw);
    if (/[?؟]\s*$/.test(raw) || (list.length && QUESTION_WORDS.has(list[0]))) return 'سؤال';
    if (list.length && COMMANDS.has(list[0])) return 'أمر';
    if (/!\s*$/.test(raw) && list.length && COMMANDS.has(list[0])) return 'أمر';
    return 'خبر';
};

/**
 * هل يحتوي النص على هذه الكلمة؟ يقبل «كتاب» داخل «الكتاب».
 * @param {*} value النص
 * @param {*} word الكلمة
 * @returns {boolean} النتيجة
 */
export const contains = (value, word) => {
    const target = normalize(word);
    if (!target) return false;
    const root = rootOf(target);
    return wordsOf(value).some(token => token === target || rootOf(token) === root || token.startsWith(target));
};

/**
 * أول رقم في النص، بالأرقام العربية أو اللاتينية.
 * @param {*} value النص
 * @returns {string} الرقم أو ''
 */
export const numberIn = value => {
    const match = normalize(value).match(/[0-9]+([.,][0-9]+)?/);
    return match ? match[0].replace(',', '.') : '';
};

export default {
    normalize,
    matchedWords,
    addWord,
    customWordCount,
    clearCustomWords,
    withoutTashkeel,
    wordsOf,
    rootOf,
    emotionOf,
    isMood,
    positivity,
    wordCount,
    letterCount,
    wordAt,
    topWord,
    sentenceType,
    contains,
    numberIn
};
