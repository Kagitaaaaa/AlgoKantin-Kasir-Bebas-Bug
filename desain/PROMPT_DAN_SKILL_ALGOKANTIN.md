# Panduan Skill & Master Prompt — Pembuatan Aset & Aplikasi HTML5 AlgoKantin

Dokumen ini berisi:
1. **Jawaban teknis** terkait ekspor hasil simulasi ke **PNG, PDF, dan Spreadsheet (Excel / Google Sheets)** dari HTML5.
2. **Daftar lengkap skill** yang dibutuhkan di tiap tahap (memanfaatkan seluruh skill yang sudah terpasang di `.agents/skills/`).
3. **Prompt siap pakai** untuk (A) memproduksi seluruh aset pixel top-down chibi 64×64 bergaya `ref_character_chibi.png`, dan (B) membangun & menyempurnakan aplikasi HTML5 **AlgoKantin: Kasir Bebas Bug** dengan `antislop` + `gamedev` skills.

---

## 1. Deployment Online di Vercel + Ekspor PNG, PDF, & Sinkron Google Sheets

Karena aplikasi akan **dideploy online ke Vercel**, kita mendapat keunggulan ganda (*online-first, offline-resilient*):
- **Akses 1 klik via tautan Vercel** di browser PC lab SMK & proyektor (sinkron dengan Modul Ajar hlm. 11 & 41 tentang tautan media HTML5 di LMS/Google Classroom), namun tetap ringan karena berupa HTML5 statis + aset lokal.
- **Kirim Langsung ke Google Sheets Guru (Real-Time Online!):** Selain tombol unduh, siswa bisa klik 1 tombol **`Kirim ke Google Sheets`** (lewat **Google Apps Script Web App URL** atau **Vercel Serverless Function `/api/rekap`**) sehingga hasil kelompok otomatis masuk ke 1 Spreadsheet rekap guru!

Daripada mengonversi file PDF yang sudah jadi menjadi Spreadsheet (yang kolomnya rawan bergeser), aplikasi menyimpan hasil simulasi sebagai data terstruktur lalu menyediakan **ekspor langsung dari 1 sumber data yang sama**:

1. **Simpan PNG (`Simulasi_Kelompok[No].png`)** — Wajib sesuai LKPD Modul Ajar untuk upload LMS.
2. **Unduh PDF (`Laporan_Kelompok[No].pdf`)** — Dokumen laporan A4 rapi (Identitas Kelompok & 4 Peran, Jalur A/B/C, Pseudocode, Trace Table 6/9 uji, Catatan Debugging, Lencana Status).
3. **Kirim Real-Time ke Google Sheets + Unduh `.csv` / Salin TSV** — Rekap otomatis masuk ke Google Sheets guru saat online di Vercel, sekaligus tetap ada tombol **Unduh `.csv` (Excel/Sheets)** dan **Salin untuk Google Sheets** sebagai cadangan!
   Kolom rekap: `Timestamp | Kelompok | Peran_Tim | Jalur | No_Uji | Input_Subtotal | Input_UangBayar | Diskon_Resmi | Total_Resmi | Hasil_Simulasi | Status_OK_BUG | Total_Skor | Catatan_Debugging`.

---

## 2. Daftar Skill yang Dibutuhkan per Tahap

Seluruh skill berikut sudah terpasang di [`.agents/skills/`](../.agents/skills) (ditambah skill `gsheets` bawaan bila ingin membuat template Google Sheets rekap guru):

