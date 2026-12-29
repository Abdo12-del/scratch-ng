/**
 * «الفيزياء» — the ten blocks and the world behind them.
 *
 * The engine is pure JavaScript over planck.js, so these tests step a real Box2D
 * world with stand-in sprites: a ball must fall, stop on the ground, hold still
 * when the world is frozen, move when it is pushed, come home on reset.
 *
 * One test is a guard rather than a behaviour: the category must not repeat what
 * the editor already offers. It reads every other extension file and refuses a
 * block that duplicates a sibling's text, or that reintroduces the official
 * motion and touching blocks under a new name.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import NgPhysicsBlocks from '../src/lib/extensions/ng-physics';
import * as physics from '../src/lib/extensions/ng-physics-world';

/** A stand-in sprite: the engine only needs x, y, direction and a box. */
const sprite = (name, x, y, size = 60) => {
    const target = {
        name,
        x,
        y,
        direction: 90,
        isStage: false,
        setXY (nextX, nextY) {
            target.x = nextX;
            target.y = nextY;
        },
        setDirection (direction) {
            target.direction = direction;
        },
        getName () {
            return name;
        },
        getBounds () {
            const half = size / 2;
            return {
                left: target.x - half,
                right: target.x + half,
                top: target.y + half,
                bottom: target.y - half
            };
        }
    };
    return target;
};

const step = seconds => {
    const frames = Math.round(seconds * 60);
    for (let i = 0; i < frames; i++) physics.advance(1 / 60);
};

const table = () => {
    physics.reset();
    const ground = sprite('الأرض', 0, -160, 400);
    const ball = sprite('الكرة', 0, 100, 40);
    physics.addBody(ground, 'fixed', 'box');
    physics.addBody(ball, 'dynamic', 'circle');
    return {ground, ball};
};

/** A world that runs, so `advance` is allowed to move things. */
const runningTable = () => {
    const bodies = table();
    physics.start('earth');
    return bodies;
};

test('the category is called الفيزياء and holds thirteen blocks', () => {
    const info = new NgPhysicsBlocks({}).getInfo();
    assert.equal(info.id, 'ngPhysics');
    assert.equal(info.name, 'الفيزياء');
    assert.equal(info.blocks.length, 13);
    const opcodes = info.blocks.map(block => block.opcode);
    assert.deepEqual(opcodes, [
        'startWorld', 'freezeWorld', 'resetWorld',
        'addFalling', 'addGround', 'setWeight', 'pushBody', 'spinBody',
        'magnetAttract', 'setMaterial', 'speedOf', 'spinOf', 'touchedBy'
    ]);
});

test('no block repeats a sibling category or an official Scratch block', () => {
    const info = new NgPhysicsBlocks({}).getInfo();
    const mine = info.blocks.map(block => block.text);
    const folder = path.join(process.cwd(), 'src/lib/extensions');
    const others = fs.readdirSync(folder)
        .filter(file => file.endsWith('.js') && file !== 'ng-physics.js')
        .map(file => fs.readFileSync(path.join(folder, file), 'utf8'))
        .join('\n');
    for (const text of mine) {
        assert.equal(others.includes(`text: '${text}'`), false, `${text} is defined twice`);
        // The official category's own words, which this one must not re-sell:
        // move, go to, glide, touching, x/y position.
        for (const official of ['تحرّك', 'اذهب', 'انزلق', 'هل يلمس', 'موضع']) {
            assert.equal(text.includes(official), false, `${text} repeats the official «${official}»`);
        }
    }
});

test('a ball falls, and comes to rest on the ground', () => {
    const {ball} = runningTable();
    assert.equal(ball.y, 100);
    step(0.25);
    const falling = ball.y;
    assert.ok(falling < 100, 'the ball did not fall');
    step(3);
    // Ground top is at 40, the ball's radius is 20 steps.
    assert.ok(ball.y > 55 && ball.y < 65, `resting height was ${ball.y}`);
    assert.ok(physics.speedOf(ball) < 5, 'the ball never stopped');
});

