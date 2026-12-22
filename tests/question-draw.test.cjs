const test = require('node:test');
const assert = require('node:assert/strict');
const { createPicker } = require('../docs/question-draw.js');

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

const all = Array.from({ length: 30 }, (_, index) => index);

test('random draw visits all unanswered questions once before recycling skipped ones', () => {
  const picker = createPicker(seededRandom(27));
  const first = all.map(() => picker.next(all));
  assert.equal(new Set(first).size, 30);
  assert.deepEqual(first.slice().sort((a, b) => a - b), all);
  assert.notDeepEqual(first, all);
  const second = all.map(() => picker.next(all));
  assert.equal(new Set(second).size, 30);
  assert.notEqual(second[0], first.at(-1));
});

test('saved questions are removed immediately, including from the existing bag', () => {
  const picker = createPicker(seededRandom(84));
  const records = new Set([0, 3, 10, 29]);
  for (let i = 0; i < 26; i += 1) {
    const eligible = all.filter(id => !records.has(id));
    const drawn = picker.next(eligible);
    assert.ok(!records.has(drawn));
    records.add(drawn);
  }
  assert.equal(records.size, 30);
  assert.equal(picker.next([]), null);
});

test('recycled questions avoid immediately repeating a manually opened or skipped question', () => {
  const picker = createPicker(() => 0);
  const first = picker.next([1, 2, 3]);
  const second = picker.next([1, 2, 3], first);
  assert.notEqual(first, second);
  const manuallyOpened = picker.next([1, 2, 3], 1);
  assert.notEqual(manuallyOpened, 1);
});

test('a single unanswered question remains available and an empty collection never draws', () => {
  const picker = createPicker(seededRandom(3));
  assert.equal(picker.next([17]), 17);
  assert.equal(picker.next([17], 17), 17);
  assert.equal(picker.next([]), null);
  picker.reset();
  assert.equal(picker.next([4]), 4);
});

test('different seeded runs produce different orders without changing question identities', () => {
  const a = createPicker(seededRandom(1));
  const b = createPicker(seededRandom(2));
  assert.notDeepEqual(all.map(() => a.next(all)), all.map(() => b.next(all)));
});

test('invalid random sources are rejected rather than drawing nonexistent questions', () => {
  for (const value of [-0.1, 1, NaN, Infinity]) {
    const picker = createPicker(() => value);
    assert.throws(() => picker.next([1, 2]), RangeError);
  }
});
