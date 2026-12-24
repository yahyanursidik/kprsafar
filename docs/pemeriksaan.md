# Hasil pemeriksaan Koper Safarku

Arsip ini mencatat versi sebelum [audit Android dan iPhone](audit-mobile.md). Laporan terbaru memuat hasil lokal per jenjang, uji audio dan ukuran area ketuk.

Cakupan pemeriksaan adalah versi pengembangan lokal. Pengujian antarmuka memakai Playwright dan Chromium. Pemeriksaan ini tidak mencakup persetujuan materi agama, pengujian keluarga, Android atau iOS fisik, dan pengukuran laju bingkai perangkat nyata.

## Hasil teknis

| Pemeriksaan | Hasil |
|---|---|
| Astro check | PASS. 42 berkas, tanpa galat, peringatan, atau petunjuk. |
| Node test | PASS. 13 tes mencakup pembagian baris Arab dan Latin, pembukaan koper, empat lintasan darat, lepas landas dan pendaratan, gelombang, arah pelayaran, tangga di kapal, pergantian diorama, rangkaian pulang, validasi penanda audio dan ketersediaan aset. |
| Build | PASS. 53 halaman statis. Vite memperingatkan ukuran modul 3D opsional sebesar 649.627 byte sebelum kompresi jaringan. |
| Chromium | PASS. 50 skenario tanpa galat skrip atau galat konsol. Sepuluh di antaranya juga lulus pada server Workers lokal. |
| Beranda | PASS. 272.544 byte menurut Resource Timing lokal pada kunjungan awal. Model 3D dan audio belum dimuat pada tahap ini. |
| Paket luring | PASS. Manifest mencatat 212 berkas, 13.501.237 byte. Saat luring, poster koper tertutup, koper dan halte 3D memberi respons 200. Dua gambar pilihan bus berhasil dibuka. Model pesawat, bandara dan animasi sabuk memberi respons 200. Potongan narasi pembuka, bus dan efek gesper memberi respons 206. Model kapal dan pelabuhan, animasi jaket pelampung dan klakson tersedia luring. Potongan suara ombak memberi respons 206. Latihan di kabin pesawat dan kapal tetap bisa dimainkan. |
| Audio | PASS. Seluruh 42 MP3 (31 narasi dan 11 efek) dapat didekode, cocok dengan durasi WAV dalam batas bantalan enkoder, dan identik dengan berkas di paket aplikasi. |

Bukti yang dapat dijalankan ulang ada di [tes browser](../tests/app.spec.ts) dan [tes data](../tests/content.test.ts). Tampilan [desktop](beranda.png) dan [ponsel](ponsel.png) direkam pada lebar 1440 dan 390 piksel.

## Pemeriksaan Workers lokal

- Instalasi bersih dengan Node 24.22.1 dan npm 10.9.2 sesuai log Workers Builds menghasilkan versi paket yang sama dengan build pengembangan. `npm run check:cloudflare` menyelesaikan build dan simulasi deploy tanpa unggahan.
- Uji dengan direktori `dist/` kosong menghasilkan galat yang menyebut `dist/index.html`. Proses berhenti sebelum menulis manifest.
- Server `wrangler dev --local` menyajikan 212 URL dari manifest, termasuk 53 halaman, ditambah `/paket.json` dan `/sw.js`. Semua 214 respons berstatus 200, tanpa pengalihan. Isi tiap respons sama dengan berkas lokal di `dist/`.
- Server lokal mengirim seluruh MP3 saat diminta sebagian. Chromium tetap memutar narasi. Setelah paket diunduh, service worker mengirim potongan audio dengan status 206 saat luring.

## Kegiatan menurut jenjang

