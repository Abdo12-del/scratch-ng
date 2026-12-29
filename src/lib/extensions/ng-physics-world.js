/**
 * «الفيزياء» — the little world the physics blocks run in.
 *
 * Real Box2D, through planck.js (the MIT port of Box2D to JavaScript), because a
 * fake "gravity" that adds a constant to y teaches nothing: it cannot stack boxes,
 * cannot let a ball roll into a corner, and has no answer for «ماذا لمس؟».
 *
 * Two rules keep the engine and the stage from disagreeing:
 *
 * 1. **One metre = 60 steps.** The stage is 8 m by 6 m, so a child writes the real
 *    9.8 for Earth's gravity and the fall looks right, and a 40-step sprite is
 *    0.66 m wide — measurable with a ruler.
 * 2. **The sprite follows the body, never the other way.** While a sprite is a
 *    body, the engine writes its x, y and direction each frame, so a script that
 *    tries to move it is overruled. One owner, no fight.
 *
 * The world lives outside the VM's threads on purpose: one `requestAnimationFrame`
 * loop steps it at a fixed 60 Hz, and it stops the moment the project stops or
 * «جمّد العالم» runs.
 */
import {World, Vec2, Box, Circle} from 'planck';

import {toNumber} from './ng-data-store';

/** One metre in Scratch steps — the stage is 8 m wide and 6 m tall. */
const PIXELS_PER_METER = 60;

const STEP = 1 / 60;
const MAX_STEPS_PER_FRAME = 8;
const MAX_BODIES = 30;

/**
 * How heavy a body is, as a multiplier on its density. A child says «ثقيلة» and
 * «خفيفة», never 3.5; the point is that the two fall at the same speed, which is
 * the misconception every one of them brings to the first lesson.
 */
const WEIGHTS = {light: 0.35, normal: 1, heavy: 3.5};

const DAMPING = 0.02;

/** The gravity a child can name, in m/s². */
const GRAVITY = {
    earth: 9.8,
    moon: 1.6,
    none: 0
};

let world = null;
let records = new Map(); // target → {target, body, fixture, kind, home, magnet}
let byBody = new Map(); // body → record, for «ماذا لمس؟»
let touching = new Map(); // body → Set of bodies it rests against right now
let gravityKey = 'earth';
let running = false;
let handle = null;
let lastTime = 0;
let accumulator = 0;

const now = () => (
    typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()
);

/** A sprite's x, y, direction — or zeros, so a broken target never throws. */
const homeOf = target => ({
    x: toNumber(target && target.x) || 0,
    y: toNumber(target && target.y) || 0,
    direction: toNumber(target && target.direction) || 0
});

/** Half the drawn sprite, in metres; 40 steps when there is no renderer. */
const halfSizeOf = target => {
    let width = 40;
    let height = 40;
    if (target && typeof target.getBounds === 'function') {
        const bounds = target.getBounds();
        if (bounds && Number.isFinite(bounds.right) && Number.isFinite(bounds.left)) {
            // top is the higher y: the stage counts up.
            width = Math.max(8, bounds.right - bounds.left);
            height = Math.max(8, bounds.top - bounds.bottom);
        }
    }
    return {
        halfWidth: Math.max(0.02, width / 2 / PIXELS_PER_METER),
        halfHeight: Math.max(0.02, height / 2 / PIXELS_PER_METER)
    };
};

const link = (body, other) => {
    if (!touching.has(body)) touching.set(body, new Set());
    touching.get(body).add(other);
};

const unlink = (body, other) => {
    const others = touching.get(body);
    if (!others) return;
    others.delete(other);
    if (others.size === 0) touching.delete(body);
};

/**
 * planck drops a contact from the world's list once the pair falls asleep, so
 * «ماذا لمس؟» listens to the begin/end events instead: the answer survives a
 * ball that has been resting on the floor for a minute.
 */
