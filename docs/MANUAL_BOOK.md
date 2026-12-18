# MANUAL BOOK — SIP-RTH SURABAYA
## Sistem Informasi Geografis & Decision Support System (DSS) Analisis Kebutuhan Ruang Terbuka Hijau Kota Surabaya

---

### Identitas Dokumen & Tim Penyusun

| Keterangan | Detail |
|---|---|
| **Nama Aplikasi** | **SIP-RTH Surabaya** (WebGIS Analisis Kebutuhan RTH Kota Surabaya) |
| **Mata Kuliah** | Sistem Informasi Spasial |
| **Program Studi** | Informatika |
| **Fakultas** | Fakultas Ilmu Komputer |
| **Institusi** | Universitas Pembangunan Nasional "Veteran" Jawa Timur (UPNVJT) |
| **Versi Dokumen** | 2.0 (Fokus Pemerintahan 31 Kecamatan Kota Surabaya) |

#### Anggota Kelompok

| No. | Nama Lengkap | NIM |
|---|---|---|
| 1 | Muhammad Khairul Fakih | `24081010041` |
| 2 | Nur Azizah Dwi Kartini Putri | `24081010161` |
| 3 | Naufal Fathan Akbar | `24081010222` |
| 4 | Moch Khorifudin Ardiansyah | `24081010244` |
| 5 | Taqiyya Indartono | `24081010247` |
| 6 | Dandy Totti Firmansyah | `24081010258` |

---

## BAB 1 — PROFIL SISTEM & TUJUAN DSS PEMERINTAHAN

### 1.1 Latar Belakang
Kota Surabaya sebagai kota metropolitan berpenduduk hampir **3 juta jiwa** (`2.964.130 jiwa`, BPS Kota Surabaya 2024) dengan luas wilayah daratan **`33.508 Ha`** menghadapi tekanan tinggi terhadap ketersediaan Ruang Terbuka Hijau (RTH) publik. Penilaian kecukupan RTH tidak cukup dilihat pada tingkat kota secara keseluruhan karena sebaran RTH cenderung terkonsentrasi di kawasan pesisir timur (ekowisata mangrove) sementara kecamatan padat penduduk di pusat, utara, dan selatan kota mengalami defisit tajam.

### 1.2 Tujuan Sistem
**SIP-RTH Surabaya** dirancang sebagai *Decision Support System* (DSS) bagi **Pemerintah Kota Surabaya** (khususnya Bappedalitbang, DPRKPP, dan Dinas Lingkungan Hidup) serta publik untuk:
1. Mengukur kecukupan RTH publik secara objektif pada tingkat **31 Kecamatan** berdasarkan peraturan perundang-undangan.
2. Menentukan **urutan prioritas intervensi** (kecamatan mana yang paling kritis defisit lahannya sekaligus paling padat penduduknya).
3. Mengidentifikasi area permukiman yang belum terlayani taman (*blank spot*) melalui visualisasi **Radius Jangkauan Taman (Service Area Buffer 300 m & 500 m)**.
4. Menyediakan **simulasi interaktif ("What-If")** penambahan unit Taman Kecamatan (`@2,4 Ha`) untuk memproyeksikan dampak kebijakan secara instan.
5. Menghasilkan laporan siap lampir dalam format **CSV** maupun **Laporan Cetak / PDF A4 Landscape**.

### 1.3 Arsitektur Teknologi
- **Frontend & Framework:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4.
- **Mesin Pemetaan:** Leaflet.js & React Leaflet (dengan *dynamic import* `{ ssr: false }` dan renderer *Canvas* agar 1.374 poligon dan ratusan lingkaran buffer tetap ringan).
- **Basemap:** Esri ArcGIS Public Tiles bebas API key (*World Light Gray Canvas + Reference*, *World Street Map*, dan *World Imagery*).
- **Deployment:** Siap *static/hybrid deploy* ke Vercel tanpa ketergantungan database server.

---

## BAB 2 — DASAR HUKUM & RUMUS PERHITUNGAN

Seluruh kalkulasi di dalam modul `src/lib/rthAnalysis.ts` merujuk langsung pada empat peraturan tata ruang nasional:

### 2.1 Mandat Proporsi Luas Wilayah (UU No. 26/2007 Pasal 29 & Permen ATR/BPN No. 14/2022)
Setiap wilayah kota wajib menyediakan RTH Publik minimal **20%** dari luas wilayah daratan (dan 10% RTH Privat sehingga total 30%).

- **Target 20% RTH Publik (Ha):**
  $$\text{Target}_{20\%} = 0{,}20 \times \text{Luas Wilayah Kecamatan (Ha)}$$
- **Persentase RTH Eksisting (%):**
  $$\text{Persen RTH} = \frac{\text{Total Luas RTH Eksisting (Ha)}}{\text{Luas Wilayah Kecamatan (Ha)}} \times 100\%$$
- **Selisih / Defisit (Ha):**
  $$\text{Selisih} = \text{Total RTH Eksisting} - \text{Target}_{20\%}$$
  *(Nilai negatif menunjukkan defisit lahan; nilai positif menunjukkan surplus).*

### 2.2 Standar Berbasis Penduduk & Hirarki Taman (Permen PU No. 05/PRT/M/2008 & SNI 03-1733-2004)
- **Rasio RTH per Kapita (m²/jiwa):**
  $$\text{RTH per Kapita} = \frac{\text{Total RTH Eksisting (Ha)} \times 10.000}{\text{Jumlah Penduduk (Jiwa)}}$$
  Target ideal perkotaan adalah **20 m²/jiwa**.
- **Hirarki Kebutuhan Minimal Unit Taman Berdasarkan Populasi:**
  1. **Taman Kecamatan:** minimal **1 unit (`2,4 Ha` / 24.000 m²)** per **120.000 jiwa** (`0,2 m²/jiwa`).
  2. **Taman Kelurahan:** minimal **1 unit (`0,9 Ha` / 9.000 m²)** per **30.000 jiwa**, dengan **radius jangkauan layanan 500 m**.
  3. **Taman RW:** minimal **1 unit (`0,125 Ha` / 1.250 m²)** per **2.500 jiwa**, dengan **radius jangkauan layanan 300 m**.
- **Estimasi Penutup Defisit 20%:**
  $$\text{Estimasi Unit Taman} = \left\lceil \frac{\text{Defisit}_{20\%}\text{ (Ha)}}{2{,}4} \right\rceil$$

### 2.3 Klasifikasi Status Kecukupan & Skor Prioritas Pemerintah

| Status | Ambang `% Luas` (UU 26/2007) | Ambang `m²/Jiwa` (Permen PU) | Warna Peta | Makna Kebijakan |
|---|---|---|---|---|
| **Terpenuhi** | $\ge 20\%$ | $\ge 20\text{ m}^2\text{/jiwa}$ | Hijau (`#10b981`) | Konservasi RTH eksisting & pemerataan akses |
| **Mendekati** | $10\% - 19{,}99\%$ | $10 - 19{,}99\text{ m}^2\text{/jiwa}$ | Kuning (`#f59e0b`) | Penguatan taman aktif & jalur hijau |
| **Kurang** | $5\% - 9{,}99\%$ | $5 - 9{,}99\text{ m}^2\text{/jiwa}$ | Oranye (`#f97316`) | Defisit signifikan, butuh pembebasan lahan |
| **Kritis** | $< 5\%$ | $< 5\text{ m}^2\text{/jiwa}$ | Merah (`#ef4444`) | Prioritas intervensi darurat pemerintah |

**Skor Prioritas Intervensi** menggabungkan tingkat keparahan defisit (bobot 70%) dan beban jumlah penduduk terdampak (bobot 30%):
$$\text{Skor Prioritas} = \left(\frac{\max(0,\, 20 - \text{Persen RTH})}{20} \times 70\right) + \left(\frac{\text{Penduduk}}{100.000} \times 30\right)$$