- [PAUD](jenjang-paud.png) memakai tombol koper, enam gambar besar, peta bergambar, pertanyaan singkat dan panduan orang tua.
- [SD kelas 1–3](jenjang-sd-awal.png) menampilkan nama rute. Anak dapat mengetuk satu baris atau memilih nomornya dengan papan ketik untuk menyorot teks Arab dan Latin.
- [SD kelas 4–6](jenjang-sd-lanjut.png) menampilkan misi per kendaraan, tugas per tahap dan jumlah tahap yang sudah dibuka. Sepuluh situasi di enam rute melatih alasan dan penerapan. Jawaban keliru memunculkan petunjuk. Anak perlu menjawab pertanyaan lanjutan sebelum meneruskan latihan.
- Pergantian jenjang mempertahankan kendaraan terpilih, baris bacaan, jawaban latihan dan tautan untuk melanjutkan perjalanan. Uji pemuatan skrip yang ditunda memeriksa kesiapan tombol jawaban.
- Pada halaman pemilihan kendaraan, tombol naik terlihat penuh pada sepuluh ukuran layar dari 320 × 568 sampai 1440 × 900 untuk tiap jenjang, dengan animasi aktif dan gerak dikurangi.

## Latihan doa menurut jenjang

- [Pemilihan kendaraan di beranda](pilih-kendaraan.png) memperlihatkan ikon mobil dan panah tukar. Saat melanjutkan perjalanan, tautan membuka keenam kendaraan tanpa menghapus progres.
- [PAUD](doa-paud.png) menampilkan satu pasangan Arab dan Latin. Tes memeriksa 26 baris doa pulang, kembali ke baris sebelumnya, pengulangan, tampilan lengkap dan posisi saat jenjang berubah. Doa satu baris tidak menampilkan tombol pengganti baris.
- [SD kelas 1–3](doa-sd-awal.png) menampilkan pasangan baris. [SD kelas 4–6](doa-sd-lanjut.png) menampilkan paragraf utuh. Isi doa, urutan bagian dan makna sama. HTML tanpa JavaScript memuat semua baris.
- Teks dan kontrol tidak melampaui lebar elemen pada 252 kombinasi di Chromium. Pemeriksaan meliputi enam doa, tiga jenjang, tampilan biasa serta kelas, dengan lebar 320, 360, 390, 620, 768, 1024 dan 1440 piksel.
- Pembagian kata membantu latihan visual. Pengajar tetap perlu memeriksa kecocokan pelafalan serta cara membimbing anak.

## Kapal laut, jet penumpang dan efek suara

[Demo kapal dan jet](kapal-dan-jet.mp4) berdurasi 52,38 detik. [Cuplikan khusus jet](pesawat-dan-jawaban.mp4) memuat lepas landas, latihan sabuk dan pendaratan. Video memakai tangkapan layar Chromium dengan waktu animasi terkendali pada 24 bingkai per detik dan audio dari klip aplikasi. [Lembar gerak](gerak-pilihan.png) memperlihatkan lima posisi dari tujuh contoh. [Contoh bunyi](efek-pilihan.wav) memuat sebelas efek dalam satu berkas.

