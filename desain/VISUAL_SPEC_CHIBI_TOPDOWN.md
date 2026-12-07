# Spesifikasi Visual & Aset — AlgoKantin (Top-Down Chibi Pixel Retro 64×64)

Dokumen *Art Direction Brief* dan *Asset Manifest* ini disusun mengikuti standar skill [`create-game-assets`](../.agents/skills/create-game-assets/SKILL.md) dan selaras dengan [`DESIGN.md`](../DESIGN.md) serta [Modul Ajar Dasar-Dasar PPLG](../MODUL%20AJAR%20ALGORITMA%20SEKUENSIAL%20%26%20PERCABANGAN%20LOGIKA%20-%20NADHIF%20ATHAASYAM%20NURDEWANA%20(1).pdf).

---

## 1. Referensi Gaya Karakter Kunci (*Visual Seed*)

Seluruh karakter pembeli siswa SMK dan penjaga kantin **wajib mengunci gaya visual, proporsi chibi, garis tepi, dan shading** dari karakter referensi berikut, dengan variasi pada **baju/seragam, gaya rambut, jilbab/kacamata, dan warna aksesori**:

![Referensi Gaya Karakter Chibi Pixel Top-Down](assets/ref_character_chibi.png)

### Analisis Kunci Gaya dari `ref_character_chibi.png`
- **Proporsi Chibi:** Rasio kepala : badan ≈ **1 : 1** (kepala lebar membulat ±52% tinggi karakter, tubuh ringkas, tangan kecil di sisi badan, dua kaki pendek terpisah jelas).
- **Kamera & Sudut Pandang:** **Top-Down 3/4 Orthographic** (gaya klasik RPG top-down 16-bit/modern indie — karakter menghadap ke bawah/depan, atas/belakang, kanan, kiri).
- **Garis Tepi (*Outline*):** Pixel outline tegas near-black `#141820` (1 piksel logis, tanpa *anti-aliasing* atau blur).
- **Mata & Wajah:** Mata gelap vertikal tegas berukuran ~2×3 piksel logis dengan 1 piksel putih (*sclera/catchlight*) di sisi luar; kulit peach hangat (`#FAD5B8` / bayangan `#E2A986`); tanpa garis mulut/hidung yang berlebihan saat *idle* (ekspresi senang/bingung diperkuat dengan perubahan mata + balon emote di atas kepala).
- **Shading & Tekstur:** *Clean cel-shaded pixel clusters* (2–3 nada warna per bidang rambut & baju), tanpa *dithering* berantakan dan tanpa *pillow shading*.

---

## 2. Art Direction Brief (`create-game-assets` Contract)

### A. Game Frame
- **Player Fantasy:** Menjadi programmer mesin kasir kantin SMK yang merakit logika diskon bebas bug dan membuat seluruh antrean siswa pulang dengan senang.
- **Core Verbs:** Rakit blok, ubah operator/urutan, jalankan simulasi *step-by-step*, deteksi & perbaiki bug, uji 6–9 nilai batas, ekspor laporan.
- **Engine & Renderer:** Pure HTML5 (`HTML + CSS + Vanilla JS + HTML5 Canvas 2D`), `ctx.imageSmoothingEnabled = false`, `image-rendering: pixelated`, 100% berjalan **offline** langsung di browser PC lab SMK.
- **Target Platforms:** Browser Desktop PC Lab SMK (`1366×768` s.d. `1920×1080`) & Proyektor LCD Kelas (`1280×720` / `1920×1080`).
- **Camera / View / Facing:** Top-Down 3/4 orthographic untuk Panggung Kantin 2D. Karakter berjalan dari jalur antrean (bawah/kiri) menghadap ke atas/kanan menuju konter kasir, lalu menghadap depan/kamera saat bereaksi (Senang / Protes).
- **Native Stage Viewport & Scale:** Kanvas logis panggung kantin `640×320` (grid tile `32×32`, skala integer 1×–2× sesuai layar; sprite karakter chibi dirender tajam pada sel **`64×64 px`** dengan *base logical pixel* `32×32` upscale crisp `2×` atau *hi-bit 64×64 pixel art* konsisten).

### B. Visual System
- **Shape Language:** Siluet chibi membulat ramah pada karakter & makanan; garis tegak persegi rapi pada konter kantin, etalase kaca, papan promo, dan bingkai UI RPG.
- **Silhouette Priorities:** Karakter pembeli (seragam kontras + rambut/jilbab + nampan makanan) harus langsung terpisah jelas dari lantai ubin kantin yang bernada lembut/hangat.
- **Value Structure:**
  - Lantai & dinding kantin: nilai kecerahan menengah-terang lembut (krem/ubin biru muda desaturasi) agar karakter tidak tenggelam.
  - Karakter & nampan makanan: kontras tinggi dengan outline gelap `#141820`.
  - Meja konter & papan promo: aksen kayu hangat + biru royal `#1A61D5` agar menyatu dengan frame UI modul.