### 2.4 Analogi "Bahasa Awam"
Agar hasil perhitungan mudah dipahami masyarakat umum maupun pengambil keputusan non-teknis:
- **Defisit Lahan → Lapangan Sepak Bola:** `Defisit (Ha) ÷ 0,7 Ha` (1 lapangan sepak bola standar FIFA ≈ 0,7 Ha).
- **Rasio m²/jiwa → Luas Ruang Sehari-hari:** `<2 m²` (lebih sempit dari kasur single), `2–5 m²` (kamar mandi kecil), `5–10 m²` (separuh kamar tidur standar), `10–20 m²` (1 kamar tidur standar), `≥20 m²` (kamar tidur luas + teras).

---

## BAB 3 — STRUKTUR DATASET SPASIAL & SITASI AKADEMIK

Seluruh data spasial tersimpan ringkas di folder `public/data/` (sistem koordinat **WGS 84 / EPSG:4326**):

### 3.1 Ringkasan File Dataset

| File | Jumlah Fitur | Deskripsi |
|---|---|---|
| `public/data/kecamatan_surabaya.geojson` | **31 Kecamatan** (hasil *dissolve* 154 kelurahan) | Batas administrasi asli Kota Surabaya (kode `3578`), memuat atribut `luas_wilayah_ha`, `penduduk`, `jumlah_kelurahan`, luas & jumlah objek per 4 kategori RTH, serta `total_rth_ha`. |
| `public/data/rth_surabaya.geojson` | **1.374 Poligon RTH** | Poligon RTH Kota Surabaya yang sudah dibersihkan, dideduplikasi, dan di-*spatial-join* ke 31 kecamatan. Terdiri dari **Taman Kota & Alun-Alun (491)**, **Hutan Kota & Mangrove (186)**, **Lapangan Olahraga (608)**, dan **RTH Pemakaman (89)**. |

### 3.2 Ringkasan Agregat Data Saat Ini (Kota Surabaya)
- **Total Luas Wilayah Daratan:** `33.508 Ha` (31 Kecamatan / 154 Kelurahan)
- **Total Penduduk:** `2.964.130 jiwa`
- **Total RTH Terpetakan:** `2.284,71 Ha` (`6,82%` dari luas kota | `7,71 m²/jiwa`)
- **Target Minimal 20% UU 26/2007:** `6.701,60 Ha` (Defisit agregat kota: `4.416,89 Ha`)

### 3.3 Sitasi Akademik & Keterbatasan Data
1. **Data Demografi & Luas Wilayah:** Badan Pusat Statistik (BPS) Kota Surabaya (2024). *Kota Surabaya Dalam Angka 2024*.
2. **Batas Administrasi:** Humanitarian Data Exchange (HDX) / BPS Indonesia (2020). *Indonesia Subnational Administrative Boundaries — Kode 3578 (Kota Surabaya)*.
3. **Data Poligon RTH:** OpenStreetMap Contributors & Inventarisasi RTH Publik Pemerintah Kota Surabaya (2025/2026).
4. **Catatan Keterbatasan Cakupan:** Karena sumber poligon RTH berasal dari data terbuka OpenStreetMap dan inventarisasi publik, RTH skala mikro (taman RT, halaman rumah privat, dan jalur hijau sempit di median jalan) berpotensi belum seluruhnya terdigitasi sehingga angka eksisting merepresentasikan *baseline* RTH publik yang terpetakan secara terbuka.

---

## BAB 4 — PANDUAN PENGGUNAAN LENGKAP (DESKTOP & MOBILE)

### 4.1 Panduan Tampilan Desktop
1. **Pencarian Cepat (Floating Search Bar — Atas Tengah):**
   - Ketik nama kecamatan (mis. `Kenjeran`, `Tambaksari`) atau nama RTH (mis. `Taman Bungkul`, `Kebun Raya Mangrove`).
   - Klik hasil pada daftar dropdown untuk langsung terbang (*fly-to*) ke lokasi terkait.
2. **Tombol `? Cara Baca` (Sebelah Kolom Pencarian):**
   - Membuka jendela panduan ringkas 3 langkah untuk menjelaskan arti warna Merah–Hijau, cara memilih kecamatan, dan cara menggunakan simulasi serta radius jangkauan taman.