| Pemeriksaan | Hasil |
|---|---|
| Pelayaran | PASS. Pada 41 posisi, haluan naik dan turun di atas gelombang. Posisi pelampung dan buih berubah. Dermaga tetap diam. Saat pulang kapal berbalik menghadap pelabuhan dan berakhir di tempat semula. |
| Latihan kapal | PASS. Memilih jas hujan memberi petunjuk. Memilih jaket pelampung menampilkan gerakan pengait dan bunyi klik. Tombol ulang menjalankan animasi. Penanda naik dan turun mengikuti tangga antardek. |
| Penerbangan | PASS. Dua kipas di dalam mesin berputar. Roda bergerak di landasan, masuk saat lepas landas dan keluar menjelang pendaratan. |
| [Kapal](kapal-ponsel.png) dan [pesawat](pesawat-ponsel.png) di ponsel | PASS. Kedua tombol naik terlihat utuh tanpa menggulir pada 320 × 568, 320 × 650, 360 × 740, 360 × 780, 390 × 844, 412 × 915, 768 × 1024, 1024 × 768 dan 1360 × 850 piksel. |
| [Pilihan di laptop](kapal-laptop.png) | PASS. Di jendela 1180 × 683, tombol naik berakhir pada tinggi 639 piksel. Skenario ukuran layar juga memeriksa bahwa tombol berada di dalam jendela dari lebar 820 sampai 1920 piksel. |
| Umpan balik | PASS. Ketukan pilihan bantal menampilkan petunjuk dan memutar satu ketukan lembut. Enter pada pilihan sabuk memindahkan gambar ke hasil dan memutar klik gesper. Tombol ulang menjalankan kembali gerakan itu. |
| Aksesibilitas | PASS. Mengurangi gerak saat animasi aktif memulihkan ilustrasi diam. Tombol ulang menjadi “Ulangi bunyi sabuk pengaman”. Jika suara juga mati, tombol dinonaktifkan dan latihan bisa dilanjutkan. |
| Pengaturan audio | PASS. Mematikan efek saja tetap mengizinkan narasi. Sakelar bertahan setelah memuat ulang. Di PAUD, cerita mulai setelah efek. Mematikan suara sebelum efek selesai membatalkan cerita berikutnya. |
| Aset | PASS. Seluruh 272 bingkai dari 17 gerakan diperiksa di tepi gambar. Berkas gerak WebP berjumlah 611.958 byte. Format ini menjaga latihan tetap bergerak ketika WebGL tidak tersedia. |

## Revisi pembuka dan ilustrasi

Empat seruan diganti di naskah dan klip. Narasi kereta dan pesawat memakai “Masya Allah”, bus memakai “Subhanallah”, dan pertanyaan tas mengajak anak memberi jalan. Kapal berangkat dengan “Bismillah”. Draf narasi Sound memakai profil pria yang dipilih sebelumnya. Sampel M4A menjadi acuan lokal untuk jeda, penekanan dan keseimbangan frekuensi. Narasi pembuka, berangkat dan pulang masing-masing memakai satu pengambilan tanpa sambungan kata. Beberapa klip memakai pengambilan terdahulu untuk menjaga kejelasan ucapan, termasuk “doa” dan “dek atas”. Warna suara masih berbeda antarklip, terutama pada nama kendaraan. Penilaian pelafalan ini berdasarkan peninjauan rekaman, tanpa uji pemahaman anak.

[Audit ikon dan ilustrasi](audit-ilustrasi.html) menyandingkan tangkapan layar sebelum dan sesudah. [Lembar gambar](ilustrasi.png) menampilkan 20 miniatur kayu, termasuk jaket pelampung, jas hujan dan tangga. Seluruh 20 gambar diam berjumlah 162.406 byte. Tangkapan layar untuk laporan disimpan terpisah dari paket luring.

| Pemeriksaan | Hasil |
|---|---|
| [Pembuka](pembuka.wav) | PASS. Teks dan audio berbunyi “Assalamualaikum! Hari ini kita mau safar. Mau naik apa?” Tombol Dengar cerita memuat klip yang sesuai. [Pelafalan “safar”](pelafalan-safar.wav) didengarkan ulang pada pembuka, keberangkatan dan kepulangan. |
| Pilihan jawaban | PASS. Pada lebar 320 piksel, kedua gambar di setiap pasangan berhasil dimuat dan sejajar dengan selisih kurang dari satu piksel. Pengujian mencakup enam kendaraan dan tahap tujuan. |
| Petunjuk dan hasil | PASS. Spasi memilih jawaban keliru dan menampilkan lampu. Enter pada jawaban benar menampilkan centang dan teks tanggapan. |
| Peta, daftar doa dan latihan urutan | PASS. Gambar pintu, koper, kunci dan rumah tetap sama. Nomor urutan tidak menghapus gambar. |
| Pemahaman anak | Belum diuji bersama anak dan pendamping. Temuan audit berasal dari peninjauan tampilan dan pengujian interaksi di peramban. |

