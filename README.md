# The Story of PhiPiw

Visual novel 2D dan runner berbasis Vite serta JavaScript ES modules, tanpa framework UI atau backend. Versi demo saat ini hanya membuka durasi satu bulan. Opsi 6 dan 12 bulan terlihat tetapi nonaktif; setelah cerita bulan pertama selesai, pemain masuk ke layar **Coming Soon** (3 Januari 2027), tanpa perhitungan ending.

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
src/data/endings.json       Data ending lama; tidak dipakai alur demo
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

Alur utama: pilih karakter → pilih 1 bulan → prolog dan tutorial lari → kerja/gajian → cerita kamar → pilih lari atau lewati → cerita lanjutan/kegiatan setelah lari → Coming Soon. `src/main.js` mendaftarkan scene, sedangkan `SceneManager` menangani perpindahan dan penyimpanan scene.

## Sumber dan audit aset

Sumber proyek: [repositori GitHub](https://github.com/dev-pickme/thestoryofphipiw). Referensi visual: [Figma The Story of PhiPiw](https://www.figma.com/design/FLSICZtml6tA6U7NVehiWX/The-Story-of-PhiPiw); catatan audit ada di `docs/FIGMA_AUDIT_1.2.md`.

`src/assets/manifest.js` memetakan aset ke `public/assets/` dan memuat gambar dengan empat pekerja paralel. Latar cafe variasi tertentu sengaja tidak dipreload, tetapi tetap memakai path lokal. GIF karakter `male_work.gif` dan `female_work.gif` dipetakan ke key `male_working`/`female_working`. Ikon UI, potret, latar, serta aset runner telah berada di `public/assets/`; game tidak mengambil URL Figma saat runtime. Musik dibaca dari `public/bgm/`, sementara efek dan suara dialog dibuat melalui Web Audio. `local/` hanya arsip sumber dan tidak dibaca aplikasi.

## State, save, dan transaksi

`GameState` menyimpan karakter, uang, cinta, bulan, scene, posisi dialog, seed lintasan, pengaturan, dan `flags`. Save permainan berada di `localStorage` dengan key `phipiw.save.v1`, pengaturan terpisah di `phipiw.settings.v1`. Validasi save saat ini hanya menerima durasi satu bulan; save rusak atau format lama yang tidak cocok tidak dilanjutkan. Menu awal menawarkan **Lanjutkan** bila save valid. Ketika demo selesai, `coming_soon` menghapus save permainan tetapi mempertahankan pengaturan.

Tawaran gaji disimpan sebagai `salaryOffer:bulan` tanpa langsung menambah uang. Tombol **Ambil Gaji** mencatat `salary:bulan` dan menambah saldo sekali; animasi HUD 1,2 detik hanya tampilan. Hadiah lari disimpan sebagai `run:prologue` atau `run:bulan`; pembelian kegiatan dicatat sebagai `action:bulan`. Flag tersebut membuat kunjungan ulang atau reload tidak menggandakan transaksi. Hasil lari menyimpan scene tujuan bersamaan dengan hadiah sebelum transisi. Reload di tengah lari mengulang lintasan dari seed yang sama.

`advanceMonth()` menaikkan bulan dan mengarahkan bulan setelah durasi ke `coming_soon`. `deadline.week = 4` adalah penanda naratif empat minggu, bukan empat siklus mingguan tersendiri. Scene dibersihkan saat keluar, dan simulasi/audio mengikuti jeda pengaturan serta visibilitas tab.

## Rumus balance

Untuk demo satu bulan, gaji acak dalam kelipatan Rp1.000 dari Rp10.000 sampai Rp15.000. Konfigurasi durasi lain masih menyimpan rentang Rp10.000–Rp30.000. Setelah lari bulanan, pilihan kegiatan adalah Nongkrong (Rp10.000, +1 cinta), Nonton (Rp50.000, +7), atau Pulang (gratis, +0); pilihan yang tak terjangkau dinonaktifkan. Dengan gaji satu bulan, Nonton tidak terjangkau tanpa saldo tambahan.

Satu hati lari bernilai 1 cinta. Finish menang memberi bonus 5; finish kalah memberi bonus 2. Jatuh ke lubang menyimpan hati yang telah diambil tanpa bonus finish dan mengunci lari pada bulan berikutnya. Tiga kemenangan bulanan beruntun memberi pengali 2 untuk hadiah mulai kemenangan ketiga; tutorial tidak masuk streak. Tutorial dan bulan pertama masing-masing menyediakan 20 hati. Konfigurasi bulan 7–12 menyediakan 30 hati, tetapi durasi itu belum dapat dipilih di demo.

`maxLovePossible()` tetap menyimpan perhitungan target historis: target 103/352/745 untuk 1/6/12 bulan, berdasarkan maksimum hati, bonus, streak, batas gaji, dan satu kegiatan berbayar per bulan. `endingFor()` memiliki ambang Happy ≥85%, Gebetan ≥50%, Sebatas Teman ≥30%, serta batas ending tertinggi menurut durasi. Fungsi tersebut tidak dipanggil oleh alur demo, sehingga target dan ending ini adalah referensi kode untuk pengembangan penuh, bukan hasil yang diberikan pemain saat ini.

## Runner dan performa

Runner bergerak maju otomatis. Space atau tombol sentuh **Lompat** memulai lompatan; menahan menghasilkan lompatan lebih tinggi dan melepas lebih awal memendekkannya. Kontrol kiri/kanan sudah dihapus. Countdown 3–2–1 mengunci input sampai mulai. Tutorial tidak memiliki lubang; lari cerita memakai tingkat kesulitan ekstrem sejak bulan pertama, dengan lubang, pagar kecil/besar, dan burung. Menabrak rintangan memperlambat pemain selama 0,5 detik; jatuh mengakhiri ronde dan memicu cerita cedera.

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

Skrip browser memerlukan server dev di `http://127.0.0.1:5173`; default memakai Edge, atau set `BROWSER_CHANNEL=chrome` untuk Chrome. Hasil tangkapan layar/laporan ditulis ke `test-results/`. Tes unit mencakup ekonomi, transaksi, seed, collision, dan simulasi lari. Suite saat ini belum hijau: sejumlah tes masih mengasumsikan ending/durasi lama, target 12 bulan 743 (kode menghasilkan 745), atau lari sempurna yang tidak sesuai dengan rintangan saat ini. Kegagalan tersebut perlu ditinjau sebelum dipakai sebagai gerbang rilis.

## Desain dan penyesuaian yang disengaja

Artboard acuan 1920×1080 diskalakan proporsional dengan letterbox; portrait menampilkan permintaan rotasi. UI memakai font Jersey lokal, token warna dan komponen dari Figma. Kesamaan pixel untuk semua frame belum diklaim: lintasan runner dibangkitkan secara prosedural, HUD menampilkan state dinamis, dan dialog Indonesia disesuaikan dengan alur game.

Pemilih durasi tetap menampilkan 1/6/12 bulan, tetapi hanya 1 bulan aktif. Pemilih kegiatan Sabtu menampilkan **Makan Bersama** dan **Meracik Minuman** sebagai *Akan Datang*; hanya **Lari Bersama** aktif, dengan opsi melewati lari. Setelah lari, pilihan Nongkrong/Nonton/Pulang tetap ada. Layar hasil lari masih dipakai, sedangkan riwayat dan layar ending tidak ditampilkan di demo. Musik mengikuti scene, dan trek runner dimulai ulang saat memasuki scene lari; browser memulai audio setelah interaksi pengguna.

## Pertanyaan/asumsi

- Cinta tutorial masuk ke total cinta dan ke rumus target historis. Perlu dipastikan apakah aturan ini tetap berlaku pada versi penuh.
- Mode 6/12 bulan, target ending, dan data ending masih ada di kode, tetapi belum menjadi janji perilaku demo. Aktivasi mode tersebut memerlukan penyesuaian validasi save, alur akhir, dan tes.
- Dialog dan beberapa adegan visual merupakan adaptasi dari referensi Figma; audit visual lengkap per frame masih terbuka.
- Tanggal 3 Januari 2027 adalah teks yang ditampilkan pada layar Coming Soon dan `note.txt`.