| Tahap Pengerjaan | Skill yang Dipakai | Peran Spesifik di Proyek AlgoKantin |
|---|---|---|
| **Tahap 1 — Produksi & QA Aset Pixel Top-Down Chibi 64×64** | `create-game-assets` | Mengunci Art Direction dari `ref_character_chibi.png`, memproduksi keluarga sprite karakter + kantin + makanan secara konsisten, memvalidasi transparansi & dimensi via `asset_report.py` & `build_preview_sheet.py`, serta mengisi `asset-manifest.json`. |
| **Tahap 2 — Arsitektur & Mekanika Game 2D HTML5** | `router`, `game-ui-ux`, `puzzle`, `input-systems`, `performance-optimization` | Menyusun arsitektur 1 layar penuh (3 zona) berbasis event (tidak polling boros), interaksi rakit blok bebas frustrasi (mouse & keyboard), alur umpan balik puzzle logika, dan 60fps mulus di PC lab SMK. |
| **Tahap 3 — Rasa Main, Dialog, & Audio 8-Bit** | `game-feel`, `dialogue-systems`, `audio-design` | Menghidupkan animasi jalan chibi, cetak struk thermal, efek *overwrite* variabel pada bug 2 IF terpisah, percabangan balon dialog *Blameless Debugging*, serta SFX 8-bit Web Audio API opsional dengan tombol mute. |
| **Tahap 4 — Penyempurnaan UI, Copy, & Aksesibilitas** | `antislop` *(mode: `during`)*, `antislop-ui`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile`, `antislop-code` | Menjaga UI sesuai [`DESIGN.md`](../DESIGN.md), menghapus seluruh pola AI slop (tanpa emoji dekoratif, tanpa blur/glow berlebihan, kontras proyektor ≥ 4.5:1, operator `>=` vs `>` super jelas bagi Jalur A, copywriting Indonesia natural, komentar kode bersih). |
| **Tahap 5 — Ekspor Data & Template Rekap Guru** | `save-systems`, *(opsional)* `gsheets` | Menyimpan progres lokal (`localStorage`), mengekspor **PNG + PDF + CSV/TSV Spreadsheet** secara atomik & bebas error, serta (opsional) membuat file Google Sheets template rekap kelas guru. |

---

## 3. Prompt Siap Pakai — Tahap 1: Produksi Aset Pixel Top-Down Chibi 64×64

Copy-paste prompt ini saat ingin mulai memproduksi aset gambar/sprite sebelum membangun kode HTML5:

```text
Tolong bantu saya memproduksi seluruh aset pixel art untuk game HTML5 "AlgoKantin: Kasir Bebas Bug" dengan membaca dan mengikuti skill `create-game-assets` di `.agents/skills/create-game-assets/SKILL.md` serta acuan visual di `desain/VISUAL_SPEC_CHIBI_TOPDOWN.md` dan `DESIGN.md`.

Gunakan gambar referensi karakter di `desain/assets/ref_character_chibi.png` sebagai VISUAL SEED WAJIB untuk gaya karakter:
- Proporsi chibi 1:1 (kepala besar ekspresif ~52% tinggi, badan ringkas, kaki pendek terpisah), sudut pandang Top-Down 3/4 RPG, outline pixel gelap `#141820`, mata vertikal gelap dengan 1 piksel putih di sisi luar, cel-shaded pixel clusters yang bersih tanpa anti-aliasing buram.
- Jangan ubah gaya gambarnya — cukup variasikan seragam/baju, gaya rambut, jilbab, dan aksesori agar cocok dengan suasana Kantin Sekolah SMK di Indonesia.

Kerjakan secara bertahap dan tervalidasi:
1. Buat file `assets/asset-manifest.json` untuk melacak seluruh aset.
2. Buat batch 1 — Keluarga Sprite Karakter Chibi Top-Down (`64x64` per frame, latar transparan asli PNG-32):
   - `char-kasir`: Penjaga kantin dengan kaos putih + celemek biru royal `#1A61D5`.
   - `char-siswa-01` s.d. `char-siswa-06`: 6 siswa SMK variasi seragam (putih-abu putra, putih-abu putri berjilbab, batik SMK biru-navy berkacamata, jaket/werpak praktik PPLG biru `#4A86E8`, putih-abu rompi navy, dan seragam olahraga/pramuka).
