/**
 * Ng Robot — «الروبوت»: اتخاذ القرار، التحكّم الذكي، والتخاطب مع الأجهزة.
 *
 * ثلاثة أشياء يتعلّمها الطفل هنا، وكلها تعمل في المتصفح بلا إنترنت وبلا أي
 * عتاد خاص:
 *
 * 1. **اتخاذ القرار**: أوضاع (حالات) للروبوت — «بحث»، «تقدّم»، «توقّف» — وقائمة
 *    مهام بأولويات، فينفّذ الروبوت الأهم أولًا. هذه هي طريقة عمل الروبوتات
 *    الحقيقية: سلوك واحد في كل لحظة، والأولوية تحسم.
 * 2. **التحكّم الذكي**: الحفاظ على مسافة من هدف، ومعرفة قرب الحائط، وتجنّب
 *    الحواف قبل السقوط — حركات لا تحتاج إلا إلى موضع الكائن.
 * 3. **التفاعل مع الأجهزة**: يد التحكّم (Gamepad) على الحاسوب، وميل الهاتف أو
 *    اللوحي (حساسات الحركة)، والاهتزاز. هذه أجهزة موجودة في كل صف، ولا تحتاج
 *    تركيبًا ولا تعريفات.
 */

// المنطقة الميتة في عصا اليد: دونها اهتزاز اليد لا يُحسب أمرًا.
const DEADZONE = 0.15;
// المسافة التي يعتبرها الروبوت «قريبًا من الحائط».
const EDGE_ZONE = 45;
// خطوة الحركة الافتراضية في «حافظ على مسافة» و«تجنّب الحواف».
const STEP = 6;