3. **Panel Inspektor Kiri (3 Tab):**
   - **Tab Analisis & Simulasi:** Menampilkan *Ringkasan Bahasa Awam* (setara lapangan bola & analogi ruang), evaluasi UU 26/2007, evaluasi Permen PU 05/2008 + hirarki kebutuhan unit taman (Kecamatan/Kelurahan/RW), slider **Simulasi Tambah Taman (`@2,4 Ha`)**, rekomendasi pemerintah, dan komposisi 4 kategori RTH.
   - **Tab Prioritas (31):** Daftar peringkat #1–#31 berdasarkan skor prioritas intervensi, dapat difilter berdasarkan status (*Kritis / Kurang / Mendekati / Terpenuhi*) dan dicari cepat.
   - **Tab Regulasi & Tim:** Dasar hukum, sitasi akademik lengkap, pintasan 10 RTH ikonik Surabaya, dan daftar identitas kelompok penyusun UPNVJT.
4. **Panel Kontrol Peta & Legenda (Kanan Atas):**
   - **Mode Choropleth Kecamatan:** Pilih `Target 20%` (UU 26/2007), `m²/Jiwa` (Permen PU 05/2008), atau `Poligon RTH` (hanya fokus poligon RTH).
   - **Radius Jangkauan Taman (Service Area Buffer):** Pilih `Mati`, `300m RW`, atau `500m Kel` untuk menampilkan lingkaran cakupan taman aktif dan melihat area *blank spot*.
   - **Peta Dasar:** Pilih `Ringkas`, `Jalan`, atau `Satelit`.
   - **Lapisan Tematik & Label:** Centang/hapus centang 4 kategori RTH, batas 31 kecamatan, dan label nama kecamatan.
5. **Matriks 31 Kecamatan, Ekspor CSV & Cetak PDF:**
   - Klik tombol hijau **`Tabel 31 Kec`** di panel kiri.
   - Urutkan atau saring kecamatan, klik **`Fokus`** untuk kembali ke peta, klik **`Unduh CSV`** untuk data spreadsheet, atau klik **`Cetak / PDF`** untuk membuka laporan A4 Landscape siap simpan PDF.

### 4.2 Panduan Tampilan Mobile (Layar HP < 768 px)
1. **Bottom Sheet 2-Mode:** Saat pertama dibuka di HP, panel bawah berada dalam **mode ringkas** (1 baris berisi nama wilayah, `% RTH`, dan status) sehingga **>80% layar tetap menampilkan peta**. Ketuk **`Detail ↑`** untuk memperluas panel hingga 78% layar, dan ketuk **`Tutup ↓`** untuk meringkas kembali.
2. **Zoom Otomatis Terpusat:** Saat memilih kecamatan di HP, peta melakukan *fitBounds* dengan padding ringkas sehingga poligon kecamatan pas di tengah layar.
3. **Card View untuk Tabel 31 Kecamatan:** Membuka tombol tabel di HP otomatis menampilkan **daftar kartu vertikal** (tanpa perlu geser kanan-kiri), lengkap dengan tombol **`Cetak / PDF`**, **`CSV`**, dan **`Fokus Peta`**.

### 4.3 Alur Skenario Presentasi (Rekomendasi Demo di Depan Dosen)
1. **Pembukaan (Gambaran Kota):** Mulai pada tampilan agregat Kota Surabaya (`6,82%`, defisit `4.416,89 Ha`) dan klik tombol **`? Cara Baca`** singkat untuk menunjukkan keramahan bagi pengguna awam.
2. **Studi Kasus Kecamatan Kritis:** Ketik `Tambaksari` atau `Tegalsari` di *Floating Search Bar* → tunjukkan warna merah, *Ringkasan Bahasa Awam* (setara berapa lapangan bola & m²/jiwa), serta hirarki kebutuhan unit Taman Kecamatan/Kelurahan/RW sesuai Permen PU 05/2008.
3. **Analisis Spasial Blank Spot:** Nyalakan **`Radius Jangkauan Taman → 500m Kel`** di panel kanan → tunjukkan secara visual permukiman mana yang masuk cakupan lingkaran hijau dan mana yang menjadi *blank spot*.
4. **Simulasi Kebijakan:** Geser slider **`Simulasi Tambah Taman (@2,4 Ha)`** di kecamatan terpilih → tunjukkan bagaimana rasio `% RTH`, `m²/jiwa`, dan status berubah secara *real-time*.
5. **Output Pemerintahan:** Klik **`Tabel 31 Kec`** → urutkan berdasarkan prioritas → demonstrasikan tombol **`Cetak / PDF`** dan **`Unduh CSV`** sebagai bukti laporan dinas siap pakai.

