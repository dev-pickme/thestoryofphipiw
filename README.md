# The Story of PhiPiw

Base game visual novel 2D + runner, Vite dan JavaScript ES modules. Semua gambar karakter dan level menggunakan repository sumber; aset UI yang tidak ada di repo diunduh dari Figma. Tidak menggunakan framework UI.

## Jalankan

Prasyarat: Node.js 20.19+ atau 22.12+ (diverifikasi dengan Node 24).

```sh
npm install
npm run dev
```

Buka alamat yang dicetak Vite. Untuk produksi:

```sh
npm run build
npm run preview
```

Hasil statis berada di `dist/`. `base: './'` membuat path aset aman untuk subfolder GitHub Pages. Netlify/Vercel: build command `npm run build`, output directory `dist`. GitHub Pages: unggah isi `dist` sebagai artifact Pages. Game tidak memerlukan server backend atau route rewrite.

## Bermain

- Pilih Phi atau Piwww dan durasi 1, 6, atau 12 bulan.
- Dialog: tap area cerita atau Space. Tekan pertama menampilkan kalimat lengkap; tekan berikutnya melanjutkan. Tombol selalu terlihat: **Percepat** saat mengetik, **Lanjutkan** setelah selesai. Centang **Otomatis** untuk melanjutkan dialog setelah jeda baca. Gunakan arrow untuk memilih tombol menu dan Enter untuk konfirmasi.
- Runner bergerak otomatis. Space untuk melompat (tahan untuk lompat tinggi, lepas lebih awal untuk lompat rendah); mobile menampilkan tombol lompat.
- Pagar kecil memperlambat selama 0,5 detik. Lari bulanan memiliki lubang: jatuh mengakhiri ronde dan memicu cerita sakit. Hati yang terkumpul tetap disimpan tanpa bonus finish; lari dikunci satu bulan berikutnya, lalu dibuka kembali. Tutorial prolog tanpa lubang.
- Dialog berbunyi seperti suku kata pendek mengikuti huruf, dengan nada berbeda untuk Phi/Piwww/narator. Suara mengikuti toggle SFX, berhenti ketika teks dilewati, pindah scene, membuka pengaturan, atau tab tidak aktif. Ini efek suara sintetis, bukan pembacaan kalimat/TTS.
- Pengaturan menjeda runner, typewriter, dan loading. Switch dan slider volume BGM/SFX tersimpan terpisah di setting_menu. Audio diaktifkan setelah interaksi pengguna.
- Lanjutkan tersedia di menu jika ada save. Reload saat runner mengulang lintasan seed yang sama, tanpa menggandakan hadiah.
- Tampilan portrait menampilkan permintaan rotasi. Ukuran desain 1920×1080 diskalakan proporsional dan diberi letterbox.

## Struktur

```
src/
  main.js                 bootstrap, preload, resize
  assets/manifest.js      seluruh path, preload berkonkurensi 4
  config/balance.js       seluruh angka balance dan fisika
  config/screens.js       peta scene → semua node sumber Figma
  core/                   state, event bus, save, scene manager, audio
  data/dialogs/*.json      dialog speaker/text/sprite/bg
  data/endings.json        teks keempat ending
  scenes/                 satu entry per scene + factory reusable
  ui/                     Button, Card, Menu, Switch, HUD, DialogBox, Loading
  minigames/run/           engine, simulation, collision, obstacles, opponent, result
  styles/                 token Figma dan styling
local/                    aset sumber yang dikelompokkan lokal; tidak dipakai runtime
public/assets/            latar, karakter, ikon UI/HUD, kontrol, dan aset minigame
public/fonts/             Jersey 10/20 + lisensi OFL
tests/                    unit/simulasi dan QA browser
```

Folder `local/` mengelompokkan aset sumber yang dipindahkan agar rapi; aplikasi tidak membaca folder itu. Semua aset runtime berada di `public/assets/`. Tidak ada URL aset Figma temporer saat runtime.

## Sumber dan audit aset

Repo: https://github.com/dev-pickme/thestoryofphipiw  
Figma: https://www.figma.com/design/FLSICZtml6tA6U7NVehiWX/The-Story-of-PhiPiw

Penyesuaian terhadap nama pada brief:

