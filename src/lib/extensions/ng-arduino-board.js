/**
 * «الأردوينو» — a virtual Uno that lives in the browser.
 *
 * There is no compiler, no upload and no network here: the blocks drive the
 * board's state directly (what the plan called level A), and the board window
 * draws that state with the real `@wokwi/elements` parts. The child therefore
 * sees a pin light up, a servo turn and a buzzer tick the moment a block runs,
 * on a school machine that never installed a toolchain.
 *
 * One board belongs to one VM, and the window and the blocks share it through
 * this module: the window subscribes, the blocks write, and both read the same
 * numbers. Nothing is stored in the project beyond the blocks themselves.
 *
 * Pins are never wired by hand. A part owns a pin (the LED has 13, the servo 9,
 * the buzzer 8, the potentiometer A0, the distance sensor 7 and 6) and the block
 * that moves the part also moves the pin, which is why a beginner cannot end up
 * with a lit LED on a pin the code never wrote.
 */

// A lesson can print a lot; the monitor keeps the newest lines only.
const MAX_LOG = 160;
// The equivalent sketch is a teaching aid, not a compiler input: it stays short.
const MAX_CODE = 60;
const MAX_SERIAL = 120;

// The id the category registers under, and the one the tab strip watches for.
const ARDUINO_EXTENSION_ID = 'ngArduino';

const DIGITAL_PINS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13'];
const ANALOG_PINS = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];

/** كل طرف يعرف أي جزء يقوده، ليظهر اسمه في نافذة اللوحة. */
const PIN_OWNERS = {
    '13': 'المصباح',
    '9': 'المؤازر',
    '8': 'الجرس',
    A0: 'المقاومة المتغيّرة',
    '7': 'حساس المسافة',
    '6': 'حساس المسافة'
};

const isAnalogPin = pin => /^A[0-5]$/.test(String(pin));

/**
 * @param {*} value anything the child typed
 * @returns {string} a single line of text, safe for the monitor
 */
