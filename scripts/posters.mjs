import sharp from 'sharp';
for (const id of [
  'tertutup',
  'rumah',
  'singgah',
  'tujuan',
  'peron',
  'terminal',
  'kebun',
  'halaman',
  'bandara',
  'pelabuhan',
]) {
  await sharp('.cache/' + id + '.png')
    .webp({ quality: 88 })
    .toFile('public/images/' + id + '.webp');
}
for (const id of ['kereta', 'mobil', 'motor', 'bus', 'pesawat', 'kapal']) {
  for (const prefix of ['', 'pilih-']) {
    const name = prefix + id;
    await sharp('.cache/' + name + '.png')
      .webp({ quality: prefix ? 89 : 91, effort: 6 })
      .toFile('public/images/' + name + '.webp');
  }
}
