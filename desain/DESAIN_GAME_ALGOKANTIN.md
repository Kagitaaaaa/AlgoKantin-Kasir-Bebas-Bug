# Desain Game & Visual — AlgoKantin: Kasir Bebas Bug (Gaya Pixel Retro 16-Bit)

Dokumen ini menjelaskan **bagaimana cara kerja permainan** dan **seperti apa tampilan visualnya** dalam gaya **Pixel Retro 16-Bit**, disusun **100% sinkron** dengan pedoman [Modul Ajar Dasar-Dasar PPLG (Kelas X / Fase E)](../MODUL%20AJAR%20ALGORITMA%20SEKUENSIAL%20%26%20PERCABANGAN%20LOGIKA%20-%20NADHIF%20ATHAASYAM%20NURDEWANA%20(1).pdf).

---

## 1. Gambaran Besar: Game Ini Sebenarnya Seperti Apa?

Jika dibayangkan secara cepat, **AlgoKantin: Kasir Bebas Bug** adalah perpaduan dua jenis game populer:
1. **Simulasi Kantin 2D Pixel Retro** *(nuansa Kairosoft / Good Pizza, Great Pizza versi 16-bit)* — ada antrean siswa SMK berseragam putih-abu membawa nampan makanan, kasir di balik meja kantin, papan promo digital, dan mesin cetak struk kertas.
2. **Puzzle Rakit Logika Algoritma** *(nuansa Scratch / Human Resource Machine)* — siswa **tidak sekadar klik melayani pembeli**, melainkan berperan sebagai **Programmer Mesin Kasir Kantin** yang merakit blok logika sekuensial & percabangan agar mesin kasir menghitung diskon dengan benar.

### Konsep Inti Bermain
- Di sisi **kiri**, siswa merakit **blok aturan kasir** (urutan perintah, urutan syarat diskon, operator `>=` vs `>`, struktur `SELAIN ITU JIKA` vs `JIKA` terpisah, serta arah cabang `Ya/True` dan `Tidak/False`).
- Di sisi **kanan**, simulasi kantin 2D berjalan **langkah demi langkah (step-by-step trace)**: lampu indikator menyala mengikuti blok yang dieksekusi, nilai variabel (`subtotal`, `diskon`, `totalBayar`) berubah secara langsung, lalu **Struk Kasir** tercetak.
- Jika logika benar → **Pembeli Senang** (animasi bintang & hati pixel, stempel hijau `OK!`).
- Jika ada bug logika → **Pembeli Protes secara Jenaka & Suportif (*Blameless Debugging*)** sambil menunjukkan selisih rupiah antara struk mesin kasir vs aturan resmi kantin dan memandu siswa melacak baris mana yang keliru.

---

## 2. Konsep Visual: Gaya Pixel Retro 16-Bit × Palet Biru Modul Ajar

### Pratinjau Mockup Visual

#### A. Konsep Tampilan Layar Utama (Full-Screen 16:9)
![Mockup Layar Utama AlgoKantin Pixel Retro](assets/mockup_layar_utama.jpg)

#### B. Konsep Adegan Kantin: Pembeli Senang (OK) vs Protes (Blameless Debugging) & Gaya Aset Pixel
![Mockup Reaksi Pembeli dan Panduan Aset Pixel](assets/mockup_reaksi_dan_aset.jpg)

---

### Mengapa Gaya Pixel Retro 16-Bit Sangat Cocok?
1. **Estetik & Dekat dengan Dunia PPLG**: Siswa SMK Jurusan Pengembangan Perangkat Lunak dan Gim langsung merasa seperti sedang membuat & men-debug game indie betulan, bukan sekadar mengisi formulir kaku.
2. **Tajam di Proyektor & Monitor Lab**: Tepi piksel tegas (`image-rendering: pixelated`), kontras tinggi, border bergaya kotak dialog RPG 16-bit (bayangan keras *hard pixel shadow*, tanpa efek blur buram), tetap terbaca jelas dari bangku paling belakang kelas.
3. **Super Ringan & 100% Offline**: Seluruh sprite pixel (karakter siswa, penjaga kantin, etalase makanan, struk) dan efek suara 8-bit opsional bisa dijalankan murni di browser HTML5 tanpa butuh internet atau instalasi apa pun di PC lab SMK.

