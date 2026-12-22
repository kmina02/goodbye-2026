/* Static equilibrium of a single-file queue of equal spheres on an incline.
 * Gravity is balanced by the rail normal, neighbouring spheres and the end stop.
 * Coordinates describe the top contact surface, not the middle of a painted rail.
 */
(function (root) {
  'use strict';

  const ROWS = Object.freeze([
    Object.freeze({ start: { x: 12, y: 62 }, end: { x: 222, y: 90 } }),
    Object.freeze({ start: { x: 588, y: 150 }, end: { x: 12, y: 185 } }),
    Object.freeze({ start: { x: 12, y: 230 }, end: { x: 588, y: 257 } }),
    Object.freeze({ start: { x: 588, y: 305 }, end: { x: 12, y: 335 } }),
  ]);
  const RADIUS = 17.5;
  const GRAVITY = 980;

  function packShelf({ start, end, radius = RADIUS, count, gravity = GRAVITY }) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    if (!Number.isFinite(length) || length <= 0 || radius <= 0 || !Number.isFinite(radius)) {
      throw new RangeError('A shelf needs a finite rail and a positive sphere radius.');
    }
    if (dy < 0) throw new RangeError('The end stop must be at the downhill end of the rail.');
    const capacity = Math.floor((length + 1e-8) / (radius * 2));
    const total = count === undefined ? capacity : count;
    if (!Number.isInteger(total) || total < 0 || total > capacity) {
      throw new RangeError('The requested spheres do not fit inside this rail.');
    }
    const tangent = { x: dx / length, y: dy / length };
    const normal = tangent.x >= 0
      ? { x: tangent.y, y: -tangent.x }
      : { x: -tangent.y, y: tangent.x };
    const downhillGravity = gravity * tangent.y;
    const balls = Array.from({ length: total }, (_, index) => {
      const distance = length - radius - (total - 1 - index) * 2 * radius;
      const contact = {
        x: start.x + tangent.x * distance,
        y: start.y + tangent.y * distance,
      };
      return {
        index, radius, distance, contact,
        x: contact.x + normal.x * radius,
        y: contact.y + normal.y * radius,
        normalForce: gravity * Math.abs(tangent.x),
        upslopeContactForce: index * downhillGravity,
        downhillContactForce: (index + 1) * downhillGravity,
      };
    });
    return {
      start, end, length, radius, tangent, normal, balls,
      stopForce: total * downhillGravity,
      occupancy: total * 2 * radius / length,
    };
  }

  function buildWall() {
    return ROWS.map(row => packShelf(row));
  }

  const api = { ROWS, RADIUS, GRAVITY, packShelf, buildWall };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryWallShelves = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