test('the Moon is slower than the Earth, and no gravity means no falling', () => {
    const distance = key => {
        const {ball} = table();
        physics.start(key);
        step(0.4);
        physics.freeze();
        return 100 - ball.y;
    };
    const earth = distance('earth');
    const moon = distance('moon');
    const none = distance('none');
    assert.ok(earth > 0, 'earth did not pull the ball');
    assert.ok(moon < earth, `moon ${moon} was not slower than earth ${earth}`);
    assert.equal(Math.round(none), 0);
});

test('«جمّد العالم» stops everything where it stands, «أعد العالم» brings it home', () => {
    const {ball} = runningTable();
    step(0.3);
    const paused = ball.y;
    physics.freeze();
    step(1);
    assert.equal(ball.y, paused);
    physics.reset();
    assert.equal(ball.y, 100);
    assert.equal(ball.x, 0);
    assert.equal(ball.direction, 90);
    assert.equal(physics.count(), 0);
    assert.equal(physics.isRunning(), false);
});

test('pushing adds speed in the direction the child chose', () => {
    const {ball} = runningTable();
    step(2);
    const before = ball.x;
    physics.push(ball, 300, 90);
    step(0.2);
    assert.ok(ball.x > before + 5, 'the ball did not move to the right');
    assert.ok(physics.speedOf(ball) > 0);
});

test('a magnet pulls a body toward another body', () => {
    physics.reset();
    const ground = sprite('الأرض', 0, -160, 400);
    const ball = sprite('الكرة', 0, 60, 40);
    const magnet = sprite('المغناطيس', 220, 60, 40);
    physics.addBody(ground, 'fixed', 'box');
    physics.addBody(ball, 'dynamic', 'circle');
    physics.addBody(magnet, 'fixed', 'box');
    physics.start('earth');
    physics.pull(ball, magnet, 600);
    step(1);
    assert.ok(ball.x > 5, `the magnet did not pull: x = ${ball.x}`);
    const settled = ball.x;
    assert.equal(physics.pull(ball, magnet, 0), true);
    step(1);
    // With the magnet off the ball coasts on its own momentum; it must not jump.
    assert.ok(Math.abs(ball.x - settled) < 400, 'the ball teleported when the magnet stopped');
});

test('«ماذا لمس؟» names the ground, and the material decides how high it comes back', () => {
    const {ball, ground} = runningTable();
    step(3);
    assert.equal(physics.touchedBy(ball), 'الأرض');
    assert.equal(physics.touchedBy(ground), 'الكرة');

    const peak = mode => {
        const dropped = runningTable();
        physics.material(dropped.ball, mode);
        let highest = -Infinity;
        for (let i = 0; i < 120; i++) {
            physics.advance(1 / 60);
            // Ignore the drop itself: measure how high it comes back up.
            if (i > 20) highest = Math.max(highest, dropped.ball.y);
        }
        physics.freeze();
        return highest;
    };
    // A child's prediction, made checkable: rubber must bounce, clay must not,
    // and wood has to land between the two.
    const rubber = peak('rubber');
    const wood = peak('wood');
    const clay = peak('clay');
    assert.ok(rubber > wood + 10, `rubber ${rubber} vs wood ${wood}`);
    assert.ok(wood > clay + 3, `wood ${wood} vs clay ${clay}`);
    assert.ok(clay < 62, `clay should barely leave the ground, got ${clay}`);
});

test('a heavy ball and a light one land together — the oldest misconception, broken', () => {
    physics.reset();
    const ground = sprite('الأرض', 0, -160, 400);
    const heavy = sprite('الثقيلة', -60, 100, 40);
    const light = sprite('الخفيفة', 60, 100, 40);
    physics.addBody(ground, 'fixed', 'box');
    physics.addBody(heavy, 'dynamic', 'circle');
    physics.addBody(light, 'dynamic', 'circle');
    physics.setWeight(heavy, 'heavy');
    physics.setWeight(light, 'light');
    physics.start('earth');
    step(1);
    assert.ok(Math.abs(heavy.y - light.y) < 1, `heavy ${heavy.y} vs light ${light.y} mid-fall`);
    step(3);
    assert.ok(Math.abs(heavy.y - light.y) < 0.5, `heavy ${heavy.y} vs light ${light.y} at rest`);
    physics.freeze();
});

