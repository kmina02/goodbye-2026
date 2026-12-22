const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '../docs/memory-room.html'), 'utf8');
const paths = [...html.matchAll(/^'(M[^']+)'/gm)].map(match => match[1]);
const fractions = JSON.parse(html.match(/const SLOT_FRACTIONS = (\[[\s\S]*?\]);/)[1]);
const radius = Number(html.match(/const TRAY_ORB_RADIUS = (\d+)/)[1]);

// Independently sample SVG cubic segments to verify geometric packing without a browser.
function samplePath(data) {
  const tokens = data.match(/[MCLZ]|-?\d+(?:\.\d+)?/g);
  const points = [];
  let cursor = 0;
  let x = 0;
  let y = 0;
  let origin;
  while (cursor < tokens.length) {
    const command = tokens[cursor++];
    if (command === 'M' || command === 'L') {
      x = Number(tokens[cursor++]);
      y = Number(tokens[cursor++]);
      if (command === 'M') origin = { x, y };
      points.push({ x, y });
    } else if (command === 'Z') {
      points.push(origin);
    } else if (command === 'C') {
      const [x1, y1, x2, y2, x3, y3] = tokens.slice(cursor, cursor + 6).map(Number);
      cursor += 6;
      for (let sample = 1; sample <= 300; sample += 1) {
        const t = sample / 300;
        const u = 1 - t;
        points.push({
          x: u ** 3 * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3,
          y: u ** 3 * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3,
        });
      }
      x = x3;
      y = y3;
    } else throw new Error('Unsupported path command: ' + command);
  }
  const lengths = [0];
  for (let i = 1; i < points.length; i += 1) {
    lengths[i] = lengths[i - 1]
      + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return fraction => {
    const target = lengths.at(-1) * fraction;
    for (let i = 1; i < lengths.length; i += 1) {
      if (lengths[i] < target) continue;
      const weight = (target - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
      return {
        x: points[i - 1].x + (points[i].x - points[i - 1].x) * weight,
        y: points[i - 1].y + (points[i].y - points[i - 1].y) * weight,
      };
    }
    return points.at(-1);
  };
}

const positions = paths.flatMap((data, digit) => fractions[digit].map(samplePath(data)));

test('2026 has exactly 20 unique positions arranged 5 / 5 / 5 / 5', () => {
  assert.deepEqual(fractions.map(values => values.length), [5, 5, 5, 5]);
  assert.equal(positions.length, 20);
  assert.equal(new Set(positions.map(point => JSON.stringify(point))).size, 20);
});

test('larger collected orbs fill the grooves without overlapping or leaving the viewBox', () => {
  assert.ok(radius * 2 / 44 >= 0.95, 'sphere diameter should fill at least 95% of the groove');
  for (let i = 0; i < positions.length; i += 1) {
    const a = positions[i];
    assert.ok(a.x - radius >= 0 && a.x + radius <= 620);
    assert.ok(a.y - radius >= 0 && a.y + radius <= 205);
    for (let j = i + 1; j < positions.length; j += 1) {
      const b = positions[j];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(distance >= radius * 2,
        `Memory ${i + 1} overlaps memory ${j + 1}: ${distance.toFixed(2)}`);
    }
  }
});
