# DESIGN.md — AlgoKantin: Kasir Bebas Bug

Arah visual resmi untuk media pembelajaran simulasi interaktif 2D berbasis HTML5 **AlgoKantin: Kasir Bebas Bug** (SMK Negeri 2 Surakarta, Kelas X Fase E — Dasar-Dasar PPLG, PTIK UNS). Dokumen ini menjadi acuan arah desain untuk filter `antislop` + `antislop-ui` dan panduan `game-ui-ux`.

**Dial: ENERGY 2 / RHYTHM 2 / MOTION 2**

---

## 1. Identitas & Kepribadian Visual
- **Jenis Produk:** Media pembelajaran simulasi kasir kantin 2D HTML5 yang **dideploy online di Vercel** (tautan web siap pakai di LMS/Google Classroom, optimal untuk monitor PC lab SMK `1366x768`–`1920x1080` & proyektor kelas, sekaligus tetap ringan & berfungsi offline sebagai cadangan).
- **Gaya Visual:** **Top-Down 3/4 Chibi Pixel Retro (64×64 sprite cell)** berpadu dengan **RPG Blueprint Window UI** yang seragam dengan sampul Modul Ajar.
- **Karakteristik Unik (*Identity Motif*):** Bingkai jendela RPG pixel bertingkat (*hard pixel bevel* 2px–3px + *hard drop shadow* tanpa blur), kartu struk thermal kertas bergerigi yang tercetak naik, serta karakter siswa SMK chibi top-down bergaya referensi [ref_character_chibi.png](desain/assets/ref_character_chibi.png).
- **Budaya UI:** *Blameless Debugging* — umpan balik kesalahan logika disampaikan dengan nada ramah, suportif, jenaka, dan memandu pelacakan akar galat (bukan menghakimi).

---

## 2. Palet Warna Resmi (R-01 & R-29)

Palet dikunci ke **3 warna inti biru modul + 1 aksen cyan fokus** ditambah netral kertas/gelap, serta **warna fungsional simbol flowchart** yang wajib sinkron dengan *sticky notes* LKPD (Modul Ajar hlm. 24–25):

```css
:root {
  /* 3 Warna Inti (Sinkron Cover Modul Ajar) */
  --color-navy-900: #0D264C;   /* Kanvas dasar UI & header HUD */
  --color-royal-700: #1A61D5;  /* Bingkai panel utama & tombol sekunder */
  --color-blue-500: #4A86E8;   /* Aksi primer & aksen blok Process */

  /* 1 Aksen Fokus (Dose cap R-13: maks 1-2 elemen aktif bersamaan) */
  --color-cyan-300: #7DD3FC;   /* Sorotan langkah eksekusi aktif (active step trace) */

  /* Permukaan & Netral (Kontras >= 4.5:1) */
  --color-sky-200: #9FC5E8;    /* Border sekunder & header sub-panel */
  --color-ice-100: #D9E8F7;    /* Permukaan baca terang & header tabel */
  --color-paper: #F8FAFC;      /* Kertas struk thermal & teks kontras tinggi */
  --color-ink: #0F172A;        /* Teks utama di atas permukaan terang */
  --color-outline: #141820;    /* Garis tepi pixel karakter & bingkai RPG */

  /* Warna Fungsional Simbol Flowchart (Wajib Sinkron LKPD) */
  --fc-terminator-bg: #FFF1F2;
  --fc-terminator-border: #DB2777;
  --fc-io-bg: #DCFCE7;
  --fc-io-border: #15803D;
  --fc-process-bg: #DBEAFE;
  --fc-process-border: #1D4ED8;
  --fc-decision-bg: #FEF9C3;
  --fc-decision-border: #A16207;

  /* Status Pengujian Black-Box (Selalu didampingi label teks OK / BUG + ikon pixel) */
  --status-ok-bg: #16A34A;
  --status-ok-text: #FFFFFF;
  --status-bug-bg: #D97706;    /* Amber hangat blameless, bukan merah agresif */
  --status-bug-text: #FFFFFF;
}
```