// أرقام أزرار يد التحكّم القياسية.
const BUTTONS = {'A': 0, 'B': 1, 'X': 2, 'Y': 3, 'L1': 4, 'R1': 5, 'بداية': 9};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export default class RobotControl {
    /**
     * @param {Runtime} runtime محرّك المشروع
     */
    constructor (runtime) {
        this.runtime = runtime;
        this.mode = '';
        this.entry = null; // {mode, time, consumed}
        this.tasks = []; // {name, priority, order}
        this.taskOrder = 0;
        this.tiltX = 0;
        this.tiltY = 0;
        this.tiltReady = false;
    }

    /**
     * تغيير وضع الروبوت. الوضع نفسه لا يُعاد إطلاقه.
     * @param {string} rawMode الوضع المطلوب
     * @returns {string} الوضع الحالي
     */
    setMode (rawMode) {
        const mode = String(rawMode === undefined || rawMode === null ? '' : rawMode).trim();
        if (!mode || mode === this.mode) return this.mode;
        this.mode = mode;
        this.entry = {mode, time: Date.now(), consumed: false};
        return this.mode;
    }

    /**
     * @returns {string} الوضع الحالي
     */
    currentMode () {
        return this.mode;
    }

    /**
     * القبعة تُطلق مرة واحدة عند دخول الوضع.
     * @param {string} rawMode الوضع
     * @returns {boolean} هل دخلناه الآن؟
     */
    whenMode (rawMode) {
        const mode = String(rawMode === undefined || rawMode === null ? '' : rawMode).trim();
        if (!this.entry || this.entry.consumed || this.entry.mode !== mode) return false;
        this.entry.consumed = true;
        return true;
    }

    /**
     * إضافة مهمة إلى قائمة الأولويات.
     * @param {object} args block arguments
     * @returns {void}
     */
    addTask (args) {
        const name = String(args.TASK === undefined || args.TASK === null ? '' : args.TASK).trim();
        if (!name) return;
        const priority = Number(args.PRIORITY);
        this.tasks.push({
            name,
            priority: Number.isFinite(priority) ? priority : 0,
            order: this.taskOrder++
        });
        // الأولوية الأعلى أولًا، وعند التساوي الأقدم أولًا.
        this.tasks.sort((a, b) => (b.priority - a.priority) || (a.order - b.order));
        if (this.tasks.length > 20) this.tasks.length = 20;
    }

    /**
     * @returns {string} المهمة الأهم دون تنفيذ، أو ''
     */
    topTask () {
        return this.tasks.length ? this.tasks[0].name : '';
    }

    /**
     * تنفيذ المهمة الأهم: تُرجع اسمها وتُزيلها من القائمة.
     * @returns {string} المهمة المنفّذة
     */
    popTask () {
        if (!this.tasks.length) return '';
        return this.tasks.shift().name;
    }

    /**
     * @returns {void}
     */
    clearTasks () {
        this.tasks = [];
        this.taskOrder = 0;
    }

    /**
     * المسافة من الكائن إلى أحد حوائط المسرح.
     * @param {string} side يمين / يسار / أعلى / أسفل
     * @param {object} util معلومات الكتلة (للوصول إلى الكائن)
     * @returns {number} المسافة بوحدات المسرح
     */
    wallDistance (side, util) {
        const target = util && util.target;
        if (!target) return 0;
        const halfWidth = (this.runtime.stageWidth || 480) / 2;
        const halfHeight = (this.runtime.stageHeight || 360) / 2;
        const {x, y} = target.getXY ? target.getXY() : target;
        const distances = {
            'يمين': halfWidth - x,
            'يسار': halfWidth + x,
            'أعلى': halfHeight - y,
            'أسفل': halfHeight + y
        };
        return Math.round(distances[side] === undefined ? distances['يمين'] : distances[side]);
    }

    /**
     * نقطة الهدف: مؤشر الفأرة أو إحداثيات كائن بالاسم.
     * @param {string} name اسم الهدف
     * @returns {?{x: number, y: number}} النقطة
     */
    _pointOf (name) {
        if (name === 'مؤشر الفأرة') {
            const mouse = this.runtime.ioDevices && this.runtime.ioDevices.mouse;
            if (!mouse) return null;
            return {x: mouse.getScratchX(), y: mouse.getScratchY()};
        }
        const target = this.runtime.getSpriteTargetByName && this.runtime.getSpriteTargetByName(name);
        if (!target) return null;
        const position = target.getXY ? target.getXY() : target;
        return {x: position.x, y: position.y};
    }

    /**
     * حركة تحافظ على مسافة ثابتة من الهدف: تقترب إن بعدت وتبتعد إن قربت.
     * @param {object} args block arguments
     * @param {object} util معلومات الكتلة
     * @returns {void}
     */
    keepDistance (args, util) {
        const target = util && util.target;
        if (!target) return;
        const point = this._pointOf(String(args.TARGET || '').trim());
        if (!point) return;
        const self = target.getXY ? target.getXY() : target;
        const dx = point.x - self.x;
        const dy = point.y - self.y;
        const distance = Math.hypot(dx, dy) || 0.0001;
        const wanted = Number(args.DISTANCE);
        if (!Number.isFinite(wanted)) return;
        const gap = distance - wanted;
        if (Math.abs(gap) < STEP / 2) return;
        const step = Math.sign(gap) * Math.min(STEP, Math.abs(gap));
        const ux = dx / distance;
        const uy = dy / distance;
        target.setXY(self.x + (ux * step), self.y + (uy * step));
        // الروبوت يواجه هدفه دائمًا، حتى وهو يتراجع.
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;
        if (target.setDirection) target.setDirection(90 - angle);
    }

    /**
     * الابتعاد عن الحائط القريب قبل الوصول إليه.
     * @param {object} util معلومات الكتلة
     * @returns {void}
     */
    avoidEdges (util) {
        const target = util && util.target;
        if (!target) return;
        const sides = ['يمين', 'يسار', 'أعلى', 'أسفل'];
        let closest = '';
        let distance = Infinity;
        for (const side of sides) {
            const value = this.wallDistance(side, util);
            if (value < distance) {
                distance = value;
                closest = side;
            }
        }
        if (!closest || distance > EDGE_ZONE) return;
        const away = {'يمين': -90, 'يسار': 90, 'أعلى': 180, 'أسفل': 0}[closest];
        // ميل عشوائي بسيط حتى لا يعلق الروبوت في نفس الزاوية.
        const direction = away + ((Math.random() * 40) - 20);
        if (target.setDirection) target.setDirection(direction);
        const self = target.getXY ? target.getXY() : target;
        const radians = direction * Math.PI / 180;
        target.setXY(self.x + (Math.sin(radians) * STEP * 2), self.y + (Math.cos(radians) * STEP * 2));
    }

    /**
     * أول يد تحكّم موصولة.
     * @returns {?object} اليد
     */
    _pad () {
        if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
        let pads;
        try {
            pads = navigator.getGamepads() || [];
        } catch (e) {
            return null;
        }
        for (const pad of pads) {
            if (pad && pad.connected !== false) return pad;
        }
        return null;
    }

    /**
     * @returns {boolean} هل توجد يد تحكّم؟
     */
    padConnected () {
        return Boolean(this._pad());
    }

    /**
     * مقدار عصا اليد من -100 إلى 100.
     * @param {string} axis س أو ص
     * @returns {number} المقدار
     */
    padStick (axis) {
        const pad = this._pad();
        if (!pad || !pad.axes) return 0;
        const raw = axis === 'ص' ? pad.axes[1] : pad.axes[0];
        const value = Number(raw);
        if (!Number.isFinite(value) || Math.abs(value) < DEADZONE) return 0;
        return Math.round(clamp(value, -1, 1) * 100);
    }

    /**
     * @param {string} name اسم الزر (A B X Y L1 R1 بداية)
     * @returns {boolean} هل الزر مضغوط؟
     */
    padButton (name) {
        const pad = this._pad();
        if (!pad || !pad.buttons) return false;
        const index = BUTTONS[name];
        const button = pad.buttons[index === undefined ? 0 : index];
        if (!button) return false;
        return Boolean(button.pressed) || Number(button.value) > 0.5;
    }

    /**
     * قراءة ميل الجهاز من حساسات الحركة (هاتف أو لوحي).
     * @returns {void}
     */
    _startTilt () {
        if (this.tiltReady || typeof window === 'undefined') return;
        this.tiltReady = true;
        this._onTilt = event => {
            // الأجهزة التي لا تملك الحساس ترسل null؛ نتجاهلها ولا نصفّر القراءة.
            // الميل يمينًا/يسارًا (gamma) وأمامًا/خلفًا (beta)، مقيسًا عن الوضع الأفقي.
            if (typeof event.gamma === 'number' && Number.isFinite(event.gamma)) {
                this.tiltX = clamp((event.gamma / 45) * 100, -100, 100);
            }
            if (typeof event.beta === 'number' && Number.isFinite(event.beta)) {
                this.tiltY = clamp(((event.beta - 45) / 45) * 100, -100, 100);
            }
        };
        window.addEventListener('deviceorientation', this._onTilt);
        const Orientation = window.DeviceOrientationEvent;
        if (Orientation && typeof Orientation.requestPermission === 'function') {
            // iOS يطلب إذنًا؛ إن رُفض يبقى الميل صفرًا ولا يتعطّل المشروع.
            Orientation.requestPermission().catch(() => {});
        }
    }

    /**
     * @param {string} axis س أو ص
     * @returns {number} الميل من -100 إلى 100
     */
    tilt (axis) {
        this._startTilt();
        return Math.round(axis === 'ص' ? this.tiltY : this.tiltX);
    }

    /**
     * اهتزاز الجهاز (الهواتف واللوحيات).
     * @param {object} args block arguments
     * @returns {number} المدة المطلوبة
     */
    vibrate (args) {
        const duration = clamp(Number(args.MILLISECONDS) || 0, 0, 5000);
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(duration);
        }
        return duration;
    }
}