- **Lighting Direction:** Cahaya lampu kantin atas-kiri lembut (bayangan tipis elips gelap transparan `rgba(13, 38, 76, 0.25)` tepat di bawah kaki karakter).
- **Explicit Exclusions:**
  - Dilarang teks acak/typo di dalam sprite hasil AI (semua teks nominal & dialog dirender oleh kode HTML/Canvas!).
  - Dilarang *fake transparency* (background kotak-kotak abu-putih yang terpanggang ke PNG).
  - Dilarang *anti-aliasing* buram, efek 3D glossy, atau proporsi anime realistis tinggi (harus tetap chibi 1:1).

### C. Technical Contract
- **Character Sprite Cell:** `64×64 px` per frame, PNG-32 berlatar transparan asli (`alpha: true`), anchor **`bottom-center`** (`x: 32, y: 60`).
- **Character Sprite Sheet Layout:** `256×256 px` (4 kolom × 4 baris frame `64×64`):
  - Baris 1: Jalan/hadap **Depan (Bawah)** — 4 frame (`idle, walk1, idle, walk2`)
  - Baris 2: Jalan/hadap **Kanan** — 4 frame
  - Baris 3: Jalan/hadap **Belakang (Atas — menghadap kasir)** — 4 frame
  - Baris 4: **Ekspresi Reaksi** — Frame 1 `Senang (mata melengkung senyum)`, Frame 2 `Senang Lompat`, Frame 3 `Bingung/Protes`, Frame 4 `Pegang Nampan`
- **Canteen Tileset & Props:** Grid dasar **`32×32 px`** (atau `64×64 px` untuk prop besar seperti konter, etalase kaca, meja makan siswa), `filtering: nearest`.
- **Food Tray Icons & Emotes:** `32×32 px` PNG transparan asli (untuk nampan makanan & balon emote di atas kepala karakter).
- **Color Space:** sRGB, palet terkendali (≤ 32–48 warna per sprite sheet).

---

## 3. Denah Panggung Top-Down Kantin Sekolah SMK (`640×320`)

```text
+----------------------------------------------------------------------+
| [DINDING KANTIN]  [PAPAN PROMO: >=50rb 20% | >=25rb 10%]  [JAM]      |
|  [RAK MINUMAN]    [ETALASE KACA: BAKSO/NASGOR/ES TEH]                |
|  =================[   KONTER KASIR BIRU-KAYU   ]===  +------------+  |
|        [KASIR CHIBI]  [MESIN KASIR]   [SCANNER]      |  STRUK     |  |
|  ==================================================  |  THERMAL   |  |
|                 ▲  (Titik Bayar & Dialog)            |  PIXEL     |  |
|         [SISWA AKTIF + NAMPAN]                       |  Subtotal  |  |
|                 ▲                                    |  Diskon    |  |
|      [Antre 2] [Antre 3] [Antre 4]  <-- Jalur Antre  |  Total     |  |
|                                                      | [OK / BUG] |  |
|  [MEJA MAKAN 1]     [MEJA MAKAN 2]   (Lantai Ubin)   +------------+  |
+----------------------------------------------------------------------+
```

---

## 4. Daftar Lengkap Aset yang Diperlukan (*Asset Manifest Plan*)

Seluruh daftar aset berikut nanti diproduksi berkelompok (*as families*), lalu diverifikasi otomatis dengan skrip QA di `.agents/skills/create-game-assets/scripts/asset_report.py` & `build_preview_sheet.py`:

### A. Keluarga Sprite Karakter Chibi Top-Down (`64×64` per frame, gaya lock `ref_character_chibi.png`)
| ID Aset | Peran di Game | Variasi Baju & Ciri Khas (Gaya Chibi Sama) | Pemetaan Kasus Uji |
|---|---|---|---|
| `char-kasir` | Penjaga Kantin SMK | Kaos putih + celemek/apron biru royal `#1A61D5`, rambut ikat rapi, senyum ramah | Selalu di belakang konter |
| `char-siswa-01` | Pembeli 1 (Putra Putih-Abu) | Kemeja putih SMK, dasi abu, celana abu, rambut hitam berantakan (paling mirip referensi) | Uji #1 (`Rp20.000`) & Bebas |
| `char-siswa-02` | Pembeli 2 (Putri Jilbab Putih-Abu) | Jilbab putih rapi, kemeja putih SMK, rok abu-abu | Uji #2 (`Rp24.500`) & Uji #5 (`Rp50.000`) |
| `char-siswa-03` | Pembeli 3 (Putra Batik SMK) | Kemeja batik biru-navy, celana gelap, kacamata kotak pixel | Uji #3 (`Rp25.000`) |
| `char-siswa-04` | Pembeli 4 (Putra Praktik PPLG) | Jaket/werpak praktik PPLG biru muda/utama `#4A86E8` terbuka + kaos navy (langsung menghormati jaket referensi!) | Uji #4 (`Rp49.500`) & Jalur C |
| `char-siswa-05` | Pembeli 5 (Putri Rompi Navy) | Rambut bob cokelat tua, kemeja putih + rompi navy SMK, rok abu | Uji #6 (`Rp60.000`) |
| `char-siswa-06` | Pembeli 6 (Putra Seragam Pramuka / Olahraga) | Seragam cokelat pramuka atau kaos olahraga biru-putih SMK | Antrean & Preset Bug Clinic |

