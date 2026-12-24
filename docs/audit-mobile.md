# Audit Android dan iPhone untuk Koper Safarku

24 Desember 2026 · Versi pengembangan lokal · Astro 7.5.3

**Pembaruan narasi Kang Yahya.** Paket lokal `b2fcfba1473132a0` berisi 31 narasi, 15 efek dan 7 latar. Ketiga puluh tes seluler lulus pada profil Pixel 7 dan iPhone 13. Semua berkas audio dapat didekode saat luring. Isi setiap MP3 narasi dalam paket cocok dengan rekaman terbaru di `public/audio/`.

Dalam uji pembaruan terpisah, kedua profil mengunduh versi lama, lalu memilih **Pendamping → Perbarui paket** setelah versi baru tersedia. Saat jaringan diputus kembali, 31 rekaman sudah berganti. Tahap terakhir di kapal, jenjang SD kelas 4–6 dan pilihan mematikan efek suara tetap tersimpan. [Dengarkan narasi](uji-narasi.html) atau [periksa naskah dan volume](naskah-kang-yahya.csv).

Pengukuran tata letak dan animasi berikut berasal dari audit sebelum penambahan suasana perjalanan. [Catatan audio terbaru](../README.md#materi-dan-audio) mencakup pengaturan tambahan.

[Buka perbandingan visual](audit-mobile.html) · [Unduh pengukuran animasi](mobile/animasi.csv) · [Tes sentuh](../tests/app.mobile.ts) · [Konfigurasi](../playwright.mobile.config.ts)

**Kesimpulan.** Ketiga jenjang dapat digunakan dengan sentuhan pada dua profil Playwright. Setelah perbaikan, kontrol yang diukur memenuhi sasaran 48 × 48 piksel CSS. Narasi dapat dimulai dengan satu ketukan ketika peramban menahan suara. Di kedua profil, semua berkas suara bisa dibaca tanpa jaringan setelah paket diunduh. Pembaruan gambar kendaraan berhenti saat koper keluar dari area pandang.

Kinerja ponsel fisik, volume pengeras suara dan kenyamanan jari anak belum teruji. Seluruh perubahan dalam laporan ini disimpan lokal. Situs aktif tidak berubah.

## Apa yang berubah untuk anak

| Jenjang | Temuan dan perbaikan | Bukti layar |
| --- | --- | --- |
| PAUD | Di layar pendek, bagian bawah tombol utama bisa terpotong. Kini anak dapat memilih satu dari enam gambar dan melihat nama kendaraannya di tombol naik. Di layar mendatar, koper dan pilihan tampil berdampingan. Ketukan pada jawaban yang tepat memutar bunyi pengait dan narasi lanjutan. | [Pixel](mobile/pixel-paud.png) · [iPhone](mobile/iphone-paud.png) · [Mendatar](mobile/pixel-landscape.png) |
| SD kelas 1–3 | Area nomor baris semula hanya 25–32 piksel. Nomor kini dapat diketuk dalam bidang 48 × 48 piksel atau lewat teksnya. Saat nomor ada di tepi layar, halaman bergeser seperlunya agar tulisan Arab dan Latin yang disorot tampak bersama. | [Pixel](mobile/pixel-awal.png) · [iPhone](mobile/iphone-awal.png) |
| SD kelas 4–6 | Saat jari diangkat, warna hijau bisa tertinggal pada pilihan alasan yang keliru. Sekarang pilihan itu berwarna kuning dengan petunjuk “Coba lagi”. Jawaban benar mendapat penanda hijau. Petunjuk yang sebelumnya berada di luar layar langsung terlihat. | [Pixel](mobile/pixel-lanjut.png) · [iPhone](mobile/iphone-lanjut.png) · [Pertanyaan](mobile/iphone-question.png) · [Mendatar](mobile/iphone-lesson.png) |

## Ketepatan sentuhan dan tata letak

- Tinggi tautan logo sebelumnya 32–42 piksel dan tautan sumber doa sekitar 23 piksel. Area ketuk keduanya kini setinggi minimal 48 piksel CSS. Pada ukuran 375 × 548, bagian bawah tombol mulai atau naik sebelumnya melewati layar sebanyak 3–9 piksel. Tombol utama terlihat penuh pada pengujian potret.
- Pada 320 × 568, saat suara ditahan peramban, tombol naik melewati tepi bawah hingga 20 piksel. Setelah perbaikan, bagian bawah tombol pada SD awal berada di posisi 534 piksel. [Tangkapan layar WebKit](mobile/iphone-320.png) merekam kondisi penolakan putar otomatis yang disimulasikan.
- Patokan aplikasi web ini adalah bidang sentuh 48 × 48 piksel CSS. Sebagai acuan desain, [Android Developers](https://developer.android.com/guide/topics/ui/accessibility/apps) menganjurkan 48 × 48 dp untuk kontrol aplikasi Android. Pengukuran web memakai satuan CSS.
- **792 kombinasi** meliputi dua mesin peramban, tiga jenjang, 11 halaman dan 12 ukuran. Uji dengan gerak dikurangi memeriksa lebar dokumen, batas kiri dan kanan kontrol, serta ukurannya. Tidak ditemukan halaman melebar, kontrol keluar dari sisi layar atau area ketuk di bawah sasaran.
- **318 pemeriksaan halaman** meliputi seluruh 53 alamat HTML × tiga jenjang × dua profil standar. Pengujian menggulir setiap kontrol aktif yang tampil ke area pandang, lalu memeriksa elemen di titik tengahnya dengan `elementFromPoint`. Dialog jenjang diuji terpisah. Ini memeriksa apakah ada lapisan yang menghalangi ketukan. Alur interaktif di bawah memakai ketukan Playwright untuk memeriksa hasil tindakan.
- Ukuran yang diuji dalam piksel CSS mencakup 320 × 568, 360 × 640, 375 × 548, 390 × 664, 412 × 839, 430 × 760, 568 × 320, 667 × 375, 844 × 390, 768 × 1024, 820 × 640 dan 1024 × 768. Uji ukuran mencakup beranda, pilihan kendaraan, peta pesawat, tiga tahap kapal, Kenangan, Pendamping, daftar doa, doa pulang dan doa keluar rumah.
- Pengujian ukuran dan titik tengah mencakup tombol, tautan yang tampil, masukan dan ringkasan yang bisa dibuka. Tautan pintas khusus papan ketik dikecualikan dari pengukuran sentuh. Kontrol yang muncul sesudah anak menjawab diperiksa dalam alur kapal.

## Gerak 3D

Pada perangkat dengan penunjuk sentuh utama, peta bayangan kini 512 × 512 piksel. Jika perenderan berulang kali melambat, resolusi render diturunkan bertahap dari rasio maksimum 1,5 hingga 1. Akibatnya detail bayangan bisa lebih lembut. Saat jari bergeser, beberapa perubahan kamera dirangkum pada pembaruan layar berikutnya. Gerakan kecil di bawah 7 piksel tidak langsung memutar koper. Pengguna tetap dapat menggulir vertikal atau mencubit untuk memperbesar halaman.

Saat anak membaca jauh di bawah koper, kanvas berhenti menggambar. Tes mengamati sepuluh siklus layar setelah kanvas keluar dari pandangan, lalu memeriksa bahwa render berjalan lagi saat koper kembali terlihat. Jeda manual tetap terpisah. Dalam mode gerak dikurangi, halaman yang diuji tidak meminta model GLB. Peralihan kereta, mobil, motor, bus, pesawat dan kapal hanya memakai satu kanvas.

### Hasil dua putaran pengukuran

| Profil | Jenjang | Putaran 1 | Putaran 2 | Jeda di atas 50 ms, putaran 1 / 2 |
| --- | --- | ---: | ---: | ---: |
| Pixel 7 | PAUD | 60,0 | 60,0 | 0 / 0 |
| Pixel 7 | SD 1–3 | 60,0 | 60,0 | 0 / 0 |
| Pixel 7 | SD 4–6 | 60,0 | 60,0 | 0 / 0 |
| iPhone 13 | PAUD | 59,0–60,5 | 58,7–60,0 | 0 / 0 |
| iPhone 13 | SD 1–3 | 49,5–60,0 | 59,0–60,1 | 4 / 0 |
| iPhone 13 | SD 4–6 | 59,4–60,3 | 59,4–60,4 | 0 / 0 |

Setiap angka adalah rata-rata interval layar dengan aktivitas WebGL per detik untuk satu kendaraan. Rentang menunjukkan nilai terendah dan tertinggi di antara enam kendaraan. Setiap putaran mencakup 36 sampel. Saat kendaraan sudah bergerak dan suara dimatikan, tes mengamati panggilan `clear` pada kanvas selama 1,8 detik. Beberapa panggilan dalam satu interval `requestAnimationFrame` dihitung sekali. Persentil ke-95 dan jumlah jeda setiap sampel tersedia di [data mentah](mobile/animasi.csv).

Pada putaran pertama, motor dan bus di WebKit masing-masing mencatat dua jeda di atas 50 milidetik. Pengukuran ulang tidak menunjukkan jeda sepanjang itu. Kode adegan 3D sama pada kedua putaran. Di antara keduanya, penyesuaian hanya menyangkut posisi bacaan dan petunjuk. Sampel pendek ini mengukur aktivitas render di Mac Apple M1. Hasilnya tidak menjamin laju gambar yang terlihat pada layar ponsel, khususnya saat baterai lemah atau perangkat memanas.

## Suara dan penggunaan tanpa jaringan

Pada versi sebelumnya, peramban bisa menolak pemutaran otomatis setelah pindah halaman dengan `NotAllowedError`. Permintaan berkas tetap berhasil meski suara belum mulai. Kini tombol [Ketuk untuk dengar](mobile/iphone-blocked.png) muncul jika peramban menahan narasi. Efek pembuka dan narasi berikutnya memakai ulang pemutar dari ketukan yang sama. Pendekatan ini mengikuti [panduan pemutaran MDN](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) dan [catatan WebKit tentang izin per elemen media](https://webkit.org/blog/7734/auto-play-policy-changes-for-macos/).

| Tindakan | Bukti |
| --- | --- |
| Mulai cerita ketika putar otomatis ditolak | Uji penolakan sekali di setiap mesin. Setelah satu ketukan, waktu klip bergerak dan tombol berubah menjadi “Jeda”. |
| Pilih kapal, buka peta dan jawab latihan | Waktu putar bergerak melewati 0,03 detik dengan suara aktif untuk narasi kapal, ombak, klakson dermaga, cerita rute, bunyi coba lagi dan pengait. PAUD juga memutar narasi setelah efek. |
| Jeda, teruskan dan matikan suara | Teks tombol mengikuti keadaan pemutar. Tidak ada pemutaran pada halaman selanjutnya setelah suara dimatikan. |
| Unduh dari Pendamping, lalu putus jaringan | Pada setiap profil, 31 narasi dan 11 efek berhasil didekode dengan sinyal audio. Permintaan sebagian MP3 menghasilkan status 206 untuk 60 byte yang diminta. Narasi dan efek pengait diputar luring. Unduhan tes dihapus dari profil sementara. |

Klip asli dipertahankan. Uji teknis ini memeriksa pemutaran dan isi sinyal. Kejelasan pengucapan serta kualitas pengeras suara belum dinilai melalui ponsel fisik. Audio narasi berbahasa Indonesia. Bacaan Arab tetap dibimbing pendamping.

### Pemeriksaan tambahan pada dua profil

- Pada uji pesawat melalui ketukan, waktu pemutaran narasi kendaraan dan efek lepas landas sama-sama bertambah di Chromium dan WebKit.
- Pada uji terpisah dengan selang waktu animasi buatan 46 milidetik, resolusi efektif turun dari sekitar 1,5 menjadi 1 kali ukuran CSS. Setelah jeda manual, menggulir keluar dari kanvas dan kembali tidak mengaktifkan gerak sampai tombol lanjut diketuk. Angka simulasi ini dikecualikan dari tabel pengukuran gerak.

## Hasil pemeriksaan teknis

| Pengujian | Hasil |
| --- | --- |
| Astro dan Node | PASS. Astro memeriksa 44 berkas tanpa galat, peringatan, atau petunjuk. Semua 13 tes data lulus. |
| Build lokal | PASS. Tersedia 53 halaman statis. Paket luring `e140247bbaf377f9` berisi 213 berkas dengan total 13.493.668 byte. |
| Bobot awal | Beranda memakai 273.319 byte menurut Resource Timing lokal. Vite masih memperingatkan ukuran modul adegan 3D opsional sebesar 650.163 byte sebelum kompresi jaringan. |
| Sentuhan | PASS. Semua 22 skenario lulus dalam satu rangkaian, masing-masing 11 untuk Pixel 7 dan iPhone 13. Setelah penyesuaian terakhir untuk layar sempit, delapan tes tata letak dan pemutaran yang terdampak lulus kembali, termasuk kasus 320 × 568. |
| Alur umum | PASS setelah uji ulang. Sebanyak 49 dari 50 skenario lulus saat diuji bersamaan dengan rangkaian sentuhan. Uji pesawat melewati batas waktu respons efek terbang sebelum rute 3D terkonfirmasi. Skenario itu lulus dalam 20,3 detik saat dijalankan sendiri tanpa mengubah kode atau batas waktu. Dua tes ukuran dan tombol utama lulus kembali setelah penyesuaian terakhir. |
| Laporan visual | PASS. Kedua pemilih profil memuat tiga gambar sesuai jenjang di Chromium dan WebKit. Pemeriksaan lebar 320, 390, 667, 880 dan 1280 piksel tidak menemukan luapan mendatar. |

## Cara mengulangi pengujian

Gunakan dependensi proyek yang terpasang dari berkas kunci. Playwright memakai pratinjau lokal di port 4173 dan menjalankan server jika diperlukan.

```sh
npm run check
npm test
npm run build
npx playwright install chromium webkit
npm run test:browser
npm run test:mobile
UKUR_ANIMASI=1 npm run test:mobile -- --grep "Enam kendaraan"
```

Gunakan perintah terakhir secara terpisah saat tidak ada pekerjaan grafis lain. Ulangi untuk mendapatkan putaran kedua. Pada Mac pengujian, Chromium menggunakan profil sentuh Pixel 7 dengan viewport 412 × 839 dan WebKit menggunakan profil iPhone 13 dengan viewport 390 × 664. Playwright menjalankan mesin desktop dengan emulasi sentuhan.

## Pemeriksaan langsung yang masih diperlukan

1. Di Android kelas pemula dan iPhone, coba sesi pertama setelah membuka tautan. Pilih setiap jenjang, lalu dengarkan cerita memakai pengeras suara dan earphone. Kunci layar, buka lagi, dan pastikan ketukan berikutnya memutar suara yang sesuai.
2. Putar ponsel saat perjalanan berlangsung. Ulangi rute motor, bus, kapal dan pesawat saat mode hemat daya aktif. Periksa gerak, panas, posisi kontrol di dekat tepi dan respons saat menggulir.
3. Dengan pendamping, amati apakah anak PAUD dapat memilih kendaraan, anak SD awal dapat menemukan baris Latin yang sesuai, dan anak SD lanjut memahami cara memperbaiki alasan. Catat salah ketuk dan langkah yang memerlukan bantuan.

## Pemeriksaan desain dan alur

Bagian ini memperbarui [pemeriksaan desain antislop](pemeriksaan.md#pemeriksaan-desain-antislop) untuk antarmuka yang berubah. PASS berlaku dalam lingkup simulasi di atas. Bukti berupa [tangkapan layar](audit-mobile.html), [pengujian sentuhan](../tests/app.mobile.ts) dan [pengujian alur umum](../tests/app.spec.ts).

| Aturan | Hasil dan bukti |
| --- | --- |
| R-03 | PASS. Tidak ada luapan mendatar pada 792 kombinasi. Dialog pemilihan jenjang bisa digulir di layar pendek. |
| R-04 | PASS. Tombol suara mengubah status dan nama. Tombol cerita menampilkan satu ikon putar atau jeda sesuai keadaan pemutar. |
| R-05 | PASS. Di layar mendatar, diorama dan pilihan atau pertanyaan dibaca berdampingan. Potret pendek menempatkan kontrol di sisi koper. |
| R-06 | PASS. Judul Baloo 2, isi Nunito Sans dan tulisan Arab Noto Naskh Arabic tetap tampil pada tangkapan layar bacaan. |
| R-09 | PASS. Jenjang bisa dipilih dengan ketukan. Hanya jenjang aktif yang ditandai centang. |
| R-11 | PASS. Tombol suara berbentuk bulat, pilihan kendaraan berbentuk kartu bergambar, nomor baris tetap kecil secara visual meski bidang ketuk diperluas. |
| R-14 | PASS. Kisi PAUD memuat tiga kendaraan per baris. Pada lebar ponsel, pilihan SD ditata dua per baris. |
| R-15 | PASS. Tombol naik menyebut nama kendaraan terpilih. Aksi “Ketuk untuk dengar” langsung memulai ulang pemutaran yang tertahan. |
| R-16 | PASS. Anak mendapat petunjuk “Coba lagi” diikuti arahan terkait pertanyaan, tanpa membuka tahap selanjutnya sebelum jawaban tepat. |
| R-19 | PASS. Koper, kendaraan dan kamera bisa dikendalikan. Aktivitas WebGL terhenti di luar tampilan dan pilihan kurangi gerak mencegah unduhan model. |
| R-25 | PASS. Dari warna CSS, rasio kontras teks biru pada tombol kuning 9,16 banding 1, teks biru pada latar percobaan ulang 11,91 dan huruf cokelat pada lingkaran kuning 6,22. |
| R-26 | PASS. Klip terbukti berjalan lewat waktu pemutaran, nomor mengubah sorotan serta jawaban memperlihatkan hasil atau petunjuk. |
| R-27 | PASS. Hambatan putar otomatis menawarkan ketukan. Saat WebGL tidak tersedia, pilihan dan latihan dapat dipakai lewat gambar. |
| R-32 | PASS. Putar koper dan jeda gerak memiliki tombol asli. Nomor baris bekerja dengan sentuhan maupun papan ketik. |
| R-35 | PASS. Pengujian memuat hasil build Astro dari server lokal di Chromium dan WebKit. |
| R-36 | PASS. Pengukuran animasi tersimpan dalam 72 baris data, termasuk empat jeda panjang pada putaran pertama. |
| R-39 | PASS. Teks Arab tetap RTL. Pembaca bisa menutup teks Latin, mengulang baris dan mengaktifkan mode kelas atau pengurangan gerak. |
| R-40 | PASS. Poster memiliki dimensi tetap. Modul 3D terpisah dari halaman baca dan tidak diminta saat gerak dikurangi. |
| C-1 | PASS. Warna, bentuk dan gambar pilihan mempertahankan tampilan koper mainan. Penanda benar dan coba lagi juga memakai teks. |
| C-2 | PASS. Tabel per jenjang dan uji suara mencatat tindakan serta hasilnya. |
| C-3 | PASS. Beranda, peta, kegiatan, bacaan, Kenangan dan Pendamping tercakup dalam tes halaman. |
| C-4 | PASS. Uji mencakup putar otomatis yang ditolak, luring, rotasi, tanpa WebGL dan gerak dikurangi. |
| C-5 | PASS. Angka diambil dari pemeriksaan lokal. Tes dengan anak dan perangkat nyata dicatat terpisah. |
