/* Stored ZIP members with CRC-32 checksums; no compression or external service. */
(function (root) {
  'use strict';
  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let i = 0; i < 8; i += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
  function build(files) {
    const chunks = [], directory = [];
    let offset = 0;
    const encode = text => new TextEncoder().encode(text);
    function header(size) { const bytes = new Uint8Array(size); return [bytes, new DataView(bytes.buffer)]; }
    for (const file of files) {
      if (!/^[a-zA-Z0-9._-]+$/.test(file.name)) throw new Error('Invalid archive filename.');
      const name = encode(file.name), bytes = file.bytes, crc = crc32(bytes);
      const [local, l] = header(30);
      l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true);
      l.setUint32(14, crc, true); l.setUint32(18, bytes.length, true);
      l.setUint32(22, bytes.length, true); l.setUint16(26, name.length, true);
      chunks.push(local, name, bytes);
      const [central, c] = header(46);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true);
      c.setUint32(16, crc, true); c.setUint32(20, bytes.length, true); c.setUint32(24, bytes.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      directory.push(central, name); offset += local.length + name.length + bytes.length;
    }
    const directorySize = directory.reduce((sum, item) => sum + item.length, 0);
    const [end, e] = header(22);
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true);
    e.setUint16(10, files.length, true); e.setUint32(12, directorySize, true);
    e.setUint32(16, offset, true);
    const result = new Uint8Array(offset + directorySize + end.length);
    let cursor = 0;
    for (const chunk of [...chunks, ...directory, end]) { result.set(chunk, cursor); cursor += chunk.length; }
    return result;
  }
  const api = { build };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryShareZip = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