### Palet Warna Resmi (Harmoni Pixel Retro + Cover Modul Ajar)

| Elemen Visual | Kode Warna | Peran di Game Pixel Retro |
|---|---|---|
| **Navy Gelap** | `#0D264C` | Latar belakang kanvas UI, header HUD RPG, kotak dialog *Blameless Debugging* |
| **Biru Royal** | `#1A61D5` | Bingkai panel utama, bilah judul (*window bar*), meja konter kasir |
| **Biru Utama** | `#4A86E8` | Tombol aksi utama, blok proses (*Process*), aksen seragam/papan kantin |
| **Biru Langit** | `#9FC5E8` | Border sekunder, header sub-bagian (*Trace Table*), bayangan pixel halus |
| **Cyan Neon** | `#7DD3FC` | **Sorotan eksekusi aktif (*active step trace*)**, panah flowchart menyala, ikon petunjuk |
| **Biru Muda** | `#D9E8F7` | Permukaan panel baca terang, latar kertas struk, baris selang-seling tabel |

### Kode Warna Blok Flowchart (100% Sesuai *Sticky Notes* LKPD hlm. 24–25)

| Simbol Flowchart | Warna Blok Pixel | Bentuk & Fungsi di Meja Rakit |
|---|---|---|
| **Oval (*Terminator*)** | Putih / Merah Muda (`#FFF1F2`, border `#EC4899`) | Penanda `MULAI` dan `SELESAI` |
| **Jajar Genjang (*Input / Output*)** | Hijau (`#DCFCE7`, border `#16A34A`) | `INPUT subtotal`, `INPUT uangBayar` (Jalur C), `TAMPILKAN ...` |
| **Persegi Panjang (*Process*)** | Biru (`#DBEAFE`, border `#1D4ED8`) | Perhitungan rumus `diskon = subtotal × 0.20`, `totalBayar = subtotal − diskon`, `kembalian` |
| **Belah Ketupat (*Decision*)** | Kuning (`#FEF9C3`, border `#CA8A04`) | Pengujian syarat `JIKA ... MAKA` / `SELAIN ITU JIKA ...` dengan tombol tukar jalur `Ya (True)` / `Tidak (False)` |

### Tipografi "Hybrid Pixel-Legible" (Ramah Proyektor & Siswa Jalur A)
Agar gaya retro tetap terasa **tanpa** mengorbankan keterbacaan simbol matematika (terutama perbedaan `>` vs `>=` dan nominal `Rp49.500`), digunakan dua lapis font lokal (dibundel offline):
- **Font Pixel Display** (*Press Start 2P* / *Silkscreen*): Hanya untuk judul game, label tombol pendek, papan promo kantin, stempel `OK!` / `BUG!`, dan angka besar.
- **Font Pixel-Clean Monospace** (*JetBrains Mono* / *IBM Plex Mono* / *Pixelify Sans*): Untuk isi blok logika, operator perbandingan (`>=`, `>`, `<=`, `<`), pseudocode, balon dialog pembeli, dan Trace Table. Dengan spasi lega, siswa **Jalur A** yang memiliki hambatan baca tetap dapat membaca dengan nyaman.