- **Aturan Penggunaan Glow (R-13):** Efek cahaya `#7DD3FC` **hanya** muncul pada blok/baris pseudocode yang sedang tereksekusi saat *Step-by-Step Trace* dan penanda panah aktif. Elemen lain tetap matte dan tegas.
- **Aturan Glassmorphism (R-10):** **0% blur/glassmorphism.** Semua panel memakai warna solid dengan tepi pixel tajam agar mudah dibaca di proyektor kelas yang terang.

---

## 3. Tipografi Hybrid Pixel-Legible (R-06 & Aksesibilitas Jalur A)

| Peran | Font Lokal Offline | Ukuran Minimum (1080p) | Alasan Pemilihan (R-31) |
|---|---|---|---|
| **Judul, HUD, Stempel `OK`/`BUG`, Papan Promo** | `Silkscreen` atau `Press Start 2P` | `14px`–`20px` | Memberi identitas pixel retro autentik tanpa mengganggu keterbacaan teks panjang. |
| **Blok Logika, Pseudocode, Operator (`>=` vs `>`), Trace Table** | `IBM Plex Mono` (atau `Pixelify Sans` + fallback monospace sistem) | `14px`–`16px` | Memisahkan bentuk operator `>` dan `>=` serta angka rupiah `Rp49.500` secara sangat jelas untuk proyektor dan siswa Jalur A dengan hambatan baca. |
| **Balon Dialog Pembeli & Petunjuk Debugging** | `Plus Jakarta Sans` atau `Atkinson Hyperlegible` | `14px`–`16px` (`line-height: 1.5`) | Menjaga teks penjelasan *Blameless Debugging* tetap nyaman dibaca cepat oleh siswa SMK. |

---

## 4. Sistem Komponen, Radius, & Ikon (R-04, R-11, R-12)
- **Border Radius (R-11):**
  - Panel, tombol, tabel, input, struk: `0px` atau `2px` dengan border pixel 2px–3px dan bayangan keras `3px 3px 0 #0D264C` (*hard pixel offset*, bukan *soft blurred shadow*).
  - **Pengecualian fungsional:** Blok `MULAI` dan `SELESAI` berbentuk kapsul/oval (`border-radius: 999px`) **karena standar notasi Flowchart mewajibkan simbol Oval untuk Terminator**.
- **Ikon & Bebas Emoji Dekoratif (R-04):**
  - **Dilarang memakai emoji generik** (🚀, 🔥, ✨, ✅) pada tombol, judul, atau badge UI.
  - Gunakan **ikon pixel SVG/sprite khusus** berukuran `16×16` atau `24×24` (`image-rendering: pixelated`): mesin kasir, speaker SFX, kamera ekspor, ikon panah tukar `⇄`, ikon lampu bohlam petunjuk, serta ikon bentuk flowchart (oval, jajar genjang, persegi panjang, belah ketupat).
- **Label Spesifik & Bebas Buzzword (R-15, R-16):**
  - Setiap tombol memakai kata kerja konkret: `Jalankan 1 Pembeli`, `Langkah Berikutnya`, `Uji 6 Nilai Batas`, `Tukar Jalur True/False`, `Simpan PNG LMS`, `Unduh PDF`, `Unduh CSV/Sheets`.

---

