/* Paginated raster PDF. Page canvases support the user's Unicode font fallback.
 * Private journal pages and public share cards are prepared by separate callers.
 */
(function (root) {
  'use strict';
  function buildImagePdfPages(pages) {
    if (!Array.isArray(pages) || !pages.length) throw new TypeError('Expected PDF pages.');
    for (const { jpeg, width, height } of pages) {
      if (!(jpeg instanceof Uint8Array) || jpeg.length < 4 || jpeg[0] !== 255 || jpeg[1] !== 216
        || jpeg.at(-2) !== 255 || jpeg.at(-1) !== 217) throw new TypeError('Expected JPEG image bytes.');
      if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
        throw new RangeError('Expected positive integer image dimensions.');
      }
    }
    const encode = text => new TextEncoder().encode(text);
    const chunks = [], offsets = [0];
    let length = 0;
    function append(value) {
      const bytes = typeof value === 'string' ? encode(value) : value;
      chunks.push(bytes); length += bytes.length;
    }
    function object(id, content) {
      offsets[id] = length; append(id + ' 0 obj\n' + content + '\nendobj\n');
    }
    append('%PDF-1.4\n% Memory Room journal\n');
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    const ids = pages.map((_, index) => 3 + index * 3);
    object(2, '<< /Type /Pages /Kids [' + ids.map(id => id + ' 0 R').join(' ')
      + '] /Count ' + pages.length + ' >>');
    pages.forEach(({ jpeg, width, height }, index) => {
      const id = ids[index], pageWidth = 540;
      const pageHeight = Number((pageWidth * height / width).toFixed(4));
      object(id, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pageWidth + ' ' + pageHeight
        + '] /Resources << /XObject << /Im0 ' + (id + 1) + ' 0 R >> >> /Contents ' + (id + 2) + ' 0 R >>');
      offsets[id + 1] = length;
      append((id + 1) + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + width + ' /Height '
        + height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '
        + jpeg.length + ' >>\nstream\n');
      append(jpeg); append('\nendstream\nendobj\n');
      const content = 'q\n' + pageWidth + ' 0 0 ' + pageHeight + ' 0 0 cm\n/Im0 Do\nQ\n';
      object(id + 2, '<< /Length ' + encode(content).length + ' >>\nstream\n' + content + 'endstream');
    });
    const xref = length, count = 3 + pages.length * 3;
    append('xref\n0 ' + count + '\n0000000000 65535 f \n');
    for (let i = 1; i < count; i += 1) append(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    append('trailer\n<< /Size ' + count + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    const result = new Uint8Array(length);
    let cursor = 0;
    for (const chunk of chunks) { result.set(chunk, cursor); cursor += chunk.length; }
    return result;
  }
  function buildImagePdf(jpeg, width, height) { return buildImagePdfPages([{ jpeg, width, height }]); }
  const api = { buildImagePdf, buildImagePdfPages };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryKeepsakePdf = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
