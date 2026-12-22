/* One continuous sphere identity: wall queue -> open gate -> curved rail -> bowl.
 * Equal spheres roll under gravity. Queue contacts are dissipative (restitution 0).
 */
(function (root) {
  'use strict';

  function create(physics, shelves) {
    const shelf = shelves[0];
    const radius = shelf.radius;
    if (Math.abs(radius - physics.CONFIG.radius) > 1e-8
      || Math.hypot(shelf.end.x - physics.CONFIG.rampStart.x,
        shelf.end.y - physics.CONFIG.rampStart.y) > 1e-8) {
      throw new Error('The feeder and curved rail must share their radius and contact point.');
    }
    const entry = physics.rampAtDistance(0);
    if (Math.hypot(entry.tangent.x - shelf.tangent.x,
      entry.tangent.y - shelf.tangent.y) > 1e-8) {
      throw new Error('The gate must preserve the outgoing tangent.');
    }
    let serial = shelf.balls.length;
    let active = null;
    let queue = shelf.balls.map((ball, index) => ({
      ...ball, id: 'feeder-' + index, color: (index * 3) % 5, speed: 0, angle: 0,
    }));
    const acceleration = (5 / 7) * physics.CONFIG.gravity * shelf.tangent.y
      - physics.CONFIG.rollingResistance;

    function locate(ball) {
      ball.contact = {
        x: shelf.start.x + shelf.tangent.x * ball.distance,
        y: shelf.start.y + shelf.tangent.y * ball.distance,
      };
      ball.x = ball.contact.x + shelf.normal.x * radius;
      ball.y = ball.contact.y + shelf.normal.y * radius;
    }

    function begin() {
      if (active && active.mode !== 'settled') return null;
      const source = queue.pop();
      active = physics.create();
      Object.assign(active, {
        mode: 'feed', x: source.x, y: source.y,
        id: source.id, color: source.color, angle: source.angle,
        feedDistance: source.distance, speed: 0, angularVelocity: 0,
      });
      const replacement = {
        id: 'feeder-' + serial, color: (serial * 3) % 5, radius,
        distance: queue[0].distance - radius * 2, speed: 0, angle: 0,
      };
      serial += 1;
      locate(replacement);
      queue.unshift(replacement);
      return active;
    }

    function gateOpen() {
      if (!active) return false;
      if (active.mode === 'feed') return true;
      if (active.mode !== 'ramp') return false;
      const forward = (active.x - shelf.end.x) * shelf.tangent.x
        + (active.y - shelf.end.y) * shelf.tangent.y;
      return forward < radius + 2;
    }

    function step(dt = physics.CONFIG.step) {
      if (!active) return;
      if (active.mode === 'feed') {
        const previous = active.feedDistance;
        active.feedDistance = Math.min(shelf.length,
          previous + active.speed * dt + 0.5 * acceleration * dt * dt);
        active.speed += acceleration * dt;
        active.angle += (active.feedDistance - previous) / radius;
        active.angularVelocity = active.speed / radius;
        active.x = shelf.start.x + shelf.tangent.x * active.feedDistance
          + shelf.normal.x * radius;
        active.y = shelf.start.y + shelf.tangent.y * active.feedDistance
          + shelf.normal.y * radius;
        active.vx = shelf.tangent.x * active.speed;
        active.vy = shelf.tangent.y * active.speed;
        active.time += dt;
        if (active.feedDistance >= shelf.length) {
          active.mode = 'ramp';
          active.distance = 0;
          active.rotationOffset = active.angle;
        }
      } else physics.step(active, dt);
      // A two-finger escapement releases exactly one sphere. The rear finger
      // holds the queue until the selected sphere clears the front gate.
      const frontLimit = gateOpen() ? shelf.length - radius * 3 : shelf.length - radius;
      for (let i = queue.length - 1; i >= 0; i -= 1) {
        const ball = queue[i];
        const previous = ball.distance;
        const limit = i === queue.length - 1 ? frontLimit : queue[i + 1].distance - radius * 2;
        ball.distance += ball.speed * dt + 0.5 * acceleration * dt * dt;
        ball.speed += acceleration * dt;
        if (ball.distance >= limit) {
          ball.distance = limit;
          ball.speed = i === queue.length - 1
            ? (active.mode === 'feed' ? active.speed : 0) : queue[i + 1].speed;
        }
        ball.angle += (ball.distance - previous) / radius;
        locate(ball);
      }
    }

    function finish() {
      if (!active) return;
      for (let i = 0; i < 240 * 20 && active.mode !== 'settled'; i += 1) step();
      if (active.mode !== 'settled') throw new Error('The dispenser did not settle.');
    }

    function cancel() {
      finish();
      active = null;
    }

    return { begin, step, finish, cancel, gateOpen, get queue() { return queue; },
      get active() { return active; }, shelf };
  }

  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryDispenser = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
