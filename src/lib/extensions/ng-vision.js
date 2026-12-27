/**
 * Ng vision — the camera pipeline behind the «الذكاء الاصطناعي» camera blocks.
 *
 * It analyses the same camera stream the editor already uses for the stage
 * preview (runtime.ioDevices.video), so a project never opens a second camera
 * and the child sees exactly what the computer sees.
 *
 * Two cheap, reliable senses are computed from one down-scaled frame
 * (96×72, ~14 times a second):
 *
 *  - motion: frame differencing, a percentage plus the centre of the moving
 *    area, which is what «اتبع الحركة» uses;
 *  - colour: one HSV pass that sorts every pixel into nine colours a child can
 *    name, with a size (how much of the screen) and a centre for each.
 *
 * No model, no network, no frame is ever stored: the pixels live in one small
 * ImageData that is overwritten on every analysis.
 */
import Video from 'scratch-vm/src/io/video';

const WIDTH = 96;
const HEIGHT = 72;
const PIXELS = WIDTH * HEIGHT;

// Analysing faster than this does not make a classroom project better, and it
// keeps the per-frame cost of the «عندما…» hats invisible.
const ANALYSIS_INTERVAL = 70;

// A pixel has to change by this much of the 0..255 grey range to count as
// movement; below it, camera noise would look like motion.
const MOTION_PIXEL_THRESHOLD = 26;

// Colours as a child names them, with the hue band each one covers.
const COLORS = [
    {name: 'أحمر', from: 345, to: 15},
    {name: 'برتقالي', from: 15, to: 42},
    {name: 'أصفر', from: 42, to: 70},
    {name: 'أخضر', from: 70, to: 165},
    {name: 'أزرق', from: 165, to: 255},
    {name: 'بنفسجي', from: 255, to: 295},
    {name: 'وردي', from: 295, to: 345}
];
const WHITE = 'أبيض';
const BLACK = 'أسود';

const COLOR_NAMES = [...COLORS.map(color => color.name), WHITE, BLACK];

// The buckets a picture fingerprint counts: the nine colours a child can name,
// plus a "grey/other" bucket so dull backgrounds are not forced into a colour.
const BUCKETS = [...COLOR_NAMES, 'رمادي'];

// A colour has to cover this much of the frame before we say it is "there".
const COLOR_MIN_SIZE = 1.5;

/**
 * @param {number} hue hue in degrees
 * @returns {string} the colour name a child would use
 */
const colorNameForHue = hue => {
    for (const color of COLORS) {
        if (color.from > color.to) {
            // red wraps around 0
            if (hue >= color.from || hue < color.to) return color.name;
        } else if (hue >= color.from && hue < color.to) {
            return color.name;
        }
    }
    return 'أحمر';
};

/**
 * Sort one pixel into a bucket by the same hue rules the colour blocks use.
 * @param {number} r red 0..255
 * @param {number} g green 0..255
 * @param {number} b blue 0..255
 * @returns {number} bucket index
 */
const bucketOfPixel = (r, g, b) => {
    const maximum = Math.max(r, g, b);
    const minimum = Math.min(r, g, b);
    if (maximum < 52) return COLOR_NAMES.indexOf(BLACK);
    const delta = maximum - minimum;
    if (delta < 32) return maximum > 180 ? COLOR_NAMES.indexOf(WHITE) : COLOR_NAMES.length;
    const saturation = delta / maximum;
    if (saturation < 0.28) return COLOR_NAMES.length;
    let hue;
    if (maximum === r) {
        hue = 60 * (((g - b) / delta) % 6);
    } else if (maximum === g) {
        hue = 60 * (((b - r) / delta) + 2);
    } else {
        hue = 60 * (((r - g) / delta) + 4);
    }
    if (hue < 0) hue += 360;
    return Math.max(0, COLOR_NAMES.indexOf(colorNameForHue(hue)));
};

class NgVision {
    constructor (runtime) {
        this.runtime = runtime;

        this.previousGray = null;
        this.lastAnalysis = 0;

        this.motion = 0;
        this.motionX = 0;
        this.motionY = 0;

        /** @type {Map<string, {size: number, x: number, y: number}>} */
        this.colors = new Map();

        this.previewWanted = true;
        this.enablePromise = null;

        /** @type {Uint8ClampedArray|null} last frame's RGBA pixels */
        this.pixels = null;
    }

    get video () {
        return this.runtime.ioDevices.video;
    }

    /**
     * Is the camera actually delivering frames right now?
     * @returns {boolean} true when frames can be read
     */
    isOn () {
        const video = this.video;
        return Boolean(video && video.provider && video.videoReady);
    }