const watchContacts = w => {
    w.on('begin-contact', contact => {
        const a = contact.getFixtureA().getBody();
        const b = contact.getFixtureB().getBody();
        link(a, b);
        link(b, a);
    });
    w.on('end-contact', contact => {
        const a = contact.getFixtureA().getBody();
        const b = contact.getFixtureB().getBody();
        unlink(a, b);
        unlink(b, a);
    });
};

/**
 * Space is not «gravity off»: in a vacuum there is nothing to slow a body down
 * either. Without this, a ball pushed in «بلا جاذبية» drifts to a stop, and the
 * editor would be teaching the Aristotelian idea that a force has to be spent to
 * keep something moving. Zero damping is Newton's first law, visible.
 */
const damping = () => (gravityKey === 'none' ? 0 : DAMPING);

const ensureWorld = () => {
    if (!world) {
        world = new World({gravity: new Vec2(0, -GRAVITY[gravityKey])});
        watchContacts(world);
    }
    return world;
};

const forget = target => {
    const record = records.get(target);
    if (!record) return;
    if (world) world.destroyBody(record.body);
    byBody.delete(record.body);
    touching.delete(record.body);
    for (const others of touching.values()) others.delete(record.body);
    records.delete(target);
};

const sync = () => {
    for (const record of records.values()) {
        const {target, body} = record;
        if (!target || target.isStage) continue;
        const position = body.getPosition();
        const x = position.x * PIXELS_PER_METER;
        const y = position.y * PIXELS_PER_METER;
        if (typeof target.setXY === 'function') target.setXY(x, y);
        else {
            target.x = x;
            target.y = y;
        }
        // Scratch counts direction clockwise from up, Box2D angles
        // counter-clockwise from right: direction = 90 - angle.
        if (record.kind !== 'fixed' && typeof target.setDirection === 'function') {
            target.setDirection(90 - (body.getAngle() * 180 / Math.PI));
        }
    }
};

const applyMagnets = () => {
    for (const record of records.values()) {
        const {magnet, body} = record;
        if (!magnet) continue;
        const toward = records.get(magnet.toward);
        if (!toward || toward === record) continue;
        const from = body.getWorldCenter();
        const to = toward.body.getWorldCenter();
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const length = Math.hypot(dx, dy);
        if (length < 0.05) continue;
        const force = magnet.force * body.getMass();
        body.applyForceToCenter(
            new Vec2(dx / length * force, dy / length * force),
            true
        );
    }
};

/**
 * Step the world by `dt` seconds, in fixed 1/60 slices so a slow frame cannot
 * make a box tunnel through the floor.
 * @param {number} dt seconds since the last call
 */
const advance = dt => {
    // A frozen world is frozen: «جمّد العالم» must stop a ball in the air, not
    // just stop the ticker that would have moved it.
    if (!world || !running) return;
    accumulator += Math.min(Math.max(toNumber(dt) || 0, 0), 0.1);
    let guard = 0;
    while (accumulator >= STEP && guard < MAX_STEPS_PER_FRAME) {
        applyMagnets();
        world.step(STEP, 8, 3);
        accumulator -= STEP;
        guard += 1;
    }
    sync();
};

const frame = time => {
    if (!running) return;
    const current = typeof time === 'number' ? time : now();
    const dt = Math.max(0, (current - lastTime) / 1000);
    lastTime = current;
    advance(dt);
    schedule();
};

/**
 * The ticker is the browser's own frame clock. Off the browser (a test, a
 * headless run) there is no display to animate, so nothing is scheduled and the
 * caller drives `advance()` — which also keeps a test run from hanging on a
 * timer that never stops.
 */
function schedule () {
    if (!running) return;
    if (typeof requestAnimationFrame === 'function') handle = requestAnimationFrame(frame);
}

/**
 * @param {string} key 'earth', 'moon' or 'none'
 */
