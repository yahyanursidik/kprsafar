import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { relative, join, sep } from 'node:path';

const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && !['sw.js', 'paket.json'].includes(entry.name))
  .map((entry) => '/' + relative('dist', join(entry.parentPath, entry.name)).split(sep).join('/'))
  .sort();
const lines = JSON.parse(await readFile('src/data/narasi.json', 'utf8'));
const narration = new Set(Object.keys(lines).map(id => '/audio/' + id + '.mp3'));
// Each prompt is a separate file so an answer can interrupt a story even offline.
for (const path of ['/index.html', '/perjalanan/index.html', '/models/koper.glb', ...narration]) {
  if (!files.includes(path)) throw Error('Hasil build statis tidak lengkap. Periksa dist' + path);
}
const hash = createHash('sha256');
const urls = [];
let bytes = 0;
for (const file of files) {
  const data = await readFile('dist' + file);
  if (narration.has(file) && !data.length) throw Error('Rekaman narasi kosong di ' + file);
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