### Daftar Aset Pixel Art 2D di Panggung Kantin
1. **Latar Kantin SMK 16-Bit**: Lantai keramik kotak-kotak, dinding dengan **Papan Promo Digital Pixel** (`>=50rb: 20% | >=25rb: 10%`), etalase kaca makanan, jam dinding, dan konter kasir biru-kayu lengkap dengan komputer kasir mini.
2. **Karakter Penjaga Kasir / Asisten AlgoBot**: Berdiri di balik konter; mengetik saat mesin menghitung, mengacungkan jempol saat `OK`, atau menggaruk kepala sambil memegang obeng pixel saat `BUG`.
3. **6+ Karakter Pembeli Siswa SMK**: Berseragam putih abu-abu / batik SMK (beragam variasi: berjilbab, berkacamata, rambut pendek/panjang) dengan 3 *state* animasi:
   - *Berjalan antre* dari sisi kiri menuju meja kasir.
   - *Senang (`OK`)*: melompat kecil + emote bintang & hati pixel hijau.
   - *Bingung / Protes Lucu (`BUG`)*: emote tanda tanya `?` & tetes keringat pixel (ekspresi jenaka, bukan marah menyeramkan).
4. **Sprite Nampan Makanan Kantin Lokal**: Menu di atas nampan berubah sesuai nominal belanja agar terasa nyata:
   - `Rp20.000`: Semangkuk Mie Ayam + Es Teh
   - `Rp24.500`: Nasi Goreng Spesial + Tahu Isi
   - `Rp25.000`: Bakso Jumbo + Es Jeruk + Kerupuk
   - `Rp49.500`: 2 Ayam Geprek + 2 Es Teh + Gorengan
   - `Rp50.000`: Paket Traktir (2 Bakso + 1 Mie Ayam + 2 Es Teh)
   - `Rp60.000`: Paket Rame-Rame Kelompok (4 Porsi + 4 Minum)
5. **Struk Kertas Thermal Pixel**: Animasi kertas struk bergerigi keluar perlahan dari mesin printer kasir setelah eksekusi selesai, dilengkapi stempel pixel `[✓ OK!]` atau `[! BUG]`.
6. **Audio 8-Bit Chiptune (Opsional, 100% Tanpa Ketergantungan Suara)**: Dihasilkan ringan via *Web Audio API* (bunyi *blip* klik blok, *beep* scan kasir, *coin chime* saat `OK`, nada *boing* lucu saat `BUG`), dilengkapi tombol **`SFX: ON/OFF`** di bar atas. Semua status tetap 100% jelas secara visual bila dimatikan.

---

## 3. Tata Letak Layar Utama (Wireframe 16:9)

Seluruh fitur utama disusun dalam **1 layar penuh (3 zona)** tanpa perlu berpindah-pindah halaman, optimal untuk monitor lab SMK (`1366×768` s.d. `1920×1080`) dan proyektor kelas:

```text
+======================================================================================+
| [LOGO PIXEL] AlgoKantin: Kasir Bebas Bug | Jalur: [A][B][C] | [Mode Guru v] | [SFX] [PNG] |
+==========================================+===========================================+
|  ZONA KIRI (42%) — MEJA RAKIT LOGIKA     |  ZONA KANAN ATAS (58%) — PANGGUNG KANTIN  |
|------------------------------------------|-------------------------------------------|
|  ( MULAI )                    [Oval Pink]|  +-------------------------------------+  |
|     ↓                                    |  | [PAPAN PROMO: >=50rb 20% | >=25rb 10%]|  |
|  / INPUT subtotal /        [Jajar Hijau] |  |                                     |  |
|     ↓                                    |  |  [Siswa3][Siswa2][Siswa1]  [KASIR]  |  |
|  +------------------------------------+  |  |                   (Nampan)  [PC]    |  |
|  | [↑↓] BLOK PERCABANGAN DISKON       |  |  |  +---------------+   +-----------+  |  |
|  |  ◆ JIKA subtotal [>= v] [50000]    |  |  |  | Balon Dialog  |   | STRUK     |  |  |
|  |     [⇄ Tukar True/False]           |  |  |  | Pembeli       |   | Subtotal  |  |  |
|  |     Ya -> diskon = subtotal x 0.20 |  |  |  +---------------+   | Diskon    |  |  |
|  |  [SELAIN ITU JIKA v] (vs IF pisah) |  |  |                      | Total     |  |  |
|  |  ◆ ... subtotal [>= v] [25000]     |  |  |  [Var Live: sub|dsk| | [OK/BUG]  |  |  |
|  |     [↑↓ Tukar Urutan Syarat]       |  |  |   totBayar]          +-----------+  |  |
|  |     Ya -> diskon = subtotal x 0.10 |  |  +-------------------------------------+  |
|  |  SELAIN ITU -> diskon = 0          |  |  [▶ Jalankan] [⏭ Step] [⚡ Uji 6 Batas]  |
|  +------------------------------------+  |  [Kotak Blameless Debugging & Petunjuk]   |
|     ↓                                    +-------------------------------------------+
|  [↑↓] [ totalBayar = subtotal - diskon ] |  ZONA KANAN BAWAH (58%) — TRACE TABLE     |
|     ↓                     [Persegi Biru] |-------------------------------------------|
|  (Khusus Jalur C: INPUT uangBayar + IF)  |  Uji 6 Nilai Batas (Black-Box Testing)    |
|     ↓                                    |  #1 Rp20.000 | Rp0 / Rp20.000   | [OK] [▶]|
|  / TAMPILKAN subtotal, diskon, total /   |  #2 Rp24.500 | Rp0 / Rp24.500   | [OK] [▶]|
|     ↓                                    |  #3 Rp25.000 | Rp2.500/Rp22.500 | [OK] [▶]|
|  ( SELESAI )                             |  #4 Rp49.500 | Rp4.950/Rp44.550 | [OK] [▶]|
|------------------------------------------|  #5 Rp50.000 | Rp10rb / Rp40rb  | [BUG][▶]|
|  Tab: [Pseudocode Live] [Flowchart Live] |  #6 Rp60.000 | Rp12rb / Rp48rb  | [OK] [▶]|
|  (Jalur A + [Kartu Simbol & Kalkulator]) |  Skor: 5/6 | [📷 Simpan Simulasi_Kel.png] |
+==========================================+===========================================+
```

---

## 4. Alur Bermain (*Core Gameplay Loop*) & Peran 4 Siswa

```mermaid
flowchart LR
    A["1. Pilih Jalur A/B/C atau Preset Guru"] --> B["2. Rakit & Atur Blok Logika Kasir"]
    B --> C["3. Cek Pratinjau Pseudocode & Flowchart"]
    C --> D["4. Jalankan Simulasi / Step-by-Step Trace"]
    D --> E{"5. Hasil Struk vs Aturan Resmi?"}
    E -- "Protes (BUG)" --> F["6. Baca Diagnosis Blameless & Perbaiki Blok"]
    F --> B
    E -- "Senang (OK)" --> G["7. Uji Semua 6 Nilai Batas (+3 Jalur C)"]
    G --> H{"Semua 100% OK?"}
    H -- "Belum" --> F
    H -- "6/6 atau 9/9 OK!" --> I["8. Isi Catatan Debugging & Unduh PNG LMS"]
```

### Sinkronisasi dengan 4 Peran Tim di Modul Ajar (hlm. 14 & 24)
1. ***System Analyst***: Memastikan aturan promo kantin (`>=50000`, `>=25000`, `<25000`) dan pilihan jalur kerja sesuai hasil Tabel IPO.
2. ***Flowchart Designer***: Memeriksa tab **Flowchart Live** agar simbol warna, urutan syarat, dan arah panah `Ya (True)` / `Tidak (False)` sama persis dengan gambar kelompok di LKPD.
3. ***Pseudocode & Simulator Operator***: Mengoperasikan rakitan blok, mengecek sinkronisasi tab **Pseudocode Live**, serta menekan tombol `Step-by-Step Trace`.
4. ***QA Tester & Presenter***: Menjalankan tombol **`Uji 6 Nilai Batas`** (dan 3 uji `uangBayar` di Jalur C), memverifikasi `Trace Table` secara jujur, mencatat riwayat *debugging*, lalu mengekspor `Simulasi_Kelompok[No].png` dan mempresentasikan hasil saat *Demo / Gallery Walk*.

