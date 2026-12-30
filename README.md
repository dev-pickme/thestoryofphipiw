# The Story of PhiPiw

Visual novel 2D dan runner berbasis Vite serta JavaScript ES modules, tanpa framework UI atau backend. Pemain dapat memilih durasi 1, 6, atau 12 bulan dan melihat ending setelah bulan terakhir.

## Menjalankan proyek

Prasyarat: Node.js 20.19+ atau 22.12+.

```sh
npm ci
npm run dev
```

Untuk build produksi: `npm run build`, lalu `npm run preview`. Hasilnya berada di `dist/`. Konfigurasi Vite memakai `base: './'` agar aset bekerja dari subfolder saat situs statis diterbitkan.

## Struktur

```text
src/main.js                 Bootstrap, preload, daftar scene, dan skala layar
src/assets/manifest.js      Path aset runtime dan preload gambar
src/config/balance.js       Angka ekonomi, runner, dan rumus target/ending
src/config/screens.js       Referensi node layar Figma
src/core/                   GameState, save, pengaturan, scene, input, audio
src/data/dialogs/           Isi dialog per adegan
src/data/endings.json       Teks dan judul empat ending
src/scenes/                 Adegan dan alur cerita
src/minigames/run/          Level, simulasi, collision, render, hasil
src/ui/                     Komponen DOM yang dipakai lintas adegan
src/styles/                 CSS utama dan penyesuaian revisi
public/assets/             Gambar dan GIF yang dimuat game
public/bgm/                Lima trek musik
public/fonts/              Font Jersey lokal dan lisensi
local/                     Arsip aset sumber; bukan path runtime
tests/                     Tes unit/simulasi dan skrip QA browser
docs/                      Audit desain
```

Alur utama: pilih karakter dan durasi → prolog dan tutorial lari → siklus bulanan kerja/gajian → cerita kamar → pilih lari atau lewati → kegiatan setelah lari → bulan berikutnya atau ending. `src/main.js` mendaftarkan scene, sedangkan `SceneManager` menangani perpindahan dan penyimpanan scene.

## Sumber dan audit aset

