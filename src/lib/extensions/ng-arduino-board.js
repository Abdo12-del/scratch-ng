/**
 * «الأردوينو» — اللوحة الحقيقية على الطاولة، لا صورة لها.
 *
 * The category talks to a real Uno over Web Serial (see ng-arduino-link.js).
 * The board sketch the editor hands the teacher is the other half of the
 * protocol; between them, a block moves a real pin, and a reporter answers with
 * the last value the board streamed.
 *
 * Nothing is simulated: there is no pretend LED and no pretend distance. If
 * nothing is plugged in, the blocks say so ("اللوحة غير موصولة") instead of
 * quietly drawing a picture, because a child who is told a fake board is a real
 * one learns the wrong lesson.
 *
 * What stays offline is the *sketch on screen*: «أظهر الشيفرة المكافئة» writes
 * the Arduino code the blocks stand for, so the step to the real IDE is a copy.
 */
import {ArduinoLink, digitalWrite, servoWrite, subscribeAnalog, subscribeDigital,
    subscribeDistance, toneWrite, printText} from './ng-arduino-link';

// The id the category registers under, and the one the tab strip watches for.
const ARDUINO_EXTENSION_ID = 'ngArduino';

// The sketch the teacher uploads once, from the Arduino IDE.
const FIRMWARE_URL = '/firmware/ng-arduino.ino';

// A lesson can print a lot; the monitor keeps the newest lines only.
const MAX_LOG = 200;
// The equivalent sketch is a teaching aid, not a compiler input: it stays short.
const MAX_CODE = 60;
const MAX_SERIAL = 120;

const DIGITAL_PINS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13'];
const ANALOG_PINS = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];

/** كل طرف يعرف أي جزء يقوده، ليظهر اسمه في اللوحة. */
const PIN_OWNERS = {
    '13': 'المصباح',
    '9': 'المؤازر',
    '8': 'الجرس',
    A0: 'المقاومة المتغيّرة',
    '7': 'حساس المسافة',
    '6': 'حساس المسافة'
};

const SERVO_PIN = '9';
const SONAR_TRIG = '7';
const SONAR_ECHO = '6';

const isAnalogPin = pin => /^A[0-5]$/.test(String(pin));

/**
 * @param {*} value anything the child typed
 * @returns {string} a single line of text, safe for the monitor
 */
const oneLine = value => String(value === undefined || value === null ? '' : value)
    .replace(/\r?\n+/g, ' ')
    .slice(0, MAX_SERIAL);

/**
 * Pad a number to two digits for the monitor's clock.
 * @param {number} value number
 * @returns {string} two digits
 */
const two = value => (value < 10 ? `0${value}` : String(value));

class ArduinoBoard {
    constructor (runtime) {
        this.runtime = runtime;
        this.link = new ArduinoLink(event => this._onLinkEvent(event));
        this.connecting = false;
        this.error = ''; // 'unsupported' | 'busy' | 'cancelled' | 'unplugged'
        this.pins = new Map(); // digital pin -> last value we know
        this.analog = new Map(); // analog pin -> last value streamed
        // كل ما تحت هذا السطر يبدأ فارغًا: لا زاوية افتراضية ولا مسافة صفر.
        // لا تُملأ هذه الحقول إلا بسطر وصل من السلك، أو بأمر خرج إلى اللوحة.
        this.servo = {pin: SERVO_PIN, angle: null};
        this.tone = null; // {pin, hertz, endsAt}
        this.distance = null; // centimetres, last streamed
        this.notice = ''; // جملة محلية للوحة العرض، وليست سطرًا في المراقب
        this.log = []; // {clock, text}
        this.code = {includes: [], setup: [], loop: []};
        // Every request to look at the board bumps this number: the tab strip
        // listens to it, so a block can bring the board into view.
        this.tabRequest = 0;
        this.view = 'board'; // 'board' | 'code'
        this.listeners = new Set();
        this._toneTimer = null;
        this._startedAt = Date.now();
    }

    /**
     * The window calls this; it gets every change until it unsubscribes.
     * @param {Function} listener called with a fresh snapshot
     * @returns {Function} unsubscribe
     */
    subscribe (listener) {
        this.listeners.add(listener);
        listener(this.snapshot());
        return () => this.listeners.delete(listener);
    }

