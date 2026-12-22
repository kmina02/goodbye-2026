import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
const source = await readFile(path.join(root, 'docs/memory-room.html'), 'utf8');
let html = source.replaceAll('../output/pdf/goodbye-2026-sample.pdf', 'samples/goodbye-2026-sample.pdf');
html = html.replace('</head>', '<meta name="description" content="Collect 20 memories of 2026. Reflect at your own pace and download your complete private PDF journal. Your answers stay in your browser.">\n</head>');
const assets = new Set([
  ...Array.from(source.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g), match => match[1]),
  ...Array.from(source.matchAll(/<link\b[^>]*\bhref="([^"]+\.(?:css|svg|ico))"/g), match => match[1]),
  ...Array.from(source.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g), match => match[1]),
]);
for (const asset of assets) {
  if (asset.includes('..') || path.isAbsolute(asset) || /^\w+:/.test(asset)) throw Error('Unexpected public asset: ' + asset);
  const target = path.join(dist, asset);
  await mkdir(path.dirname(target), { recursive: true });
  await cp(path.join(root, 'docs', asset), target);
}
await mkdir(path.join(dist, 'samples'), { recursive: true });
await cp(path.join(root, 'output/pdf/goodbye-2026-sample.pdf'), path.join(dist, 'samples/goodbye-2026-sample.pdf'));
await writeFile(path.join(dist, 'index.html'), html);
await writeFile(path.join(dist, '.nojekyll'), '');
console.log(`Built index.html and ${assets.size + 1} local assets in dist/. No journal data or development files included.`);