const start = key => {
    gravityKey = Object.prototype.hasOwnProperty.call(GRAVITY, key) ? key : 'earth';
    const w = ensureWorld();
    w.setGravity(new Vec2(0, -GRAVITY[gravityKey]));
    // Damping follows gravity: outer space has neither.
    for (const record of records.values()) {
        if (record.kind !== 'fixed') record.body.setLinearDamping(damping());
    }
    if (!running) {
        running = true;
        lastTime = now();
        accumulator = 0;
        schedule();
    }
    return true;
};

const freeze = () => {
    running = false;
    if (handle !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(handle);
    }
    handle = null;
};

/**
 * Put every sprite back where it stood when it became a body, and empty the world.
 */
const reset = () => {
    freeze();
    for (const record of records.values()) {
        const {target, home} = record;
        if (!target || target.isStage) continue;
        if (typeof target.setXY === 'function') target.setXY(home.x, home.y);
        else {
            target.x = home.x;
            target.y = home.y;
        }
        if (typeof target.setDirection === 'function') target.setDirection(home.direction);
    }
    if (world) {
        for (const record of records.values()) world.destroyBody(record.body);
    }
    records = new Map();
    byBody = new Map();
    touching = new Map();
    world = null;
    accumulator = 0;
};

/**
 * @param {*} target a sprite target
 * @param {string} kind 'dynamic' or 'fixed'
 * @param {string} shape 'circle' or 'box'
 * @returns {boolean} whether the sprite became a body
 */
const addBody = (target, kind, shape) => {
    if (!target || target.isStage) return false;
    if (!records.has(target) && records.size >= MAX_BODIES) return false;
    const w = ensureWorld();
    const fixed = kind === 'fixed';
    const home = records.has(target) ? records.get(target).home : homeOf(target);
    forget(target);
    const {halfWidth, halfHeight} = halfSizeOf(target);
    const body = w.createDynamicBody({
        position: new Vec2(home.x / PIXELS_PER_METER, home.y / PIXELS_PER_METER),
        bullet: true,
        linearDamping: fixed ? 0 : damping(),
        angularDamping: 0.4
    });
    if (fixed) body.setType('static');
    // Box2D mixes restitution by taking the larger of the pair, so a floor that
    // carried its own bounce would overrule a clay ball. The ground therefore
    // starts with none: the *body's* material decides how it comes back.
    const fixtures = {
        density: fixed ? 0 : 1,
        friction: MATERIALS.wood.friction,
        restitution: fixed ? 0 : MATERIALS.wood.restitution
    };
    const fixture = shape === 'circle'
        ? body.createFixture(new Circle(Math.min(halfWidth, halfHeight)), fixtures)
        : body.createFixture(new Box(halfWidth, halfHeight), fixtures);
    const record = {
        target,
        body,
        fixture,
        kind: fixed ? 'fixed' : 'dynamic',
        home,
        material: 'wood',
        weight: 'normal',
        magnet: null
    };
    records.set(target, record);
    byBody.set(body, record);
    return true;
};

/**
 * @param {*} target a body
 * @param {number} strength in steps per second, added to the body
 * @param {number} angle Scratch direction: 0 is up, 90 is right
 */
const push = (target, strength, angle) => {
    const record = records.get(target);
    if (!record || record.kind === 'fixed') return false;
    const speed = Math.max(0, toNumber(strength) || 0) / PIXELS_PER_METER;
    const radians = (toNumber(angle) || 0) * Math.PI / 180;
    const mass = record.body.getMass();
    record.body.applyLinearImpulse(
        new Vec2(Math.sin(radians) * speed * mass, Math.cos(radians) * speed * mass),
        record.body.getWorldCenter(),
        true
    );
    return true;
};

/**
 * A magnet: a steady pull toward another body, applied every step until the
 * strength is set to 0 or the world is reset.
 * @param {*} target the body that moves
 * @param {*} toward the body it is pulled to
 * @param {number} strength in steps per second squared
 */