### Contoh Pengalaman Main Nyata (Gambaran 1 Menit di Kelas)
Supaya langsung kebayang rasanya saat dimainkan siswa atau didemokan guru di proyektor:
1. **Detik 0–15 (Buka & Lihat Masalah):** Guru/siswa klik **`Mode Guru → Pemantik Fase 1`** atau merakit blok sendiri dengan operator `>` di syarat `50000`.
2. **Detik 15–30 (Pembeli Maju & Step Trace):** Klik **`[⏭ Step]`** pada pembeli belanja tepat **`Rp50.000`**. Karakter siswa pixel berjalan ke konter membawa nampan paket traktir. Sorotan cyan menyala di `INPUT subtotal` (`50000`) → turun ke blok kuning `subtotal > 50000` (berkedip `FALSE`!) → turun ke cabang 10% (`diskon = Rp5.000`) → `totalBayar = Rp45.000`.
3. **Detik 30–45 (Protes Jenaka & Investigasi):** Struk tercetak dengan stempel **`BUG!`**. Emote `?` muncul di atas kepala pembeli dengan dialog: *"Lho, belanjaku pas Rp50.000! Kok cuma dapat 10%?"* Di bawahnya kotak *Blameless Debugging* memberi petunjuk: *"Selisih Rp5.000 — Bandingkan `50000 > 50000` vs `50000 >= 50000`."*
4. **Detik 45–60 (Perbaikan & Uji 6 Nilai Batas):** Siswa klik dropdown operator `>` dan ubah ke **`>=`**, lalu klik **`[⚡ Uji Semua 6 Nilai Batas]`**. Keenam siswa pixel antre bergantian (`Rp20.000` s.d. `Rp60.000`), semua emote berubah bintang & hati hijau, Trace Table penuh lencana **`6/6 OK!`**, lalu kelompok klik **`[📷 Simpan PNG]`** untuk diunggah ke LMS!

---

## 5. Cara Kerja Rakit Blok & Demonstrasi 5 Bug Logika Wajib

Agar mudah digunakan memakai *mouse* standar PC lab tanpa risiko *drag-and-drop* nyangkut, setiap kontrol logika di **Meja Rakit** berupa tombol pixel klik-langsung yang jelas:
- **Tombol `[↑]` / `[↓]` Urutan Blok Utama**: Menukar posisi blok `totalBayar = subtotal - diskon` agar bisa diletakkan **di atas** atau **di bawah** blok percabangan diskon.
- **Tombol `[↑↓ Tukar Urutan Syarat]`**: Menukar syarat tingkat 1 dan syarat tingkat 2.
- **Dropdown Operator**: Memilih `>=`, `>`, `<=`, atau `<` pada tiap syarat.
- **Toggle Struktur Sambungan**: Memilih **`SELAIN ITU JIKA` (`ELSE IF`)** vs **`JIKA TERPISAH` (`IF` baru tanpa `ELSE`)**.
- **Tombol `[⇄ Tukar True / False]`**: Membalik cabang `Ya (True)` dan `Tidak (False)` pada simbol *Decision*.

### Bagaimana 5 Bug Logika (Lampiran D & E) Terjadi & Terlihat di Game

