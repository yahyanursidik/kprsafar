import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const icons = [
  'keluar',
  'safar',
  'bukit',
  'singgah',
  'tujuan',
  'pulang',
  'tepi',
  'batas',
  'sabuk',
  'topi',
  'helm',
  'bantal',
  'gesper',
  'pelampung',
  'jas',
  'dek',
  'rak',
  'lorong',
  'meja',
  'sampah',
];
await mkdir('public/images/ikon', { recursive: true });
for (const id of icons) {
  await sharp(`.cache/ikon-${id}.png`)
    .webp({ quality: 90, effort: 6 })
    .toFile(`public/images/ikon/${id}.webp`);
}

// Each illustration plays once. A four-by-four sprite sheet can be stopped at any
// frame, including when the child's reduced-motion preference changes.
await mkdir('public/images/gerak', { recursive: true });
for (const id of icons.filter((key) => key !== 'dek' && key !== 'bukit' && key !== 'tujuan')) {
  const frames = Array.from({ length: 16 }, (_, i) => ({
    input: `.cache/gerak-${id}-${i}.png`,
    left: (i % 4) * 180,
    top: Math.floor(i / 4) * 128,
  }));
  await sharp({ create: { width: 720, height: 512, channels: 4, background: '#0000' } })
    .composite(frames)
    .webp({ quality: 84, effort: 6 })
    .toFile(`public/images/gerak/${id}.webp`);
}
