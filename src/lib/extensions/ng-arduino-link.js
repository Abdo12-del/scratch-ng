/**
 * السلك — اتصال حقيقي بلوحة أردوينو موصولة بالكابل عبر Web Serial.
 *
 * There is no simulator here any more: the blocks talk to the Uno on the desk.
 * The board runs a small sketch the editor hands the teacher once
 * (`static/firmware/ng-arduino.ino`), after which every command is one short
 * line of text at 9600 baud. A line protocol rather than Firmata on purpose: the
 * sketch is forty lines a 12-year-old can read, it carries the sonar and the
 * tone that Firmata does not, and it keeps the editor free of a third-party
 * firmware contract.
 *
 * The protocol, both ways, is one line of ASCII:
 *
 *   host → board            board → host
 *   W <pin> <0|1>           L <text>          a line the sketch printed
 *   S <pin> <angle>         G <pin> <0|1>     a digital pin we subscribed to
 *   T <pin> <hz> <ms>       V <pin> <0..1023> an analog pin we subscribed to
 *   V <pin>                 D <cm>            the sonar we subscribed to
 *   G <pin>
 *   D
 *   M <text>
 *
 * Nothing is read synchronously: a reporter block must answer in the same frame,
 * so the sketch streams the pins a project asked about and the blocks read the
 * last value that arrived. That is the same trick Firmata and mBlock use.
 */

const BAUD_RATE = 9600;
// A board that is unplugged mid-lesson must not leave a reporter hanging.
const CONNECT_TIMEOUT = 15000;

const cleanPin = pin => String(pin).trim().toUpperCase();

/**
 * @param {string} pin pin name
 * @param {number} level 0 or 1
 * @returns {string} the line to send
 */
const digitalWrite = (pin, level) => `W ${cleanPin(pin)} ${Number(level) ? 1 : 0}`;

/**
 * @param {string} pin pin name
 * @param {number} angle 0..180
 * @returns {string} the line to send
 */
const servoWrite = (pin, angle) => `S ${cleanPin(pin)} ${Math.round(Number(angle) || 0)}`;

/**
 * @param {string} pin pin name
 * @param {number} hertz note
 * @param {number} milliseconds how long
 * @returns {string} the line to send
 */
const toneWrite = (pin, hertz, milliseconds) => `T ${cleanPin(pin)} ${Math.round(Number(hertz) || 0)} ${Math.round(Number(milliseconds) || 0)}`;

/**
 * @param {string} pin analog pin to stream
 * @returns {string} the line to send
 */
const subscribeAnalog = pin => `V ${cleanPin(pin)}`;

/**
 * @param {string} pin digital pin to stream
 * @returns {string} the line to send
 */
const subscribeDigital = pin => `G ${cleanPin(pin)}`;

/**
 * @returns {string} the line that starts the sonar stream
 */
const subscribeDistance = () => 'D';

/**
 * @param {*} text what the child wants printed
 * @returns {string} the line to send
 */
const printText = text => `M ${String(text === undefined || text === null ? '' : text).replace(/[\r\n]+/g, ' ')}`;

/**
 * Split one line from the board into something the board store understands.
 * @param {string} raw a line without its newline
 * @returns {?object} {type, ...} or null when the line is not ours
 */
const parseLine = raw => {
    const line = String(raw === undefined || raw === null ? '' : raw).replace(/\r/g, '').trim();
    if (!line) return null;
    const [head, ...rest] = line.split(' ');
    switch (head) {
    case 'L':
        return {type: 'text', text: rest.join(' ')};
    case 'G':
        // G <pin> <0|1>
        return {type: 'digital', pin: cleanPin(rest[0]), value: Number(rest[1]) ? 1 : 0};
    case 'V': {
        // V <pin> <0..1023>
        const value = Math.max(0, Math.min(1023, Math.round(Number(rest[1]) || 0)));
        return {type: 'analog', pin: cleanPin(rest[0]), value};
    }
    case 'D':
        return {type: 'distance', value: Math.max(0, Math.round(Number(rest[0]) || 0))};
    default:
        // Anything else the sketch printed is still a line the child should see.
        return {type: 'text', text: line};
    }
};