    /**
     * Ask for the camera and show the preview behind the stage.
     * The browser may show its own permission prompt at this point.
     * @returns {void}
     */
    start () {
        const video = this.video;
        if (!video || !video.provider) return;
        if (video.videoReady) {
            video.setPreviewGhost(this.previewWanted ? 50 : 100);
            return;
        }
        if (this.enablePromise) return;
        this.enablePromise = Promise.resolve(video.enableVideo())
            .then(() => {
                this.previousGray = null;
                video.setPreviewGhost(this.previewWanted ? 50 : 100);
            })
            .catch(() => {
                // No camera, or the child/parent said no: the blocks below stay
                // harmless (zero motion, no colours) instead of throwing.
                this.enablePromise = null;
            })
            .then(() => {
                this.enablePromise = null;
            });
    }

    /**
     * Ask for the camera if it is not already delivering frames. Every sensing
     * block goes through here, so one camera is opened once and shared by the
     * colour, motion, face and picture-classification blocks.
     * @returns {void}
     */
    ensureOn () {
        if (this.isOn() || this.enablePromise) return;
        this.start();
    }

    /**
     * Release the camera right away.
     * @returns {void}
     */
    stop () {
        const video = this.video;
        this.previousGray = null;
        this.motion = 0;
        this.motionX = 0;
        this.motionY = 0;
        this.colors.clear();
        if (!video) return;
        video.disableVideo();
    }

    /**
     * Show or hide the camera preview behind the stage.
     * @param {boolean} visible whether the preview should be visible
     * @returns {void}
     */
    setPreviewVisible (visible) {
        this.previewWanted = visible;
        const video = this.video;
        if (!video || !video.videoReady) return;
        video.setPreviewGhost(visible ? 50 : 100);
    }

    /**
     * Refresh the analysis if it is old enough, then answer the caller.
     * @returns {void}
     */
    analyse () {
        const now = Date.now();
        if (now - this.lastAnalysis < ANALYSIS_INTERVAL) return;
        this.lastAnalysis = now;

        const video = this.video;
        if (!this.isOn()) {
            // Nobody has to switch the camera on first: the block that needs
            // pixels asks for them, like the official «الضجيج» opens the
            // microphone by itself. The official «استشعار الفيديو» category
            // still owns the on/off and the transparency of that same stream.
            this.ensureOn();
            this.motion = 0;
            this.colors.clear();
            return;
        }

        const frame = video.getFrame({
            dimensions: [WIDTH, HEIGHT],
            mirror: true,
            format: Video.FORMAT_IMAGE_DATA,
            cacheTimeout: ANALYSIS_INTERVAL
        });
        if (!frame) return;

        const data = frame.data;
        this.pixels = data;
        const gray = this.previousGray || new Uint8Array(PIXELS);
        const hasPrevious = Boolean(this.previousGray);

        let changed = 0;
        let sumX = 0;
        let sumY = 0;

        const counts = new Map();
        const sumsX = new Map();
        const sumsY = new Map();

        for (let index = 0, pixel = 0; pixel < PIXELS; pixel++, index += 4) {
            const r = data[index];
            const g = data[index + 1];
            const b = data[index + 2];

            const value = (r * 0.299) + (g * 0.587) + (b * 0.114);

            if (hasPrevious) {
                const difference = value > gray[pixel] ? value - gray[pixel] : gray[pixel] - value;
                if (difference > MOTION_PIXEL_THRESHOLD) {
                    changed++;
                    sumX += pixel % WIDTH;
                    sumY += (pixel / WIDTH) | 0;
                }
            }
            gray[pixel] = value;

            const maximum = r > g ? (r > b ? r : b) : (g > b ? g : b);
            const minimum = r < g ? (r < b ? r : b) : (g < b ? g : b);
            let name = null;
            if (maximum < 52) {
                name = BLACK;
            } else if (maximum - minimum < 32 && maximum > 180) {
                name = WHITE;
            } else if (maximum - minimum >= 32) {
                const saturation = (maximum - minimum) / maximum;
                if (saturation >= 0.28) {
                    let hue;
                    const delta = maximum - minimum;
                    if (maximum === r) {
                        hue = 60 * (((g - b) / delta) % 6);
                    } else if (maximum === g) {
                        hue = 60 * (((b - r) / delta) + 2);
                    } else {
                        hue = 60 * (((r - g) / delta) + 4);
                    }
                    if (hue < 0) hue += 360;
                    name = colorNameForHue(hue);
                }
            }

            if (name) {
                counts.set(name, (counts.get(name) || 0) + 1);
                sumsX.set(name, (sumsX.get(name) || 0) + (pixel % WIDTH));
                sumsY.set(name, (sumsY.get(name) || 0) + ((pixel / WIDTH) | 0));
            }
        }

        this.previousGray = gray;

        this.motion = Math.min(100, Math.round((changed / PIXELS) * 100));
        if (changed > 0) {
            this.motionX = this._stageX((sumX / changed) / (WIDTH - 1));
            this.motionY = this._stageY((sumY / changed) / (HEIGHT - 1));
        } else {
            this.motionX = 0;
            this.motionY = 0;
        }

        this.colors.clear();
        for (const [name, count] of counts) {
            this.colors.set(name, {
                size: Math.round((count / PIXELS) * 1000) / 10,
                x: this._stageX((sumsX.get(name) / count) / (WIDTH - 1)),
                y: this._stageY((sumsY.get(name) / count) / (HEIGHT - 1))
            });
        }
    }

