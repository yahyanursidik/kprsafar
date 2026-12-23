import lines from './narasi.json' with { type: 'json' };

export const modes = {
  paud: ['PAUD', 'Tunjuk gambar dan ikuti bacaan orang tua.'],
  awal: ['SD Kelas 1–3', 'Baca rute, pilih jawaban, dan tandai baris doa yang sedang dibaca.'],
  lanjut: ['SD Kelas 4–6', 'Pilih misi, jelaskan alasanmu, dan urutkan peristiwa saat pulang.'],
} as const;

export const vehicles = {
  kereta: {
    name: 'Kereta',
    route: 'Jembatan di atas sawah',
    mission: 'Menunggu di peron',
    question: 'peron',
    label: 'Keselamatan',
    choices: ['Di tepi peron', 'Di belakang garis batas'],
    correct: 1,
    hint: 'Lihat garisnya. Kita perlu berdiri lebih jauh dari rel.',
    answer: 'Ya, kita tunggu di belakang garis bersama Ayah sampai dipersilakan naik.',
  },
  mobil: {
    name: 'Mobil',
    route: 'Jalan kebun teh',
    mission: 'Siap berkendara',
    question: 'sabuk',
    label: 'Keselamatan',
    choices: ['Sabuk pengaman', 'Topi'],
    correct: 0,
    hint: 'Cari pengaman yang bisa diklik di kursi.',
    answer: 'Klik! Minta orang dewasa memeriksa sabuk dan kursi pengamanmu, ya.',
  },
  motor: {
    name: 'Motor',
    route: 'Rumah ke bukit',
    mission: 'Lindungi kepala',
    question: 'helm',
    label: 'Keselamatan',
    choices: ['Topi', 'Helm'],
    correct: 1,
    hint: 'Cari pelindung kepala yang punya tali pengunci.',
    answer: 'Helmnya sudah terkunci. Orang dewasa yang mengemudi. Simpan layar saat berkendara, ya.',
  },
  bus: {
    name: 'Bus',
    route: 'Terminal menuju lembah',
    mission: 'Simpan tas',
    question: 'tas',
    label: 'Adab bersama',
    choices: ['Di tempat barang', 'Di tengah lorong'],
    correct: 0,
    hint: 'Coba pilih tempat yang membuat lorong tetap kosong.',
    answer: 'Minta orang dewasa membantu menyimpan tas. Sekarang penumpang lain bisa lewat.',
  },
  pesawat: {
    name: 'Pesawat',
    route: 'Terbang di atas bukit',
    mission: 'Siap lepas landas',
    question: 'kabin',
    label: 'Di dalam pesawat',
    choices: ['Bantal leher', 'Sabuk pengaman'],
    correct: 1,
    hint: 'Bantal untuk bersandar. Cari sabuk di kursi yang berbunyi klik.',
    answer: 'Klik! Sabuk sudah terpasang. Yuk, dengarkan petunjuk awak kabin.',
  },
  kapal: {
    name: 'Kapal laut',
    route: 'Dari pelabuhan ke laut',
    mission: 'Kenali alat apung',
    question: 'pelampung',
    label: 'Di atas kapal',
    choices: ['Jaket pelampung', 'Jas hujan'],
    correct: 0,
    hint: 'Jas hujan melindungi kita dari hujan. Cari jaket oranye yang punya dua pengait.',
    answer: 'Betul, itu jaket pelampung! Yuk, dengarkan petunjuk awak kapal bersama Ayah dan Ibu.',
  },
} as const;
export type Vehicle = keyof typeof vehicles;
export type Mode = keyof typeof modes;
export type Narration = keyof typeof lines;
export const routes = Object.keys(vehicles) as Vehicle[];
export const stages = [
  { id: 'rumah', title: 'Keluar rumah' },
  { id: 'kendaraan', title: 'Mulai safar' },
  { id: 'bukit', title: 'Di perbukitan' },
  { id: 'singgah', title: 'Singgah' },
  { id: 'tujuan', title: 'Tiba di tujuan' },
  { id: 'pulang', title: 'Pulang' },
] as const;
export type Stage = (typeof stages)[number]['id'];
export function setting(v: Vehicle, stage?: Stage) {
  if (stage === 'kendaraan')
    return {
      kereta: 'peron',
      mobil: 'kebun',
      motor: 'halaman',
      bus: 'terminal',
      pesawat: 'bandara',
      kapal: 'pelabuhan',
    }[v];
  if (stage === 'rumah' || stage === 'singgah' || stage === 'tujuan') return stage;
  return undefined;
}
export const journey = (v: Vehicle, s?: Stage) => '/perjalanan/' + v + '/' + (s ? s + '/' : '');
export const stageTitle = (v: Vehicle, step: (typeof stages)[number]) =>
  step.id !== 'bukit'
    ? step.title
    : v === 'kapal'
      ? 'Tangga di kapal'
      : v === 'pesawat'
        ? 'Di atas perbukitan'
        : step.title;
export const activities = {
  naik: {
    question: 'naik',
    label: 'Jalan menanjak',
    choices: ['Allāhu akbar', 'Subḥānallāh'],
    correct: 0,
    hint: 'Lihat ujung jalannya, makin tinggi. Saat menanjak kita bertakbir.',
    answer: 'Saat jalan menanjak, kita bertakbir.',
  },
  turun: {
    question: 'turun',
    label: 'Jalan menurun',
    choices: ['Allāhu akbar', 'Subḥānallāh'],
    correct: 1,
    hint: 'Lihat, ujung jalannya makin rendah. Saat menurun kita bertasbih.',
    answer: 'Saat jalan menurun, kita bertasbih.',
  },
  singgah: {
    question: 'singgah',
    label: 'Di penginapan',
    choices: ['Kepada Allah', 'Kepada penjaga'],
    correct: 0,
    hint: 'Penjaga bisa membantu kita. Kepada siapa kita berdoa?',
    answer: 'Kita memohon perlindungan kepada Allah.',
  },
  tujuan: {
    question: 'tujuan',
    label: 'Adab bersama',
    choices: ['Di atas meja', 'Di tempat sampah'],
    correct: 1,
    hint: 'Kalau ditinggal di meja, bungkusnya masih berserakan.',
    answer: 'Mejanya sudah bersih. Terima kasih sudah merapikan bekal!',
  },
} as const;
export const flight = {
  naik: {
    ...activities.naik,
    question: 'mengudara',
    label: 'Pesawat naik',
    hint: 'Lihat, pesawat makin tinggi. Saat naik kita bertakbir.',
    answer: 'Saat naik, kita bertakbir.',
  },
  turun: {
    ...activities.turun,
    question: 'mendarat',
    label: 'Pesawat turun',
    hint: 'Pesawat makin dekat ke landasan. Saat turun kita bertasbih.',
    answer: 'Saat turun, kita bertasbih.',
  },
} as const;
export const deck = {
  naik: {
    ...activities.naik,
    question: 'dek-naik',
    label: 'Naik ke dek atas',
    hint: 'Kita naik ke tempat yang lebih tinggi. Saat naik kita bertakbir.',
    answer: 'Saat naik tangga ke dek atas, kita bertakbir.',
  },
  turun: {
    ...activities.turun,
    question: 'dek-turun',
    label: 'Turun dari dek atas',
    hint: 'Kita turun ke dek bawah. Saat turun kita bertasbih.',
    answer: 'Saat turun tangga, kita bertasbih.',
  },
} as const;
export { lines };