    /**
     * A plain copy of the state, so the window re-renders on a new object.
     * @returns {object} snapshot
     */
    snapshot () {
        const pins = {};
        for (const [pin, value] of this.pins) pins[pin] = value;
        const analog = {};
        for (const [pin, value] of this.analog) analog[pin] = value;
        return {
            connected: this.link.connected,
            supported: ArduinoLink.supported,
            connecting: this.connecting,
            error: this.error,
            notice: this.notice,
            pins,
            analog,
            ledOn: Boolean(this.pins.get('13')),
            servoAngle: this.servo.angle,
            servoPin: this.servo.pin,
            tone: this.tone ? {pin: this.tone.pin, hertz: this.tone.hertz} : null,
            distance: this.distance,
            log: this.log.slice(-40),
            code: this._sketch(),
            usedPins: this._usedPins(),
            tabRequest: this.tabRequest,
            view: this.view,
            firmwareURL: FIRMWARE_URL
        };
    }

    /**
     * «اتصل/افصل» — the browser asks for a port on the click that runs this.
     * @param {string} action اتصل or افصل
     * @returns {Promise<boolean>} whether the board ended up connected
     */
    async power (action) {
        if (String(action).indexOf('افصل') !== -1 || String(action) === 'disconnect') {
            return this.disconnect();
        }
        return this.connect();
    }

    async connect () {
        if (this.link.connected) {
            this._requestBoard();
            return true;
        }
        this.connecting = true;
        this.error = '';
        this._changed();
        const result = await this.link.connect();
        this.connecting = false;
        if (!result.ok) {
            this.error = result.error || 'failed';
            this._changed();
            return false;
        }
        this.error = '';
        this.notice = '';
        this._requestBoard();
        return true;
    }

    async disconnect () {
        await this.link.disconnect();
        this.pins.clear();
        this.analog.clear();
        this.tone = null;
        this.servo = {pin: SERVO_PIN, angle: null};
        this.distance = null;
        this.notice = '';
        this._clearToneTimer();
        this._changed();
        return false;
    }

    /**
     * A write is only a write when there is a board to write to. With no cable
     * the pin keeps the value the board last reported (none), the panel shows
     * the reason, and only the equivalent sketch is written.
     * @param {string} pin pin name
     * @param {string} level مرتفع or منخفض
     * @returns {number|string} the level sent, or '' when nothing was sent
     */
    setPin (pin, level) {
        const value = String(level).indexOf('مرتفع') !== -1 ? 1 : 0;
        const name = String(pin);
        this._setup(`pinMode(${name}, OUTPUT);`);
        this._loop(`digitalWrite(${name}, ${value ? 'HIGH' : 'LOW'});`);
        if (!this.link.connected) {
            this._refuse(`الكتابة على الطرف ${name}`);
            return '';
        }
        this.notice = '';
        this._send(digitalWrite(name, value));
        // بعد الكتابة نطلب من اللوحة أن تبثّ الطرف، فيصل المستوى الحقيقي
        // من العتاد بدل أن نفترضه نحن.
        this._send(subscribeDigital(name));
        return value;
    }

    /**
     * Reporters answer in the same frame, so they read the last streamed value
     * and ask the sketch to start streaming that pin.
     * @param {string} pin pin name
     * @returns {number} 1 or 0
     */
    readDigital (pin) {
        const name = String(pin);
        this._loop(`int value${name} = digitalRead(${name});`);
        if (!this.link.connected) {
            this._refuse(`قراءة الطرف ${name}`);
            return '';
        }
        this.notice = '';
        this._send(subscribeDigital(name));
        return this.pins.has(name) ? this.pins.get(name) : '';
    }

    /**
     * @param {string} pin pin name
     * @returns {number} 0..1023
     */
    readAnalog (pin) {
        const name = String(pin);
        this._loop(`int value${name} = analogRead(${name});`);
        if (!this.link.connected) {
            this._refuse(`قراءة الطرف ${name}`);
            return '';
        }
        this.notice = '';
        this._send(subscribeAnalog(name));
        return this.analog.has(name) ? this.analog.get(name) : '';
    }

    /**
     * @param {string} pin pin name
     * @param {string} action أضِئ or أطفئ
     * @returns {boolean} whether the pin is high now
     */
    setLed (pin, action) {
        const on = String(action).indexOf('أطف') === -1;
        const name = String(pin);
        this._setup(`pinMode(${name}, OUTPUT); // مصباح`);
        this._loop(`digitalWrite(${name}, ${on ? 'HIGH' : 'LOW'});`);
        if (!this.link.connected) {
            this._refuse(`إضاءة المصباح على الطرف ${name}`);
            return false;
        }
        this.setPin(name, on ? 'مرتفعًا' : 'منخفضًا');
        return on;
    }

