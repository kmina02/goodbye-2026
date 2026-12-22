/* Lightweight 2.5D lighting: a fixed upper-left key, sphere half-vector highlight,
 * and projected soft shadows on the receiving bowl. This is not a ray tracer.
 */
(function (root) {
  'use strict';

  const KEY_LIGHT = Object.freeze({ x: -90, y: -60, z: 180, size: 36 });
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function sphereLight(x, y, radius = 24, light = KEY_LIGHT) {
    const dx = light.x - x;
    const dy = light.y - y;
    const length = Math.hypot(dx, dy, light.z);
    const direction = { x: dx / length, y: dy / length, z: light.z / length };
    // The viewer is in front of the scene; specular response uses the half vector.
    const halfLength = Math.hypot(direction.x, direction.y, direction.z + 1);
    return {
      gradientX: 50 + 32 * direction.x,
      gradientY: 50 + 32 * direction.y,
      highlightX: radius * direction.x / halfLength,
      highlightY: radius * direction.y / halfLength,
      intensity: clamp(180000 / (length * length), 0.3, 1),
    };
  }

  function bowlShadow(state, config, light = KEY_LIGHT) {
    const { bowlCenter, bowlY, bowlRadius, radius } = config;
    const surfaceY = bowlY - (state.x - bowlCenter) ** 2 / (2 * bowlRadius);
    const slope = -(state.x - bowlCenter) / bowlRadius;
    const normalLength = Math.hypot(slope, 1);
    // The support point, rather than the centre, keeps a resting shadow in contact.
    const supportX = state.x - radius * slope / normalLength;
    const supportY = state.y + radius / normalLength;
    const dx = supportX - light.x;
    const dy = supportY - light.y;
    const delta = supportX - bowlCenter;
    const a = dx * dx / (2 * bowlRadius);
    const b = dy + delta * dx / bowlRadius;
    const c = supportY - bowlY + delta * delta / (2 * bowlRadius);
    const discriminant = Math.max(0, b * b - 4 * a * c);
    const rayDistance = a > 1e-8
      ? Math.max(0, (-b + Math.sqrt(discriminant)) / (2 * a))
      : Math.max(0, -c / (b || 1));
    const x = supportX + rayDistance * dx;
    const y = bowlY - (x - bowlCenter) ** 2 / (2 * bowlRadius);
    const height = Math.max(0, (surfaceY - state.y) / normalLength - radius);
    const visible = !['feed', 'ramp'].includes(state.mode) && x >= config.bowlLeft && x <= config.bowlRight;
    return {
      x, y, height, visible,
      radiusX: radius * (0.85 + height * 0.005),
      radiusY: 4 + height * 0.025,
      blur: 1.5 + height * 0.045,
      opacity: visible ? 0.48 / (1 + height * 0.025) : 0,
      contactX: x,
      contactY: y,
      bounceX: state.x,
      bounceY: surfaceY,
      contactOpacity: visible ? 0.28 / (1 + height * 0.12) : 0,
      bounceOpacity: visible ? 0.1 / (1 + height * height / 900) : 0,
    };
  }

  const api = { KEY_LIGHT, sphereLight, bowlShadow };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryOrbLighting = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