    /**
     * A picture fingerprint a child can train on: the frame is cut into a 4×4
     * grid and each cell counts how much of it is red, blue, white, black… That
     * is enough to tell «قلم أحمر» from «قلم أزرق» or «يدي مرفوعة» from «يدي
     * منخفضة», it costs nothing, and it needs no model at all.
     * @returns {Map<string, number>|null} feature → weight
     */
    features () {
        this.analyse();
        const data = this.pixels;
        if (!data || !this.isOn()) return null;

        const columns = 4;
        const rows = 4;
        const cells = columns * rows;
        const buckets = NgVision.BUCKETS.length;

        const cellCounts = new Float32Array(cells * buckets);
        const cellTotals = new Float32Array(cells);
        const globalCounts = new Float32Array(buckets);

        for (let y = 0; y < HEIGHT; y++) {
            const row = Math.min(rows - 1, Math.floor((y / HEIGHT) * rows));
            for (let x = 0; x < WIDTH; x++) {
                const index = ((y * WIDTH) + x) * 4;
                const bucket = NgVision.bucketOf(data[index], data[index + 1], data[index + 2]);
                const cell = (row * columns) + Math.min(columns - 1, Math.floor((x / WIDTH) * columns));
                cellCounts[(cell * buckets) + bucket] += 1;
                cellTotals[cell] += 1;
                globalCounts[bucket] += 1;
            }
        }

        const features = new Map();
        for (let cell = 0; cell < cells; cell++) {
            const total = cellTotals[cell] || 1;
            for (let bucket = 0; bucket < buckets; bucket++) {
                const share = cellCounts[(cell * buckets) + bucket] / total;
                if (share > 0.02) features.set(`c${cell}:b${bucket}`, share);
            }
        }
        for (let bucket = 0; bucket < buckets; bucket++) {
            const share = globalCounts[bucket] / PIXELS;
            if (share > 0.02) features.set(`g:b${bucket}`, share);
        }
        return features;
    }

    /**
     * @param {string} name colour name
     * @returns {{size: number, x: number, y: number}} what that colour covers
     */
    colorInfo (name) {
        this.analyse();
        return this.colors.get(name) || {size: 0, x: 0, y: 0};
    }

    /**
     * @param {string} axis 'س' or 'ص'
     * @returns {number} motion centre on that axis, in stage units
     */
    motionPosition (axis) {
        this.analyse();
        return axis === 'ص' ? Math.round(this.motionY) : Math.round(this.motionX);
    }

    /**
     * Move a sprite to the centre of the movement (or of a colour).
     * @param {object} target a rendered target
     * @param {number} x stage x
     * @param {number} y stage y
     * @returns {void}
     */
    static follow (target, x, y) {
        if (!target || typeof target.setXY !== 'function') return;
        // Smoothing: classroom cameras jitter, and a jittery sprite looks broken.
        const state = target.ngVisionFollow || {x: 0, y: 0, started: false};
        if (!state.started) {
            state.x = x;
            state.y = y;
            state.started = true;
        } else {
            state.x = (state.x * 0.55) + (x * 0.45);
            state.y = (state.y * 0.55) + (y * 0.45);
        }
        target.ngVisionFollow = state;
        target.setXY(state.x, state.y);
    }

    /**
     * The analysis frame is mirrored, so its left edge is the child's left.
     * @param {number} normalized 0..1 across the frame
     * @returns {number} stage x
     */
    _stageX (normalized) {
        return -240 + (normalized * 480);
    }

    /**
     * @param {number} normalized 0..1 down the frame (0 = top)
     * @returns {number} stage y
     */
    _stageY (normalized) {
        return 180 - (normalized * 360);
    }
}

NgVision.COLOR_NAMES = COLOR_NAMES;
NgVision.BUCKETS = BUCKETS;
NgVision.bucketOf = bucketOfPixel;
NgVision.COLOR_MIN_SIZE = COLOR_MIN_SIZE;

export default NgVision;
