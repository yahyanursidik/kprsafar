import assert from 'node:assert/strict';
import test from 'node:test';
import { phrases, prayers, readingLines, validateReading, type Phrase } from '../src/data/prayers.ts';
import { vehicles, stages, lines } from '../src/data/trip.ts';
import { existsSync } from 'node:fs';

test('Baris latihan mempertahankan semua huruf, harakat, tanda baca, dan pasangan Latin', () => {
  for (const id of Object.keys(phrases) as Phrase[]) {
    const pairs = readingLines(id);
    for (const lang of ['arabic', 'latin'] as const) {
      assert.equal(pairs.map((p) => p[lang]).join(' '), phrases[id][lang], id);
      assert.ok(pairs.every((p) => p[lang].trim().length && p[lang].split(' ').length <= 5));
    }
  }
  assert.deepEqual(readingLines('keluar')[0], { arabic: 'بِسْمِ اللَّهِ،', latin: 'Bismillāh,' });
  assert.deepEqual(readingLines('b3')[2], { arabic: 'هَذَا الْبِرَّ وَالتَّقْوَى', latin: 'hāżal-birra wat-taqwā' });
  assert.equal(readingLines('b0').length, 3);
});

test('Rangkaian pulang menyertakan seluruh doa safar dan tambahan terakhir', () => {
  assert.deepEqual(prayers.pulang.order, [...prayers.safar.order, 'tambahan']);
  assert.equal(phrases.b0.arabic.split('،').length, 3);
  assert.equal(phrases.naik.latin, 'Allāhu akbar');
  assert.equal(phrases.turun.latin, 'Subḥānallāh');
});
test('Tolak penanda negatif, bertumpuk, salah urutan, hilang dan di luar durasi', () => {
  const cues = prayers.safar.order.map((phraseId, i) => ({
    phraseId,
    startMs: 1000 * i,
    endMs: 1000 * (i + 1),
  }));
  const good = { src: '/audio/contoh.mp3', reviewer: 'uji', durationMs: 7000, cues };
  assert.deepEqual(validateReading('safar', good), good);
  for (const bad of [
    cues.slice(1),
    [...cues].reverse(),
    [{ ...cues[0], startMs: -1 }, ...cues.slice(1)],
    [{ ...cues[0], endMs: 1001 }, ...cues.slice(1)],
    [...cues.slice(0, -1), { ...cues.at(-1), endMs: 7001 }],
  ])
    assert.throws(() => validateReading('safar', { ...good, cues: bad }));
});
test('Aset lokal tersedia untuk setiap kendaraan dan narasi', () => {
  assert.equal(stages.length, 6);
  for (const vehicle of Object.keys(vehicles)) {
    for (const path of [
      'models/' + vehicle + '.glb',
      'images/' + vehicle + '.webp',
      'images/pilih-' + vehicle + '.webp',
    ])
      assert.ok(existsSync('public/' + path), path);
  }
  for (const name of Object.keys(lines)) assert.ok(existsSync('public/audio/' + name + '.mp3'), name);
});
