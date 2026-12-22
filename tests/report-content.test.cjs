const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../docs/report-content.js');
const fs = require('node:fs');
const path = require('node:path');
const { buildImagePdfPages } = require('../docs/keepsake-pdf.js');
const zip = require('../docs/share-zip.js');
const questions = Array.from({ length: 20 }, (_, index) => 'Question ' + (index + 1) + '?');
const records = Object.fromEntries(questions.map((_, index) => [index,
  { text: 'My full private answer ' + index, color: index % 5 }]));

test('private PDF model includes all twenty questions and all full answers in fixed question order', () => {
  const journal = content.privateJournal(questions, records);
  assert.equal(journal.length, 20);
  journal.forEach((entry, index) => {
    assert.equal(entry.question, questions[index]);
    assert.equal(entry.answer, records[index].text);
    assert.equal(entry.index, index);
  });
  assert.equal(journal[0].questionId, 'G01');
  assert.equal(journal[19].questionId, 'S10');
});

test('selected share cards exclude unselected answers and never contain the full-answer field', () => {
  const cards = content.shareCards(questions, records,
    { theme: 'rose', entries: { 4: { included: true, excerpt: 'Only these words.' },
      5: { included: false, excerpt: 'Excluded words.' } } });
  assert.equal(cards.length, 1);
  assert.equal(cards[0].excerpt, 'Only these words.');
  assert.equal(cards[0].question, questions[4]);
  assert.ok(!JSON.stringify(cards).includes('My full private answer'));
  assert.ok(!JSON.stringify(cards).includes('Excluded words'));
  assert.ok(!Object.hasOwn(cards[0], 'answer'));
});

test('an empty selection exports no answers and invalid excerpts cannot be silently truncated', () => {
  assert.deepEqual(content.shareCards(questions, records, { theme: 'plum', entries: {} }), []);
  for (const excerpt of ['', 'x'.repeat(221)]) {
    assert.throws(() => content.shareCards(questions, records,
      { theme: 'plum', entries: { 0: { included: true, excerpt } } }));
  }
  assert.throws(() => content.privateJournal(questions, { 0: records[0] }));
});

test('pagination preserves long Unicode answers, blank paragraphs and the last answer without clipping', () => {
  const long = ('한 해의 기억 🌷 together\n\n').repeat(100);
  const updated = { ...records, 0: { ...records[0], text: long },
    19: { ...records[19], text: 'THE VERY LAST PRIVATE ANSWER' } };
  const entries = content.privateJournal(questions, updated);
  const pages = content.paginate(entries, text => Array.from(text).length * 15);
  assert.ok(pages.length > 3);
  const items = pages.flat();
  for (let index = 0; index < 20; index += 1) {
    const answer = items.filter(item => item.index === index && item.type === 'answer')
      .map(item => item.text).join('');
    assert.equal(answer, updated[index].text.replaceAll('\n', ''));
  }
  assert.ok(items.some(item => item.text.includes('CONTINUED')));
  assert.ok(items.every(item => item.y >= 160 && item.y <= 1415));
  assert.ok(items.some(item => item.text === 'THE VERY LAST PRIVATE ANSWER'));
});

test('multi-page PDF has correct page-tree entries and cross-reference offsets', () => {
  const jpeg = new Uint8Array(fs.readFileSync(path.join(__dirname,
    '../docs/samples/goodbye-2026-sample-story.jpg')));
  const bytes = buildImagePdfPages([{ jpeg, width: 1080, height: 1920 },
    { jpeg, width: 1080, height: 1920 }]);
  const text = Buffer.from(bytes).toString('latin1');
  assert.match(text, /\/Kids \[3 0 R 6 0 R\] \/Count 2/);
  const xref = Number(text.match(/startxref\n(\d+)/)[1]);
  const entries = text.slice(xref).split('\n').slice(3, 11);
  entries.forEach((entry, index) => {
    const offset = Number(entry.slice(0, 10));
    assert.equal(text.slice(offset, offset + 7), `${index + 1} 0 obj`);
  });
  fs.writeFileSync('/tmp/goodbye-multipage-check.pdf', bytes);
});

test('selected image ZIP stores only approved filenames and payloads', () => {
  const files = [{ name: '2026-G05-square.png', bytes: new Uint8Array([1, 2, 3]) },
    { name: '2026-S10-square.png', bytes: new Uint8Array([7, 8, 9]) }];
  const bytes = zip.build(files);
  fs.writeFileSync('/tmp/goodbye-selected-images-check.zip', bytes);
  assert.equal(new DataView(bytes.buffer).getUint32(0, true), 0x04034b50);
  assert.throws(() => zip.build([{ name: '../private.txt', bytes: new Uint8Array() }]));
});
