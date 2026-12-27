/**
 * Ng context — the state the six Ng categories share.
 *
 * The AI, camera, face and voice categories all read the same physical world:
 * one camera stream and one microphone. Giving each category its own pipeline
 * would open the camera twice and let two motion numbers disagree, so every
 * category asks this module for the one instance that belongs to its VM.
 *
 * The trained classes live here too: «درّب على» writes text examples and
 * «التقط مثالًا» writes picture examples into the same class, which is why the
 * classifier and the camera blocks can be used together.
 */
import NgVision from './ng-vision';
import FaceTracker from './ng-face';
import SoundSense from './ng-sound';
import RobotControl from './ng-robot-control';

const contexts = new WeakMap();

/**
 * The shared state for one VM (one editor tab, one running project).
 * @param {object} runtime the Scratch VM runtime
 * @returns {object} the shared context
 */
export const contextFor = runtime => {
    let context = contexts.get(runtime);
    if (!context) {
        context = {
            vision: new NgVision(runtime),
            faceTracker: new FaceTracker(runtime),
            sound: new SoundSense(runtime),
            robot: new RobotControl(runtime),
            classes: new Map(), // normalized class name -> {key, name, examples, imageExamples}
            examples: [], // every text example, in training order
            version: 0, // bumped on every change, used to invalidate the caches
            cache: new Map(),
            accuracy: null
        };
        contexts.set(runtime, context);
    }
    return context;
};

export default contextFor;