## 5. Tata Letak 3 Zona & Fokus Visual (R-05, `game-ui-ux`)
- **Titik Fokus Utama (*One Focal Point*):** **Panggung Kantin Top-Down 2D** di kanan atas — tempat siswa langsung melihat dampak visual rakitan logika mereka pada karakter pembeli chibi dan struk kasir.
- **Pembagian 3 Zona (1 Layar Penuh):**
  1. **Top HUD Bar (`52px` tinggi):** Logo pixel + Pemilih Jalur (`A / B / C`) + Dropdown `Mode Guru` (Preset Fase 1 & 3 Bug Clinic) + Toggle `SFX 8-bit` + Menu `Ekspor Hasil (PNG / PDF / CSV)`.
  2. **Zona Kiri (`42%` lebar) — Meja Rakit Logika + Tab Pratinjau:** Stack blok vertikal dengan kontrol klik langsung (`↑`/`↓`, dropdown operator, toggle `SELAIN ITU JIKA` vs `JIKA TERPISAH`, tombol `⇄ Tukar True/False`), plus tab `Pseudocode Live`, `Flowchart Live`, dan `Bantuan Jalur A` (Kartu Simbol + Kalkulator Persen).
  3. **Zona Kanan (`58%` lebar, split vertikal):**
     - **Atas (`56%` tinggi):** Canvas Top-Down Kantin Sekolah 2D + Monitor Variabel Live + Struk Thermal Pixel + Bar Kontrol Simulasi + Kotak *Blameless Debugging*.
     - **Bawah (`44%` tinggi):** Trace Table 6 Nilai Batas (otomatis meluas menjadi 9 baris di Jalur C) lengkap dengan tombol uji per baris dan indikator skor kelulusan.
- **Navigasi & Responsivitas:** Mendukung klik mouse penuh + navigasi keyboard (`Tab`, `Enter`, `Space`, `Escape` untuk menutup modal) dengan *focus ring* cyan tegas. Pada layar sempit (`< 1024px`), 3 zona tersusun vertikal rapi tanpa *horizontal overflow*.

---

## 6. Kebijakan Gerak (*MOTION 2 — Purposeful Game Feel*)
Setiap animasi wajib punya tujuan pedagogis atau *game feel* yang jelas (R-19):
1. **Walk Cycle Chibi Top-Down (4 frame):** Memvisualisasikan antrean pembeli maju ke konter kasir.
2. **Sorotan Step-by-Step Trace (Cyan Highlight):** Menuntun mata siswa melacak alur eksekusi dari `MULAI` → *Decision* → *Process* → `TAMPILKAN`.
3. **Animasi Overwrite Variabel (Khusus Bug 2 IF Terpisah):** Efek kedip singkat pada kotak `diskon` saat nilai `Rp12.000` tertimpa menjadi `Rp6.000` agar siswa melihat langsung mengapa `SELAIN ITU JIKA` wajib dipakai.
4. **Cetak Struk Thermal & Emote Reaksi:** Struk bergulir naik singkat (`250ms`), diikuti lompatan kecil + bintang/hati pixel (`OK`) atau goyangan ringan + emote `?` (`BUG`).
5. **Respect `prefers-reduced-motion`:** Semua animasi gerak non-esensial dapat diperlambat atau dimatikan otomatis tanpa menghilangkan informasi visual.

---

## 7. Ringkasan Alasan Keputusan Utama (Wajib R-31)
- **Mengapa palet Navy–Royal–Blue–Cyan?** Menjaga kesatuan identitas visual dengan cover dan halaman isi Modul Ajar PPLG serta menjaga kontras tinggi di proyektor kelas.
- **Mengapa warna blok flowchart merah muda/hijau/biru/kuning?** Sinkron 100% dengan media *unplugged sticky notes* LKPD sehingga siswa langsung mengenali simbol di kertas maupun di layar.
- **Mengapa tata letak 3 zona dalam 1 layar?** Memungkinkan siswa mengedit blok di kiri sambil langsung menyaksikan perubahan reaksi pembeli dan Trace Table di kanan tanpa berpindah tab.
- **Mengapa gaya Top-Down Chibi Pixel 64×64?** Ringan dijalankan offline di PC lab SMK, tajam tanpa buram (`image-rendering: pixelated`), dan relevan dengan minat siswa jurusan PPLG.
- **Mengapa warna BUG memakai Amber hangat, bukan merah menyala?** Mendukung iklim belajar *Blameless Debugging* sehingga kesalahan logika dibingkai sebagai petunjuk investigasi, bukan hukuman.
