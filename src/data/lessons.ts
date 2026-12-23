import type { Vehicle } from './trip';

type Situation = Vehicle | 'naik' | 'turun' | 'singgah' | 'tujuan';

type Exercise = {
  point: string;
  scenario: string;
  followUp: string;
  choices: [string, string];
  correct: 0 | 1;
  clue: string;
  explain: string;
};

export const exercises: Record<Situation, Exercise> = {
  kereta: {
    point: 'Tunjuk tempat menunggu kereta.',
    scenario: 'Kereta hampir tiba. Di mana kamu menunggu bersama Ayah?',
    followUp: 'Mengapa kita menunggu di belakang garis batas?',
    choices: ['Agar bisa melihat ujung kereta.', 'Agar ada jarak dari tepi peron.'],
    correct: 1,
    clue: 'Perhatikan jarak kakimu dari tepi peron.',
    explain: 'Garis batas membantu kita menjaga jarak saat kereta datang.',
  },
  mobil: {
    point: 'Mana sabuk pengamanmu?',
    scenario: 'Kamu sudah duduk di mobil. Apa yang perlu dipasang sebelum berangkat?',
    followUp: 'Sabukmu terasa longgar. Apa yang kamu lakukan?',
    choices: ['Minta orang dewasa memeriksanya.', 'Biarkan saja selama perjalanan dekat.'],
    correct: 0,
    clue: 'Siapa yang bisa membantumu sebelum berangkat?',
    explain: 'Mintalah bantuan orang dewasa untuk memastikan sabuk terpasang dengan benar.',
  },
  motor: {
    point: 'Tunjuk helmnya.',
    scenario: 'Kamu akan dibonceng. Mana pelindung kepala yang kamu pilih?',
    followUp: 'Mengapa tali helm perlu dikunci?',
    choices: ['Supaya helm tetap terpasang.', 'Supaya helm lebih mudah dilepas.'],
    correct: 0,
    clue: 'Bayangkan apa yang terjadi jika helm mudah terlepas.',
    explain: 'Tali pengunci membantu menjaga helm tetap di kepala.',
  },
  bus: {
    point: 'Di mana kita menyimpan tas?',
    scenario: 'Penumpang lain akan lewat. Di mana sebaiknya kita menyimpan tas?',
    followUp: 'Siapa yang terbantu ketika lorong kosong?',
    choices: ['Hanya orang yang membawa tas.', 'Semua penumpang yang lewat.'],
    correct: 1,
    clue: 'Bayangkan ada penumpang yang ingin turun.',
    explain: 'Menjaga lorong tetap kosong memudahkan orang lain naik dan turun.',
  },
  pesawat: {
    point: 'Tunjuk sabuk pengaman di kursi.',
    scenario: 'Pesawat akan lepas landas. Apa yang kamu pasang di kursimu?',
    followUp: 'Lampu tanda sabuk masih menyala. Apa yang kamu lakukan?',
    choices: ['Tetap duduk dengan sabuk terpasang.', 'Lepas sabuk saat pesawat sudah tinggi.'],
    correct: 0,
    clue: 'Apa arti tanda sabuk yang masih menyala?',
    explain: 'Ikuti tanda sabuk pengaman dan arahan awak kabin.',
  },
  kapal: {
    point: 'Mana jaket pelampung?',
    scenario: 'Saat petugas menunjukkan alat keselamatan, mana jaket yang membantu kita mengapung?',
    followUp: 'Setelah menemukan jaket pelampung, apa yang perlu kamu pelajari?',
    choices: ['Cara melipatnya sekecil mungkin.', 'Cara memakainya sesuai arahan awak kapal.'],
    correct: 1,
    clue: 'Ingat apa yang diperagakan awak kapal.',
    explain: 'Minta pendamping membantumu mengikuti petunjuk awak kapal.',
  },
  naik: {
    point: 'Kita naik. Apa bacaannya?',
    scenario: 'Kita bergerak ke tempat yang lebih tinggi. Bacaan mana yang sesuai?',
    followUp: 'Apa yang menjadi petunjuk untuk bertakbir di adegan ini?',
    choices: ['Kita bergerak naik.', 'Kita bergerak cepat.'],
    correct: 0,
    clue: 'Lihat arah panah pada gambar.',
    explain: 'Kita bertakbir saat naik. Coba berikan contoh lain.',
  },
  turun: {
    point: 'Kita turun. Apa bacaannya?',
    scenario: 'Sekarang kita menuju tempat yang lebih rendah. Bacaan mana yang sesuai?',
    followUp: 'Kapan kamu bisa mengucapkan tasbih seperti pada adegan tadi?',
    choices: ['Saat mendaki bukit.', 'Saat menuruni bukit.'],
    correct: 1,
    clue: 'Bandingkan arah mendaki dan menuruni bukit.',
    explain: 'Saat turun kita bertasbih. Apa bedanya dengan bacaan saat naik?',
  },
  singgah: {
    point: 'Kepada siapa kita berdoa?',
    scenario: 'Keluarga singgah di penginapan. Kepada siapa kita memohon perlindungan dalam doa?',
    followUp: 'Apa yang dimohon dalam doa singgah?',
    choices: ['Perlindungan dari keburukan makhluk.', 'Kemudahan untuk memperpendek perjalanan.'],
    correct: 0,
    clue: 'Baca arti doa singgah. Apa yang mengikuti kata “berlindung”?',
    explain: 'Dalam doa singgah kita memohon perlindungan kepada Allah.',
  },
  tujuan: {
    point: 'Di mana kita membuang bungkus ini?',
    scenario: 'Selesai makan di rumah Nenek, apa yang kamu lakukan dengan bungkus bekal?',
    followUp: 'Kalau tempat sampah masih jauh, apa yang kamu lakukan?',
    choices: [
      'Tinggalkan bungkus agar orang lain mengambilnya.',
      'Simpan dulu sampai menemukan tempat sampah.',
    ],
    correct: 1,
    clue: 'Bagaimana agar meja tetap bersih tanpa menambah pekerjaan orang lain?',
    explain: 'Merapikan bekas makanan sendiri membantu tuan rumah.',
  },
};
