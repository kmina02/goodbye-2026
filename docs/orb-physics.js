/* A rolling solid sphere, then ballistic flight and a damped receiving bowl.
 * Coordinates are in the machine's 600 × 360 SVG space; seconds are simulation time.
 * No DOM dependencies: the same solver can be exercised in Node and in the page.
 */
(function (root) {
  'use strict';

  const CONFIG = Object.freeze({
    radius: 17.5,
    gravity: 980,
    rampStart: { x: 222, y: 90 },
    rampEnd: { x: 330, y: 198 },
    rampControl1: { x: 252, y: 94 },
    rampControl2: { x: 250, y: 185 },
    bowlCenter: 435,
    bowlY: 310,
    bowlRadius: 175,
    bowlLeft: 320,
    bowlRight: 575,
    restitution: 0.36,
    friction: 0.2,
    rollingResistance: 8,
    bowlDamping: 2.2,
    step: 1 / 240,
  });

  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const dot = (a, b) => a.x * b.x + a.y * b.y;
  const normalize = (v) => {
    const length = Math.hypot(v.x, v.y);
    return { x: v.x / length, y: v.y / length };
  };

  const rampCache = new WeakMap();

  function rampPoint(t, config = CONFIG) {
    const a = config.rampStart;
    const b = config.rampControl1;
    const c = config.rampControl2;
    const d = config.rampEnd;
    const u = 1 - t;
    const point = {
      x: u ** 3 * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t ** 3 * d.x,
      y: u ** 3 * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t ** 3 * d.y,
    };
    const derivative = {
      x: 3 * u * u * (b.x - a.x) + 6 * u * t * (c.x - b.x) + 3 * t * t * (d.x - c.x),
      y: 3 * u * u * (b.y - a.y) + 6 * u * t * (c.y - b.y) + 3 * t * t * (d.y - c.y),
    };
    const second = {
      x: 6 * u * (c.x - 2 * b.x + a.x) + 6 * t * (d.x - 2 * c.x + b.x),
      y: 6 * u * (c.y - 2 * b.y + a.y) + 6 * t * (d.y - 2 * c.y + b.y),
    };
    const tangent = normalize(derivative);
    const normal = { x: tangent.y, y: -tangent.x };
    const curvature = (derivative.x * second.y - derivative.y * second.x)
      / Math.pow(derivative.x ** 2 + derivative.y ** 2, 1.5);
    return {
      surface: point, tangent, normal, curvature,
      x: point.x + config.radius * normal.x,
      y: point.y + config.radius * normal.y,
    };
  }

  function rampGeometry(config = CONFIG) {
    if (rampCache.has(config)) return rampCache.get(config);
    const samples = [];
    let length = 0;
    for (let i = 0; i <= 600; i += 1) {
      const sample = rampPoint(i / 600, config);
      if (i > 0) length += Math.hypot(sample.x - samples[i - 1].x,
        sample.y - samples[i - 1].y);
      samples.push({ ...sample, t: i / 600, distance: length });
    }
    const result = {
      length, samples,
      tangent: samples[0].tangent,
      normal: samples[0].normal,
    };
    rampCache.set(config, result);
    return result;
  }

  function rampAtDistance(distance, config = CONFIG) {
    const ramp = rampGeometry(config);
    const target = clamp(distance, 0, ramp.length);
    let low = 0;
    let high = ramp.samples.length - 1;
    while (high - low > 1) {
      const middle = Math.floor((low + high) / 2);
      if (ramp.samples[middle].distance < target) low = middle;
      else high = middle;
    }
    const a = ramp.samples[low];
    const b = ramp.samples[high];
    const weight = (target - a.distance) / (b.distance - a.distance || 1);
    return rampPoint(a.t + (b.t - a.t) * weight, config);
  }

  function rampPath(config = CONFIG) {
    const { rampStart: a, rampControl1: b, rampControl2: c, rampEnd: d } = config;
    return `M${a.x} ${a.y} C${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`;
  }

  function bowlSurface(x, config = CONFIG) {
    const dx = x - config.bowlCenter;
    const slope = -dx / config.bowlRadius;
    const tangent = normalize({ x: 1, y: slope });
    return {
      x,
      y: config.bowlY - dx * dx / (2 * config.bowlRadius),
      tangent,
      normal: { x: tangent.y, y: -tangent.x },
    };
  }

  function nearestBowlPoint(x, y, config = CONFIG) {
    let contactX = clamp(x, config.bowlLeft, config.bowlRight);
    // Newton iteration for the closest point on the parabolic receiving surface.
    for (let i = 0; i < 6; i += 1) {
      const p = bowlSurface(contactX, config);
      const slope = -(contactX - config.bowlCenter) / config.bowlRadius;
      const derivative = 1 + slope * slope - (p.y - y) / config.bowlRadius;
      const error = contactX - x + (p.y - y) * slope;
      contactX = clamp(contactX - error / derivative, config.bowlLeft, config.bowlRight);
    }
    return bowlSurface(contactX, config);
  }

  function create(config = CONFIG) {
    const ramp = rampGeometry(config);
    return {
      mode: 'ramp',
      x: config.rampStart.x + ramp.normal.x * config.radius,
      y: config.rampStart.y + ramp.normal.y * config.radius,
      vx: 0,
      vy: 0,
      distance: 0,
      speed: 0,
      angularVelocity: 0,
      angle: 0,
      collisions: 0,
      time: 0,
      quietTime: 0,
      contactX: config.bowlCenter,
    };
  }

  function step(state, dt = CONFIG.step, config = CONFIG) {
    if (state.mode === 'settled') return state;
    state.time += dt;
    const r = config.radius;
    if (state.mode === 'ramp') {
      const ramp = rampGeometry(config);
      const point = rampAtDistance(state.distance, config);
      const centreCurvature = point.curvature / (1 + r * point.curvature);
      const supportForce = config.gravity * point.tangent.x
        - state.speed * state.speed * centreCurvature;
      if (supportForce < 0) {
        state.mode = 'flight';
        return state;
      }
      // I = 2/5 mr²; the tangent and gravity component change along the curve.
      const acceleration = (5 / 7) * config.gravity * point.tangent.y
        - config.rollingResistance;
      const travel = state.speed * dt + 0.5 * acceleration * dt * dt;
      const previousDistance = state.distance;
      state.distance = clamp(state.distance + travel, 0, ramp.length);
      const next = rampAtDistance(state.distance, config);
      // Work-energy update avoids adding energy when the last integration step
      // is clipped at the lip, and accounts for curvature within each step.
      const travelled = state.distance - previousDistance;
      state.speed = Math.sqrt(Math.max(0, state.speed * state.speed
        + (10 / 7) * config.gravity * (next.y - point.y)
        - 2 * config.rollingResistance * travelled));
      state.angularVelocity = state.speed / r;
      state.angle = (state.rotationOffset || 0) + state.distance / r;
      state.x = next.x;
      state.y = next.y;
      state.vx = state.speed * next.tangent.x;
      state.vy = state.speed * next.tangent.y;
      if (state.distance >= ramp.length) state.mode = 'flight';
      return state;
    }
    if (state.mode === 'bowl') {
      const p = bowlSurface(state.contactX, config);
      let acceleration = (5 / 7) * config.gravity * p.tangent.y
        - config.bowlDamping * state.speed;
      const resistance = config.rollingResistance;
      if (Math.abs(state.speed) > 0.1) acceleration -= Math.sign(state.speed) * resistance;
      else if (Math.abs(acceleration) <= resistance) acceleration = 0;
      else acceleration -= Math.sign(acceleration) * resistance;
      const nextSpeed = state.speed + acceleration * dt;
      state.speed = nextSpeed;
      // Arc-length velocity converted to the parabola's contact coordinate.
      // The centre curve is offset by r from the surface (sphere curvature matters).
      const slope = -(state.contactX - config.bowlCenter) / config.bowlRadius;
      const curvature = (1 / config.bowlRadius) / Math.pow(1 + slope * slope, 1.5);
      const centreScale = Math.max(0.1, 1 - r * curvature);
      state.contactX += state.speed * p.tangent.x * dt / centreScale;
      const next = bowlSurface(state.contactX, config);
      state.x = next.x + next.normal.x * r;
      state.y = next.y + next.normal.y * r;
      state.vx = state.speed * next.tangent.x;
      state.vy = state.speed * next.tangent.y;
      state.angularVelocity = state.speed / r;
      state.angle += state.angularVelocity * dt;
      if (Math.abs(state.speed) < 3 && Math.abs(state.x - config.bowlCenter) < 2.5) {
        state.quietTime += dt;
        if (state.quietTime > 0.2) {
          state.mode = 'settled';
          state.vx = 0;
          state.vy = 0;
          state.speed = 0;
          state.angularVelocity = 0;
        }
      } else state.quietTime = 0;
      return state;
    }
    // Free flight. Semi-implicit integration, with a fixed 240 Hz step.
    state.vy += config.gravity * dt;
    state.x += state.vx * dt;
    state.y += state.vy * dt;
    state.angle += state.angularVelocity * dt;
    if (state.x < config.bowlLeft - r || state.x > config.bowlRight + r) return state;
    const p = nearestBowlPoint(state.x, state.y, config);
    const offset = { x: state.x - p.x, y: state.y - p.y };
    const distance = dot(offset, p.normal);
    if (distance >= r) return state;
    state.x += p.normal.x * (r - distance);
    state.y += p.normal.y * (r - distance);
    const normalSpeed = state.vx * p.normal.x + state.vy * p.normal.y;
    if (normalSpeed >= 0) return state;
    state.collisions += 1;
    const normalImpulse = -(1 + config.restitution) * normalSpeed;
    state.vx += normalImpulse * p.normal.x;
    state.vy += normalImpulse * p.normal.y;
    const tangentSpeed = state.vx * p.tangent.x + state.vy * p.tangent.y;
    const slip = tangentSpeed - r * state.angularVelocity;
    const tangentImpulse = clamp(-slip / 3.5,
      -config.friction * normalImpulse, config.friction * normalImpulse);
    state.vx += tangentImpulse * p.tangent.x;
    state.vy += tangentImpulse * p.tangent.y;
    state.angularVelocity -= 2.5 * tangentImpulse / r;
    if (Math.abs(normalSpeed) < 30) {
      state.mode = 'bowl';
      state.contactX = p.x;
      state.speed = (state.vx * p.tangent.x + state.vy * p.tangent.y
        + 0.4 * r * state.angularVelocity) / 1.4;
    }
    return state;
  }

  const api = { CONFIG, create, step, rampGeometry, rampPoint, rampAtDistance,
    rampPath, bowlSurface, nearestBowlPoint };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryOrbPhysics = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