| Brief | Repo / implementasi |
|---|---|
| `assets/backgrounds/` | Repo menggunakan `level/`; runtime `public/assets/level/` |
| `male_working.gif` | Repo sebenarnya `male_work.gif`, dipetakan oleh key `male_working` |
| `female_working.gif` | Repo sebenarnya `female_work.gif`, dipetakan oleh key `female_working` |
| `femele_work.gif` | Tidak ada; gunakan `female_work.gif` |
| `caffee_gbk_choice.png` | Selector memakai variasi latar cafe di `public/assets/level/prologue_storyline/` |
| Potret setengah badan, ikon HUD, narrator, fullscreen, settings | Berada di `public/assets/`; file sumber Figma lama sudah dihapus setelah pemindahan |
| Font | Jersey 10 dan Jersey 20 dari Google Fonts, disimpan lokal |
| Audio | Lima MP3 dari folder bgm/ disalin ke public/bgm/; SFX dan suara dialog disintesis Web Audio |

Aset Figma awalnya gagal di host `www.figma.com`; endpoint `figma.com` berhasil. Tidak ada aset yang masih menunggu unduhan.

## State, save, dan transaksi

Satu `GameState` dengan event bus. Key save `phipiw.save.v1`; setting `phipiw.settings.v1`. Scene dan index dialog disimpan, dengan validasi untuk save rusak. Scene transisi fade memiliki `enter()` dan `exit()`; listener, RAF, interval dan timer dibersihkan ketika keluar.

Nominal gaji ditawarkan tanpa mengubah saldo; klik Ambil Gaji membayar sekali dan menganimasikan nominal tersebut ke HUD selama 1,2 detik. Reload saat animasi tetap aman. Pembayaran gaji memakai flag `salary:bulan`; hasil lari memakai `run:prologue` / `run:bulan`; pembelian memakai `action:bulan`. Operasi idempoten: reload gajian, hasil lari, atau loading kegiatan tidak menggandakan uang/cinta. Ending menghapus save permainan, mempertahankan setting.

Satu iterasi loop = satu bulan, sesuai diagram brief. Label Senin–Jumat dan kegiatan Sabtu bersifat naratif, bukan simulasi empat minggu terpisah. `deadline.month` menyimpan bulan yang tersisa; `week:4` menyatakan empat minggu pada bulan tersebut. HUD memperlihatkan bulan berjalan dan total.

## Rumus balance dan ending

Gaji acak per kelipatan Rp1.000: Rp10.000–Rp15.000 untuk 1 bulan dan Rp10.000–Rp30.000 untuk durasi 6/12 bulan. Nongkrong berbiaya Rp10.000 memberi 1 cinta; nonton berbiaya Rp50.000 memberi 7 cinta. Satu kegiatan dipilih per bulan. Runner memberi maksimal 25 cinta per lari (20 hati dan bonus menang 5), atau 35 cinta mulai bulan ketujuh (30 hati dan bonus menang 5); streak menang bulanan menggandakan hadiah mulai kemenangan ketiga. Prolog juga dapat memberi maksimal 25 cinta.

Target tampilan hati memperhitungkan batas pemasukan, jumlah lari, streak, dan kegiatan yang mampu dibayar. Angka ini memastikan hasil terbaik durasi pendek berhenti di bawah ambang ending berikutnya:

| Durasi | Maksimum simulasi hati | Target HUD | Persentase maksimum | Ending tertinggi |
|---|---:|---:|---:|---|
| 1 bulan | 51 | 103 | 49,5% | Sebatas Teman |
| 6 bulan | 299 | 352 | 84,9% | Gebetan |
| 12 bulan | 743 | 743 | 100% | Happy Ending |

Hitungan satu bulan memakai maksimal Rp15.000 untuk satu Nongkrong. Enam bulan memakai total pemasukan maksimal Rp180.000, cukup untuk tiga Nonton dan tiga Nongkrong (24 cinta). Dua belas bulan memakai maksimal Rp360.000, cukup untuk enam Nonton dan enam Nongkrong (48 cinta); lari mendapat 30 hati mulai bulan ketujuh dan bonus streak mulai kemenangan ketiga. Sisa pembatas hati juga diterapkan pada penentuan ending, sehingga save lama atau nilai di luar batas tetap tidak dapat melewati ending tertinggi durasinya. Ending 3 bulan tetap dipertahankan untuk save lama.

Batas rasio tetap: Happy ≥85%, Gebetan ≥50%, Sebatas Teman ≥30%, dan Cuma Kenal di bawah 30%.

## Runner dan performa

