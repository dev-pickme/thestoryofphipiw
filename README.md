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
- Dialog: klik **Lanjutkan**, Enter, atau Space. Tekan pertama menampilkan kalimat lengkap; tekan berikutnya melanjutkan.
- Runner bergerak otomatis. Space, ↑, atau sentuh/klik area lintasan untuk lompat. Tahan untuk lompat tinggi; lepas lebih awal untuk lompat rendah.
- Tabrakan memperlambat selama 0,5 detik. Tetap bisa menyelesaikan lomba.
- Dialog berbunyi seperti suku kata pendek mengikuti huruf, dengan nada berbeda untuk Phi/Piwww/narator. Suara mengikuti toggle SFX, berhenti ketika teks dilewati, pindah scene, membuka pengaturan, atau tab tidak aktif. Ini efek suara sintetis, bukan pembacaan kalimat/TTS.
- Pengaturan menjeda runner, typewriter, dan loading. BGM/SFX tersimpan terpisah. Audio diaktifkan setelah interaksi pengguna.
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
public/assets/            salinan aset repo untuk bundling statis
public/design/            aset tambahan Figma
public/fonts/             Jersey 10/20 + lisensi OFL
tests/                    unit/simulasi dan QA browser
```

Pada checkout, folder `level/` dan `character/` di root adalah isi asli repo sumber; salinan yang dipakai runtime berada di `public/assets/`. ZIP source hanya menyertakan salinan runtime agar tidak menduplikasi gambar. Tidak ada URL aset Figma temporer saat runtime.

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
| `caffee_gbk_choice.png` | Tidak ada di repo; diunduh dari node Figma 26:1811 sebagai `public/design/imgCaffeeGbkChoice.png` |
| Potret setengah badan, ikon HUD, narrator, fullscreen, settings | Tidak ada di repo; diunduh dari Figma, tanpa menggambar ulang |
| Font | Jersey 10 dan Jersey 20 dari Google Fonts, disimpan lokal |
| Audio | Repo tidak menyediakan audio; hook BGM tersedia, SFX dan suara dialog per suku kata disintesis Web Audio |

Aset Figma awalnya gagal di host `www.figma.com`; endpoint `figma.com` berhasil. Tidak ada aset yang masih menunggu unduhan.

## State, save, dan transaksi

Satu `GameState` dengan event bus. Key save `phipiw.save.v1`; setting `phipiw.settings.v1`. Scene dan index dialog disimpan, dengan validasi untuk save rusak. Scene transisi fade memiliki `enter()` dan `exit()`; listener, RAF, interval dan timer dibersihkan ketika keluar.

Pembayaran gaji memakai flag `salary:bulan`; hasil lari memakai `run:prologue` / `run:bulan`; pembelian memakai `action:bulan`. Operasi idempoten: reload gajian, hasil lari, atau loading kegiatan tidak menggandakan uang/cinta. Ending menghapus save permainan, mempertahankan setting.

Satu iterasi loop = satu bulan, sesuai diagram brief. Label Senin–Jumat dan kegiatan Sabtu bersifat naratif, bukan simulasi empat minggu terpisah. `deadline.month` menyimpan bulan yang tersisa; `week:4` menyatakan empat minggu pada bulan tersebut. HUD memperlihatkan bulan berjalan dan total.

## Rumus balance dan ending

Gaji acak uniform: 5.000 + integer(0..25) × 1.000. Nongkrong 10.000/+1/3 detik; nonton 50.000/+7/4 detik; pulang 0/0/2 detik; bekerja 3 detik.

Setiap runner memiliki **20 hati**, +1 per hati, bonus menang +5 / kalah +2.

```text
maxRunLove = hearts × perHeart + winBonus = 20 + 5 = 25
MAX_LOVE_PER_MONTH = maxRunLove + NONTON.love = 25 + 7 = 32
maxLovePossible(N) = maxRunLove (prolog) + N × MAX_LOVE_PER_MONTH
                   = 25 + 32N
