import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && !['sw.js', 'paket.json'].includes(entry.name))
  .map((entry) => entry.parentPath.slice(4) + '/' + entry.name)
  .sort();
const hash = createHash('sha256');
const urls = [];
let bytes = 0;
for (const file of files) {
  const data = await readFile('dist' + file);
  hash.update(file).update(data);
  bytes += data.length;
  urls.push(file.replace(/index\.html$/, ''));
}
const sw = await readFile('scripts/worker.js', 'utf8');
const recordings = JSON.parse(await readFile('src/data/rekaman.json', 'utf8'));
for (const clip of Object.values(recordings)) {
  if (!urls.includes(clip.src)) throw Error('Berkas bacaan belum tersedia di ' + clip.src);
}
const version = hash.update(sw).digest('hex').slice(0, 16);
const manifest = { urls, bytes, version };
await writeFile('dist/paket.json', JSON.stringify(manifest));
await writeFile('dist/sw.js', sw.replace('__VERSION__', version));
console.log('Paket luring', version, files.length, 'berkas', bytes, 'byte');