const pull = (target, toward, strength) => {
    const record = records.get(target);
    if (!record) return false;
    const force = Math.max(0, toNumber(strength) || 0);
    if (!force || !records.has(toward) || toward === target) {
        record.magnet = null;
        return true;
    }
    record.magnet = {toward, force: force / PIXELS_PER_METER};
    return true;
};

/**
 * The three materials a child has held in their hands, as Box2D numbers.
 *
 * «ارتداد … مثل الكرة / مثل الطين» named the *result*, so choosing it taught
 * nothing. A material names something the child already knows, so the block
 * becomes a prediction: rubber must bounce, clay must not — and if the ball does
 * not do that, the child has to find out why.
 */
const MATERIALS = {
    rubber: {restitution: 0.85, friction: 0.35},
    wood: {restitution: 0.4, friction: 0.5},
    clay: {restitution: 0.02, friction: 0.9}
};

/**
 * @param {*} target a body
 * @param {string} name 'rubber', 'wood' or 'clay'
 */
const material = (target, name) => {
    const record = records.get(target);
    if (!record) return false;
    const chosen = MATERIALS[name] || MATERIALS.rubber;
    record.fixture.setRestitution(chosen.restitution);
    record.fixture.setFriction(chosen.friction);
    record.material = MATERIALS[name] ? name : 'rubber';
    return true;
};

/**
 * @param {*} target a body
 * @param {string} kind 'light', 'normal' or 'heavy'
 */
const setWeight = (target, kind) => {
    const record = records.get(target);
    if (!record || record.kind === 'fixed') return false;
    const factor = Object.prototype.hasOwnProperty.call(WEIGHTS, kind) ? WEIGHTS[kind] : 1;
    record.fixture.setDensity(factor);
    record.body.resetMassData();
    record.weight = factor === WEIGHTS.light ? 'light' : (factor === WEIGHTS.heavy ? 'heavy' : 'normal');
    return true;
};

/**
 * A spin, in degrees per second added to whatever it is already doing — a wheel,
 * a fan, a catapult arm.
 * @param {*} target a body
 * @param {number} strength degrees per second
 */
const spin = (target, strength) => {
    const record = records.get(target);
    if (!record || record.kind === 'fixed') return false;
    const radians = (toNumber(strength) || 0) * Math.PI / 180;
    record.body.applyAngularImpulse(record.body.getInertia() * radians, true);
    return true;
};

/**
 * @param {*} target a body
 * @returns {number} how fast it turns, in degrees per second
 */
const spinOf = target => {
    const record = records.get(target);
    if (!record) return 0;
    return Math.round(record.body.getAngularVelocity() * 180 / Math.PI);
};

/**
 * @param {*} target a body
 * @returns {number} how fast it moves, in steps per second
 */
const speedOf = target => {
    const record = records.get(target);
    if (!record) return 0;
    const velocity = record.body.getLinearVelocity();
    return Math.round(Math.hypot(velocity.x, velocity.y) * PIXELS_PER_METER);
};

/**
 * @param {*} target a body
 * @returns {string} the name of a sprite it touches right now, or ''
 */
const touchedBy = target => {
    const record = records.get(target);
    if (!record) return '';
    const others = touching.get(record.body);
    if (!others) return '';
    for (const body of others) {
        const other = byBody.get(body);
        if (!other || other === record || !other.target) continue;
        return typeof other.target.getName === 'function' ? other.target.getName() : '';
    }
    return '';
};

const bodyOf = target => records.has(target);

const count = () => records.size;

const isRunning = () => running;

const gravityValue = () => GRAVITY[gravityKey];

export {
    GRAVITY,
    PIXELS_PER_METER,
    MAX_BODIES,
    addBody,
    advance,
    bodyOf,
    MATERIALS,
    WEIGHTS,
    count,
    freeze,
    gravityValue,
    isRunning,
    material,
    pull,
    push,
    reset,
    setWeight,
    speedOf,
    spin,
    spinOf,
    start,
    touchedBy
};