persen = totalLove / maxLovePossible(N)
```

Prolog tetap memberi cinta, jadi dimasukkan dalam denominator juga. Maksimum ini **teoretis**, mengasumsikan nonton setiap bulan tanpa batas anggaran, seperti brief; gaji nyata membuat nilai 100% tidak selalu terjangkau. Keempat ending tetap dapat dicapai. Happy dapat dicapai pada 1/3/6/12 bulan dengan performa lari optimal dan gaji yang memadai; tidak dijamin pada setiap rangkaian gaji.

Contoh legal 3 bulan (gaji 30.000 per bulan, prolog lari sempurna):

| Ending | Keputusan | Cinta / 121 |
|---|---|---|
| Happy | Lari sempurna + nongkrong setiap bulan | 103 / 121 = 85,12% |
| Gebetan | Lari sempurna 2 bulan, pulang; 1 bulan skip | 75 / 121 = 61,98% |
| Sebatas Teman | Lari sempurna 1 bulan, pulang; 2 bulan skip | 50 / 121 = 41,32% |
| Cuma Kenal | Skip semua bulan setelah prolog | 25 / 121 = 20,66% |

Batas inklusif: Happy ≥85%, Gebetan ≥50%, Teman ≥30%, Kenal di bawah 30%.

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
```

Jalankan server dev pada `http://127.0.0.1:5173` sebelum E2E. E2E default memakai Edge terpasang. Untuk Chrome: set environment variable `BROWSER_CHANNEL=chrome`. Screenshot dan laporan di `test-results/`.

Unit test memeriksa seluruh nilai gaji, batas ending, transaksi idempoten, save rusak, seed berulang, 100 lintasan yang dapat diselesaikan sempurna, collision tanpa game over, keempat ending dari transaksi 3 bulan legal, dan ketercapaian Happy di semua durasi.

E2E menjalankan alur UI 6 bulan dan mengunjungi scene melalui UI dan fixture save, menguji kontrol runner, pause, reload gajian/pembelian, opsi disabled, ending menghapus save, dan portrait/landscape. Simulasi keempat ending menggunakan logika ekonomi dan fisika yang sama dengan game; bukan empat perjalanan manual penuh.

## Desain dan penyesuaian yang disengaja

Token dari Figma: frame 1920×1080; ink #302e29, cream #f2e8cf, yellow #ffad00, blue #8dd9e8; border 3px; tombol padding 12px; dialog 1700×320 pada x110 / bottom70; sprite dan potret menggunakan ukuran node. Metadata seluruh node yang disebut brief telah dibaca via Figma MCP.

**Kesamaan 1:1 untuk setiap layar belum diklaim.** Selain nilai dinamis dan dialog improvisasi, ada perbedaan yang diperlukan/masih terbuka:
- Durasi Figma 1/6/12 tetap pada posisi asli. Pilihan 3 bulan telah dihapus dari UI; save lama 3 bulan masih dapat dilanjutkan dan simulasi QA 3 bulan tetap tersedia.
- Figma runner adalah lintasan statis berplatform terputus dan petunjuk A/D; brief meminta auto-run prosedural tanpa game over. Versi ini memakai ground kontinu, parallax dan kontrol tap/tahan. Layout runner tidak pixel-identical terhadap frame statis.
- BGM dan SFX dipisahkan di popup, menggantikan satu switch Sound. Tutup menggantikan Quit karena browser tidak bisa menutup tab yang dibuka pengguna.
- Layar hasil lari dan ending tidak memiliki node khusus yang diberikan; menggunakan komponen/token yang sama.
- Gaji contoh Figma +50.000 diganti nilai 5.000–30.000 sesuai aturan brief.
- Teks narasi/dialog diganti dari placeholder lorem ipsum; data menyediakan {player}, {partner}, {love}, {result}.
- Happy Ending menceritakan Phi dan Piwww pacaran sampai ke jenjang pernikahan; adegan visual khusus masih placeholder. Hook `bus.on('ending:happy', ...)` tersedia.
- Belum ada track BGM. Tambahkan `audio.register('bgm', localUrl)` di bootstrap sebelum game dimulai.
- Screenshot QA membandingkan tata letak utama; belum ada metrik pixel-diff otomatis seluruh variasi frame.

## Pertanyaan/asumsi

1. Disepakati sementara 20 hati per runner (Figma contoh 10), agar ekonomi gaji/nonton tetap memungkinkan Happy di semua durasi tanpa mengubah biaya.
2. Apakah cinta prolog memang masuk target akhir? Implementasi menghitungnya di kedua sisi rasio.
3. Durasi rilis hanya 1/6/12 bulan sesuai revisi; durasi 3 bulan hanya untuk kompatibilitas save lama dan simulasi QA.
4. Apakah runner harus mengikuti platform berlubang di Figma, atau auto-run ground kontinu sesuai interpretasi brief ini?
5. Dialog Indonesia santai adalah improvisasi. Audio dan adegan pernikahan menunggu aset/cerita lanjutan.