[Tes animasi](../tests/animation.test.ts) memuat berkas GLB asli. Pada 20 posisi per rute darat, jarak pusat setiap gandar terhadap garis tengah lintasan di permukaan jalan diperiksa dalam toleransi 0,04 satuan model. Tes juga memeriksa putaran roda, kedua gerbong, pintu bus setelah berhenti, dan pemulihan posisi saat animasi diulang.

[Video empat rute darat](perjalanan-3d.mp4) merangkai tampilan aplikasi pada 24 bingkai per detik dengan suara pengantar dan empat klip peta. Video berdurasi 27,58 detik ini memakai waktu animasi terkendali. Kecepatan perangkat fisik, Lighthouse, dan Web Vitals belum diukur. [Rekaman gabungan](narasi-perjalanan.wav) memuat seluruh klip dalam urutan naskah.

## Pemeriksaan alur

| Tindakan | Hasil yang diperiksa |
|---|---|
| Beranda dan jenjang | Ayo jalan!, Mulai perjalanan dan Mulai misi mengarah ke enam kendaraan. Escape menutup dialog. Engsel membuka koper dan miniatur muncul sebelum kereta berangkat. |
| Pilih kereta, mobil, motor, bus, pesawat dan kapal laut | Tombol naik berubah sesuai kendaraan dan membuka peta dengan enam tahap. Saat unduhan mobil ditunda dan pengguna beralih dari motor ke bus, satu kanvas menampilkan bus hingga unduhan mobil selesai. |
| Jeda gerak, Putar koper, Lanjut gerak, Ulangi gerak | Kamera dapat diputar saat kendaraan dijeda. Setelah dilanjutkan, kendaraan bergerak hingga berhenti. Ulangi gerak pada layar pilihan membuka koper dari awal. |
| Naik bus, Matikan suara, Dengar cerita | Peta memulai narasi bus. Ketukan tombol suara menghentikannya. Tombol Dengar cerita dapat memulainya kembali. |
| Kurangi gerak dan suara nonaktif | Memilih mobil mengubah poster tanpa meminta model atau klip. Tombol Naik mobil tetap membuka peta. |
| Ketuk tahap, kembali ke peta, ganti kendaraan | Tahap dapat dipilih langsung. Tanda tahap aktif mengikuti kunjungan terakhir. |
| Buka pintu, Coba sendiri, Buka bacaan | Bacaan tampil, tersembunyi dan tersedia kembali. Ikon buku dan status `aria-expanded` mengikuti perubahan. |
| Pilihan keliru dan pilihan benar | Lampu menyertai petunjuk. Jawaban benar menampilkan centang. SD 4–6 mendapat pertanyaan kedua sebelum tombol lanjut muncul. |
| Menanjak lalu menurun | Pertanyaan dan arah berubah. Jawaban menurun membuka tasbih. |
| Singgah dan tujuan | Latihan meminta perlindungan dan menjaga kebersihan dapat diselesaikan. |
| Pulang dan kartu pos | Delapan bagian tampil. SD 4–6 mengurutkan empat situasi. Kartu kapal, pesawat dan kendaraan darat tersimpan dan tautan peta berfungsi. Semua 18 kombinasi rute dan jenjang berhasil. |
| Kembali ke beranda | Tautan lanjut memakai kendaraan dan tahap terakhir. Tautan Pilih kendaraan lainnya menampilkan ikon mobil dengan panah tukar. |
| Buka doa, Saat singgah | Dua ketukan langsung menampilkan teks Arab tanpa memuat 3D. Keenam kartu dan tautan navigasi diperiksa. |
| Dengar cerita, Jeda, Teruskan, Matikan suara | Status pemutaran berubah dan mematikan suara menghentikan klip aktif. |
| Latin dan mode kelas | Teks Latin dapat disembunyikan. Navigasi berkurang saat mode kelas aktif. |
| Putar koper dan Atur ulang | Satu kanvas WebGL muncul. Preferensi pengurangan gerak mengembalikan poster. Tanpa WebGL, latihan tetap bisa diselesaikan. |
| Pendamping | Sakelar menyimpan pilihan. Pembatalan reset mempertahankan kartu. Konfirmasi reset menghapus progres dan menjaga preferensi. |
| Unduh paket dan Hapus unduhan | Bisa dibuka kembali tanpa jaringan. Konfirmasi penghapusan membersihkan cache aplikasi. |
| Papan ketik | Tab, Enter, spasi dan Escape dipakai untuk memilih jenjang dan kendaraan serta membuka peta. |