| Kode Bug | Cara Memicu di Meja Rakit | Efek Visual di Panggung Pixel & Trace | Umpan Balik *Blameless Debugging* |
|---|---|---|---|
| **(a) Urutan Sekuensial Terbalik** | Geser blok `totalBayar = subtotal - diskon` ke **atas** blok `JIKA` | Saat *step trace*, `totalBayar` langsung dihitung saat `diskon` masih `Rp0` → meski diskon nanti ketemu `Rp10.000`, struk tetap menagih `Rp50.000`! | *"Wah, mesin sudah menghitung `totalBayar` duluan sebelum tahu besar diskonnya! Coba cek urutan blok sekuensial dari atas ke bawah."* |
| **(b) Urutan Syarat Terbalik** | Tukar syarat `>= 25000` (10%) ke **atas** syarat `>= 50000` (20%) | Pembeli `Rp60.000` berhenti di syarat pertama (`60000 >= 25000` = `True`), panah tidak pernah turun ke cabang 20%! Diskon hanya `Rp6.000` (rugi `Rp6.000`). | *"Belanja Rp60.000 sudah lolos di syarat pertama (>=25.000), jadi langsung berhenti di diskon 10%. Syarat mana yang seharusnya dicek lebih dulu?"* |
| **(c) Salah Operator (`>` vs `>=`)** | Ubah operator `>=` menjadi `>` | Pembeli **tepat `Rp50.000`** gagal di `50000 > 50000` (`False`) lalu turun ke 10% (bayar `Rp45.000`, rugi `Rp5.000`). Pembeli **tepat `Rp25.000`** dapat `0%` (rugi `Rp2.500`). | *"Kata 'minimal Rp50.000' artinya angka Rp50.000 ikut masuk promo! Bandingkan hasil `50000 > 50000` vs `50000 >= 50000`."* |
| **(d) Dua Blok `JIKA` Terpisah** | Ubah sambungan cabang 2 dari `SELAIN ITU JIKA` ke `JIKA TERPISAH` | **Efek visual spesial *overwrite*:** Saat *trace* pembeli `Rp60.000` / `Rp80.000`, layar variabel menampilkan `diskon` terisi `Rp12.000` (20%), lalu masuk blok `JIKA` ke-2 dan **tertimpa (*ZAP!*)** menjadi `Rp6.000` (10%)! | *"Perhatikan kotak variabel `diskon`! Tadi sudah benar 20%, eh tertimpa blok JIKA kedua karena tidak disambung dengan `SELAIN ITU JIKA`."* |
| **(e) Jalur `True`/`False` Tertukar** | Klik tombol `[⇄ Tukar True/False]` pada blok *Decision* | Pembeli `Rp20.000` mengevaluasi syarat menjadi `False`, tetapi panah `False` malah mengarah ke blok diskon 10% → pembeli dapat diskon `Rp2.000` (kantin rugi!). Di Jalur C, `uangBayar Rp35.000` malah meloloskan transaksi dengan kembalian `-Rp5.000`! | *"Hasil cek syaratnya `False`, tapi panah `False` malah masuk ke jalur diskon! Yuk periksa lagi label arah cabang `Ya (True)` dan `Tidak (False)`."* |

---

## 6. Pengujian 6 Nilai Batas (+3 Jalur C) & Input Bebas

### 6 Kasus Uji Wajib (100% Sinkron LKPD Langkah 6)

| No | Input `subtotal` | Alasan Uji Nilai Batas | Nampan Menu Pixel | Diskon Resmi | Total Bayar Resmi |
|---:|---:|---|---|---:|---:|
| 1 | `Rp20.000` | Di bawah batas 10% | Mie Ayam + Es Teh | `Rp0` | `Rp20.000` |
| 2 | `Rp24.500` | Tepat di bawah batas 10% | Nasi Goreng + Tahu Isi | `Rp0` | `Rp24.500` |
| 3 | `Rp25.000` | **Tepat batas 10%** | Bakso Jumbo + Es Jeruk | `Rp2.500` | `Rp22.500` |
| 4 | `Rp49.500` | Tepat di bawah batas 20% | 2 Ayam Geprek + 2 Es Teh | `Rp4.950` | `Rp44.550` |
| 5 | `Rp50.000` | **Tepat batas 20%** | Paket Traktir 3 Porsi | `Rp10.000` | `Rp40.000` |
| 6 | `Rp60.000` | Di atas batas 20% | Paket Rame-Rame 4 Porsi | `Rp12.000` | `Rp48.000` |