---

## BAB 5 — INSTALASI LOKAL & DEPLOYMENT VERCEL

### 5.1 Prasyarat
- **Node.js** versi `20.x` atau lebih baru & **npm**.
- Browser modern (Chrome, Edge, Firefox, atau Safari).

### 5.2 Menjalankan Secara Lokal
```bash
git clone https://github.com/taqiyyaindartono/webgis-rth-gerbangkertosusila.git
cd webgis-rth-gerbangkertosusila
npm install
npm run dev
```
Buka **`http://localhost:3000`** di browser.

### 5.3 Verifikasi Lint & Build Produksi
```bash
npm run lint
npm run build
npm run start
```

### 5.4 Deployment ke Vercel
1. Masuk ke [vercel.com](https://vercel.com) dan klik **Add New → Project**.
2. Impor repository GitHub `taqiyyaindartono/webgis-rth-gerbangkertosusila`.
3. Biarkan **Framework Preset: Next.js**, **Build Command: `npm run build`**, dan **Output Directory: `.next`** (default).
4. Klik **Deploy** — aplikasi langsung dapat diakses publik tanpa perlu konfigurasi *environment variable* ataupun API key basemap.

---

## BAB 6 — GLOSARIUM ISTILAH

| Istilah | Penjelasan |
|---|---|
| **RTH (Ruang Terbuka Hijau)** | Area memanjang/jalur dan/atau mengelompok yang penggunaannya lebih bersifat terbuka, tempat tumbuh tanaman, baik secara alamiah maupun sengaja ditanam (UU 26/2007). |
| **DSS (Decision Support System)** | Sistem pendukung keputusan berbasis data untuk membantu instansi pemerintah merumuskan prioritas kebijakan dan alokasi anggaran. |
| **Choropleth Map** | Peta tematik yang mewarnai poligon wilayah administrasi (kecamatan) berdasarkan tingkatan nilai indikator statistik. |
| **Service Area Buffer** | Lingkaran radius pelayanan dari pusat fasilitas publik (300 m / 500 m) untuk menganalisis jangkauan layanan dan area tidak terlayani (*blank spot*). |
| **Blank Spot** | Area permukiman yang berada di luar radius jangkauan layanan taman kota/kelurahan eksisting. |
| **Spatial Join** | Proses analisis GIS untuk mengaitkan atribut poligon kecamatan ke setiap objek RTH berdasarkan letak geometrinya (*point-in-polygon*). |
| **GeoJSON & WGS 84** | Format terbuka untuk menyimpan geometri peta vektor (poligon/titik) menggunakan sistem koordinat geografis lintang-bujur standar global (`EPSG:4326`). |

---

## BAB 7 — TROUBLESHOOTING

| Kendala | Penyebab Umum | Solusi |
|---|---|---|
| Peta dasar tidak muncul / abu-abu | Koneksi internet terputus atau jaringan memblokir server tile Esri | Pastikan perangkat terhubung internet, coba ganti mode Peta Dasar (`Ringkas` / `Jalan` / `Satelit`), lalu hard refresh (`Ctrl + Shift + R`). |
| Jendela **Cetak / PDF** tidak terbuka | Browser memblokir *pop-up* | Izinkan *pop-up* untuk situs ini pada bilah alamat browser, lalu klik kembali tombol **Cetak / PDF**. |
| `npm run build` gagal karena `EPERM` di Windows | Antivirus atau proses `npm run dev` mengunci folder `.next` | Hentikan server dev (`Ctrl + C`), hapus folder `.next` bila perlu, lalu jalankan ulang `npm run build`. |
| Panel kanan menutupi peta di layar HP | Panel legenda sedang dalam keadaan terbuka | Ketuk ikon panah atas (`^`) pada pojok kanan atas panel **Kontrol Peta & Legenda** untuk menciutkannya menjadi tombol `Legenda`. |
