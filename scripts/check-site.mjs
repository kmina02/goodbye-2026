import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const html = await readFile(path.join(dist, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
if (ids.length !== new Set(ids).size) throw Error('Duplicate HTML ids');
for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const resource = match[1];
  if (resource === '#' || /^https?:/.test(resource)) continue;
  if (resource.startsWith('/') || resource.includes('..')) throw Error('Non-portable site asset: ' + resource);
  if (!(await stat(path.join(dist, resource))).isFile()) throw Error('Missing asset: ' + resource);
}
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script, { filename: 'index.html:inline' });
const refs = new Set([...script.matchAll(/\$\('([^']+)'\)/g)].map(match => match[1]));
for (const id of refs) if (!ids.includes(id) && !['feederGate', 'feederRearGate'].includes(id)) throw Error('Missing element: ' + id);
async function checkFolder(folder) {
  for (const name of await readdir(folder)) {
    const full = path.join(folder, name), info = await stat(full);
    if (info.isDirectory()) await checkFolder(full);
    else if (name.endsWith('.js')) new vm.Script(await readFile(full, 'utf8'), { filename: name });
    if (/^(PRD\.md|wireframe\.html|fictional-journal\.json|\.env)/.test(name)) throw Error('Unexpected published development file: ' + name);
  }
}
await checkFolder(dist);
const questions = JSON.parse(html.match(/const QUESTIONS = (\[.*?\]);/)[1]);
if (questions.length !== 10 || new Set(questions).size !== 10) throw Error('Expected final ten unique questions');
if (!html.includes('Your 2026 memory room') || !html.includes('Your 2026, kept.')) throw Error('Incorrect year in room titles');
if (!html.includes('Complete 10 questions') || !html.includes('pdf-export.js')) throw Error('Missing PDF MVP');
console.log('Public build verified: portable relative URLs, all assets, HTML ids, JavaScript syntax and PDF-only MVP.');