- Siswa bisa klik tombol **`[▶]`** di tiap baris untuk mengetes satu pembeli secara detail (*step-by-step*), atau klik **`[⚡ Uji Semua 6 Nilai Batas]`** agar 6 pembeli maju bergantian dan mengisi seluruh Trace Table secara otomatis.
- Disediakan juga kotak **Uji Nominal Bebas** (misal mengetes `Rp80.000` seperti soal Pilihan Ganda No. 7 di Modul Ajar).

### 3 Kasus Uji Tambahan Khusus Jalur C (Asumsi `totalBayar = Rp40.000` dari `subtotal = Rp50.000`)

| No | Input `uangBayar` | Evaluasi `uangBayar >= totalBayar` | Output Struk Resmi | Animasi Pixel |
|---:|---:|---|---|---|
| 7 | `Rp35.000` | `False` | `"Uang Kurang Rp5.000"` | Pembeli merogoh saku, ikon koin kurang `Rp5.000` |
| 8 | `Rp40.000` | `True` | `"Kembalian Rp0"` | Pembeli bayar uang pas, stempel `PAS!` |
| 9 | `Rp50.000` | `True` | `"Kembalian Rp10.000"` | Kasir mengembalikan 1 lembar uang biru pixel `Rp10.000` |

---

## 7. Mode Diferensiasi (Jalur A, B, C) & Preset Khusus Guru

### 3 Jalur Diferensiasi
1. **Jalur A (Pendampingan)**:
   - Blok rakitan tampil dengan **kerangka rumpang terpandu** (sesuai LKPD hlm. 26–27) + penanda warna simbol *sticky notes* yang dipertegas.
   - Panel bantuan khusus: **Kartu Referensi 5 Simbol Flowchart** + **Kalkulator Bantu Hitung Persen** (misal masukkan `Rp50.000 × 20% = Rp10.000`) + petunjuk langkah visual bernomor (`Langkah 1 → 2 → 3`).
2. **Jalur B (Reguler)**:
   - Perakitan penuh 3 tingkat diskon secara mandiri, pratinjau Pseudocode & Flowchart live, pengujian 6 nilai batas, dan pengisian Trace Table.