### B. Keluarga Lingkungan Kantin Sekolah Top-Down (`32×32` & `64×64`)
| ID Aset | Ukuran | Keterangan Visual |
|---|---|---|
| `bg-canteen-tileset` | `256×256` (tile `32×32`) | Ubin lantai kantin krem-abu bersih, dinding bagian bawah keramik biru muda, jendela kantin terang, karpet keset pintu |
| `prop-counter-kasir` | `192×64` | Konter kantin kayu hangat dengan panel depan biru royal `#1A61D5` + mesin kasir retro + laci uang |
| `prop-etalase-makanan` | `96×64` | Etalase kaca bening miring berisi panci bakso, nampan nasi goreng, gorengan, dan gelas es teh |
| `prop-papan-promo` | `128×48` | Papan tulis/papan menu dinding bingkai kayu (kosong di tengah agar teks promo tajam dirender via kode Canvas) |
| `prop-meja-bangku` | `64×64` | Meja makan kantin panjang + 2 bangku kayu untuk latar suasana sekolah |

### C. Keluarga Makanan Kantin, Uang (Jalur C), Emote & Ikon UI (`32×32` / `24×24`)
| ID Aset | Ukuran | Keterangan Visual |
|---|---|---|
| `food-sheet` | `192×32` (6 × `32×32`) | (1) Mie Ayam + Es Teh, (2) Nasi Goreng + Tahu, (3) Bakso Jumbo + Es Jeruk, (4) 2 Ayam Geprek, (5) Paket Traktir 3 Porsi, (6) Paket Rame-Rame 4 Porsi |
| `emote-sheet` | `160×32` (5 × `32×32`) | (1) Bintang & Hati Hijau (`OK`), (2) Tanda Tanya `?` + Keringat Lucu (`BUG`), (3) Bohlam Cyan (`Petunjuk`), (4) Koin Rupiah (`Bayar/Kembalian`), (5) Tanda Seru Ramah (`Kurang Uang` Jalur C) |
| `ui-icons-sheet` | `192×24` (8 × `24×24`) | Ikon pixel tajam untuk HUD & tombol: Kasir, Play, Step, Auto-Test, Speaker ON/OFF, Simpan PNG, Unduh PDF, Unduh Spreadsheet/CSV |

---

## 5. Rencana Multi-Ekspor Hasil Simulasi (PNG + PDF + Spreadsheet)

Untuk menyelaraskan kebutuhan LKPD Modul Ajar sekaligus kebutuhan rekap guru di Spreadsheet:

| Format Ekspor | Nama File Default | Cara Kerja Offline di HTML5 | Kegunaan |
|---|---|---|---|
| **PNG (Wajib LKPD)** | `Simulasi_Kelompok[No].png` | Render langsung ke `<canvas>` resolusi tinggi (`1200×800`) → `toDataURL('image/png')` | Bukti artefak simulasi yang diunggah siswa ke LMS / Google Classroom |
| **PDF (Laporan Rapi)** | `Laporan_AlgoKantin_Kelompok[No].pdf` | Cetak dokumen A4 terformat khusus (`@media print` bersih / generator PDF lokal client-side tanpa internet) | Arsip laporan lengkap berisi Identitas 4 Peran, Pseudocode, Trace Table 6/9 kasus, dan Catatan Debugging |
| **Spreadsheet (`.csv` & Salin Google Sheets)** | `Rekap_AlgoKantin_Kelompok[No].csv` | Export UTF-8 BOM CSV (buka rapi langsung di Microsoft Excel & impor 1 klik ke Google Sheets) + tombol **"Salin Baris untuk Google Sheets"** (format TSV siap `Ctrl+V` langsung rapi ke kolom) + opsional kirim otomatis ke Google Sheets via Webhook Apps Script bila ada internet | Rekap nilai & pelacakan bug seluruh kelas oleh guru di Spreadsheet tanpa ketik ulang |