test('«بلا جاذبية» is space: one push and the body keeps going', () => {
    // A box, so the floor can bite: a circle would simply roll, in space or not.
    const slide = key => {
        physics.reset();
        const ground = sprite('الأرض', 0, -160, 400);
        const box = sprite('الصندوق', 0, 100, 60);
        physics.addBody(ground, 'fixed', 'box');
        physics.addBody(box, 'dynamic', 'box');
        physics.start(key);
        physics.push(box, 300, 90);
        step(0.2);
        const launch = physics.speedOf(box);
        step(3);
        physics.freeze();
        return {launch, later: physics.speedOf(box)};
    };
    const space = slide('none');
    assert.ok(space.launch > 200, `the push did not take: ${space.launch}`);
    assert.ok(space.later > space.launch * 0.95,
        `space has friction: ${space.launch} became ${space.later}`);

    const air = slide('earth');
    assert.ok(air.later < air.launch * 0.5,
        `a box on the ground kept its speed: ${air.launch} then ${air.later}`);
});

test('«لفّ» spins a body, and «دوران» reads it back', () => {
    const {ball} = runningTable();
    assert.equal(physics.spinOf(ball), 0);
    assert.equal(physics.spin(ball, 200), true);
    step(0.3);
    assert.ok(physics.spinOf(ball) > 20, `spin was ${physics.spinOf(ball)}`);
    physics.freeze();
});

test('the world takes thirty bodies and no more', () => {
    physics.reset();
    physics.start('earth');
    const bodies = [];
    for (let i = 0; i < 31; i++) {
        const body = sprite(`جسم${i}`, i * 5, 0, 40);
        bodies.push(body);
        physics.addBody(body, 'dynamic', 'box');
    }
    assert.equal(physics.count(), 30);
    assert.equal(physics.bodyOf(bodies[30]), false);
    physics.freeze();
});

test('an unknown or empty sprite is ignored instead of throwing', () => {
    physics.reset();
    assert.equal(physics.addBody(null, 'dynamic', 'circle'), false);
    assert.equal(physics.push(null, 300, 90), false);
    assert.equal(physics.pull(null, null, 600), false);
    assert.equal(physics.material(null, 'rubber'), false);
    assert.equal(physics.setWeight(null, 'heavy'), false);
    assert.equal(physics.spin(null, 200), false);
    assert.equal(physics.spinOf(null), 0);
    assert.equal(physics.speedOf(null), 0);
    assert.equal(physics.touchedBy(null), '');
    assert.equal(physics.count(), 0);
});

test('the blocks hand the right sprite to the world', () => {
    physics.reset();
    const ground = sprite('الأرض', 0, -160, 400);
    const ball = sprite('الكرة', 0, 100, 40);
    const runtime = {
        getSpriteTargetByName: name => ({'الأرض': ground, 'الكرة': ball}[name] || null)
    };
    const blocks = new NgPhysicsBlocks({});
    blocks.runtime = runtime;

    blocks.addGround({TARGET: 'الأرض'});
    blocks.addFalling({TARGET: 'الكرة', SHAPE: 'circle'});
    assert.equal(physics.bodyOf(ground), true);
    assert.equal(physics.bodyOf(ball), true);

    blocks.startWorld({GRAVITY: 'moon'});
    assert.equal(physics.isRunning(), true);
    assert.equal(physics.gravityValue(), 1.6);
    step(2);
    assert.ok(ball.y < 100, 'the ball did not fall through the block');

    blocks.pushBody({TARGET: 'الكرة', STRENGTH: 300, ANGLE: 90});
    blocks.setMaterial({TARGET: 'الكرة', MATERIAL: 'rubber'});
    blocks.setWeight({TARGET: 'الكرة', WEIGHT: 'heavy'});
    blocks.spinBody({TARGET: 'الكرة', STRENGTH: 200});
    assert.equal(typeof blocks.spinOf({TARGET: 'الكرة'}), 'number');
    blocks.magnetAttract({MAGNET: 'الأرض', TARGET: 'الكرة', FORCE: 0});
    assert.equal(typeof blocks.speedOf({TARGET: 'الكرة'}), 'number');
    assert.equal(typeof blocks.touchedBy({TARGET: 'الكرة'}), 'string');

    blocks.freezeWorld();
    assert.equal(physics.isRunning(), false);
    blocks.resetWorld();
    assert.equal(physics.count(), 0);
    assert.equal(ball.y, 100);
});