3. **Jalur C (Pengayaan — Mode `uangBayar`)**:
   - Menambahkan blok `INPUT uangBayar` dan percabangan `IF-THEN-ELSE` (`JIKA uangBayar >= totalBayar MAKA ... SELAIN ITU ...`) lengkap dengan opsi operator & tukar `True/False`, plus 3 baris uji tambahan (#7–#9) di Trace Table.

### Mode / Preset Khusus Guru (Siap Pakai di Proyektor)
Tersedia tombol dropdown **`[Mode Guru]`** di HUD atas yang langsung memuat konfigurasi blok + skenario pembeli dengan 1 klik:
1. **Preset Pemantik Fase 1 (Orientasi Masalah)**:
   - Memuat logika kasir dengan **bug operator `>` pada batas `Rp50.000`** dan langsung memanggil pembeli belanja tepat `Rp50.000` yang protes cuma dapat diskon 10% (`Rp5.000`, bayar `Rp45.000`).
2. **Preset Bug Clinic Fase 3 — 3 Kasus Anonim + Kartu Dampak Kerugian Bisnis**:
   - **Kasus Anonim #1 (Syarat Terbalik)**: `>= 25000` di atas `>= 50000` → menampilkan kerugian `Rp6.000`/pembeli pada belanja `Rp60.000`, plus proyeksi dampak kantin/pembeli bila terjadi pada **15 pembeli = `Rp90.000`** *(sinkron Soal Uraian No. 12 hlm. 36)*.
   - **Kasus Anonim #2 (Salah Operator `>` di `Rp50.000`)**: Menampilkan kerugian `Rp5.000`/pembeli yang belanja pas `Rp50.000` (proyeksi 15 pembeli = `Rp75.000`).
   - **Kasus Anonim #3 (Jalur `True`/`False` Tertukar)**: Menampilkan pembeli `Rp20.000` yang justru mendapat diskon 10% (`Rp2.000`) sehingga kantin yang menanggung rugi (proyeksi 15 pembeli = `Rp30.000`).
   - Seluruh judul preset tampil **anonim** (`"Kasus Anonim #1"`, dst.) sesuai prinsip *Blameless Debugging* Modul Ajar hlm. 17 & 41.

---

## 8. Fitur Ekspor Bukti Portofolio LMS (`Simulasi_Kelompok[No].png`)

Saat siswa klik **`[📷 Simpan PNG]`**, muncul modal ringkas bergaya kotak RPG pixel untuk mengisi:
- **Nomor Kelompok** (misal `3` → nama file otomatis menjadi **`Simulasi_Kelompok3.png`**)
- **Daftar 4 Peran Tim** (opsional: *System Analyst*, *Flowchart Designer*, *Operator*, *QA Tester*)
- **Catatan Debugging Jujur** (opsional, selaras kolom Catatan Debugging LKPD hlm. 28: *data uji yang sempat gagal, penyebab galat, dan perbaikan*).

Aplikasi lalu merender **Kartu Laporan Simulasi Pixel (PNG resolusi tajam)** berisi:
- Header resmi `AlgoKantin: Kasir Bebas Bug` + Identitas Kelompok & Jalur (A/B/C)
- Pseudocode hasil rakitan kelompok
- Ringkasan Trace Table 6 nilai batas (+3 uji Jalur C bila aktif) beserta stempel status `OK` / `BUG` dan total skor
- Catatan Debugging & stempel lencana pixel **`KASIR BEBAS BUG!`** (jika seluruh kasus uji lulus 100%).

---

## 9. Rencana Struktur Teknis (100% Offline HTML5)

Saat mulai membangun nanti, aplikasi dirancang ringan tanpa butuh *build step* rumit atau server online—cukup buka `index.html` langsung di browser PC lab SMK:

```text
algokantin/
├── index.html                 # Halaman utama (1 layar penuh responsif)
├── styles/
│   ├── theme-retro.css        # Palet biru modul, border pixel RPG, tombol 8-bit
│   └── fonts/                 # Font pixel & monospace lokal (jalan 100% offline)
└── js/
    ├── data/
    │   ├── testCases.js       # 6 kasus uji wajib + 3 kasus Jalur C + data menu kantin
    │   └── presets.js         # 1 Preset Pemantik Fase 1 + 3 Preset Bug Clinic Fase 3
    ├── engine/
    │   ├── evaluator.js       # Mesin eksekusi blok & penghasil langkah step-by-step trace
    │   ├── bugAnalyzer.js     # Detektor 5 jenis bug + generator pesan Blameless Debugging
    │   └── pseudocodeGen.js   # Konverter blok rakitan -> Pseudocode baku & Flowchart SVG/Canvas
    ├── stage/
    │   ├── pixelSprites.js    # Sprite pixel prosedural (siswa, kasir, makanan, emote, konter)
    │   ├── canteenCanvas.js   # Loop animasi 2D Kantin (jalan, antre, cetak struk, reaksi)
    │   └── sfx8bit.js         # Generator audio 8-bit Web Audio API (opsional + mute toggle)
    └── ui/
        ├── workbench.js       # Interaksi rakit blok (↑↓, operator, ELSE IF/IF, tukar True/False)
        ├── traceTable.js      # Tabel pengujian & kontrol Jalur A/B/C (termasuk kalkulator persen)
        └── exportReport.js    # Renderer PNG kartu bukti LMS (Simulasi_Kelompok[No].png)
```

---

> **Catatan Revisi**: Dokumen ini menjadi acuan sebelum masuk ke tahap penulisan kode. Jika ada elemen visual pixel, fitur tambahan, atau tata letak yang ingin diubah/disederhanakan, kita bisa sesuaikan dulu sebelum mulai membangun aplikasinya.
