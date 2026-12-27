/**
 * Ng face — offline face detection for the «الذكاء الاصطناعي» camera blocks.
 *
 * It uses the BlazeFace-style tiny detector that ships (weights included) inside
 * @vladmandic/face-api, so there is no CDN, no API key and no network request:
 * the 190 KB detector and the 76 KB landmark model are served from the editor's
 * own `vision/` folder, and the 1.3 MB library is only downloaded as a separate
 * chunk the first time a project actually uses a face block.
 *
 * What it reports, and what it deliberately never reports:
 *  - that a face is there, how big it is, where it is, and how far it is tilted;
 *  - never *who* the face belongs to. There is no recognition model and no
 *    stored descriptor, so identifying a child is not possible by construction.
 *
 * Frames are analysed straight from the editor's camera element and never
 * copied, saved or sent anywhere.
 */
const DETECT_INTERVAL = 120;
const INPUT_SIZE = 224;
const SCORE_THRESHOLD = 0.35;

const MODEL_PATH = 'vision/';

let faceApiPromise = null;

/**
 * Load the library and its two models once per page.
 * @returns {Promise<object>} the face-api module
 */
export const loadFaceApi = () => {
    if (!faceApiPromise) {
        const modelsUri = new URL(MODEL_PATH, document.baseURI).href;
        faceApiPromise = import(/* webpackChunkName: 'ng-face' */ '@vladmandic/face-api/dist/face-api.esm.js')
            .then(async module => {
                const faceapi = module.default || module;
                if (faceapi.tf && faceapi.tf.setBackend) {
                    try {
                        await faceapi.tf.setBackend('webgl');
                        await faceapi.tf.ready();
                    } catch (error) {
                        // No WebGL (old machine, blocked GPU): the CPU backend
                        // still works, just slower.
                        await faceapi.tf.setBackend('cpu');
                        await faceapi.tf.ready();
                    }
                }
                await faceapi.nets.tinyFaceDetector.loadFromUri(modelsUri);
                await faceapi.nets.faceLandmark68TinyNet.loadFromUri(modelsUri);
                return faceapi;
            })
            .catch(error => {
                faceApiPromise = null;
                throw error;
            });
    }
    return faceApiPromise;
};

class FaceTracker {
    constructor (runtime) {
        this.runtime = runtime;
        this.api = null;
        this.options = null;
        this.ready = false;
        this.timer = null;
        this.busy = false;

        /** @type {Array<{x: number, y: number, size: number, tilt: number}>} */
        this.faces = [];
    }

    get video () {
        return this.runtime.ioDevices.video;
    }

    /**
     * Start loading the model (once) and polling the camera.
     * Called lazily by any face block, so a project that never uses a face does
     * not pay for it.
     * @returns {void}
     */
    start () {
        if (this.timer || !this.video || !this.video.provider) return;
        if (!this.video.videoReady) {
            // The detector cannot read a frame until the camera is on. Ask for
            // it through the same device the official «استشعار الفيديو» uses,
            // then start once frames arrive.
            this.enabling = this.enabling || Promise.resolve(this.video.enableVideo())
                .then(() => {
                    this.enabling = null;
                    this.start();
                })
                .catch(() => {
                    this.enabling = null;
                });
            return;
        }
        loadFaceApi()
            .then(faceapi => {
                this.api = faceapi;
                this.options = new faceapi.TinyFaceDetectorOptions({
                    inputSize: INPUT_SIZE,
                    scoreThreshold: SCORE_THRESHOLD
                });
                this.ready = true;
                this._tick();
                this.timer = setInterval(() => this._tick(), DETECT_INTERVAL);
            })
            .catch(() => {
                this.ready = false;
                this.timer = null;
            });
    }

    /**
     * @returns {boolean} whether the model is loaded and faces can be detected
     */
    get isReady () {
        return this.ready;
    }

    /**
     * @returns {Array} the faces found in the last analysed frame
     */
    get all () {
        return this.faces;
    }

    /**
     * The face closest to the camera, which is the one a child means.
     * @returns {?{x: number, y: number, size: number, tilt: number}} biggest face
     */
    get biggest () {
        let best = null;
        for (const face of this.faces) {
            if (!best || face.size > best.size) best = face;
        }
        return best;
    }

    /**
     * @returns {void}
     */
    stop () {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        this.faces = [];
    }

    _tick () {
        if (!this.ready || this.busy) return;
        const video = this.video;
        const element = video && video.provider && video.provider.video;
        if (!element || !element.videoWidth) return;

        this.busy = true;
        this.api
            .detectAllFaces(element, this.options)
            .withFaceLandmarks(true)
            .then(results => {
                this.faces = results.map(result => this._describe(result, element));
            })
            .catch(() => {
                this.faces = [];
            })
            .then(() => {
                this.busy = false;
            });
    }

    /**
     * Turn a detection into the two numbers a child cares about (where, how big)
     * plus the tilt, all in stage units.
     * @param {object} result a face-api detection with landmarks
     * @param {HTMLVideoElement} element the camera element
     * @returns {{x: number, y: number, size: number, tilt: number}} description
     */
    _describe (result, element) {
        const width = element.videoWidth;
        const height = element.videoHeight;
        const box = result.detection.box;

        // The preview is mirrored, so the raw left edge is the child's right.
        const centreX = (box.x + (box.width / 2)) / width;
        const centreY = (box.y + (box.height / 2)) / height;

        let tilt;
        try {
            const leftEye = result.landmarks.getLeftEye();
            const rightEye = result.landmarks.getRightEye();
            const average = points => points.reduce(
                (total, point) => ({x: total.x + (point.x / points.length), y: total.y + (point.y / points.length)}),
                {x: 0, y: 0}
            );
            const a = average(leftEye);
            const b = average(rightEye);
            tilt = Math.round(Math.atan2(b.y - a.y, b.x - a.x) * (180 / Math.PI));
        } catch (error) {
            tilt = 0;
        }

        return {
            x: Math.round((0.5 - centreX) * 480),
            y: Math.round(180 - (centreY * 360)),
            size: Math.round((box.height / height) * 100),
            tilt
        };
    }
}

export default FaceTracker;
