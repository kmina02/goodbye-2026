const test = require('node:test');
const assert = require('node:assert/strict');
const state = require('../docs/journal-state.js');
const sample = count => Object.fromEntries(Array.from({ length: count }, (_, index) =>
  [index, { text: 'Kept memory ' + index, color: index % 5 }]));

test('six previously kept memories survive v1 migration and a v2 reload unchanged', () => {
  const old = sample(6);
  const loaded = state.read(JSON.stringify({ version: 1, records: old }));
  const restored = state.read(state.serialize(loaded));
  assert.deepEqual(restored.records, old);
  assert.equal(Object.keys(restored.records).length, 6);
});

test('unfinished writing resumes without becoming a seventh collected memory', () => {
  const saved = { records: sample(6), drafts: { 12: { text: 'Still writing 나의 기억 🌷', color: null } },
    current: 12, sharing: state.emptySharing() };
  const restored = state.read(state.serialize(saved));
  assert.equal(state.resumeQuestion(restored), 12);
  assert.equal(restored.drafts[12].text, saved.drafts[12].text);
  assert.equal(Object.keys(restored.records).length, 6);
});

test('share excerpts and palette persist separately from original answers', () => {
  const saved = { records: sample(6), drafts: {}, current: 0,
    sharing: { entries: { 0: { included: true, excerpt: 'A tiny chosen part.' } }, theme: 'rose', includeCover: false } };
  const restored = state.read(state.serialize(saved));
  assert.equal(restored.records[0].text, 'Kept memory 0');
  assert.equal(restored.sharing.entries[0].excerpt, 'A tiny chosen part.');
  assert.equal(restored.sharing.theme, 'rose');
});

test('unknown versions and corrupted drafts are rejected without a replacement value', () => {
  assert.throws(() => state.read(JSON.stringify({ version: 99, records: sample(6) })));
  const invalid = { records: sample(6), drafts: { 30: { text: 'Invalid', color: 0 } },
    current: null, sharing: state.emptySharing() };
  assert.throws(() => state.serialize(invalid));
  assert.throws(() => state.serialize({ ...invalid, drafts: { 1: { text: 'x'.repeat(5001), color: 0 } } }));
});

test('an empty stored value is a fresh room, with no shared answers selected', () => {
  const fresh = state.read(null);
  assert.deepEqual(fresh.records, {});
  assert.deepEqual(fresh.drafts, {});
  assert.deepEqual(fresh.sharing.entries, {});
  assert.equal(fresh.sharing.includeCover, false);
});

test('twenty-question migration keeps answers attached to their original prompts', () => {
  const state = require('../docs/journal-state.js');
  const original = { records: { 0: { text: 'First', color: 0 }, 10: { text: 'Removed', color: 1 },
    20: { text: 'Stayed', color: 2 }, 29: { text: 'Future', color: 3 } },
    drafts: { 21: { text: 'My values', color: null }, 15: { text: 'Old draft', color: 0 } },
    current: 21, sharing: state.emptySharing() };
  const before = JSON.stringify(original);
  const updated = state.migrateToTwenty(original);
  assert.deepEqual(Object.keys(updated.records), ['0', '10', '19']);
  assert.equal(updated.records[10].text, 'Stayed');
  assert.equal(updated.records[19].text, 'Future');
  assert.equal(updated.drafts[11].text, 'My values');
  assert.equal(updated.current, 11);
  assert.equal(JSON.stringify(original), before);
  assert.equal(state.migrateToTwenty({ ...original, current: 15 }).current, null);
  assert.deepEqual(state.read(state.serialize(updated)), updated);
});
