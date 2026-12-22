const test = require('node:test');
const assert = require('node:assert/strict');
const physics = require('../docs/orb-physics.js');
const { buildWall } = require('../docs/wall-shelves.js');
const { create } = require('../docs/dispenser-system.js');
const close = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) < tolerance);

function system() { return create(physics, buildWall()); }

test('the actual front wall sphere is transferred with unchanged position, radius, identity and color', () => {
  const dispenser = system();
  const source = { ...dispenser.queue.at(-1) };
  const active = dispenser.begin();
  assert.equal(active.mode, 'feed');
  assert.equal(active.id, source.id);
  assert.equal(active.color, source.color);
  close(active.x, source.x);
  close(active.y, source.y);
  assert.equal(physics.CONFIG.radius, source.radius);
  assert.ok(!dispenser.queue.some(ball => ball.id === source.id));
  assert.equal(dispenser.begin(), null, 'a second draw cannot duplicate a moving sphere');
});

test('the wall outlet and curved rail share their position and tangent without a transfer jump', () => {
  const dispenser = system();
  const state = dispenser.begin();
  while (state.mode === 'feed') dispenser.step();
  const entry = physics.rampAtDistance(0);
  close(state.x, entry.x);
  close(state.y, entry.y);
  close(state.vx / state.speed, entry.tangent.x);
  close(state.vy / state.speed, entry.tangent.y);
  const previous = { ...state };
  dispenser.step();
  assert.ok(Math.hypot(state.x - previous.x, state.y - previous.y)
    <= (previous.speed + 3) * physics.CONFIG.step);
  close(state.angle - previous.angle, state.distance / physics.CONFIG.radius);
});

test('followers remain held while the selected sphere clears the gate, then roll one diameter', () => {
  const dispenser = system();
  const before = new Map(dispenser.queue.map(ball => [ball.id, { ...ball }]));
  const state = dispenser.begin();
  let sawHold = false;
  let sawRoll = false;
  for (let step = 0; step < 240 * 20 && state.mode !== 'settled'; step += 1) {
    dispenser.step();
    if (dispenser.gateOpen()) {
      sawHold = true;
      for (const ball of dispenser.queue) {
        if (before.has(ball.id)) close(ball.distance, before.get(ball.id).distance);
      }
    } else if (dispenser.queue.some(ball => ball.speed > 5)) sawRoll = true;
    for (let i = 1; i < dispenser.queue.length; i += 1) {
      const a = dispenser.queue[i - 1];
      const b = dispenser.queue[i];
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 2 * a.radius - 1e-7);
    }
    for (const ball of dispenser.queue) {
      assert.ok(Math.hypot(ball.x - state.x, ball.y - state.y)
        >= 2 * ball.radius - 1e-7, 'the released ball cannot overlap the queue');
    }
  }
  assert.equal(state.mode, 'settled');
  assert.ok(sawHold && sawRoll);
  assert.equal(dispenser.queue.length, before.size);
  for (const ball of dispenser.queue) {
    if (before.has(ball.id)) {
      close(ball.distance - before.get(ball.id).distance, 2 * ball.radius);
      close(ball.angle - before.get(ball.id).angle, 2);
    }
  }
});

test('the hidden upstream feed replenishes a thirty-draw session without reusing sphere identities', () => {
  const dispenser = system();
  const released = new Set();
  for (let draw = 0; draw < 30; draw += 1) {
    const state = dispenser.begin();
    assert.ok(!released.has(state.id));
    released.add(state.id);
    dispenser.finish();
    assert.equal(state.mode, 'settled');
    assert.equal(dispenser.queue.length, 6);
    close(dispenser.queue.at(-1).distance,
      dispenser.shelf.length - dispenser.shelf.radius);
  }
  assert.equal(released.size, 30);
});

test('cancellation and reduced-motion fast-forward leave a filled, motionless queue', () => {
  const dispenser = system();
  dispenser.begin();
  for (let i = 0; i < 50; i += 1) dispenser.step();
  dispenser.cancel();
  assert.equal(dispenser.active, null);
  assert.equal(dispenser.queue.length, 6);
  for (const ball of dispenser.queue) close(ball.speed, 0);
  const next = dispenser.begin();
  dispenser.finish();
  assert.equal(next.mode, 'settled');
});
