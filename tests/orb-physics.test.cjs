const test = require('node:test');
const assert = require('node:assert/strict');
const physics = require('../docs/orb-physics.js');
const emotions = require('../docs/memory-emotions.js');

function energy(state) {
  const r = physics.CONFIG.radius;
  return 0.5 * (state.vx ** 2 + state.vy ** 2)
    + 0.2 * r * r * state.angularVelocity ** 2
    - physics.CONFIG.gravity * state.y;
}

function simulate(frameRate = 60) {
  const state = physics.create();
  const modes = new Set([state.mode]);
  let accumulator = 0;
  for (let frame = 0; frame < frameRate * 15; frame += 1) {
    accumulator += 1 / frameRate;
    while (accumulator >= physics.CONFIG.step) {
      physics.step(state);
      accumulator -= physics.CONFIG.step;
      modes.add(state.mode);
      assert.ok(Number.isFinite(state.x) && Number.isFinite(state.y));
      assert.ok(state.x > 0 && state.x < 600 && state.y > 0 && state.y < 360);
      if (state.mode === 'settled') return { state, modes };
    }
  }
  throw new Error('The orb did not settle within 15 simulated seconds');
}

test('sphere follows the curved rail with no-slip spin and bounded energy loss', () => {
  const state = physics.create();
  const initialEnergy = energy(state);
  const start = physics.rampAtDistance(0);
  const middle = physics.rampAtDistance(physics.rampGeometry().length / 2);
  const end = physics.rampAtDistance(physics.rampGeometry().length);
  assert.ok(middle.tangent.y > start.tangent.y + 0.2);
  assert.ok(middle.tangent.y > end.tangent.y + 0.2);
  for (let i = 0; i < 240 * 10 && state.mode === 'ramp'; i += 1) {
    physics.step(state);
    const point = physics.rampAtDistance(state.distance);
    assert.ok(Math.abs(Math.hypot(state.x - point.surface.x,
      state.y - point.surface.y) - physics.CONFIG.radius) < 1e-8);
    assert.ok(Math.abs(state.angle * physics.CONFIG.radius - state.distance) < 1e-8);
    assert.ok(Math.abs(state.angularVelocity * physics.CONFIG.radius - state.speed) < 1e-8);
  }
  assert.equal(state.mode, 'flight');
  assert.ok(energy(state) < initialEnergy, 'rolling resistance should dissipate energy');
  const expected = initialEnergy - 1.4 * physics.CONFIG.rollingResistance * state.distance;
  assert.ok(Math.abs(energy(state) - expected) < Math.abs(initialEnergy) * 0.005);
});

test('painted cubic rail and physical contact use identical control points', () => {
  assert.equal(physics.rampPath(), 'M222 90 C252 94 250 185 330 198');
  const start = physics.rampPoint(0);
  const end = physics.rampPoint(1);
  assert.deepEqual(start.surface, physics.CONFIG.rampStart);
  assert.deepEqual(end.surface, physics.CONFIG.rampEnd);
});

test('leaving the ramp produces ballistic acceleration rather than a tween', () => {
  const state = physics.create();
  while (state.mode === 'ramp') physics.step(state);
  const before = { ...state };
  physics.step(state);
  assert.equal(state.mode, 'flight');
  assert.equal(state.vx, before.vx);
  assert.ok(Math.abs(state.vy - before.vy - physics.CONFIG.gravity * physics.CONFIG.step) < 1e-8);
  assert.ok(Math.abs(state.angularVelocity - before.angularVelocity) < 1e-8);
});

test('bowl collision dissipates energy and does not leave the sphere penetrating the surface', () => {
  const state = physics.create();
  Object.assign(state, {
    mode: 'flight', x: physics.CONFIG.bowlCenter,
    y: physics.CONFIG.bowlY - physics.CONFIG.radius - 0.1,
    vx: 90, vy: 300, angularVelocity: 0,
  });
  const before = energy(state);
  physics.step(state);
  assert.equal(state.collisions, 1);
  assert.ok(energy(state) < before);
  assert.ok(state.vy < 0, 'the orb must bounce upward');
  const p = physics.nearestBowlPoint(state.x, state.y);
  const distance = (state.x - p.x) * p.normal.x + (state.y - p.y) * p.normal.y;
  assert.ok(distance >= physics.CONFIG.radius - 0.01);
});

test('orb rolls, falls, bounces and settles inside the receiving bowl', () => {
  const { state, modes } = simulate();
  assert.deepEqual([...modes], ['ramp', 'flight', 'bowl', 'settled']);
  assert.ok(state.collisions >= 2);
  assert.ok(Math.abs(state.x - physics.CONFIG.bowlCenter) < 2.5);
  assert.ok(Math.abs(state.y - (physics.CONFIG.bowlY - physics.CONFIG.radius)) < 0.1);
  assert.equal(state.vx, 0);
  assert.equal(state.vy, 0);
  const snapshot = { ...state };
  physics.step(state);
  assert.deepEqual(state, snapshot, 'settled spheres stay at rest');
});

test('fixed integration yields the same landing at 30, 60 and 144 display frames per second', () => {
  const reference = simulate(60).state;
  for (const rate of [30, 144]) {
    const result = simulate(rate).state;
    assert.ok(Math.abs(result.x - reference.x) < 1e-8);
    assert.ok(Math.abs(result.y - reference.y) < 1e-8);
    assert.equal(result.collisions, reference.collisions);
    assert.equal(result.time, reference.time);
  }
});

test('palette follows the original five emotions and retains stable color indices', () => {
  assert.deepEqual(emotions.PALETTE.map(e => e.id), ['happiness', 'fear', 'disgust', 'anger', 'sadness']);
  assert.deepEqual(emotions.DISPLAY_ORDER.map(i => emotions.PALETTE[i].label),
    ['Happiness', 'Sadness', 'Anger', 'Fear', 'Disgust']);
  assert.equal(emotions.confirmedEmotion({ color: 0, emotion: 'happiness' }).label, 'Happiness');
  assert.equal(emotions.confirmedEmotion({ color: 0, emotion: 'joy' }).label, 'Happiness');
  assert.equal(emotions.confirmedEmotion({ color: 4, emotion: 'sadness' }).label, 'Sadness');
});

test('previous color-only records do not acquire an emotion without user selection', () => {
  for (const color of [0, 1, 2, 3, 4]) assert.equal(emotions.confirmedEmotion({ color }), null);
  assert.equal(emotions.confirmedEmotion({ color: 4, emotion: 'joy' }), null);
  assert.equal(emotions.confirmedEmotion(null), null);
  assert.equal(emotions.confirmedEmotion({ color: 42, emotion: 'joy' }), null);
});