class ArduinoLink {
    /**
     * @param {Function} onEvent called for every line that arrives
     */
    constructor (onEvent) {
        this.onEvent = onEvent || (() => {});
        this.port = null;
        this.reader = null;
        this.writer = null;
        this.encoder = typeof TextEncoder === 'undefined' ? null : new TextEncoder();
        this.decoder = typeof TextDecoder === 'undefined' ? null : new TextDecoder();
        this.reading = false;
        this.buffer = '';
    }

    /**
     * Firefox and Safari have no Web Serial yet; the window says so instead of
     * offering a button that cannot work.
     * @returns {boolean} whether this browser can talk to a board
     */
    static get supported () {
        return typeof navigator !== 'undefined' && Boolean(navigator.serial);
    }

    get connected () {
        return Boolean(this.port);
    }

    /**
     * Ask the browser for a port and open it. The user gesture is the click on
     * the button, which is why this is called from the window and not on boot.
     * @returns {Promise<{ok: boolean, error?: string}>} result
     */
    async connect () {
        if (!ArduinoLink.supported) return {ok: false, error: 'unsupported'};
        if (this.port) return {ok: true};
        let port;
        try {
            port = await navigator.serial.requestPort();
        } catch (e) {
            // The child dismissed the browser's port chooser: not an error.
            return {ok: false, error: 'cancelled'};
        }
        try {
            await port.open({baudRate: BAUD_RATE});
        } catch (e) {
            return {ok: false, error: 'busy'};
        }
        this.port = port;
        this.reading = true;
        this._readLoop();
        return {ok: true};
    }

    async disconnect () {
        this.reading = false;
        try {
            if (this.reader) await this.reader.cancel();
        } catch (e) {
            // Already gone (unplugged).
        }
        this.reader = null;
        this.writer = null;
        try {
            if (this.port) await this.port.close();
        } catch (e) {
            // Already gone (unplugged).
        }
        this.port = null;
    }

    /**
     * @param {string} line one protocol line, without the newline
     * @returns {Promise<boolean>} whether it went out
     */
    async send (line) {
        if (!this.port || !line) return false;
        try {
            if (!this.writer) this.writer = this.port.writable.getWriter();
            await this.writer.write(this.encoder.encode(`${line}\n`));
            return true;
        } catch (e) {
            // A cable pulled out of the socket: drop the port, keep the editor.
            this.reading = false;
            this.port = null;
            this.writer = null;
            this.onEvent({type: 'disconnected'});
            return false;
        }
    }

    async _readLoop () {
        const port = this.port;
        while (this.reading && port && port.readable) {
            try {
                this.reader = port.readable.getReader();
            } catch (e) {
                break;
            }
            try {
                for (;;) {
                    const {value, done} = await this.reader.read();
                    if (done) break;
                    if (value) this._chunk(value);
                }
            } catch (e) {
                // The cable was pulled: the loop ends and the window is told.
            } finally {
                try {
                    this.reader.releaseLock();
                } catch (e) {
                    // Nothing to release.
                }
                this.reader = null;
            }
            break;
        }
        if (this.reading) {
            this.reading = false;
            this.port = null;
            this.onEvent({type: 'disconnected'});
        }
    }

    _chunk (value) {
        this.buffer += this.decoder ? this.decoder.decode(value, {stream: true}) : String(value);
        // A lesson can make the board print fast; keep only whole lines.
        let index = this.buffer.indexOf('\n');
        while (index !== -1) {
            const line = this.buffer.slice(0, index);
            this.buffer = this.buffer.slice(index + 1);
            const event = parseLine(line);
            if (event) this.onEvent(event);
            index = this.buffer.indexOf('\n');
        }
        if (this.buffer.length > 4000) this.buffer = '';
    }
}

export {
    ArduinoLink,
    BAUD_RATE,
    CONNECT_TIMEOUT,
    digitalWrite,
    servoWrite,
    toneWrite,
    subscribeAnalog,
    subscribeDigital,
    subscribeDistance,
    printText,
    parseLine
};
