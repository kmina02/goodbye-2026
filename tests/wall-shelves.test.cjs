const test = require('node:test');
const assert = require('node:assert/strict');
const { buildWall, packShelf, RADIUS, GRAVITY } = require('../docs/wall-shelves.js');
const wall = buildWall();
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7);

test('a six-sphere feeder connects to three full sixteen-sphere background rails', () => {
  assert.equal(wall.length, 4);
  assert.deepEqual(wall.map(shelf => shelf.balls.length), [6, 16, 16, 16]);
  for (const shelf of wall) assert.ok(shelf.occupancy >= 0.96 && shelf.occupancy <= 1);
});

test('every sphere touches the incline exactly one radius above its contact point', () => {
  for (const shelf of wall) {
    assert.ok(shelf.normal.y < 0, 'support normals must face upward');
    for (const ball of shelf.balls) {
      const x = ball.x - ball.contact.x;
      const y = ball.y - ball.contact.y;
      close(Math.hypot(x, y), RADIUS);
      close(x * shelf.tangent.x + y * shelf.tangent.y, 0);
      close(x * shelf.normal.x + y * shelf.normal.y, RADIUS);
    }
  }
});

test('neighbouring balls touch and the last ball rests against a physical end stop', () => {
  for (const shelf of wall) {
    for (let i = 1; i < shelf.balls.length; i += 1) {
      const a = shelf.balls[i - 1];
      const b = shelf.balls[i];
      close(Math.hypot(a.x - b.x, a.y - b.y), RADIUS * 2);
    }
    const last = shelf.balls.at(-1);
    close((shelf.end.x - last.x) * shelf.tangent.x
      + (shelf.end.y - last.y) * shelf.tangent.y, RADIUS);
    assert.ok(shelf.balls[0].distance >= RADIUS);
  }
});

test('gravity, rail normal and neighbour contact forces balance for both slope directions', () => {
  assert.ok(wall.some(shelf => shelf.tangent.x < 0));
  assert.ok(wall.some(shelf => shelf.tangent.x > 0));
  for (const shelf of wall) {
    for (const ball of shelf.balls) {
      const contact = ball.upslopeContactForce - ball.downhillContactForce;
      close(ball.normalForce * shelf.normal.x + contact * shelf.tangent.x, 0);
      close(GRAVITY + ball.normalForce * shelf.normal.y + contact * shelf.tangent.y, 0);
    }
    close(shelf.stopForce, shelf.balls.length * GRAVITY * shelf.tangent.y);
  }
});

test('balls on separate rows never overlap and all spheres remain inside the room', () => {
  const balls = wall.flatMap(shelf => shelf.balls);
  for (let i = 0; i < balls.length; i += 1) {
    const a = balls[i];
    assert.ok(a.x - RADIUS >= 0 && a.x + RADIUS <= 600);
    assert.ok(a.y - RADIUS >= 0 && a.y + RADIUS <= 360);
    for (let j = i + 1; j < balls.length; j += 1) {
      const b = balls[j];
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= RADIUS * 2 - 1e-7);
    }
  }
});

test('overfilled or uphill-ended rails are rejected', () => {
  assert.throws(() => packShelf({ start: { x: 0, y: 0 }, end: { x: 100, y: 10 },
    radius: 20, count: 3 }), RangeError);
  assert.throws(() => packShelf({ start: { x: 0, y: 10 }, end: { x: 100, y: 0 } }), RangeError);
  assert.throws(() => packShelf({ start: { x: 0, y: 0 }, end: { x: 0, y: 0 } }), RangeError);
});
