const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const lighting = require('../docs/orb-lighting.js');
const physics = require('../docs/orb-physics.js');
const emotions = require('../docs/memory-emotions.js');
const centre = physics.CONFIG.bowlCenter;
const restingY = physics.CONFIG.bowlY - physics.CONFIG.radius;

test('sphere highlights consistently face the upper-left key light', () => {
  for (const point of [{ x: 65, y: 80 }, { x: 280, y: 168 }, { x: centre, y: restingY }]) {
    const light = lighting.sphereLight(point.x, point.y, physics.CONFIG.radius);
    assert.ok(light.gradientX < 50 && light.gradientY < 50);
    assert.ok(light.highlightX < 0 && light.highlightY < 0);
    assert.ok(Math.hypot(light.highlightX, light.highlightY) < physics.CONFIG.radius);
    assert.ok(light.intensity > 0 && light.intensity <= 1);
  }
});

test('cast shadow follows a light ray and lies on the bowl surface', () => {
  const state = { x: centre, y: restingY - 30, mode: 'flight' };
  const shadow = lighting.bowlShadow(state, physics.CONFIG);
  assert.equal(shadow.visible, true);
  assert.ok(shadow.x > state.x, 'an upper-left light casts a shadow to the right');
  const surface = physics.bowlSurface(shadow.x);
  assert.ok(Math.abs(shadow.y - surface.y) < 1e-8);
  const support = { x: centre, y: physics.CONFIG.bowlY - 30 };
  const fromLight = { x: shadow.x - lighting.KEY_LIGHT.x, y: shadow.y - lighting.KEY_LIGHT.y };
  const throughSphere = { x: support.x - lighting.KEY_LIGHT.x,
    y: support.y - lighting.KEY_LIGHT.y };
  assert.ok(Math.abs(fromLight.x * throughSphere.y - fromLight.y * throughSphere.x) < 1e-7);
});

test('a landing tightens and darkens the shadow rather than creating a floating patch', () => {
  const airborne = lighting.bowlShadow({ x: centre, y: restingY - 30, mode: 'flight' }, physics.CONFIG);
  const resting = lighting.bowlShadow({ x: centre, y: restingY, mode: 'settled' }, physics.CONFIG);
  assert.ok(resting.blur < airborne.blur);
  assert.ok(resting.radiusX < airborne.radiusX);
  assert.ok(resting.opacity > airborne.opacity);
  assert.ok(resting.contactOpacity > airborne.contactOpacity);
  assert.equal(resting.contactY, 310);
  assert.equal(airborne.contactY, airborne.y);
  assert.equal(resting.bounceY, 310);
});

test('rail phase hides bowl shadows and leaves only the rail contact shadow to the renderer', () => {
  const shadow = lighting.bowlShadow(physics.create(), physics.CONFIG);
  assert.equal(shadow.visible, false);
  assert.equal(shadow.opacity, 0);
  assert.equal(shadow.contactOpacity, 0);
});

test('current UI and emotion labels contain English copy without Korean strings or Joy labels', () => {
  const html = fs.readFileSync(path.join(__dirname, '../docs/memory-room.html'), 'utf8');
  assert.ok(!/[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/u.test(html));
  assert.ok(!/\bJoy\b/.test(html));
  for (const emotion of emotions.PALETTE) {
    assert.match(emotion.label, /^[A-Za-z]+$/);
    assert.ok(!Object.hasOwn(emotion, 'korean'));
  }
  assert.equal(emotions.PALETTE[0].label, 'Happiness');
});
