# Revisi 1.4 — 13 Desember 2026

- Build produksi berhasil; 21 unit test lulus. Mode satu bulan diuji pada 100 seed: juara satu, 20 hati terkumpul, tanpa tabrakan. 1.200 lintasan bulanan sebelumnya tetap lulus.
- Gaji Rp10.000–Rp15.000 / Rp10.000–Rp30.000, tawaran lama, dan perlindungan pembayaran lama diuji.
- tests/revision14.js lulus: enam awan pada empat menu, gerak/reduced-motion, background baru, default BGM 75% dan playback volume, hide/show slider tanpa kehilangan nilai, tombol Menu Awal kontekstual, Percepat/Lanjutkan, auto jeda/off/progres antar-scene, Space pada checkbox, dialog PhiPiw, persistensi switch OFF.
- tests/dialog-audio.js dan tests/mobile.js lulus. E2E start sampai ending enam bulan dan seluruh fixture lulus tanpa error browser/HTTP.
- Screenshot revision14-start.png dan revision14-dialog.png ditinjau. Aset background/awan berasal dari upload repository; salinan runtime tersedia lokal.
- SFX 250% adalah gain dasar 2,5×; volume efektif mengikuti slider tersimpan. Default musik 75% tidak menimpa pilihan volume tersimpan.

---

## Arsip Revisi 1.3

# Revisi 1.3 — 13 Desember 2026

- Build produksi berhasil; lima MP3 runtime identik dengan file upload. Latar stasiun malam memakai aset upload terbaru.
- 19 unit test lulus, mencakup 1.200 lintasan bulanan (12 bulan × 100 seed): semua hati terkumpul, tanpa tabrakan, finish juara satu. Menguji variasi layout, peningkatan bahaya, dan 30 hati mulai bulan 7.
- Bonus juara ketiga, rentetan berlanjut, reset karena kalah/jatuh, bulan dilewati, dan idempotensi reload diperiksa.
- tests/revision13.js lulus: playback MP3 nyata, kontinuitas musik, volume/mute, background malam, countdown dijeda dan input dikunci, penghitung 30 hati, gain SFX 2,5×, dialog kalcer, serta geometri instruksi Figma.
- tests/dialog-audio.js dan tests/mobile.js lulus: suara sintetis, pause/mute/cleanup, durasi, Happy Ending, sentuhan, fullscreen, persistensi.
- Tes alur penuh enam bulan sampai ending dan seluruh fixture scene lulus, tanpa error browser/HTTP.
- Screenshot test-results/revision13-runner.png dibandingkan dengan komponen Figma 34:1196. Tidak ada aset gambar pada komponen instruksi; teks/emoji dan properti tampilannya diimplementasikan sesuai konteks desain. Bentuk emoji dapat mengikuti browser/OS.

Asumsi rilis: kenaikan SFX 150% berarti gain lama ×2,5; tambahan +10 berarti 10 hati ekstra mulai bulan ketujuh; multiplier dimulai kemenangan ketiga dan berlaku untuk seluruh reward finish. Target dasar ending tidak dinaikkan karena bonus.

---

## Arsip Revisi 1.2

# Revisi 1.2 — 13 Desember 2026

- 15/15 unit test lulus, termasuk 100 seed lari sempurna, jatuh, cooldown satu bulan, transaksi gaji, dan migrasi volume.
- tests/revision12.js lulus: navigasi arrow/Enter, gaji sebelum/sesudah klaim dan animasi, dialog tap/Space, slider dan persistensi, gain SFX, warna fullscreen, kedua rute stasiun, jatuh, reload saat pemulihan, dan pembukaan lari kembali.
- tests/dialog-audio.js lulus: waveform suara dialog, kedua suara karakter, mute/jeda/cleanup, durasi 1/6/12 dan Happy Ending pernikahan.
- tests/mobile.js lulus: sentuhan, fullscreen, persistensi pengaturan pada emulasi mobile.
- npm run test:e2e lulus: perjalanan penuh 6 bulan, seluruh fixture scene, pembelian/reload, kedua karakter, responsive, tanpa browser/HTTP error.
- npm run build berhasil.
- Audit 48 frame referensi: docs/FIGMA_AUDIT_1.2.md. Screenshot setting_menu ditinjau; panel mengikuti ukuran, posisi dan kontrol referensi terbaru.