    /**
     * @param {string} pin pin name
     * @param {*} angle 0..180
     * @returns {number} the angle sent
     */
    setServo (pin, angle) {
        const name = String(pin || SERVO_PIN);
        const value = Math.max(0, Math.min(180, Math.round(Number(angle) || 0)));
        this._include('#include <Servo.h>');
        this._setup(`Servo servo${name};`);
        this._setup(`servo${name}.attach(${name});`);
        this._loop(`servo${name}.write(${value});`);
        if (!this.link.connected) {
            this._refuse(`تحريك المؤازر إلى ${value}°`);
            return '';
        }
        this.notice = '';
        this._send(servoWrite(name, value));
        // الزاوية المعروضة هي ما أرسلناه فعلًا، لا زاوية مخترعة.
        this.servo = {pin: name, angle: value};
        this._changed();
        return value;
    }

    /**
     * @param {*} hertz the note
     * @param {string} pin pin name
     * @param {*} seconds how long
     * @returns {number} the note that sounded
     */
    playTone (hertz, pin, seconds) {
        const name = String(pin);
        const note = Math.max(0, Math.round(Number(hertz) || 0));
        const length = Math.max(0, Number(seconds) || 0);
        this._setup(`pinMode(${name}, OUTPUT); // الجرس`);
        this._loop(`tone(${name}, ${note}, ${Math.round(length * 1000)});`);
        if (!this.link.connected) {
            this._refuse(`تشغيل النغمة على الطرف ${name}`);
            return '';
        }
        this.notice = '';
        this.tone = {pin: name, hertz: note, endsAt: Date.now() + (length * 1000)};
        this._send(toneWrite(name, note, length * 1000));
        this._clearToneTimer();
        if (length > 0) {
            this._toneTimer = setTimeout(() => {
                this.tone = null;
                this._changed();
            }, length * 1000);
            if (this._toneTimer && typeof this._toneTimer.unref === 'function') this._toneTimer.unref();
        }
        return note;
    }

    /**
     * @returns {number} the last distance the sonar streamed, in centimetres
     */
    measure () {
        this._loop(`long distance = pingSonar(${SONAR_TRIG}, ${SONAR_ECHO});`);
        if (!this.link.connected) {
            this._refuse('قراءة حساس المسافة');
            return '';
        }
        this.notice = '';
        this._send(subscribeDistance());
        return this.distance === null ? '' : this.distance;
    }

    /**
     * @returns {number} the knob's value, 0..1023
     */
    potValue () {
        return this.readAnalog('A0');
    }

    /**
     * «سجّل في المراقب» — the line goes to the board, which prints it back, so
     * the monitor shows exactly what the real serial port carried.
     * @param {*} text what to print
     * @returns {string} the printed text
     */
    serial (text) {
        const line = oneLine(text);
        this._loop(`Serial.println("${line.replace(/"/g, '\\"')}");`);
        if (!this.link.connected) {
            // لا سطر في المراقب: المراقب يعرض ما مشى في السلك فقط.
            this._refuse('الطباعة في المراقب');
            return '';
        }
        this.notice = '';
        // اللوحة تطبعه وترجعه، فيظهر في المراقب لأنه مرّ في السلك فعلًا.
        this._send(printText(line));
        return line;
    }

    clearLog () {
        this.log = [];
        this._changed();
    }

    /**
     * «قُرئ السبب» — أيقونة الاتصال تنادي هذا حين تُغلق بطاقتها، فلا تبقى جملة
     * فشلٍ قديمة معلَّقة في الشاشة إلى الأبد (كانت تبقى قبل ذلك حتى نجاحٍ جديد).
     */
    acknowledgeError () {
        if (!this.error) return;
        this.error = '';
        this._changed();
    }

    /**
     * «أظهر الشيفرة المكافئة» and anything else that wants the board on screen.
     * @param {string} [view] 'board' or 'code'
     */
    open (view) {
        if (view) this.view = view;
        this._requestBoard();
    }

    setView (view) {
        this.view = view;
        this._changed();
    }

    _send (line) {
        if (!this.link.connected) return;
        this.link.send(line);
    }