3. Buat batch 2 — Latar & Properti Kantin Sekolah Top-Down 3/4 (`32x32` tile & prop proporsional): ubin kantin, dinding keramik, konter kasir kayu-biru `#1A61D5` + mesin kasir, etalase kaca makanan, papan promo kosong (teks nanti dari kode), serta meja-bangku kantin.
4. Buat batch 3 — Sprite Sheet Makanan Kantin (`32x32` per item: Mie Ayam, Nasi Goreng, Bakso, Ayam Geprek, Paket Traktir, Paket Rame-Rame), Emote Pixel (`OK` bintang/hati, `BUG` tanda tanya+keringat lucu, bohlam cyan, koin rupiah), dan Ikon HUD Pixel (`24x24`).
5. Pastikan setiap aset yang dihasilkan diproses agar benar-benar transparan (tanpa fake checkerboard), di-crop & di-resize nearest-neighbor secara deterministik, lalu jalankan skrip QA `asset_report.py` dan buat contact sheet dengan `build_preview_sheet.py` agar bisa saya tinjau sebelum masuk ke tahap kode HTML5.
```

### Template 8-Blok `create-game-assets` (Untuk Tiap Panggilan Generate Sprite)

#### A. Prompt Template Karakter Chibi (Variasi Baju, Lock Gaya `ref_character_chibi.png`)
```text
ROLE/PURPOSE: Production 2D top-down character sprite sheet for an Indonesian SMK school canteen educational game (AlgoKantin).
SUBJECT: Cute top-down chibi character — [ISI VARIASI: misal "Indonesian vocational high-school student wearing white-and-grey SMK uniform, short neat dark hair, red OSIS pocket badge" / "friendly canteen cashier wearing royal blue #1A61D5 apron over white shirt"].
VIEW: Top-down three-quarter RPG orthographic view, centered in each cell; row 1 front-facing walk cycle (4 frames), row 2 right-facing walk cycle (4 frames), row 3 back-facing walk cycle (4 frames), row 4 reaction poses (happy smile, happy hop, puzzled/protest, holding tray).
ART DIRECTION: Exact chibi pixel art style matching reference `desain/assets/ref_character_chibi.png` — 1:1 head-to-body ratio, crisp 1px dark near-black pixel outline (#141820), vertical dark eyes with crisp outer white sclera pixel, soft warm peach skin, clean 2-3 tone cel-shaded pixel clusters, zero blur or anti-aliasing.
GAME-SCALE READ: Clear silhouette and unmistakable outfit color readability at 64x64 pixels on a 16:9 classroom projector.
TECHNICAL OUTPUT: 256x256 PNG (4x4 uniform 64x64 grid cells), true transparent alpha background, bottom-center foot alignment on every frame, nearest-neighbor sharp pixels.
LOCKS: Preserve exact head ratio, eye style, outline thickness, shading density, and foot spacing of `ref_character_chibi.png`; change ONLY outfit, hair/hijab, and accessories.
EXCLUDE: Text, labels, grid lines, shadows baked outside cell bounds, checkerboard fake transparency, soft gradients, painterly blur, cropped limbs, signatures.
```

#### B. Prompt Template Tileset & Properti Kantin Sekolah Top-Down
```text
ROLE/PURPOSE: Production 2D top-down pixel art tileset and props for an Indonesian SMK school canteen interior stage.
SUBJECT: Cozy Indonesian school canteen top-down environment kit — warm cream/light-blue tiled floor, tiled lower wall with window, wooden-and-royal-blue (#1A61D5) cashier counter with retro cash register, slanted glass food display case showing bakso/nasi goreng/iced tea, blank wooden-framed promo wall board (no text), long wooden canteen tables and benches.
VIEW: Top-down three-quarter RPG orthographic view matching chibi character perspective.
ART DIRECTION: Crisp 16-bit/64-bit retro-modern pixel art, cohesive with navy (#0D264C), royal blue (#1A61D5), primary blue (#4A86E8), and warm wood tones; crisp dark pixel outlines (#141820), clean 2-3 tone pixel shading, slightly softer floor value so high-contrast chibi characters pop clearly.
GAME-SCALE READ: Readable countertop, glass display, and walking lanes at 640x320 native stage resolution.
TECHNICAL OUTPUT: Modular PNG sprite/tile sheets on a strict 32x32 pixel grid, true transparent background for props, seamless tileable floor/wall tiles.
LOCKS: Match pixel density, outline weight, and top-left lighting direction of the chibi character sprites.
EXCLUDE: Any baked text or letters on signs/boards, blurry anti-aliasing, realistic 3D rendering, fake transparency checkerboard, watermark.
```

---

## 4. Prompt Siap Pakai — Tahap 2: Bangun & Sempurnakan Aplikasi HTML5

Copy-paste prompt ini setelah aset siap (atau bisa langsung dipakai untuk membangun aplikasi HTML5 lengkap dengan aset yang telah dibuat):

```text
Use antislop during for this session.

Bangun media pembelajaran simulasi interaktif 2D berbasis HTML5 (siap deploy online ke **Vercel** sebagai static web app + opsional serverless API, namun tetap ringan & aman jalan lokal sebagai cadangan) bernama **"AlgoKantin: Kasir Bebas Bug"**.

Jadikan dokumen berikut di workspace ini sebagai pedoman wajib (100% sinkron):
1. `MODUL AJAR ALGORITMA SEKUENSIAL & PERCABANGAN LOGIKA - NADHIF ATHAASYAM NURDEWANA (1).pdf` (aturan promo, 5 bug logika, 6+3 kasus uji nilai batas, 3 jalur diferensiasi, preset guru Fase 1 & Bug Clinic Fase 3, budaya Blameless Debugging, 4 peran tim).
2. `DESIGN.md` (arah visual, dial ENERGY 2 / RHYTHM 2 / MOTION 2, palet biru modul + warna sticky notes flowchart, tipografi legible, aturan bebas AI slop).
3. `desain/VISUAL_SPEC_CHIBI_TOPDOWN.md` dan aset yang sudah dibuat di `assets/` (gaya Top-Down Chibi Pixel Retro 64x64 mengacu pada `desain/assets/ref_character_chibi.png`).

Aktifkan dan ikuti skill berikut dari `.agents/skills/`:
- `antislop`, `antislop-ui`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile`, `antislop-code`
- `router`, `game-ui-ux`, `game-feel`, `dialogue-systems`, `audio-design`, `input-systems`, `save-systems`, `puzzle`, `performance-optimization`

Spesifikasi fitur lengkap yang harus berfungsi nyata (tanpa tombol dummy):
1. **Meja Rakit Logika (Zona Kiri):**
   - Blok warna standar Flowchart LKPD (Pink Oval `MULAI/SELESAI`, Hijau Jajar Genjang `INPUT/TAMPILKAN`, Biru Persegi Panjang `Process`, Kuning Belah Ketupat `Decision`).
   - Kontrol klik langsung yang ramah mouse lab: tombol `↑/↓` tukar posisi blok `totalBayar = subtotal - diskon` terhadap blok `JIKA`, tukar urutan syarat diskon, dropdown operator (`>=`, `>`, `<=`, `<`), toggle `SELAIN ITU JIKA` vs `JIKA TERPISAH`, serta tombol `⇄ Tukar Jalur True/False`.
   - Mampu memicu dan men-trace secara jelas **5 bug logika wajib**: (a) urutan sekuensial terbalik, (b) syarat terbalik, (c) salah operator `>` vs `>=`, (d) 2 blok IF terpisah dengan animasi overwrite variabel `diskon`, dan (e) jalur `True/False` tertukar.
   - Tab **Pseudocode Live** (kata kunci baku modul: `MULAI`, `INPUT`, `JIKA ... MAKA`, `SELAIN ITU JIKA`, `SELAIN ITU`, `AKHIR JIKA`, `TAMPILKAN`, `SELESAI`) + Tab **Flowchart Live** yang menyorot langkah aktif warna cyan `#7DD3FC`.
2. **Panggung Kantin Top-Down Chibi 2D (Zona Kanan Atas):**
   - Canvas pixel-sharp (`imageSmoothingEnabled = false`) menampilkan latar kantin sekolah SMK, kasir chibi, etalase makanan, papan promo, dan antrean karakter siswa chibi 64x64 dengan variasi baju/seragam.
   - Kontrol `Jalankan 1 Pembeli`, `Langkah Berikutnya (Step Trace)`, `Uji 6 Nilai Batas`, kecepatan simulasi, dan `Input Bebas` (misal Rp80.000).
   - Monitor variabel live (`subtotal`, `diskon`, `totalBayar`, + `uangBayar` di Jalur C), cetak **Struk Thermal Pixel** otomatis, reaksi pembeli **Senang (`OK`)** vs **Protes Jenaka (`BUG`)**, serta kotak **Blameless Debugging** (selisih kerugian + panduan investigasi + proyeksi kerugian 15 pembeli pada Mode Bug Clinic).
   - Audio 8-bit Web Audio API opsional dengan tombol mute/unmute (100% umpan balik tetap terbaca visual).
3. **Trace Table & Pengujian Black-Box (Zona Kanan Bawah):**
   - 6 nilai batas wajib: `Rp20.000`, `Rp24.500`, `Rp25.000`, `Rp49.500`, `Rp50.000`, `Rp60.000` (uji satuan maupun berurutan).
   - **3 Jalur Diferensiasi:**
     - **Jalur A (Pendampingan):** Kartu referensi 5 simbol flowchart, scaffolding rumpang, petunjuk langkah, dan Kalkulator Bantu Persen.
     - **Jalur B (Reguler):** Perakitan penuh 3 tingkat diskon + Trace Table 6 nilai batas.
     - **Jalur C (Pengayaan):** Tambahan `INPUT uangBayar` + percabangan `uangBayar >= totalBayar` (`Kembalian` vs `Uang Kurang`, termasuk bisa tukar `True/False` & operator) + 3 uji tambahan pada `totalBayar = Rp40.000` (`Rp35.000`, `Rp40.000`, `Rp50.000`).
4. **Mode Guru (1-Klik Preset untuk Proyektor):**
   - Preset Pemantik Fase 1 (bug `>` di batas `Rp50.000`).
   - 3 Preset Anonim Bug Clinic Fase 3 (syarat terbalik, operator `>`, jalur `True/False` tertukar) beserta kartu dampak kerugian bisnis (termasuk proyeksi 15 pembeli).
5. **Multi-Ekspor Hasil & Integrasi Google Sheets (Siap Deploy Vercel):**
   - Modal Identitas Kelompok (Nomor Kelompok, 4 Peran Tim opsional, Catatan Debugging jujur).
   - Tombol **`Simpan PNG`** -> `Simulasi_Kelompok[No].png` (kartu bukti LMS sesuai LKPD).
   - Tombol **`Unduh PDF`** -> `Laporan_AlgoKantin_Kelompok[No].pdf` (laporan cetak A4 rapi).
   - Tombol **`Kirim ke Google Sheets`** (kirim otomatis ke Spreadsheet rekap guru lewat endpoint Google Apps Script Web App / konfigurasi URL di Mode Guru, disertai file skrip `google-apps-script/Code.gs` siap tempel) + cadangan **`Unduh Spreadsheet (.csv)`** & **`Salin untuk Google Sheets`** (TSV).
   - Sertakan `vercel.json` dan pastikan seluruh path aset relatif rapi agar langsung siap deploy ke Vercel tanpa error 404.

Selesaikan dengan verifikasi lengkap: jalankan antislop Delivery Gate (PASS/FAIL report), cek kontras & tampilan di ukuran monitor 1366x768 & 1920x1080, serta pastikan seluruh 5 bug logika, 6+3 kasus uji, 3 jalur, Mode Guru, dan seluruh fitur ekspor berjalan tanpa error.
```

---

> **Catatan Tambahan untuk Guru (Opsional):** Jika nanti ingin saya buatkan juga **Template Google Sheets Rekap Nilai Kelas AlgoKantin** otomatis di akun Google Sheets kamu agar hasil ekspor CSV / Salin TSV siswa langsung masuk ke rekap nilai & statistik bug per kelompok, tinggal aktifkan atau jalankan skill `gsheets` di sesi berikutnya.