- Seed LCG deterministik dari seed save + nomor bulan.
- Pool hati dan pagar dibuat sekali per ronde; tidak membuat entitas baru di loop.
- Fisika timestep tetap 1/120 detik, render `requestAnimationFrame`, delta dibatasi agar tab tidak aktif tidak menyebabkan teleport.
- Jarak antar pagar minimum 1.270px, lebih besar dari minimum konfigurasi 900px dan jangkauan lompat penuh sekitar 547px.
- Shadow lawan memakai kecepatan 600 ± 9 px/detik; pemain 620 px/detik sebelum stun.
- GIF karakter memakai elemen `img` DOM di atas canvas; browser menjaga animasinya. Canvas merender latar parallax, lantai, hati, pagar, start, finish.
- Style transform/progress diperbarui per frame; tidak ada alokasi entitas game per frame. String style dan alokasi internal browser tetap terjadi.
- Tab tidak aktif dan overlay pengaturan menghentikan simulasi. Runner juga berhenti pada portrait.
- Target 60 FPS; belum ada benchmark pada perangkat Android/iOS kelas menengah fisik. QA desktop headless bukan bukti performa mobile.

## Pengujian

```sh
npm test
npm run test:e2e
node tests/mobile.js
node tests/dialog-audio.js
node tests/revision12.js
```

Jalankan server dev pada `http://127.0.0.1:5173` sebelum E2E. E2E default memakai Edge terpasang. Untuk Chrome: set environment variable `BROWSER_CHANNEL=chrome`. Screenshot dan laporan di `test-results/`.

Unit test memeriksa seluruh nilai gaji, batas ending per durasi (1 bulan maksimal Sebatas Teman, 6 bulan Gebetan, 12 bulan Happy), transaksi idempoten, save rusak, seed berulang, 100 lintasan yang dapat diselesaikan sempurna, dan collision.

E2E menjalankan alur UI 6 bulan dan mengunjungi scene melalui UI dan fixture save, menguji kontrol runner, pause, reload gajian/pembelian, opsi disabled, ending menghapus save, riwayat ending terpisah dari save permainan, dan portrait/landscape.

## Desain dan penyesuaian yang disengaja

Token dari Figma: frame 1920×1080; ink #302e29, cream #f2e8cf, yellow #ffad00, blue #8dd9e8; border 3px; tombol padding 12px; dialog 1700×320 pada x110 / bottom70; sprite dan potret menggunakan ukuran node. Metadata seluruh node yang disebut brief telah dibaca via Figma MCP.

**Kesamaan 1:1 untuk setiap layar belum diklaim.** Selain nilai dinamis dan dialog improvisasi, ada perbedaan yang diperlukan/masih terbuka:
- Durasi Figma 1/6/12 tetap pada posisi asli. Pilihan 3 bulan telah dihapus dari UI; save lama 3 bulan masih dapat dilanjutkan dan simulasi QA 3 bulan tetap tersedia.
- Runner memakai lintasan prosedural dan bergerak otomatis; revisi 1.7 menambah kontrol mundur/maju, lubang, pagar besar, dan burung pada mode storyline. HUD memakai penghitung hati tengah, dua indikator posisi, dan bendera finish dari Figma; layout lintasan prosedural tidak pixel-identical terhadap frame statis.
- Popup lama dihapus. setting_menu mengikuti node 34:451: panel tengah, Musik/Efek Suara, dua slider, Menu Awal dan Kembali.
- Layar hasil lari dan ending tidak memiliki node khusus yang diberikan; menggunakan komponen/token yang sama.
- Gaji contoh Figma +50.000 diganti nilai Rp10.000–Rp30.000 (mode satu bulan maksimal Rp15.000) sesuai Revisi 1.4.
- Teks narasi/dialog diganti dari placeholder lorem ipsum; data menyediakan {player}, {partner}, {love}, {result}.
- Happy Ending menceritakan Phi dan Piwww pacaran sampai ke jenjang pernikahan; adegan visual khusus masih placeholder. Hook `bus.on('ending:happy', ...)` tersedia.
- BGM dipilih berdasarkan scene, loop, dan mempertahankan posisi playback pada pergantian scene dengan track sama. Browser mulai audio setelah interaksi pertama.
- Screenshot QA membandingkan tata letak utama; belum ada metrik pixel-diff otomatis seluruh variasi frame.

## Pertanyaan/asumsi