    _onLinkEvent (event) {
        switch (event.type) {
        case 'text':
            this._print(event.text);
            break;
        case 'digital':
            this.pins.set(event.pin, event.value);
            this._changed();
            break;
        case 'analog':
            this.analog.set(event.pin, event.value);
            this._changed();
            break;
        case 'distance':
            this.distance = event.value;
            this._changed();
            break;
        case 'disconnected':
            this.error = 'unplugged';
            this.pins.clear();
            this.analog.clear();
            this.distance = null;
            this.servo = {pin: SERVO_PIN, angle: null};
            this.tone = null;
            this._notice('انفصل السلك — كل قراءة توقّفت. أوصل اللوحة من جديد.');
            break;
        default:
            break;
        }
    }

    _requestBoard () {
        this.tabRequest += 1;
        this._changed();
    }

    /**
     * جملة محلية (سببُ امتناع أو انفصال سلك) تُعرض في شريط فوق المراقب،
     * ولا تُكتب في سجل المراقب لأنه مخصّص لما جاء من اللوحة.
     * @param {string} text what to tell the child
     */
    _notice (text) {
        this.notice = oneLine(text);
        this._changed();
    }

    /**
     * Say why a block did nothing, in the panel and not in the monitor.
     * @param {string} action what the child asked for
     */
    _refuse (action) {
        this._notice(`لا لوحة موصولة — ${action} لم يُرسل. اضغط أيقونة الأردوينو بجانب العلم الأخضر، واختر جهازك، ثم أعد التشغيل.`);
    }

    _print (text) {
        const line = oneLine(text);
        if (!line) {
            this._changed();
            return;
        }
        const seconds = Math.max(0, Math.floor((Date.now() - this._startedAt) / 1000));
        this.log.push({clock: `${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`, text: line});
        if (this.log.length > MAX_LOG) this.log.splice(0, this.log.length - MAX_LOG);
        this._changed();
    }

    _include (line) {
        if (this.code.includes.indexOf(line) === -1) this.code.includes.push(line);
    }

    _setup (line) {
        if (this._push(this.code.setup, line)) this._changed();
    }

    _loop (line) {
        if (this._push(this.code.loop, line)) this._changed();
    }

    _push (lines, line) {
        if (!line) return false;
        if (lines[lines.length - 1] === line) return false;
        lines.push(line);
        if (lines.length > MAX_CODE) lines.shift();
        return true;
    }

    /**
     * The parts a project can use, each with the pin it owns. They are wired on
     * the real board by hand; the editor only knows the convention.
     * @returns {Array<{pin: string, part: string}>} the parts and their pins
     */
    _usedPins () {
        return Object.keys(PIN_OWNERS).map(pin => ({pin, part: PIN_OWNERS[pin]}));
    }

    _sketch () {
        const {includes, setup, loop} = this.code;
        const pad = line => (line ? `  ${line}` : null);
        const lines = [];
        for (const line of includes) lines.push(line);
        if (includes.length) lines.push('');
        lines.push('void setup() {');
        for (const line of setup) lines.push(pad(line));
        lines.push('}');
        lines.push('');
        lines.push('void loop() {');
        for (const line of loop) lines.push(pad(line));
        lines.push('}');
        return lines.join('\n');
    }

    _clearToneTimer () {
        if (this._toneTimer) {
            clearTimeout(this._toneTimer);
            this._toneTimer = null;
        }
    }

    _changed () {
        for (const listener of Array.from(this.listeners)) {
            try {
                listener(this.snapshot());
            } catch (e) {
                // A window that unmounted mid-render must not stop the board.
            }
        }
    }
}

const boards = new WeakMap();
// A runtime that was never handed over still needs one stable board, not a new
// one on every block call.
const NO_RUNTIME = {};

/**
 * The one board that belongs to a VM.
 * @param {object} runtime the Scratch VM runtime
 * @returns {ArduinoBoard} the board
 */
const boardFor = runtime => {
    const key = runtime || NO_RUNTIME;
    let board = boards.get(key);
    if (!board) {
        board = new ArduinoBoard(key);
        boards.set(key, board);
    }
    return board;
};

export {
    ArduinoBoard,
    boardFor,
    ARDUINO_EXTENSION_ID,
    FIRMWARE_URL,
    DIGITAL_PINS,
    ANALOG_PINS,
    PIN_OWNERS,
    isAnalogPin
};
export default boardFor;