## Pemeriksaan desain antislop

### Persyaratan dasar

| Aturan | Hasil dan bukti |
|---|---|
| R-02 | PASS. Label pesawat, latihan, dan pengaturan efek tidak memakai tanda pisah panjang. |
| R-03 | PASS. Uji lebar 320, 390, 600, 768, 820, 900, 901, 960, 1024, 1180, 1280, 1600 dan 1920 piksel tidak menemukan gulir mendatar. |
| R-17 | PASS. Nomor tahap berasal dari daftar tahap. Ukuran paket berasal dari manifest. |
| R-18 | PASS. Tidak ada testimoni. |
| R-23 | PASS. Pengguna meminta kapal laut, jet penumpang, animasi jawaban dan bunyi baru. Keduanya memakai gaya mainan kayu. Rekaman baru memakai profil narator yang sudah dipilih. Sampel pribadi hanya menjadi acuan gaya. |
| R-24 | PASS. Beranda, Kenangan dan Pendamping memiliki halaman dan tautan nyata. |
| R-25 | PASS. Kontras teks utama pada krem 12,49 banding 1, hijau pada krem 6,23, putih pada hijau 6,59 dan putih saat sorot 4,99. |
| R-26 | PASS. Hasil tindakan tercantum dalam tabel alur. |
| R-27 | PASS. Kenangan kosong memberi pilihan perjalanan. Unduhan memiliki status pemuatan, kegagalan, dan selesai. |
| R-28 | PASS. Tidak ada FAQ generik. |
| R-32 | PASS. Fokus bergaris dan tombol HTML menyertai interaksi model. |
| R-33 | PASS. Komponen Astro, TypeScript dan CSS ditulis langsung. Skrip aset membangun GLB, WebP dan paket distribusi. |
| R-34 | PASS. Hanya tema terang sesuai brief. |
| R-35 | PASS. Hasil build dijalankan dan diuji di Chromium. |
| R-36 | PASS. Ukuran transfer diukur pada server lokal. Tidak ada klaim hasil uji lapangan. |
| R-37 | PASS. Acuan visual adalah koper kuning, miniatur kayu dan warna brief. |
| R-38 | PASS. Sumber ditautkan dan status draf serta ketiadaan rekaman Arab dinyatakan. |
| R-39 | PASS. Bahasa Indonesia, blok Arab RTL, nama kontrol, tombol asli, gaya fokus dan pengurangan gerak tersedia. |
| R-40 | PASS. Poster utama diberi dimensi dan prioritas tinggi. Modul 3D dipisahkan dari jalur baca. |

### Tujuan visual

