# Koper Safarku

Aplikasi belajar adab dan doa safar untuk PAUD dan SD. Anak dapat bermain tanpa akun, memilih satu dari enam kendaraan atau langsung membuka bacaan. Antarmuka berbahasa Indonesia.

![Beranda Koper Safarku](docs/beranda.png)

[Pratinjau ponsel](docs/ponsel.png) · [Audit ikon dan ilustrasi](docs/audit-ilustrasi.html) · [Hasil uji antarmuka](docs/pemeriksaan.md)

[Kapal laut dan jet penumpang](docs/kapal-dan-jet.mp4) · [Cuplikan latihan pesawat](docs/pesawat-dan-jawaban.mp4) · [Lihat empat rute darat](docs/perjalanan-3d.mp4) · [Dengarkan kumpulan narasi](docs/narasi-perjalanan.mp3)

## Menjalankan proyek

Proyek ini memakai Astro 7.5.3, TypeScript, Three.js 0.188.0 dan Zod. Pengembangan dan pengujian menggunakan Node 26.13.1 dan npm 11.20.0. Paket Astro menetapkan Node 22.23.4 atau lebih baru.

```sh
npm ci
npm run dev
```

Untuk memeriksa paket luring, gunakan server pratinjau hasil build.

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Buka [pratinjau](http://127.0.0.1:4173/) lalu **Pendamping**, **Unduh paket**. Tunggu sampai status lengkap. Matikan jaringan, buka kembali halaman pada alamat yang sama, lalu pilih bacaan atau perjalanan. Penghapusan unduhan dan penghapusan progres tersedia secara terpisah.

Jika sudah pernah mengunduh versi lama, sambungkan perangkat ke internet dan pilih **Pendamping** lalu **Perbarui paket**. Buka kembali halaman perjalanan setelah unduhan selesai.

Build menghasilkan situs statis di `dist/`. Gunakan akar domain dan HTTPS atau alamat loopback untuk service worker. Perubahan teks, model, atau klip memerlukan build ulang. Paket lengkap lama masih tersedia saat paket baru disiapkan. Tautan ke sumber eksternal membutuhkan internet. Peramban dapat menghapus data situs sesuai kebijakan penyimpanannya.

## Cloudflare Workers

Worker `kprsafar` menyajikan halaman yang sudah dibuat Astro. [Konfigurasi Wrangler](wrangler.jsonc) mengarahkan Workers ke `./dist` sesuai [panduan situs statis Astro](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/). Tidak diperlukan adaptor untuk rendering di server.

| Pengaturan Workers Builds | Nilai |
|---|---|
| Cabang produksi | `main` |
| Direktori proyek | Akar repositori |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

Jalankan `npm run check:cloudflare` untuk membuat situs dan memeriksa paket dengan Wrangler tanpa menerbitkannya. Proses build akan berhenti jika halaman awal, halaman perjalanan, narasi pembuka, atau model koper hilang dari hasil build. Setelah deploy, cocokkan nilai `version` di `/paket.json` dengan log build dan uji `/perjalanan/`.

## Kegiatan sesuai jenjang

Pilih jenjang di kanan atas. SD kelas 1–3 menjadi pilihan awal. Anak bisa berpindah jenjang di tengah latihan. Kendaraan dan jawaban pada halaman yang sama tetap terpilih. Progres perjalanan dan kartu pos disimpan di perangkat.

| PAUD | SD kelas 1–3 | SD kelas 4–6 |
|---|---|---|
| ![PAUD memilih gambar kendaraan](docs/jenjang-paud.png) | ![SD awal memilih kendaraan dan rute](docs/jenjang-sd-awal.png) | ![SD lanjut memilih misi](docs/jenjang-sd-lanjut.png) |
| Tekan **Ayo jalan!**, tunjuk gambar kendaraan dan ikuti cerita bersama pendamping. Narasi berjalan otomatis bila suara aktif dan peramban mengizinkan. | Tekan **Mulai perjalanan**, baca nama rute, lalu pilih jawaban bergambar. Tandai pasangan baris Arab dan Latin saat berlatih. | Tekan **Mulai misi**, pelajari tujuan tiap tahap dan jawab pertanyaan lanjutan. Coba lagi dengan petunjuk bila perlu. Urutkan empat peristiwa sebelum menyimpan kartu pos. |

## Alur aplikasi

- `/` memuat poster kereta. **Putar koper** mengunduh Three.js dan model yang diperlukan. Setelah itu koper bisa diputar dengan menyeretnya. Jika sudah ada progres, beranda menampilkan kendaraan dan tahap terakhir. Ikon mobil dengan dua panah pada [Pilih kendaraan lainnya](docs/pilih-kendaraan.png) membuka keenam pilihan.
- **Mulai perjalanan** membuka [pilihan kendaraan](http://127.0.0.1:4173/perjalanan/). Tutup koper terangkat, miniatur muncul dan kereta menyeberangi sawah. Kereta menjadi contoh awal. Pilih kendaraan untuk mencoba jalurnya, lalu tekan **Naik** untuk membuka peta dengan enam tahap.
- **Jeda gerak** menghentikan kendaraan. **Lanjut gerak** meneruskan animasi dari posisi terakhir. **Ulangi gerak** mengulangi pembukaan koper pada layar pilihan atau menjalankan kembali rute di peta. **Putar koper** mengubah sudut pandang.
- Kereta mengikuti rel melengkung, mobil melewati kebun teh, motor menyusuri jalur rumah ke bukit dan bus berhenti di halte. Di [perbukitan](http://127.0.0.1:4173/perjalanan/kereta/bukit/), lintasan menanjak lalu menurun. Saat pulang, arah dibalik.
- [Kapal laut](http://127.0.0.1:4173/perjalanan/kapal/) berangkat dari dermaga, melewati mercusuar, dan kembali bersandar saat pulang. Pada [latihan di kapal](http://127.0.0.1:4173/perjalanan/kapal/kendaraan/), anak membedakan jaket pelampung dan jas hujan. Pengait jaket bergerak saat dipilih. [Tangga antardek](http://127.0.0.1:4173/perjalanan/kapal/bukit/) dipakai untuk latihan naik dan turun. Alamat tahap tetap memakai `bukit` agar penyimpanan progres seragam untuk enam rute.
- [Pesawat](http://127.0.0.1:4173/perjalanan/pesawat/) berbentuk jet penumpang dengan dua mesin di bawah sayap. Saat lepas landas, roda masuk ke badan pesawat dan keluar lagi menjelang pendaratan. Pada [latihan di kabin](http://127.0.0.1:4173/perjalanan/pesawat/kendaraan/), anak memilih bantal leher atau sabuk pengaman. Tahap ketiga memperlihatkan pesawat naik dan turun di atas bukit. Kartu pos pesawat bisa disimpan setelah mendarat saat pulang.
- Pada latihan bergambar, ketuk pilihan atau tekan Enter atau spasi. Petunjuk disertai ketukan ringan dan lampu. Jika jawabannya benar, gambar pilihan pindah ke penjelasan dan memperagakan tindakan. Tekan gambar bertanda panah melingkar untuk memutar ulang. Pengulangan tidak mengubah progres.
- `/doa/` berisi enam kartu dan tautan langsung, termasuk [/doa/singgah/](http://127.0.0.1:4173/doa/singgah/). Seluruh lafaz sudah ada di HTML.
- `/kenangan/` menyimpan kartu pos di peramban saat anak menekan **Simpan kartu pos** pada tahap pulang.
- `/pendamping/` memuat panduan, dalil, pengaturan belajar, pengelolaan paket luring dan reset.

## Membaca doa bersama

Pilih jenjang di bagian atas layar. Halaman [Keluar rumah](http://127.0.0.1:4173/doa/keluar/) dan latihan perjalanan memakai komponen bacaan yang sama.

| Jenjang | Cara menggunakan |
|---|---|
| [PAUD](docs/doa-paud.png) | Orang tua membacakan satu baris, lalu memberi waktu kepada anak untuk menirukan. Pilih **Berikutnya** atau **Sebelumnya** sesuai kebutuhan. **Ulangi** kembali ke awal. **Semua baris** menampilkan keseluruhan doa. |
| [SD kelas 1–3](docs/doa-sd-awal.png) | Ketuk baris atau pilih nomornya dengan papan ketik. Sorotan membantu anak mengikuti teks Arab dan Latin yang berpasangan. Saat beralih ke PAUD, latihan dilanjutkan dari baris itu. |
| [SD kelas 4–6](docs/doa-sd-lanjut.png) | Teks Arab dan Latin masing-masing menjadi paragraf utuh per bagian. Coba baca dengan **Sembunyikan Latin** lalu gunakan **Coba sendiri** untuk berlatih tanpa teks. |

Pembagian baris hanya membantu mengikuti tulisan. Untuk pelafalan dan tempat berhenti saat membaca, ikuti bimbingan pengajar. Arti berlaku untuk satu bagian utuh dan muncul di akhir bagian pada latihan satu baris.

## Materi dan audio

Naskah dari Brief Koper Safarku versi 1.0 masih berstatus **draf**. Sebelum dipublikasikan, minta pengajar dan penelaah hadis memeriksa Arab, Latin, makna, konteks, sumber, serta pengucapan dan jeda. Jenis kendaraan tidak menentukan status safar. Instruksi teknis kendaraan dipisahkan dari sumber doa.

- Edit teks di `src/data/lafaz.json`. `src/data/prayers.ts` menyusun doa awal dan pulang dari tujuh bagian yang sama. Tambahan pulang berada paling akhir. Jika ejaan berubah, periksa juga jumlah kata Arab dan Latin dalam `groups`. Tes memeriksa penyatuan kembali semua huruf, tanda baca dan harakat.
- Aplikasi memuat 31 klip narasi sintetis dari Sound. Narator memakai profil pria yang dipilih sebelumnya. Sampel M4A dipakai secara lokal sebagai acuan irama, penekanan dan keseimbangan frekuensi. Sound tidak menerima M4A tersebut sebagai suara sumber. Sampel asli tidak ikut dalam aplikasi. Klip ini masih berupa draf karena warna suara berbeda pada beberapa kalimat dan nama kendaraan. [WAV gabungan](docs/narasi-perjalanan.wav) dan [MP3 gabungan](docs/narasi-perjalanan.mp3) tersedia untuk ditinjau. Aplikasi hanya memutar klip terpisah di `public/audio/` dengan transkrip dari `src/data/narasi.json`.
- [Pembuka baru](docs/pembuka.wav) memakai kalimat utuh dari rekaman baru dan diekspor sebagai [mulai.mp3](public/audio/mulai.mp3). Kalimat “Assalamualaikum! Hari ini kita mau safar. Mau naik apa?” berlaku untuk semua rute. [Pelafalan kata “safar”](docs/pelafalan-safar.mp3) juga ditinjau dalam narasi berangkat dan pulang. Anak mendengar “Bismillah” saat kapal berlayar, “Masya Allah” saat melihat sawah dan bukit, “Subhanallah” saat melihat lembah, serta “Alhamdulillah” saat tiba di tujuan.
- Bila suara aktif dan peramban mengizinkan, **Mulai perjalanan** memutar pengantar. Memilih kendaraan memutar namanya. Masuk dari pilihan ke peta memutar satu dari enam cerita rute. Tombol **Dengar cerita** tetap tersedia jika peramban membatasi pemutaran otomatis.
- Sebelas efek dari Sound disunting menjadi klip pendek di `public/audio/efek/`. [Dengarkan semua efek](docs/efek-pilihan.mp3). Tombol suara di bagian atas mengendalikan seluruh audio. Pilih **Pendamping** lalu matikan **Efek suara** untuk mendengar narasi saja. Klakson pendek berbunyi sebelum narasi peta kapal. Pratinjau dan pengulangan pelayaran memakai klip ombak yang lebih panjang. Tombol jeda dan lanjut mengatur gerak kendaraan sekaligus efeknya. Memulai cerita akan menghentikan efek aktif. Saat PAUD, efek pilihan selesai sebelum narasi berangkat diputar. **Kurangi gerak** mengikuti preferensi perangkat dan mengendalikan gerakan secara terpisah.
- Rekaman Arab belum disertakan. Setelah ada rekaman utuh yang diperiksa, letakkan berkas di `public/audio/` dan isi `src/data/rekaman.json` dengan kunci ID doa. Setiap objek berisi `src`, `durationMs`, `reviewer` dan larik `cues`. Setiap penanda perlu `phraseId`, `startMs` dan `endMs` berdasarkan rekaman sebenarnya. Urutan mengikuti `prayers[id].order`. Periksa ulang persetujuan bila ada perubahan.
- Validator memeriksa data, batas terhadap durasi yang dicantumkan, urutan, dan keberadaan berkas. Validasi ini tidak menilai kebenaran agama, makhraj atau kesesuaian durasi terhadap gelombang audio. Rekaman lambat, latihan mengulang dengan jeda otomatis dan proses persetujuan editorial belum termasuk.

## Model, poster dan ilustrasi

Sumber model ada di `art/koper.py`, `art/pesawat.py` dan `art/kapal.py`. Blender membuat mesh dan render. Three.js mengatur kamera ortografis, pencahayaan, rotasi dan gerak objek di peramban. Satu kanvas aktif dipakai per halaman. Poster dan kontrol HTML tetap tersedia jika WebGL gagal atau pengguna mengurangi gerak.

Blender membangun 20 ilustrasi dari `art/ilustrasi.py`. Ada 17 animasi untuk ilustrasi jawaban dan urutan. [Lembar gerak](docs/gerak-pilihan.png) menampilkan tujuh contoh. Setiap gerakan berisi 16 bingkai transparan yang diputar sekali selama 830 milidetik oleh `src/lib/reaction.ts`. Ikon penanda bukit, tangga dan tujuan tetap diam. Komponen `ChoiceImage.astro` memasangkan gambar dengan pilihan jawaban. `PrayerIcon.astro` memakai gambar yang sama untuk situasi yang berulang di peta, daftar doa dan latihan urutan. Gambar WebP ini dapat tampil tanpa WebGL.

Berkas GLB dan WebP sudah disertakan. Untuk membuat ulang dengan Blender 5.3.1 di macOS, jalankan dari akar proyek.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P art/koper.py -- hero models tertutup toys posters
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P art/koper.py -- extras shots
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P art/pesawat.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P art/kapal.py
node scripts/posters.mjs
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P art/ilustrasi.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P art/ilustrasi.py -- gerak
node scripts/illustrations.mjs
npm run build
```

Blender menulis hasil antara di `.cache/`. Gambar, audio dan GLB yang diperlukan aplikasi sudah berada di `public/`. Materi yang sama dipakai ulang untuk beberapa rute. Tanjakan memakai kemiringan 3D dan gambar arah. Gerak kendaraan adalah demonstrasi singkat. Adegan motor menampilkan persiapan dengan motor terparkir dan tidak memperagakan anak mengendarainya.

`src/lib/suitcase.ts` mengatur engsel dan urutan kemunculan miniatur. `src/lib/route.ts` membuat jalan dari kurva yang sama dengan lintasan roda. Jarak sepanjang rel menentukan posisi setiap gerbong. `src/lib/sea.ts` menghitung tinggi air, kemiringan kapal dan posisi pelampung dari gelombang yang sama. Buih mengikuti arah dan kecepatan kapal. `src/lib/motion.ts` memisahkan animasi kamera dan perjalanan, menghentikan pembaruan saat tab tersembunyi, dan berhenti menggambar saat tidak ada perubahan. `src/lib/scene.ts` menangani pergantian kendaraan dan membuang geometri serta material yang selesai digunakan.

## Pengujian

```sh
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

Playwright menggunakan server pratinjau lokal di port 4173. Skrip memeriksa perjalanan semua jenjang, akses doa, kontrol audio, penyimpanan, luring, navigasi papan ketik dan tata letak. Uji keluarga, perangkat Android dan iOS fisik serta proyektor kelas masih diperlukan sebelum rilis publik.
