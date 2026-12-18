# SIP-RTH Surabaya — WebGIS Analisis Kebutuhan Ruang Terbuka Hijau Kota Surabaya

Sistem Pendukung Keputusan (*Decision Support System* / DSS) berbasis WebGIS untuk Pemerintah Kota Surabaya dalam mengevaluasi kecukupan **Ruang Terbuka Hijau (RTH)** pada **31 Kecamatan** berdasarkan peraturan perundang-undangan tata ruang Indonesia.

Dibangun menggunakan **Next.js (App Router)**, **React Leaflet**, **Leaflet.js**, dan **Tailwind CSS**.

---

## Fitur Utama

- **Peta Choropleth Interaktif 31 Kecamatan (Batas Asli HDX-BPS 3578):**
  - Mode *Target 20% Luas Wilayah* (UU 26/2007), *Rasio per Kapita* (Permen PU 05/2008), dan *Poligon RTH* di atas basemap Esri bebas API key (*Ringkas*, *Jalan*, *Satelit*).
- **Layer Radius Jangkauan Taman (Service Area Buffer):**
  - Toggle radius pelayanan taman **300 m (Skala RW)** dan **500 m (Skala Kelurahan)** sesuai Permen PU 05/2008 untuk mengidentifikasi area terlayani dan *blank spot*.
- **Pencarian Cepat & Panduan Ramah Orang Awam:**
  - *Floating Search Bar* untuk langsung melompat ke kecamatan atau taman tertentu (mis. *Taman Bungkul*, *Kenjeran*).
  - **Ringkasan Bahasa Awam** (analogi setara jumlah lapangan sepak bola & ukuran ruang per warga) serta tombol **`? Cara Baca`** 3 langkah.
- **Simulasi Tambah Taman, Matriks 31 Kecamatan, CSV & Cetak PDF:**
  - Slider simulasi penambahan Taman Kecamatan (`@2,4 Ha`), hirarki kebutuhan unit taman (Kecamatan/Kelurahan/RW), tabel peringkat prioritas (otomatis *Card View* di HP), ekspor `.csv`, dan tombol **Cetak / Simpan PDF** siap lampir.
- **Responsif Mobile:** *Bottom sheet* 2-mode (ringkas/penuh agar >80% layar HP tetap menampilkan peta) dan *fitBounds* terpusat.

---

## Dokumentasi & Manual Book

- **Manual Book (Markdown):** [docs/MANUAL_BOOK.md](docs/MANUAL_BOOK.md)
- **Manual Book Siap Cetak PDF (HTML A4):** [docs/MANUAL_BOOK.html](docs/MANUAL_BOOK.html) — buka di browser lalu klik **Cetak / Simpan PDF** (`Ctrl+P`).

---

## Dasar Peraturan & Sitasi Data

- **UU No. 26 Tahun 2007 (Pasal 29) & Permen ATR/BPN No. 14 Tahun 2022:** Minimal **20% RTH Publik** dari luas wilayah daratan.
- **Permen PU No. 05/PRT/M/2008 & SNI 03-1733-2004:** Standar **20 m²/jiwa**, Taman Kecamatan (`2,4 Ha / 120.000 jiwa`), Taman Kelurahan (`0,9 Ha / 30.000 jiwa`, radius 500 m), dan Taman RW (`0,125 Ha / 2.500 jiwa`, radius 300 m).
- **Sitasi Data:** BPS Kota Surabaya (2024) *Kota Surabaya Dalam Angka 2024*; HDX/BPS (2020) *Indonesia Subnational Administrative Boundaries (3578)*; OpenStreetMap & Inventarisasi RTH Publik Pemkot Surabaya (1.374 poligon).

---

## Tim Penyusun

**Mata Kuliah Sistem Informasi Spasial** — Program Studi Informatika, Fakultas Ilmu Komputer, **UPN "Veteran" Jawa Timur (UPNVJT)**:

1. Muhammad Khairul Fakih (`24081010041`)
2. Nur Azizah Dwi Kartini Putri (`24081010161`)
3. Naufal Fathan Akbar (`24081010222`)
4. Moch Khorifudin Ardiansyah (`24081010244`)
5. Taqiyya Indartono (`24081010247`)
6. Dandy Totti Firmansyah (`24081010258`)

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

Untuk lint dan build produksi:

```bash
npm run lint
npm run build
```