| Aturan | Hasil dan alasan |
|---|---|
| R-01 | PASS. Krem polos menjaga teks dan siluet koper mudah dibaca. |
| R-04 | PASS. Pengeras suara mengatur suara aplikasi. Panah melingkar memutar ulang jawaban yang bergambar. Tombol putar dan jeda mengendalikan satu klip. Satu ikon pemutaran terlihat pada tiap keadaan. |
| R-06 | PASS. Baloo 2 untuk judul membulat, Nunito Sans untuk isi, Noto Naskh Arabic untuk harakat. |
| R-07 | PASS. Latar bukit menghubungkan halaman awal dengan rute Priangan. |
| R-08 | PASS. Panah menunjukkan arah perjalanan atau navigasi. |
| R-09 | PASS. Jenjang berupa kontrol yang membuka pilihan. |
| R-10 | PASS. Teks berada pada bidang solid. |
| R-12 | PASS. Bayangan menempatkan koper di atas permukaan. Tepi bawah tombol menandai bagian yang dapat ditekan. |
| R-13 | PASS. Tidak ada efek cahaya dekoratif berulang. |
| R-14 | PASS. PAUD menampilkan tiga gambar per baris. SD 1–3 menampilkan dua rute per baris. SD 4–6 menampilkan daftar misi di desktop dan dua misi per baris di ponsel. Pada 320 × 568, kontrol 3D berada di sebelah koper. |
| R-19 | PASS. Gerak mengikuti pembukaan, lereng, pelayaran, penerbangan, dan tindakan yang dipilih anak. Gerak ilustrasi berhenti setelah satu putaran. Tombol jeda dan ulang kendaraan tersedia. Saat diam, render berhenti. |
| R-22 | PASS. Ilustrasi dibuat di Blender dengan bahan dan pencahayaan model koper. Gambar peron dan bus mempertahankan sudut pandang saat posisi benda berubah. |

### Karakter

- PASS. Arah awal aplikasi belajar PAUD dan SD memakai miniatur kayu, energi 3, variasi tata letak 2 dan gerak 2.
- PASS. Beranda cerah, kartu doa tenang dan gerak terbatas pada adegan interaktif.
- PASS. Fokus bergeser dari koper, ke pilihan kendaraan, lalu satu pertanyaan atau bacaan.
- PASS. Jarak memisahkan narasi, pertanyaan, pilihan, Arab, Latin dan arti.
- PASS. Kuning menonjolkan koper dan tahap terpilih.
- PASS. Lengkungan koper dan lanskap Priangan berulang pada peta, latihan dan kartu pos.

### Konsistensi dan ketahanan

| Aturan | Hasil dan bukti |
|---|---|
| C-1 | PASS. Bentuk, tipografi dan warna mengikuti sasaran anak serta keterbacaan. |
| C-2 | PASS. Tabel alur mencatat tindakan dan perubahan layar. |
| C-3 | PASS. Setiap halaman mendukung perjalanan, bacaan atau pendampingan. |
| C-4 | PASS. Pengujian mencakup tanpa WebGL, pergantian cepat saat model dimuat, penyimpanan diblokir, gerak berkurang dan kartu tanpa JavaScript. |
| C-5 | PASS. Sumber bacaan dan angka pengukuran dibedakan dari hasil yang belum diuji. |
| R-05 | PASS. Komposisi berubah dari diorama ke kisi, peta dan kartu bacaan. |
| R-11 | PASS. Tombol suara bulat, pilihan membulat, kartu pos bersudut lebih kecil. |
| R-15 | PASS. Tindakan utama menyebut kegiatan, seperti Mulai perjalanan dan Buka doa. |
| R-16 | PASS. Teks berisi perintah belajar dan pertanyaan situasional. |
| R-20 | PASS. Koper, rel, rumah dan kendaraan mempertahankan identitas produk tanpa judul. |
| R-21 | PASS. Tema terang mempertahankan warna kertas sesuai brief. |
| R-29 | PASS. Krem, biru tua dan hijau menjadi warna antarmuka, kuning sebagai sorotan. Warna lain membedakan objek cerita. |
| R-30 | PASS. Aset dibuat khusus untuk alur safar keluarga. |
| R-31 | PASS. Pilihan visual dan kegunaan dicatat pada tabel tujuan visual. |