1. Runner memakai 20 hati (30 mulai bulan ketujuh). Ending dan target HUD mengikuti durasi: satu bulan maksimal Sebatas Teman, enam bulan Gebetan, dan 12 bulan Happy Ending.
2. Apakah cinta prolog memang masuk target akhir? Implementasi menghitungnya di kedua sisi rasio.
3. Durasi rilis hanya 1/6/12 bulan sesuai revisi; durasi 3 bulan hanya untuk kompatibilitas save lama dan simulasi QA.
4. Jatuh bulan N mengunci lari pada bulan N+1; tersedia kembali bulan N+2. Bulan terakhir langsung menuju ending setelah cerita cedera.
5. Dialog Indonesia santai adalah improvisasi. Adegan visual pernikahan masih memakai placeholder.


## Revisi 1.2

story_room mempunyai dialog berbeda untuk masing-masing 12 bulan, selalu menuju minigame_selector. Nongkrong dan nonton menuju story_stasiun sebelum pergantian bulan/loading_work. Saat cedera, dialog kamar membahas pemulihan. HUD disesuaikan dari audit 48 frame referensi (termasuk setting_menu baru): crop ikon bulan diperbarui; prologue_start/loading_work tanpa HUD; runner memakai HUD khusus. Lihat docs/FIGMA_AUDIT_1.2.md.

## Revisi 1.3

- Semua SFX (termasuk suara dialog) mendapat gain 2,5 kali versi 1.2: kenaikan 150%. Slider tetap 0–100% dan mute tetap bekerja.
- Prolog diperluas menjadi 10 bagian narator tentang hubungan yang bermula dari mabar. story_stasiun memakai stasiun_night.png.
- Countdown 3, 2, 1 sebelum kedua runner; input lompat terkunci sampai selesai. Pengaturan, tab tersembunyi, dan portrait menjeda countdown.
- Instruksi mengikuti komponen Figma 34:1196 (cream, border 3px, shadow bawah, Jersey20 24px, padding 8px 30px, kontrol digarisbawahi).
- Lintasan ditentukan oleh seed dan bulan: 10–15 bahaya kecil, lubang makin lebar, hati bervariasi tinggi dan jaraknya di zona aman. Bulan 1–6 memiliki 20 hati; bulan 7–12 memiliki 30 hati. Tutorial tetap 20 hati tanpa lubang.
- Tiga kemenangan lari bulanan berturut-turut membuka **pelari kalcer**. Mulai kemenangan ketiga, seluruh hadiah ronde (hati + bonus juara) dikali 2. Kalah/jatuh memutus rentetan; bulan tanpa lari tidak dihitung; tutorial tidak dihitung. Label muncul di hasil dan dialog setelah lari. Hadiah dan rentetan aman terhadap reload.
- Target dasar ending tetap 25 + 32 × bulan agar bonus membantu kemajuan. Hati ekstra dan pelari kalcer adalah bonus di atas target dasar; skor dapat melampaui 100%.

| Track | Scene |
|---|---|
| main_menu.mp3 | start, select_character, select_month, main_menu |
| prologue.mp3 | prologue_start, prologue_room |
| public.mp3 | prologue_gbk_first_meet, prologue_gbk_after_minigame, prologue_caffee, prologue_stasiun, story_gbk_after_run, story_other_action, story_stasiun |
| minigame_run.mp3 | loading_run, minigame_run, dan tutorial minigame_running |
| story_private.mp3 | story_room, minigame_selector |

Scene lain (loading, gajian, hasil, cedera, ending) meneruskan track sebelumnya. Track yang sama tidak diulang saat pindah scene; track yang dikunjungi kembali pada sesi sama melanjutkan posisi sebelumnya. Muat ulang halaman memulai sesi audio baru. Slider BGM mengatur volume kelima track; hanya satu track bermain pada satu waktu.

Tes tambahan: `node tests/revision13.js` dan `npm test` (19 tes, termasuk 1.200 lintasan bulanan yang diselesaikan sempurna).

## Revisi 1.4