Batas: BGM belum memiliki file sumber; slider siap mengatur track terdaftar. Tidak ada klaim pixel-perfect semua frame atau benchmark ponsel fisik.

---

## Arsip QA versi awal (sebagian perilaku diganti Revisi 1.2)

# Laporan QA — 12 Desember 2026

## Revisi durasi, Happy Ending, dan suara dialog

- Pilihan durasi UI sekarang hanya 1, 6, dan 12 bulan; save lama 3 bulan tetap kompatibel.
- Happy Ending sekarang menyebut pacaran hingga jenjang pernikahan.
- Suara suku kata sintetis mengikuti typewriter, dengan nada Phi/Piwww/narator dan kontrol SFX.
- `node tests/dialog-audio.js` lulus: opsi durasi, waveform Web Audio nonzero saat dialog, karakter suara, pause, mute, berhenti saat reveal/pindah scene, dan teks Happy Ending pada layar sebenarnya.
- `npm test`: 9/9 lulus; `npm run build`: berhasil setelah perubahan.
- E2E utama disesuaikan menjadi alur 6 bulan; laporan alur 3 bulan di bawah adalah hasil pengujian versi sebelumnya. Revisi ini diverifikasi dengan tes browser terfokus di atas.

## Hasil

- `npm install`: berhasil, audit saat instalasi melaporkan 0 vulnerability.
- `npm run build`: berhasil (Vite 6.4.6; JS 30,27 kB / gzip 11,83 kB, tidak termasuk gambar/font).
- `npm test`: 9/9 lulus.
- `npm run test:e2e`: lulus di Edge headless, tanpa page error atau HTTP error.
- `node tests/mobile.js`: kontrol sentuh, fullscreen, dan persistensi SFX lulus.
- Smoke build produksi pada `/the-story-of-phipiw/dist/`: lulus; permintaan aset berhasil dari subfolder.
- Pemeriksaan khusus perubahan terakhir: kartu biaya/cinta dan transaksi Nonton lulus.

## Cakupan logika

Seluruh 26 nilai gaji, batas persentase ending, transaksi idempoten, corrupt save, obstacle spacing, 100 seed dengan 20 hati + menang tanpa tabrakan, lari tanpa input tetap selesai, empat ending melalui keputusan 3 bulan yang sah, serta Happy yang terjangkau untuk 1/3/6/12 bulan.

## Cakupan browser

Start → pilih karakter → pilih 3 bulan → menu → seluruh prolog → runner → gajian → loop 3 bulan → ending. Jeda pengaturan diperiksa melalui posisi shadow yang tetap. Reload gajian tidak membayar ulang; reload pembelian tidak mengurangi uang ulang. Save dihapus pada ending.

Fixture save digunakan untuk meninjau scene lain, kedua perspektif karakter, semua loading, runner kedua, dan opsi yang tidak cukup uang. Tampilan 1280×720, portrait 390×844, dan landscape mobile 844×390 diperiksa. Tes sentuhan memakai emulasi browser, bukan perangkat fisik.

## Tinjauan visual

Referensi berasal dari screenshot dan kode konteks node Figma. Screenshot implementasi ada di `test-results/` setelah E2E:
- Start, pilihan karakter/bulan, main menu, judul prolog.
- Dialog gaming/default/phone, GBK/kafe/stasiun.
- Gajian, loading bekerja dan kegiatan, selector, pilihan kegiatan.
- Runner, hasil runner, popup pengaturan, ending.
- Portrait dan landscape mobile.

Ukuran frame, posisi kartu/sprite/dialog, font Jersey, warna, border, dan shadow mengikuti nilai node. Dimensi asli aset runtime diperiksa; proporsi tiang start/finish dan pagar dipertahankan. Lantai memakai tile aset yang ditumpuk pada interval 221px sesuai susunan Figma.

## Batas verifikasi

Tidak ada klaim pixel-perfect seluruh varian. Tidak ada pixel-diff otomatis semua frame atau benchmark FPS pada ponsel fisik. Runner prosedural memang berbeda dari lintasan statis Figma; lihat README untuk seluruh asumsi/desain tambahan. Semua aset tambahan yang dibutuhkan sudah diunduh; tidak ada URL Figma sementara dalam runtime.

Happy Ending menampilkan placeholder pernikahan sesuai brief. BGM belum mempunyai file sumber; hook audio tersedia.

