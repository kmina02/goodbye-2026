const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildImagePdf } = require('../docs/keepsake-pdf.js');
const jpeg = new Uint8Array(fs.readFileSync(path.join(__dirname,
  '../docs/samples/goodbye-2026-sample-story.jpg')));

test('PDF byte offsets and image stream lengths are valid even with binary JPEG data', () => {
  const pdf = buildImagePdf(jpeg, 1080, 1920);
  const text = Buffer.from(pdf).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.match(text, /\/MediaBox \[0 0 540 960\]/);
  assert.match(text, /\/Width 1080 \/Height 1920/);
  const xref = Number(text.match(/startxref\n(\d+)/)[1]);
  assert.equal(text.slice(xref, xref + 4), 'xref');
  const entries = text.slice(xref).split('\n').slice(3, 8);
  entries.forEach((entry, index) => {
    const offset = Number(entry.slice(0, 10));
    assert.equal(text.slice(offset, offset + 7), `${index + 1} 0 obj`);
  });
  const imageStart = text.indexOf('stream\n', text.indexOf('4 0 obj')) + 7;
  assert.deepEqual(pdf.slice(imageStart, imageStart + jpeg.length), jpeg);
  fs.writeFileSync('/tmp/goodbye-browser-pdf-check.pdf', pdf);
});

test('PDF builder rejects non-JPEG images and invalid dimensions', () => {
  assert.throws(() => buildImagePdf(new Uint8Array([0, 1, 2, 3]), 1080, 1920), TypeError);
  assert.throws(() => buildImagePdf(jpeg, 0, 1920), RangeError);
  assert.throws(() => buildImagePdf(jpeg, 1080, -1), RangeError);
});