- Gain dasar SFX ditetapkan **250% (2,5×)**, bukan ditambah 250% lagi. Slider SFX tetap mengatur proporsi dari gain tersebut; mute menghilangkan suara.
- Musik default **75%** dan bar setting mencerminkan nilainya. Pilihan volume yang sudah disimpan pengguna tetap dipertahankan.
- Slider Musik/Efek Suara disembunyikan saat switch OFF dan muncul dengan nilai sebelumnya saat ON. Menu Awal tidak ditampilkan bila pengaturan dibuka dari main_menu.
- Gaji minimum Rp10.000. Mode satu bulan memakai Rp10.000–Rp15.000 serta tingkat rintangan 12 (15 bahaya, lubang lebih lebar) sejak lari bulanan pertama. Tetap 20 hati dan tutorial tanpa lubang. Mode 6/12 bulan tetap progresif dan bergaji maksimal Rp30.000. Tawaran gaji lama yang belum diklaim disesuaikan; gaji yang sudah dibayar tidak diubah.
- Tombol dialog selalu terlihat: Percepat saat typewriter berjalan, Lanjutkan setelah teks lengkap. Checkbox Otomatis di sebelahnya melanjutkan setelah jeda baca 1,6–3,5 detik; mengetik, pengaturan, tab tersembunyi, dan portrait tidak dilewati. Pilihan otomatis disimpan; listener/timer dibersihkan ketika keluar scene.
- Perkenalan Phi/Piwww kini membahas kemiripan nama dan sebutan PhiPiw.
- Empat menu (start, select_character, select_month, main_menu) memakai level/main/main_background.png dengan tepat enam cloud.png. Awan bergerak kanan-kiri 70px dengan periode 24–32 detik, fase berbeda, tanpa menghalangi klik; reduced-motion menonaktifkan gerak.

Pengujian tambahan: `node tests/revision14.js`; total `npm test` 21 tes, termasuk 100 lintasan mode satu bulan dan 1.200 lintasan bulanan. Alur UI enam bulan, suara dialog, dan kontrol mobile turut diuji.

## Revisi 1.5

- Slider Musik mengatur gain BGM lewat Web Audio agar volume dapat diubah pada browser mobile yang mengabaikan `HTMLAudioElement.volume`.
- Gain dasar Efek Suara dinaikkan menjadi **350% (3,5×)**. Slider SFX tetap mengatur level relatif dan switch tetap mematikan suara sepenuhnya.
- Switch pengaturan dirapikan dengan track dan knob animasi, serta tetap mendukung fokus keyboard dan label aksesibel.
- Tombol memainkan SFX saat hover dengan mouse dan saat klik, disertai feedback visual hover dan tekan.
- Deskripsi pilihan satu bulan diubah menjadi “Yakin cuma 1 bulan main sama dia?”.
- Main menu memakai GIF `male_idle.gif` atau `female_idle.gif` sesuai karakter. Kedua GIF ditambahkan ke `public/assets/`.
- `prologue_start` memakai latar `prologue_first.png` terbaru dan enam `cloud_prologue.png` yang bergerak lembut ke kanan-kiri. Aset tersedia di folder sumber dan runtime.
- Scene `loading_run` ditambahkan sebelum runner, untuk prolog dan storyline. Phi memakai `male_run.gif`, Piwww memakai `female_run.gif`; frame referensi tercatat di `config/screens.js` pada node 42:527 dan 42:561.
- Musik `minigame_run.mp3` juga mencakup scene `loading_run` agar musik berlanjut selama persiapan.

Pemeriksaan revisi: `node --check` untuk seluruh JavaScript dan `git diff --check`. Build Vite tidak dijalankan karena `npm`/Vite tidak tersedia pada lingkungan kerja.

## Revisi 1.6

- GIF idle pada main_menu mengikuti frame Figma male (26:574) dan female (26:608), masing-masing menempati kotak 512×512 pada posisi x=1288, y=487 di artboard 1920×1080.
- Label versi putih kecil ditambahkan pada kiri bawah main_menu: `versi 1.6 © Ghuffrony Rezaldhy MS 2026`. Jarak dari tepi 24px kiri dan 16px bawah, dengan bayangan teks untuk keterbacaan; label tidak menangkap input.

## Revisi 1.7