Sumber proyek: [repositori GitHub](https://github.com/dev-pickme/thestoryofphipiw). Referensi visual: [Figma The Story of PhiPiw](https://www.figma.com/design/FLSICZtml6tA6U7NVehiWX/The-Story-of-PhiPiw); catatan audit ada di `docs/FIGMA_AUDIT_1.2.md`.

`src/assets/manifest.js` memetakan aset ke `public/assets/` dan memuat gambar dengan empat pekerja paralel. Latar cafe variasi tertentu sengaja tidak dipreload, tetapi tetap memakai path lokal. GIF karakter `male_work.gif` dan `female_work.gif` dipetakan ke key `male_working`/`female_working`. Ikon UI, potret, latar, serta aset runner telah berada di `public/assets/`; game tidak mengambil URL Figma saat runtime. Musik dibaca dari `public/bgm/`, sementara efek dan suara dialog dibuat melalui Web Audio. `local/` hanya arsip sumber dan tidak dibaca aplikasi.

## State, save, dan transaksi

`GameState` menyimpan karakter, uang, cinta, bulan, scene, posisi dialog, seed lintasan, pengaturan, dan `flags`. Save permainan berada di `localStorage` dengan key `phipiw.save.v1`, pengaturan terpisah di `phipiw.settings.v1`, serta riwayat ending di `phipiw.endings.v1`. Validasi save menerima durasi 1, 6, dan 12 bulan; save rusak atau format yang tidak cocok tidak dilanjutkan. Menu awal menawarkan **Lanjutkan** bila save valid. Saat ending dicapai, save permainan dihapus, sementara pengaturan dan riwayat ending tetap tersimpan.

Tawaran gaji disimpan sebagai `salaryOffer:bulan` tanpa langsung menambah uang. Tombol **Ambil Gaji** mencatat `salary:bulan` dan menambah saldo sekali; animasi HUD 1,2 detik hanya tampilan. Hadiah lari disimpan sebagai `run:prologue` atau `run:bulan`; pembelian kegiatan dicatat sebagai `action:bulan`. Flag tersebut membuat kunjungan ulang atau reload tidak menggandakan transaksi. Hasil lari menyimpan scene tujuan bersamaan dengan hadiah sebelum transisi. Reload di tengah lari mengulang lintasan dari seed yang sama.

`advanceMonth()` menaikkan bulan dan mengarahkan bulan setelah durasi ke `ending`. `deadline.week = 4` adalah penanda naratif empat minggu, bukan empat siklus mingguan tersendiri. Scene dibersihkan saat keluar, dan simulasi/audio mengikuti jeda pengaturan serta visibilitas tab.

## Rumus balance

Untuk durasi satu bulan, gaji acak dalam kelipatan Rp1.000 dari Rp10.000 sampai Rp15.000; durasi 6/12 bulan memakai Rp10.000–Rp30.000. Setelah kegiatan mingguan, pilihan kegiatan selanjutnya adalah Nongkrong (Rp10.000, +5 cinta), Nonton (Rp50.000, +15 cinta), atau Pulang (gratis, +0); pilihan yang tak terjangkau dinonaktifkan. Dengan gaji satu bulan, Nonton tidak terjangkau tanpa saldo tambahan.

Satu hati lari bernilai 1 cinta. Finish menang memberi bonus 5; finish kalah memberi bonus 2. Jatuh ke lubang menyimpan hati yang telah diambil tanpa bonus finish dan mengunci lari pada bulan berikutnya. Tiga kemenangan bulanan beruntun memberi pengali 2 untuk hadiah mulai kemenangan ketiga; tutorial tidak masuk streak. Tutorial dan bulan 1–6 masing-masing menyediakan 20 hati; bulan 7–12 menyediakan 30 hati. Untuk minigame meracik/kafe, Racik Matcha memberi hingga +35 cinta (+5K), Racik Kopi hingga +45 cinta (+15K), dan Beli Minuman memberi +30 cinta (-10K).

`maxLovePossible()` menetapkan target `70` / `280` / `550` untuk `1` / `6` / `12` bulan. `endingFor()` memakai ambang **Happy Ending ≥60%** (`330+` cinta di 12 bulan), **Gebetan ≥35%** (`98+` / `193+`), **Sebatas Teman ≥15%** (`11+` / `42+` / `83+`), dan **Cuma Kenal** di bawah `15%`. Ending tertinggi tetap dibatasi menurut durasi: Sebatas Teman untuk 1 bulan, Gebetan untuk 6 bulan, Happy Ending untuk 12 bulan. Hasil akhir ditampilkan pada layar ending (persentase dibatasi maks `100%`) dan dicatat dalam riwayat menu utama; ending yang belum didapat ditampilkan sebagai titik.

## Runner dan performa

Runner bergerak maju otomatis. Space atau tap pada lintasan memulai lompatan; menahan menghasilkan lompatan lebih tinggi dan melepas lebih awal memendekkannya. Tombol lompat mobile serta kontrol kiri/kanan sudah dihapus. Countdown 3–2–1 mengunci input sampai mulai. Tutorial tidak memiliki lubang; lari cerita memakai tingkat kesulitan ekstrem sejak bulan pertama, dengan lubang, pagar kecil/besar, dan burung. Menabrak rintangan memperlambat pemain selama 0,5 detik; jatuh mengakhiri ronde dan memicu cerita cedera.

Level dibangkitkan dari seed tersimpan dan bulan dengan generator deterministik. Objek hati, pagar, lubang, dan burung dibuat sebelum ronde. Simulasi memakai langkah tetap 1/120 detik di dalam `requestAnimationFrame`, dengan delta frame dibatasi 50 ms. Canvas menggambar parallax dan lintasan; GIF pemain, lawan, dan burung memakai elemen gambar DOM agar tetap animasi. Tab tersembunyi, pengaturan, dan orientasi portrait menjeda simulasi. Sasaran render 60 FPS belum dibuktikan lewat benchmark perangkat mobile fisik.

## Pengujian

```sh
npm test
npm run build
npm run test:e2e
node tests/mobile.js
node tests/dialog-audio.js
node tests/revision13.js
node tests/revision14.js
```

Skrip browser memerlukan server dev di `http://127.0.0.1:5173`; default memakai Edge, atau set `BROWSER_CHANNEL=chrome` untuk Chrome. Hasil tangkapan layar/laporan ditulis ke `test-results/`. Tes unit mencakup ekonomi, transaksi, seed, collision, dan simulasi lari. Beberapa tes historis masih memiliki ekspektasi target 12 bulan 743 (kode menghasilkan 745) atau asumsi simulasi runner lama; kegagalan tersebut perlu ditinjau sebelum dipakai sebagai gerbang rilis.

## Desain dan penyesuaian yang disengaja

Artboard acuan 1920×1080 diskalakan proporsional dengan letterbox; portrait menampilkan permintaan rotasi. UI memakai font Jersey lokal, token warna dan komponen dari Figma. Kesamaan pixel untuk semua frame belum diklaim: lintasan runner dibangkitkan secara prosedural, HUD menampilkan state dinamis, dan dialog Indonesia disesuaikan dengan alur game.

Pemilih durasi mengaktifkan 1/6/12 bulan. Pemilih kegiatan Sabtu menampilkan **Makan Bersama** dan **Meracik Minuman** sebagai *Akan Datang*; hanya **Lari Bersama** aktif, dengan opsi melewati lari. Setelah lari, pilihan Nongkrong/Nonton/Pulang tetap ada. Layar hasil lari, layar ending, dan riwayat ending menu utama aktif. Musik mengikuti scene, dan trek runner dimulai ulang saat memasuki scene lari; browser memulai audio setelah interaksi pengguna.

## Pertanyaan/asumsi

- Cinta tutorial masuk ke total cinta dan ke rumus target historis. Perlu dipastikan apakah aturan ini tetap berlaku pada versi penuh.
- Untuk versi penuh, hasil maksimum target 12 bulan pada kode kini 745, berbeda dari angka 743 pada catatan revisi lama; angka balance perlu disepakati sebelum rilis.
- Dialog dan beberapa adegan visual merupakan adaptasi dari referensi Figma; audit visual lengkap per frame masih terbuka.
- Tanggal 3 Januari 2027 masih tercatat di `note.txt`; layar Coming Soon telah dihapus pada Revisi 2.1.

## Revisi 2.1

- Pilihan 6 dan 12 bulan dibuka kembali bersama 1 bulan, termasuk validasi save untuk ketiga durasi.
- Setelah bulan terakhir, pemain melihat ending berdasarkan cinta dan durasi. Riwayat ending kembali tampil di menu utama, tersimpan terpisah dari save, dan mempertahankan ending yang sudah pernah dicapai sesuai fitur Revisi 1.10.
- Layar Coming Soon dihapus. Perubahan dibuat di lokal, lalu di-commit dan di-push ke branch `dev` GitHub.

## Revisi 2.2

- Pembaruan diterapkan di lokal dan dikirim melalui commit ke branch `dev` GitHub. Label game menjadi versi 2.2; versi paket menjadi 2.2.0.
- Semua scene `loading_*`, `*_loading`, serta `gajian` menghentikan musik dan mengembalikan posisi trek ke awal. Pengaturan atau interaksi pengguna tidak memulai ulang musik selama scene tersebut. Musik kembali berjalan ketika memasuki scene dengan pemetaan lagu. Boot loading juga dimulai tanpa musik.
- Tombol Jump mobile dihapus. Pemain tetap melompat dengan tap pada lintasan, atau Space pada desktop.
- Zoom melalui gesture, Ctrl/Cmd+wheel, dan shortcut zoom dibatasi; viewport meminta skala tetap. Browser atau pengaturan aksesibilitas tertentu tetap dapat mengabaikan pembatasan halaman, sehingga zoom dari menu browser tidak dijamin dapat diblokir.
- Latar kegiatan Sabtu `cafe0_cs0_gbk1.png` sekarang ikut preload awal. Sebelumnya semua key `cafe*` dilewati, sehingga gambar sekitar 1,8 MB baru dimuat ketika scene dibuka. Varian cafe yang belum dipakai tetap tidak dipreload untuk membatasi unduhan awal.
- Lag mobile belum diukur pada perangkat fisik. Kandidat beban pada `minigame_running`: canvas 1920×1080 digambar ulang tiap frame, tiga lapisan parallax PNG sekitar 8 MB total terkompresi, GIF karakter/burung, pembaruan DOM, dan simulasi 120 langkah per detik. Ukuran unduhan tidak sama dengan biaya render atau memori setelah decode. Langkah optimasi berikutnya yang perlu diprofilkan adalah resolusi canvas adaptif untuk mobile, aset parallax lebih kecil, dan pengurangan animasi di luar layar. Revisi ini tidak mengubah fisika atau menjanjikan peningkatan FPS.
- Verifikasi: tes regresi audio `node --test tests/revision22.test.js`, build produksi, dan `git diff --check` lolos. Pengujian gesture/zoom dan FPS pada ponsel fisik belum dilakukan.

## Revisi 2.3

- Versi game 2.3 / paket 2.3.0, pembaruan lokal dan branch dev.
- Seleksi teks/layer dan drag gambar dinonaktifkan di permukaan game.
- Loading lari menunggu aset gambar, font, dan musik; tombol Mulai Lari muncul setelah siap, dengan GIF karakter terpilih.
- Pengaturan volume Dialog terpisah dari musik dan efek suara.
- Gerak horizontal awan diperjelas.
- Tiga energi per lari; tabrakan mengurangi satu energi. Maksimal tiga retry berbiaya 5.000, 10.000, 15.000, dengan countdown baru. Uang tidak cukup menonaktifkan retry. Menyelesaikan lari mempertahankan hati percobaan terakhir; retry memulai pengumpulan baru. Batas retry tersimpan saat refresh.
- Log percakapan per scene dapat dibuka/tutup, digulir, dan diperbarui saat teks tampil.
- HUD uang dan cinta beranimasi saat bertambah; uang mendapat efek suara.

## Revisi 2.4

- Versi game 2.4 dan paket 2.4.0; pembaruan lokal dikirim ke branch `dev`.
- Folder `local/` dan seluruh isinya dihapus dari branch.
- Volume Musik, Efek Suara, dan Dialog mulai dari 50%. Base gain musik MP3 turun 60%; gain dialog menjadi 10× dibanding revisi 2.3.
- Log dialog tidak mengikuti teks saat pemain menggulir ke riwayat lama; dialog baru hanya menggeser log jika viewport sebelumnya berada di bagian terbawah.
- Jarak lintasan storyline bertambah dengan tata letak yang menjaga pendekatan dan area pendaratan rintangan.
- Tata letak web mobile mendukung viewport portrait yang dapat digulir dan landscape, dengan area dialog dan tombol yang lebih sesuai sentuhan.
- Build dan tes revisi 2.4 dijalankan sebelum push.

## Revisi 2.5

- Versi game diperbarui menjadi 2.5 dan paket menjadi 2.5.0, dikirim ke branch `dev` GitHub.
- Ukuran `setting_menu` pada web mobile (`pointer: coarse`) diperkecil dan diberi batas tinggi dengan scroll internal agar seluruh konten pengaturan tampil tanpa terpotong.
- Latar `minigame_selector` diubah menjadi `cafe0_cs1_gbk1` dan tombol **Meracik Minuman** diaktifkan untuk menuju langsung ke halaman `meracik_choice`.
- Halaman `meracik_choice` dibangun sesuai acuan Figma (`86:2917`) menggunakan latar `public/assets/level/minigame/meracik/cs_light.png` dan ikon elemen `public/assets/gameplay/meracik/` (`matcha_false.png`, `kopi_false.png`, `fore_true.png`), dengan opsi **FORE** (-10K uang, +25 cinta) aktif serta **Matcha** dan **Kopi** masih nonaktif.
- Jika uang kurang dari Rp10.000 saat memilih **FORE**, notifikasi *"Yaaaah uang kamu ga cukup"* tampil sesuai acuan Figma (`88:994`).
- Halaman `buy_fore_finish` dibangun sesuai acuan Figma (`86:2980`) dan mengarahkan ke `storyline_buy_fore` sesuai acuan Figma (`86:3007`) dengan 12 variasi dialog bulanan sebelum melanjutkan ke `loading_work` (atau `ending` pada bulan terakhir).

## Revisi 2.5.a

- Versi game diperbarui menjadi `2.5.a` dan paket menjadi `2.5.1`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- Memperbaiki tata letak deskripsi kegiatan pada `meracik_choice` dengan `white-space: normal` dan wrapping teks agar detail kegiatan tidak keluar dari frame kartu, serta merapikan wording deskripsi pilihan minuman.
- Mengganti gambar kopi pada layar `buy_fore_finish` (*Selamat Menikmati*) menjadi `public/assets/gameplay/meracik/fore_result.png`.
- Melonggarkan jarak antar rintangan (burung, lubang, dan pagar) pada storyline `minigame_running` di `src/minigames/run/obstacles.js` agar tidak terlalu rapat.

## Revisi 2.5.b

- Versi game diperbarui menjadi `2.5.b` dan paket menjadi `2.5.2`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- Alur setelah dialog `storyline_buy_fore` di kafe kini diarahkan ke `story_cafe_other_action` (acuan Figma `95:924`) berlatar `caffee.png` untuk memilih kegiatan tambahan (**Nongkrong**, **Nonton**, atau **Pulang**).
- Setelah memilih kegiatan tambahan, alur melanjutkan flow storyline standar (`nongkrong_loading`/`nonton_loading` → `story_stasiun` → `loading_work`/`ending`, atau `pulang_loading` → `loading_work`/`ending`).

## Revisi 2.5.c

- Versi game diperbarui menjadi `2.5.c` dan paket menjadi `2.5.3`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- Mengubah wording pada scene `meracik_choice` sesuai Figma `86:2917`: **Racik Matcha** (*Buat matcha dengan resep terbaikmu*), **Racik Kopi** (*Grinding kopimu biar makin kalcer*), dan **Beli Minuman** (*Beli aja biar praktis & ga ribet*).

## Revisi 2.5.d

- Versi game diperbarui menjadi `2.5.d` dan paket menjadi `2.5.4`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- Mengubah gaya komponen `Switch` pada `setting_menu` dari gaya kapsul bulat (`26:2812`) menjadi gaya kotak blok sesuai Figma `99:1075` (dan contoh layar `34:451`).

## Revisi 2.6 — Racik Kopi

Versi game dan paket diperbarui menjadi 2.6 / 2.6.0. Kartu Racik Kopi aktif, gratis, dengan total hadiah 25 hati. Hadiah disimpan sekali per fase per bulan; reload mengulang interaksi fase yang belum selesai tanpa menggandakan hadiah.

1. **Persiapan (+5 hati):** geser tutup sachet, tarik beans keluar, lalu seret ke tray.
2. **Menghaluskan Beans (+5 hati):** seret tray ke grinder, pasang handle, putar searah jarum jam dengan indikator progres dan GIF, lalu tahan bottom grinder untuk melepas body dan handle dari layar.
3. **Memanaskan Air (+5 hati):** tombol ON merah menyalakan kompor. Indikator 0–100°C; matikan pada minimal 80°C. Jika mencapai 100°C, blooming menunggu 10 detik untuk stabil di 80°C.
4. **Blooming (+5 hati):** tuangkan bubuk ke driper, gerakkan ketel merata pada sembilan area tampilan atas, tunggu filter 00:05–00:00, lalu klik driper untuk melepasnya.
5. **Sajikan Kopi (+5 hati):** tarik slider ke atas untuk memiringkan server dan mengisi gelas. Layar hasil menyediakan tombol **Lanjut Ngopi Bareng**, dialog berbeda untuk 12 bulan, lalu kembali ke pilihan aksi kafe.

Pointer mendukung mouse/touch, penanda target, animasi drag dan efek suara. Enter/Space membantu langkah drag, ArrowRight membantu grinding/blooming, dan slider mendukung keyboard. Timer berhenti ketika pengaturan terbuka, tab tersembunyi, atau perangkat portrait.

Aset menggunakan `public/assets/gameplay/meracik/kopi/`. Beans dan gelas sementara dirender dengan teks/CSS karena aset beans, `glass_empty.png`, dan `glass_fill.png` belum tersedia. Referensi Figma belum dapat diakses oleh alat saat implementasi, sehingga kesamaan visual belum terverifikasi.

Referensi desain: [Persiapan 72:3443](https://www.figma.com/design/FLSICZtml6tA6U7NVehiWX/The-Story-of-PhiPiw?node-id=72-3443), [grinder 83:1875](https://www.figma.com/design/FLSICZtml6tA6U7NVehiWX/The-Story-of-PhiPiw?node-id=83-1875), [putaran 83:1922](https://www.figma.com/design/FLSICZtml6tA6U7NVehiWX/The-Story-of-PhiPiw?node-id=83-1922), [pemanasan 72:3604](https://www.figma.com/design/FLSICZtml6tA6U7NVehiWX/The-Story-of-PhiPiw?node-id=72-3604) (83:1510, 83:1558), [blooming 72:3578](https://www.figma.com/design/FLSICZtml6tA6U7NVehiWX/The-Story-of-PhiPiw?node-id=72-3578) (83:1611, 83:1652, 72:3631, 84:2280, 84:2320, 86:2420), [penyajian 72:3665](https://www.figma.com/design/FLSICZtml6tA6U7NVehiWX/The-Story-of-PhiPiw?node-id=72-3665), [hasil 86:2613](https://www.figma.com/design/FLSICZtml6tA6U7NVehiWX/The-Story-of-PhiPiw?node-id=86-2613), [ngopi bersama 84:2231](https://www.figma.com/design/FLSICZtml6tA6U7NVehiWX/The-Story-of-PhiPiw?node-id=84-2231).

## Revisi 2.6.a

- Versi game diperbarui menjadi `2.6.a` dan paket menjadi `2.6.1`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- Latar `minigame_meracik` (`coffee.js`) memakai `cs_darker.png` (`public/assets/level/minigame/meracik/cs_darker.png`) dan elemen meja `meja.png` (`public/assets/gameplay/meracik/kopi/meja.png`) sesuai tata letak 1:1 Figma (`72:3443`, `80:1254`, `83:1987`, `111:960`).
- **Fase 1 (Persiapan)** dibangun ulang 1:1 dengan Figma:
  - Pill indikator `Langkah 1/5` di tengah atas dan kartu `Persiapan` (`box_tutorial`) di kiri atas dengan daftar tugas yang tercoret otomatis per langkah.
  - Klik `coffee_sachet_default.png` membuka kemasan menjadi `coffee_sachet_opened.png` dengan animasi pop dan efek suara `rip`.
  - Slider vertikal di sisi kanan memiringkan sachet kopi secara mulus hingga `-107deg` dan menuangkan partikel `biji_kopi.png` ke dalam `tray_empty.png` disertai efek suara `bean` tiap biji jatuh.
  - Setelah penuh, tray berubah ke `tray_fill.png` (+5 hati) dengan animasi pop lalu otomatis lanjut ke fase berikutnya (**Menghaluskan Beans**).
- Menambahkan tombol **Minigame Meracik** di `main_menu` (di bawah **Pengaturan**) untuk memainkan minigame meracik secara langsung menuju `story_coffee` lalu kembali ke `main_menu` tanpa menimpa save storyline.

## Revisi 2.6.b

- Versi game diperbarui menjadi `2.6.b` dan paket menjadi `2.6.2`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- **Fase 2 (Menghaluskan Beans)** dibangun ulang 1:1 dengan Figma (`105:965`, `83:1875`, `72:3513`, `83:1922`, `81:1360`, `82:1418`):
  - `body_grinder` dan `bottom_grinder` tampil menyatu di atas meja, sementara `handle_standby` berada di sisi kanan meja dan `tray_fill` di sisi kiri.
  - Indikator arah animasi memandu pemain menyeret `tray_fill` ke `body_grinder`, lalu menyeret `handle_standby` ke atas `body_grinder` hingga menyatu.
  - Saat memutar handle searah jarum jam, `handle_standby.png` berganti menjadi `handle_rotating.gif` beserta SFX `grind` dan kembali ke `handle_standby.png` saat berhenti berputar; progress bar di kartu `Menghaluskan Beans` berubah dari kuning (`#ffad00`) menjadi hijau (`#2c692b`) saat penuh.
  - Menahan `Catch Cup` selama 3 detik memisahkan bagian bawah dengan animasi ulir dan progress bar *Tahan Catch Cup selama 3 detik*, meluncurkan `body_grinder` + `handle` keluar layar, dan meletakkan `Catch Cup` berisi kopi halus ke meja kiri sebelum otomatis lanjut ke fase berikutnya.

## Revisi 2.6.c

- Versi game diperbarui menjadi `2.6.c` dan paket menjadi `2.6.3`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- **Fase 3 (Memanaskan Air)** dibangun ulang 1:1 dengan Figma (`72:3604`, `83:1510`, `83:1558`):
  - `Catch Cup` tetap berada pada posisinya di meja kiri (`427px, 783px`), sementara `kompor.png` dan `cattle.png` masuk dengan animasi halus ke posisi 1:1 Figma beserta tombol `Nyalakan kompor` / `Matikan kompor` dan indikator suhu termometer vertikal di sisi kanan.
  - Saat suhu mencapai `80°`, kettle bergetar dengan efek uap dan memicu efek suara `'Tiiiingggg'` (`ting`).
  - Mematikan kompor tepat di `80°` memberikan `+5` hati, sedangkan jika air `> 80°` hadiah pada Fase 3 menjadi `+3` hati sebelum otomatis lanjut ke Fase 4.

## Revisi 2.6.d

- Versi game diperbarui menjadi `2.6.d` dan paket menjadi `2.6.4`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- **Audio & interaktivitas `minigame_meracik`**: menambahkan efek suara Web Audio (`pour` berbasis filtered noise, `drip` tetesan kopi, `place` peletakan/pelepasan driper, dan `gram` tiap kenaikan gramasi) serta merapikan pointer capture agar slider/drag tidak menimbulkan error klik.
- **Fase 1 (Persiapan) 1:1 Figma (`80:1254`, `83:1987`, `111:960`)**:
  - Slider tuang mengubah target secara halus tanpa loncatan saat diklik; makin tinggi slider makin deras biji keluar dari mulut sachet, dan saat slider diturunkan aliran langsung tertahan agar biji tidak ikut tumpah.
  - Menambahkan logika & panel gramasi (*Tuangkan sebanyak 13.5 Gram*) di kanan bawah yang menghitung berat secara real-time sesuai jumlah biji yang mendarat di tray (`0` hingga `13.5 Gram`) beserta umpan balik visual dan suara.
- **Fase 4 (Blooming) 1:1 Figma (`72:3578`, `123:1191`, `72:3631`, `84:2280`, `84:2320`, `123:1297`)**:
  - `Catch Cup` tetap di posisinya, `catle` dipindah ke kanan, serta `driper_empty` dan `server` muncul di tengah meja (preload aset `driper_empty`, `driper_fill`, `server_fill_full` di `src/assets/manifest.js`).
  - 1. Seret `Catch Cup` ke atas driper: cup miring menuangkan partikel bubuk ke `driper_empty` hingga terisi (`driper_fill`) lalu cup keluar dari layar.
  - 2. Seret `catle` ke atas driper untuk bersiap menuang air.
  - 3. Tampilan `driper_standby` muncul: klik, tahan, dan gerakkan pointer/jari (dengan efek riak air) untuk membasahi seluruh bubuk kopi; `catle` mengikuti gerakan kanan-kiri lalu animasi keluar setelah selesai.
  - 4. Menunggu 5 detik dengan animasi tetesan kopi dan permukaan `server_fill_full` yang naik secara halus hingga kartu progres berubah hijau.
  - 5. Klik driper untuk melepaskannya dari atas server dengan animasi keluar (+5 hati) sebelum lanjut ke Fase 5.

## Revisi 2.6.e

- Versi game diperbarui menjadi `2.6.e` di `index.html` dan paket menjadi `2.6.5` di `package.json`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- **Fase 2 (Catch Cup)**: durasi tahan `Catch Cup` dipersingkat dari 3 detik menjadi **2 detik** (*Tahan Catch Cup selama 2 detik*).
- **Fase 3 (Memanaskan Air)**: animasi `kompor` fade-in saat masuk dan fade-out saat selesai, serta animasi peletakan `catle` berpindah ke sisi kanan (`1209px, 539px`) sebelum masuk Fase 4.
- **Fase 4 (Blooming)**:
  - Posisi aliran air (`bloom-water`) disesuaikan tepat ke ujung corong `catle` (`949px, 315px`) dengan osilasi lembut agar aliran selalu menempel pada ujung corong saat bergerak kiri-kanan.
  - Setelah driper dilepas, server berisi kopi beranimasi berpindah halus ke posisi tuang Fase 5 (`969px, 410px`).
- **Fase 5 (Sajikan Kopi) 1:1 Figma (`72:3665`, `86:2462`, `86:2517`)**:
  - `glass_empty.png` beranimasi masuk dari sisi kanan layar menuju tengah meja saat memasuki fase.
  - Memakai slider vertikal bersama (`mountPourSlider`) untuk memiringkan `server_fill_full.png` secara halus hingga `-66deg` (`transform-origin: 15% 11%`). Semakin tinggi slider semakin deras aliran kopi melengkung (`SVG` path + sorotan cairan) yang keluar tepat dari ujung corong server menuju mulut cangkir, dan aliran langsung berhenti saat slider diturunkan.
  - Animasi pengisian bertahap dari `glass_empty.png` ke `glass_fill.png` (ditambah preload kedua aset di `src/assets/manifest.js`) beserta efek riak di permukaan kopi cangkir, SFX `pour` / `ting` / `heart`, kartu progres *Isi gelas sampai penuh* yang berubah hijau saat penuh, animasi keluar server & slider, serta tombol **Lanjut Ngopi Bareng** menuju `story_coffee`.

## Revisi 2.6.f

- Versi game diperbarui menjadi `2.6.f` di `index.html` dan paket menjadi `2.6.6` di `package.json`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- **Sistem Penilaian & Layar Hasil `hasil_kopi` (1:1 Figma `86:2613`)**:
  - Setiap fase 1–5 yang berhasil diselesaikan memberikan `+20` poin (total `100/100`; jika pada Fase 3 air dipanaskan melebihi `80°`, skor Fase 3 menjadi `+10` sehingga total `90/100`).
  - Setelah Fase 5 (*Sajikan Kopi*) selesai, muncul box penilaian **Selamat Menikmati** 1:1 sesuai Figma `86:2613` lengkap dengan nilai `Nilai : {score}/100`, tampilan `glass_fill.png`, serta bonus `+15K` uang & `+15` cinta untuk nilai sempurna `100/100` (atau `+10K` & `+10` jika `< 100`).
- **Alur `story_coffee` & Aksi Selanjutnya (1:1 Figma `99:1122`)**:
  - Tombol **Lanjut Ngopi Bareng** mengarah ke `story_coffee` (*Storyline Screen Caffee (Kopi)*) dengan 12 variasi topik kopi dan dialog yang merespons nilai (`100/100` vs `< 100`) serta peningkatan keahlian tiap kali membuat kopi.
  - Di akhir obrolan ngopi, partner mengajak memilih kegiatan selanjutnya (*"habis ini kita mau ngapain lagi nih?"*) dan mengarahkan langsung ke `story_cafe_other_action` (Figma `99:1122`) pada mode storyline, atau kembali ke `main_menu` pada mode standalone.

## Revisi 2.7

- Versi game diperbarui menjadi `2.7` di `index.html` dan paket menjadi `2.7.0` di `package.json`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- **Main Menu (1:1 Figma `26:574`)**: menghapus tombol **Minigame Meracik** dan menambahkan tombol **Minigame** di urutan ketiga (di bawah **Ulangi Permainan**) yang mengarah ke scene `minigame_menu`.
- **Menu Minigame (`minigame_menu`, 1:1 Figma `139:1120`)**: menampilkan pilihan **Lari Bersama**, **Makan Bersama** (*Akan Datang*), **Racik Matcha** (notifikasi segera hadir), **Racik Kopi**, dan tombol **Kembali Ke Main Menu**.
- **Mode Minigame Mandiri (`standaloneMinigame`)**:
  - Memainkan minigame dari **Menu Minigame** tidak menampilkan HUD dan tidak memengaruhi cinta, uang, bulan, maupun save storyline pemain (`validSave` menolak penyimpanan saat `standaloneMinigame` aktif).
  - Setelah menyelesaikan **Lari Bersama** dan melihat hasil perolehan cintanya di `run_result`, tombol lanjut mengarahkan kembali ke `minigame_menu`.
  - Setelah menyelesaikan **Racik Kopi** dan melihat box penilaian `hasil_kopi`, tombol lanjut mengarahkan kembali ke `minigame_menu`.

## Revisi 2.8 — Racik Matcha (Fase 1: Persiapan)

- Versi game diperbarui menjadi `2.8` di `index.html` dan paket menjadi `2.8.0` di `package.json`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- **Integrasi & Preload Aset Matcha**:
  - Mengunduh aset 1:1 Figma ke `public/assets/gameplay/meracik/matcha/` (`kaleng.png`, `tutup_kaleng.png`, `bowl_back.png`, `bowl_front.png`, `matcha_fill.png`) dan menambahkannya ke preload `src/assets/manifest.js`.
  - Mendaftarkan scene `matcha` dan CSS `src/styles/revision28.css` di `src/main.js`, serta menghubungkan kartu **Racik Matcha** pada `minigame_menu` menuju scene `matcha` (mode `standaloneMinigame`).
  - Mengekstrak helper slider vertikal, indikator langkah, dan kartu tutorial bersama (`src/scenes/meracikHelpers.js`) untuk dipakai oleh `coffee.js` dan `matcha.js`.
- **Efek Suara Web Audio Baru** (`src/core/Audio.js`): menambahkan `tinOpen` (bunyi buka tutup kaleng metalik) dan `powder` (suara taburan bubuk matcha halus).
- **Fase 1 — Persiapan (1:1 Figma `143:1753`, `143:1788`, `146:2117`, `147:2364`)**:
  - **Buka kaleng (`kaleng.png` & `tutup_kaleng.png`)**: klik tutup kaleng dengan prompt *Klik untuk buka kaleng* memicu animasi tutup melayang lepas disertai efek kepulan debu matcha dan suara `tinOpen`, lalu kaleng bergeser mulus ke posisi tuang sementara mangkok (`bowl_back` + `bowl_front`) masuk ke tengah meja.
  - **Tuangkan bubuk matcha via slider**: slider vertikal halus di kanan memiringkan kaleng hingga `-105deg` (makin tinggi slider makin deras partikel bubuk hijau jatuh ke antara `bowl_back` dan `bowl_front`; menurunkan slider langsung menghentikan tumpahan). Permukaan `matcha_fill.png` di dalam mangkok dan bar progres *Tuangkan bubuk matcha* terisi bertahap hingga hijau penuh (`100%`), diikuti animasi keluar kaleng & slider lalu mangkok bergeser halus ke sisi kiri menuju langkah **Memanaskan Air**.

## Revisi 2.8.a — Racik Matcha (Memanaskan Air)

- Versi game diperbarui menjadi `2.8.a` di `index.html` dan paket menjadi `2.8.1` di `package.json`, diperbarui di lokal lalu di-push ke branch `dev` GitHub.
- Indikator langkah Matcha diseragamkan ke format `Langkah 1/4` (*Persiapan*) dan `Langkah 2/4` (*Memanaskan Air*) sesuai acuan Figma (`143:1753`, `144:1854`, `146:2154`, `146:2197`, `157:1354`).
- **Memanaskan Air (`src/scenes/matcha.js`, `src/styles/revision28.css`) 1:1 Figma (`144:1854`, `146:2154`, `146:2197`, `157:1354`)**:
  - Mangkok matcha tetap berada di meja kiri (`calc(50% - 518px)`), sementara kompor elektrik (`kompor.png`) dan kettle (`cattle.png`) masuk di tengah meja disertai tombol daya merah menyala, prompt *Nyalakan kompor* / *Matikan kompor*, serta termometer vertikal `0°–100°` di sisi kanan.
  - Menyalakan kompor memicu cahaya merah pada tombol ON, memanaskan air dengan efek suara gelembung air mendidih (`bubble` di `src/core/Audio.js`), getaran kettle, dan uap air.
  - Zona target `70°–80°` mengubah termometer menjadi hijau (`#2c692b`/`#579756`) disertai SFX `ting` dan prompt *Matikan kompor*; mematikan kompor tepat waktu memberikan **+5 hati** dan menampilkan layar selesai (`157:1354`) beserta tombol **Main Lagi** / **Kembali ke Menu Minigame**.
  - Jika suhu dibiarkan mencapai `100°`, termometer berubah merah (`state.overheated = true`) dan pemain harus menunggu penstabilan suhu selama **10 detik** menuju `80°` (*Menstabilkan suhu ke 80°*) saat kompor dimatikan sebelum selesai.

## Revisi 2.8.b

Pembaruan versi game ke **`2.8.b`** (`package.json` `2.8.2`) untuk lanjutan minigame **Racik Matcha — Fase 3: Larutkan Matcha** (`Langkah 3/4`):

- **Transisi Halus dari Memanaskan Air**: Setelah kompor dimatikan pada suhu ideal `70°–80°` (atau setelah penstabilan 10 detik ke `80°` bila sempat menyentuh `100°`), kompor, termometer, dan teko beranimasi keluar sementara mangkok bergeser halus kembali ke tengah layar menuju **Langkah 3/4 (Larutkan Matcha)**.
- **Sub-tahap 1 — Tuang Air Panas 40ml (`144:1897` & `144:2047`)**:
  - Teko air panas (`cattle.png`) dikontrol melalui slider vertikal (`mountPourSlider`); semakin tinggi slider digeser, semakin besar sudut kemiringan (hingga `-60°`), ketebalan aliran SVG dari ujung corong gooseneck, uap hangat, riak air, dan laju pengisian `0 → 40 ml` dengan efek suara `pour`.
  - Menurunkan slider menghentikan aliran air secara halus tanpa error.
- **Sub-tahap 2 — Kocok Matcha hingga Berbusa (`147:2297` & `147:2408`)**:
  - Menambahkan pengocok bambu `chasen.png` di dalam mangkok side-view serta tampilan atas `topview_bowl.png` interaktif di sebelah kanan dengan panduan rotasi melingkar (`Kocok matcha secara merata`).
  - Memutar/mengaduk mangkok sebanyak **15 kali rotasi** menggerakkan `chasen` secara halus mengikuti sudut gerak dengan efek suara `whisk`, menumbuhkan gelembung busa mikro, serta menginterpolasi warna cairan dari hijau seduhan olive ke hijau celadon berbusa disertai progress bar hijau (`Aduk perlahan bubuk matcha`).
- **Sub-tahap 3 — Saring Matcha ke Server (`148:2450`, `148:2555` & `154:1166`)**:
  - Menghadirkan mangkok porselen server (`server.png`) dan saringan (`strainer.png`) di tengah layar; menggeser slider vertikal memiringkan mangkok hingga `-65.34°` untuk menuangkan matcha berbusa melalui saringan dengan aliran SVG dua-tahap, tetesan tersaring, riak permukaan, suara `pour`/`drip`, dan pengisian bertahap pada server.
  - Menyelesaikan penyaringan memberikan **+5 hati** dan menampilkan layar selesai (`154:1166`) beserta tombol **Main Lagi** / **Kembali ke Menu Minigame**.

## Revisi 2.8.c

Pembaruan versi game ke **`2.8.c`** (`package.json` `2.8.3`) yang menghadirkan **Fase 4: Sajikan Matcha**, perbaikan keterbacaan termometer, serta penyelarasan animasi menuang di **Racik Kopi**:

- **Racik Kopi (`coffee.js` & `revision26.css`) — Perapihan & Animasi Menuang**:
  - Menyelaraskan animasi aliran menuang di **Racik Kopi** agar sebersih **Racik Matcha**: menghapus garis putus-putus (`stroke-dasharray`) pada aliran server **Sajikan Kopi** dan menambahkan tetesan kopi dinamis (`.serve-drop`).
  - Mengganti aliran air lurus pada fase **Blooming** (`.bloom-water`) dengan kurva SVG halus (`.bloom-water-svg`) yang mengikuti ujung corong teko saat digerakkan, serta animasi keluar sachet, slider, box gramasi, dan teko yang halus (`.is-leaving`) dan reset slider otomatis ke `0` saat selesai.
- **Termometer Memanaskan Air (`revision26.css` & `revision28.css`)**:
  - Mengubah warna font angka derajat suhu pada termometer (`0°–100°`) menjadi **hitam (`#000000`)** tanpa bayangan di seluruh kondisi (*warming*, zona ideal hijau, maupun *overheat* merah) pada **Racik Kopi** maupun **Racik Matcha**.
- **Racik Matcha — Fase 4: Sajikan Matcha (`Langkah 4/4`, Figma `144:1941`, `149:2606` & `154:1107`)**:
  - Transisi mulus dari **Larutkan Matcha** (`saring`): saringan bergeser keluar dan server (`server.png`) beranjak ke posisi tuang atas-kanan sementara cangkir putih (`glass_empty.png`) masuk ke tengah meja.
  - Menggeser slider vertikal (`mountPourSlider`) memiringkan server hingga `-45°` dan menuangkan matcha celadon (`#A7BA6A`) dengan kurva SVG mulus, tetesan, dan riak ke dalam cangkir; semakin tinggi slider, semakin cepat laju pengisian.
  - Melepas/menurunkan slider saat indikator berada di zona pas hijau (`90%–100%`) menyelesaikan sajian cleanly (`154:1107`) dengan hadiah **+5 hati**.
  - Menahan slider terlalu tinggi hingga melewati kapasitas (`>= 108%`) membuat matcha **tumpah** (`.matcha-cup-spill` di cangkir & meja, SFX `spill`), tidak memberikan bonus hati (termasuk mode *storyline*: `+0 hati` tanpa tombol ulang paksa), serta menyediakan **Main Lagi** pada mode *minigame* mandiri dan **Lanjut Kegiatan** ke `story_cafe_other_action` pada mode *storyline*.
- **Aktivasi Racik Matcha di Pilih Minuman (`meracik_choice.js` & `Save.js`)**:
  - Membuka pilihan kartu **Racik Matcha** (`matcha_true`, `disabled: false`) pada menu *Pilih Minuman* di *storyline* dengan hadiah `+5K` & total `+15` hati serta dukungan `Save.js` untuk scene `matcha`.
- **Transisi Teko & Alur Storyline Matcha (`story_matcha.js`, `matcha.js`)**:
  - Menghaluskan perpindahan teko air panas (`cattle.png`) pada akhir fase **Memanaskan Air (Langkah 2/4)** melalui animasi lengkung `matcha-heat-move-cattle` langsung menuju posisi siaga menuang **Larutkan Matcha (Langkah 3/4)** tanpa terputus (`is-from-heat`).
  - Menambahkan scene dialog **Storyline Matcha (`story_matcha.js`)** setelah menyelesaikan **Racik Matcha** pada mode *storyline* (mengapresiasi racikan bersih maupun menghibur jika sempat tumpah) sebelum berlanjut ke pemilihan aksi (`story_cafe_other_action`).
- **Penyesuaian Tata Letak Desktop & Versi Mobile (`src/styles/responsive.css`, `src/main.js`, `src/core/SceneManager.js`)**:
  - **Desktop**: Merapikan posisi `.log-dialog` / `.dialog-history` (`bottom: 432px`), posisi tombol akhir `.matcha-done-actions` (`top: 966px`), serta ketinggian teko fase *Blooming* agar tidak terpotong batas atas.
  - **Mobile Landscape**: Mengatur ulang ukuran tombol sentuh (`.button` `min-height: 68px`), `.global-button` (`74px`), tata letak modal *Pengaturan* (`switch-row` & `volume-slider`), menu utama agar bebas bertumpukan dengan kredit, serta memperlebar zona sentuh slider menuang.
  - **Mobile Portrait**: Menambahkan mode UI responsif penuh (`body.portrait-ui`) untuk seluruh menu, pemilihan kartu, dialog cerita, pengaturan, dan ending tanpa terpotong ke samping, serta pemusatan simetris `body.portrait-stage` untuk kanvas minigame.

## Preload Minigame & Tombol Play Minigame

- **Preload Terverifikasi Per-Minigame (`src/assets/manifest.js`, `src/ui/MinigameLoading.js`)**:
  - Mendefinisikan daftar aset lengkap per minigame (`MINIGAME_ASSETS.run`, `MINIGAME_ASSETS.coffee`, `MINIGAME_ASSETS.matcha`) serta fungsi `loadImageKey()` dan `preloadKeys()` yang memverifikasi seluruh elemen visual minigame termuat (`complete && naturalWidth > 0`), ter-decode (`img.decode()`), font siap (`document.fonts.ready`), serta audio BGM siap diputar sebelum bermain.
- **Scene Loading Minigame & Gerbang Tombol Play (`loading_run`, `loading_coffee`, `loading_matcha`)**:
  - Menambahkan scene `src/scenes/loading_coffee.js` dan `src/scenes/loading_matcha.js` serta menyelaraskan `src/ui/RunLoading.js` melalui komponen bersama `MinigameLoading` (termasuk dukungan `Save.js`, rute `minigame_menu.js`, `meracik_choice.js`, dan tata letak responsif desktop + mobile).
  - Menampilkan progress bar serta hitungan elemen (`0% → 100%`) saat pemuatan dan baru memunculkan tombol play minigame (**Mulai Lari**, **Mulai Meracik Kopi**, **Mulai Meracik Matcha**, atau **Coba Lagi** jika ada elemen gagal dimuat) setelah seluruh elemen tervalidasi siap dimainkan.
  - **Racik Kopi & Matcha Visual Polish**:
    - Biji kopi pada *plate* Fase 1–2 (`coffee.js`, `revision26.css`) ditata dan dijatuhkan **1 per 1 (`90` biji individual)** membentuk gundukan 3 lapis di atas `tray_empty` alih-alih menumpuk `tray_fill` datar.
    - Putaran grinder (**15x**) dan pengadukan matcha (**15x**) berjalan tanpa menampilkan angka hitungan `0/15`.
    - Pada Fase 4 *Blooming*, zona kuas tuang air diperkecil (`27px–30px`) dan mewajibkan gerakan memutar **searah jarum jam (`↻`)**; server hasil dripper memakai visual cairan kopi yang sama persis (`createCoffeeServer`) dengan server penyajian Fase 5.
    - Pada Fase 5 *Sajikan Kopi*, air kopi di dalam gelas server bereaksi mengikuti gravitasi, bergelombang (*slosh*), hanya mulai menuang setelah kemiringan melewati setengah slider (`>= 50%`), mengalir ke corong saat dituang, dan menyusut proporsional seiring terisinya gelas sajian.

## Minigame Makan Bersama (Base MVP)

- **Aktivasi & Rute (`eat.js`, `loading_eat.js`, `story_eat.js`, `eat.css`)**:
  - Mengaktifkan kartu **Makan Bersama** pada **Menu Minigame** (`minigame_menu.js`) maupun pilihan kegiatan **Sabtu** (`minigame_selector.js`) melalui layar preload `loading_eat` dan tombol **`Mulai Makan Bersama`**.
- **Gameplay Konveyor Sushi 3 Jalur**:
  - Terdiri atas **20 sajian** total (14 sajian **Sushi** dalam 3 variasi dan 6 jebakan **Wasabi**) yang bergerak dari sisi kanan & kiri pada **3 jalur/kolom** melewati **Zona Mengambil** di tengah layar (`ZONA MENGAMBIL`).
  - Mengambil piring **Sushi** tepat di zona tengah memberi **`+5` hati** dengan animasi sumpit; mengambil sebelum/lewat zona tidak sah.
  - Mengambil jebakan **Wasabi** mengurangi **`-2` hati** (dibatas aman agar total cinta tidak negatif), sedangkan melewatinya tanpa diambil aman tanpa penalti.
  - Mendukung kontrol klik/tap langsung piring, tombol zona tengah per jalur, maupun shortcut keyboard `1` / `2` / `3`, serta rekap hasil di akhir 20 sajian (`Main Lagi` / `Kembali ke Menu Minigame` di mode mandiri, atau `Lanjut Mengobrol` -> `story_eat` -> `story_cafe_other_action` di mode storyline).

## Penyesuaian Love & Ambang Ending

- **Ambang Persentase & Target Love (`src/config/balance.js`, `src/scenes/ending.js`)**:
  - Menyesuaikan `ENDING_THRESHOLD` agar lebih ramah seluruh gaya main: **Happy Ending ≥60%**, **Gebetan ≥35%**, **Sebatas Teman ≥15%**, dan **Cuma Kenal <15%**, dengan batas durasi tetap (**1 bulan** maks *Sebatas Teman*, **6 bulan** maks *Gebetan*, **12 bulan** membuka *Happy Ending*).
  - Menetapkan `LOVE_TARGETS` menjadi `70` (1 bulan: *Teman* ≥11), `280` (6 bulan: *Teman* ≥42, *Gebetan* ≥98), dan `550` (12 bulan: *Teman* ≥83, *Gebetan* ≥193, *Happy* ≥330), serta membatasi tampilan persentase pada layar ending maksimal `100.0%`.
- **Penyeimbangan Hadiah Cinta Aktivitas (`src/config/balance.js`, `src/scenes/matcha.js`, `src/scenes/meracik_choice.js`, `src/scenes/buy_fore_finish.js`)**:
  - Menaikkan hadiah **Nongkrong** (`+1` → `+5` cinta), **Nonton** (`+7` → `+15` cinta), **Beli Minuman** (`+25` → `+30` cinta), dan **Racik Matcha** (`+15` → `+35` cinta dari `+10` memanaskan air, `+10` larutkan matcha, dan `+15` sajikan bersih), serta menyelaraskan badge **Racik Kopi** (`+45` cinta maks) agar bermain campuran lari, meracik minuman, maupun belanja sama-sama nyaman mencapai *Happy Ending*.