const oneLine = value => String(value === undefined || value === null ? '' : value)
    .replace(/\r/g, '')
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
        this.running = false;
        this.startedAt = 0;
        this.pins = new Map(); // digital pin -> 0 | 1
        this.leds = new Map(); // pin -> is the part lit
        this.servo = {pin: '9', angle: 90};
        this.tone = null; // {pin, hertz, endsAt}
        this.pot = 512; // 0..1023, the knob the child can turn
        this.distance = 40; // centimetres in front of the sonar
        this.log = []; // {clock, text}
        this.code = {includes: [], setup: [], loop: []};
        // Every request to look at the board bumps this number: the tab strip
        // listens to it, so a block can bring the board into view without the
        // blocks having to know that a tab strip exists.
        this.tabRequest = 0;
        this.view = 'board'; // 'board' | 'code'
        this.listeners = new Set();
        this._toneTimer = null;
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
        return {
            running: this.running,
            clock: this.running ? this._clock() : '00:00',
            pins,
            ledOn: Boolean(this.leds.get('13')),
            servoAngle: this.servo.angle,
            servoPin: this.servo.pin,
            tone: this.tone ? {pin: this.tone.pin, hertz: this.tone.hertz} : null,
            pot: this.pot,
            distance: this.distance,
            log: this.log.slice(-40),
            code: this._sketch(),
            usedPins: this._usedPins(),
            tabRequest: this.tabRequest,
            view: this.view
        };
    }

    /**
     * «شغّل/أوقف اللوحة» — starting opens the window the first time, because
     * a board nobody can see teaches nothing.
     * @param {string} action شغّل or أوقف
     * @returns {boolean} whether the board is running now
     */
    power (action) {
        if (String(action).indexOf('أوقف') !== -1 || String(action) === 'stop') {
            return this.stop();
        }
        return this.start();
    }

    start () {
        if (this.running) {
            this._requestBoard();
            return true;
        }
        this.running = true;
        this.startedAt = Date.now();
        this.pins.clear();
        this.leds.clear();
        this.tone = null;
        this._clearToneTimer();
        this.log = [];
        this.code = {includes: [], setup: [], loop: []};
        this._setup('Serial.begin(9600); // المراقب التسلسلي');
        this._say('اللوحة تعمل');
        this._requestBoard();
        return true;
    }

    stop () {
        this.running = false;
        this.pins.clear();
        this.leds.clear();
        this.tone = null;
        this._clearToneTimer();
        this._say('أوقفنا اللوحة');
        return false;
    }

    /**
     * @param {string} pin pin name
     * @param {string} level مرتفع or منخفض
     * @returns {number} the level written (1 or 0)
     */
    setPin (pin, level) {
        const value = String(level).indexOf('مرتفع') !== -1 ? 1 : 0;
        this._ensureRunning();
        this.pins.set(String(pin), value);
        if (String(pin) === '13') this.leds.set('13', value === 1);
        this._loop(`digitalWrite(${this._pinCode(pin)}, ${value ? 'HIGH' : 'LOW'});`);
        this._say(`الطرف ${pin}: ${value ? 'مرتفع' : 'منخفض'}`);
        return value;
    }

    /**
     * @param {string} pin pin name
     * @returns {number} 1 or 0
     */
    readDigital (pin) {
        const value = this.pins.get(String(pin)) ? 1 : 0;
        this._loop(`int ${this._variable(pin)} = digitalRead(${this._pinCode(pin)});`);
        return value;
    }

    /**
     * A0 follows the potentiometer the child turns in the window; the other
     * analog pins answer with what «اجعل الطرف» last wrote, so a project can
     * still fake a sensor.
     * @param {string} pin pin name
     * @returns {number} 0..1023
     */
    readAnalog (pin) {
        const name = String(pin);
        let value;
        if (name === 'A0') {
            value = this.pot;
        } else if (isAnalogPin(name)) {
            value = this.pins.get(name) ? 1023 : 0;
        } else {
            value = this.pins.get(name) ? 1023 : 0;
        }
        this._loop(`int ${this._variable(name)} = analogRead(${this._pinCode(name)});`);
        return value;
    }

    /**
     * @param {string} pin pin name
     * @param {string} action أضِئ or أطفئ
     * @returns {boolean} whether the part is lit
     */
    setLed (pin, action) {
        const on = String(action).indexOf('أطف') === -1;
        const name = String(pin);
        this._ensureRunning();
        this.leds.set(name, on);
        this.pins.set(name, on ? 1 : 0);
        this._setup(`pinMode(${this._pinCode(name)}, OUTPUT); // مصباح`);
        this._loop(`digitalWrite(${this._pinCode(name)}, ${on ? 'HIGH' : 'LOW'});`);
        this._say(on ? `أضأنا المصباح على الطرف ${name}` : `أطفأنا المصباح على الطرف ${name}`);
        return on;
    }

    /**
     * @param {string} pin pin name
     * @param {*} angle 0..180
     * @returns {number} the angle the horn took
     */
    setServo (pin, angle) {
        const name = String(pin);
        const value = Math.max(0, Math.min(180, Math.round(Number(angle) || 0)));
        this._ensureRunning();
        this.servo = {pin: name, angle: value};
        this._include('#include <Servo.h>');
        this._setup(`Servo servo${this._pinCode(name)}; // المؤازر`);
        this._setup(`servo${this._pinCode(name)}.attach(${this._pinCode(name)});`);
        this._loop(`servo${this._pinCode(name)}.write(${value});`);
        this._say(`المؤازر على ${name} تحرّك إلى ${value}°`);
        return value;
    }

    /**
     * The buzzer sounds for the given time, then goes quiet on its own.
     * @param {*} hertz the note
     * @param {string} pin pin name
     * @param {*} seconds how long
     * @returns {number} the note that sounded
     */
    playTone (hertz, pin, seconds) {
        const name = String(pin);
        const note = Math.max(0, Math.round(Number(hertz) || 0));
        const length = Math.max(0, Number(seconds) || 0);
        this._ensureRunning();
        this.tone = {pin: name, hertz: note, endsAt: Date.now() + (length * 1000)};
        this._setup(`pinMode(${this._pinCode(name)}, OUTPUT); // الجرس`);
        this._loop(`tone(${this._pinCode(name)}, ${note}, ${Math.round(length * 1000)});`);
        this._say(`نغمة ${note} هرتز على ${name}`);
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
     * @returns {number} centimetres in front of the sonar
     */
    measure () {
        this._loop('long distance = pingSonar(7, 6); // المسافة بالسنتيمتر');
        return this.distance;
    }

    /**
     * @returns {number} the knob's value, 0..1023
     */
    potValue () {
        this._loop('int knob = analogRead(A0); // المقاومة المتغيّرة');
        return this.pot;
    }

    /**
     * «سجّل في المراقب» — the line also lands in the equivalent sketch.
     * @param {*} text what to print
     * @returns {string} the printed text
     */
    serial (text) {
        const line = oneLine(text);
        this._ensureRunning();
        this._loop(`Serial.println("${line.replace(/"/g, '\\"')}");`);
        this._print(line);
        return line;
    }

    clearLog () {
        this.log = [];
        this._changed();
    }

    /**
     * The knob in the window is the only part a child can turn by hand.
     * @param {*} value 0..1023
     * @returns {number} the value kept
     */
    setPot (value) {
        this.pot = Math.max(0, Math.min(1023, Math.round(Number(value) || 0)));
        this._changed();
        return this.pot;
    }

    /**
     * @param {*} value centimetres, 2..400
     * @returns {number} the value kept
     */
    setDistance (value) {
        this.distance = Math.max(2, Math.min(400, Math.round(Number(value) || 0)));
        this._changed();
        return this.distance;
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

    _requestBoard () {
        this.tabRequest += 1;
        this._changed();
    }

    _ensureRunning () {
        if (!this.running) {
            this.running = true;
            this.startedAt = Date.now();
            this._setup('Serial.begin(9600); // المراقب التسلسلي');
            this._print('اللوحة تعمل');
        }
    }

    _clock () {
        const seconds = Math.max(0, Math.floor((Date.now() - this.startedAt) / 1000));
        return `${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`;
    }

    _say (text) {
        this._print(text);
    }

    _print (text) {
        const line = oneLine(text);
        if (!line) {
            this._changed();
            return;
        }
        this.log.push({clock: this._clock(), text: line});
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

    _variable (pin) {
        return `value${String(pin)}`;
    }

    _pinCode (pin) {
        // A0 stays A0 in the sketch: Arduino's own names, not ours.
        return String(pin);
    }

    /**
     * The parts in the window, each with the pin it owns. They are all plugged
     * in from the start, which is why a child never drags a wire.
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

export {ArduinoBoard, boardFor, ARDUINO_EXTENSION_ID, DIGITAL_PINS, ANALOG_PINS, PIN_OWNERS};
export default boardFor;