- Copyright versi 1.7 ditampilkan sejak boot/loading pertama hingga menu dan scene permainan; teks tetap kecil di kiri bawah, dengan kontras bayangan, dan tidak menangkap input.
- Volume BGM default diturunkan dari 75% ke 60%. Slider Musik dan Efek Suara menampilkan angka 0–100% yang mengikuti posisi dan langsung mengubah gain terkait.
- Pengaturan mengikuti frame Figma 34:451, termasuk label persentase pada kedua slider.
- Target sentuh runner diperbesar untuk perangkat touch. Pada layar mobile, kontrol Figma menampilkan kiri, kanan, dan lompat; input desktop A/← mundur, D/→ maju, Space melompat.
- `minigame_run` storyline memakai tingkat kesulitan extreme: lubang lebih lebar, pagar besar muncul, dan kombinasi rintangan lebih rapat. Tutorial prolog tetap memakai tingkat terpisah.
- `minigame_running` mengikuti layout Figma 28:4436 dan varian mobile 54:726. Bird GIF bergerak melintasi layar dari kanan ke kiri melalui parallax lintasan; lokasi spawn diacak deterministik per level dan dijaga jaraknya dari lubang, pagar, serta hati.
- Pelari lawan semi transparan melompati sejumlah lubang/rintangan dan melambat sebentar saat terkena. Ia tidak mengubah collision pemain.
- Teks Start dan Finish diubah menjadi putih. Favicon memakai `favicon.svg` dan disalin ke `public/` untuk runtime.

Pemeriksaan revisi: `node --check` untuk JavaScript dan `git diff --check`. Build Vite tidak dijalankan karena `npm`/Vite tidak tersedia di lingkungan kerja.

## Revisi 1.8

- Musik `minigame_run.mp3` diulang dari awal ketika scene runner dimulai, baik pada `minigame_run` storyline maupun `minigame_running` prolog.
- Bird GIF ditampilkan sebagai elemen animasi native di lintasan agar frame GIF terus bergerak saat posisi rintangan bergeser dari kanan ke kiri.
- Kontrol kanan/kiri A, D, dan tombol panah dihapus dari runner. Space dan tombol mobile hanya menjalankan aksi lompat; aset tombol kiri/kanan dihapus dari folder sumber dan runtime.
- Scene `minigame_selector` menampilkan kartu Makan Bersama, Lari Bersama, dan Meracik Minuman dengan ikon sate, bendera, dan matcha sesuai frame Figma 57:995.
- Latar dipilih dari status kegiatan: `cafe0_gbk1.png` untuk Makan (Akan Datang)+Lari, `cafe1_gbk1.png` untuk Makan+Lari, `cafe0_cs0_gbk1.png` untuk Makan (Akan Datang)+Lari+Meracik (Akan Datang), dan `cafe0_cs1_gbk1.png` jika Meracik tersedia. Kombinasi saat ini memakai `cafe0_cs0_gbk1.png`.
- Variasi cafe dan ikon meracik ditambahkan ke folder sumber serta `public/assets/`. `stasiun_night.png` yang diperbarui juga disalin ke aset runtime.

## Revisi 1.9

- Copyright di kiri bawah kini menampilkan `versi 1.9 © Ghuffrony Rezaldhy MS 2026` sejak loading pertama.
- Aset portrait, ikon HUD, fullscreen, settings, dan narrator dipindahkan dari `public/design/` ke `public/assets/` dengan nama runtime yang lebih jelas. Race flag memakai `public/assets/level/minigame/run/platform/race_flag.png`.
- Referensi manifest diperbarui ke lokasi baru dan folder `public/design/` dihapus setelah tidak ada aset runtime yang menggunakannya. Folder sementara `public/asset/` kemudian digabung ke `public/assets/`.
- Folder `local/` yang berisi aset terorganisir dipertahankan sebagai arsip sumber lokal; aplikasi mengambil aset dari folder `public/`.

## Revisi 1.10

- Main Menu menampilkan panel “Ending yang kamu dapatkan” setelah setidaknya satu cerita selesai. Panel mencantumkan ending yang sudah diraih dan memakai titik untuk ending yang belum didapat; tanpa riwayat, panel tidak ditampilkan.
- Riwayat ending disimpan terpisah dari save permainan, sehingga tetap ada setelah save cerita dibersihkan atau permainan baru dimulai.
- Ending tertinggi dibatasi oleh durasi: 1 bulan Sebatas Teman, 6 bulan Gebetan, 12 bulan Happy Ending. Batas tetap diterapkan meski skor save melewati target.
- Target hati memasukkan hadiah streak lari, batas gaji, biaya, dan cinta dari kegiatan: target HUD 103/352/743 untuk durasi 1/6/12 bulan. Maksimum ekonomi masing-masing 51/299/743 cinta; satu bulan tidak cukup untuk nonton, sedangkan anggaran 6 dan 12 bulan dihitung dari gaji maksimum serta satu kegiatan per bulan.
- Pemeriksaan sintaks JavaScript dan `git diff --check`; tes dan build tidak dijalankan.
