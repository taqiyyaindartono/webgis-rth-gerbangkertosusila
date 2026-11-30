# SIP-RTH Surabaya — WebGIS Analisis Kebutuhan Ruang Terbuka Hijau Kota Surabaya

Sistem Pendukung Keputusan (*Decision Support System* / DSS) berbasis WebGIS untuk Pemerintah Kota Surabaya dalam mengevaluasi kecukupan **Ruang Terbuka Hijau (RTH)** pada **31 Kecamatan** berdasarkan peraturan perundang-undangan tata ruang Indonesia.

Dibangun menggunakan **Next.js (App Router)**, **React Leaflet**, **Leaflet.js**, dan **Tailwind CSS**.

---

## Dasar Peraturan & Rumus Analisis

1. **UU No. 26 Tahun 2007 (Pasal 29) & Permen ATR/BPN No. 14 Tahun 2022:**
   - Kewajiban penyediaan **RTH Publik minimal 20%** dari luas wilayah daratan tiap kecamatan.
   - Menghitung target luas (Ha), persentase eksisting (%), dan defisit/surplus (Ha).
2. **Permen PU No. 05/PRT/M/2008 & SNI 03-1733-2004:**
   - Standar penyediaan RTH berbasis jumlah penduduk (**20 m²/jiwa** total RTH kota).
   - Standar **Taman Kecamatan**: minimal **0,2 m²/jiwa** (atau minimal **2,4 Ha** per unit untuk melayani 120.000 jiwa), digunakan untuk menghitung estimasi jumlah unit taman yang perlu ditambah oleh pemerintah.

---

## Fitur Utama

- **Peta Choropleth Interaktif 31 Kecamatan:**
  - Mode *Target 20% Luas Wilayah* (UU 26/2007) dan *Rasio per Kapita* (Permen PU 05/2008).
  - Klik kecamatan di peta untuk langsung melihat analisis kebutuhan dan rekomendasi lahan di panel samping.
- **4 Layer Tematik RTH Kota Surabaya (`1.374` poligon terpetakan):**
  - Taman Kota & Alun-Alun, Hutan Kota & Mangrove, Lapangan Olahraga & Rekreasi, serta RTH Pemakaman.
- **Matriks Peringkat Prioritas 31 Kecamatan & Ekspor CSV:**
  - Mengurutkan kecamatan dari kondisi paling kritis (defisit tinggi & penduduk padat) hingga terpenuhi, lengkap dengan fitur unduh laporan `.csv`.

---

## Struktur Dataset (`public/data/`)

- `public/data/kecamatan_surabaya.geojson` — Poligon 31 Kecamatan Kota Surabaya beserta atribut demografi BPS dan agregat luas RTH per kategori.
- `public/data/rth_surabaya.geojson` — Seluruh poligon RTH Kota Surabaya yang sudah dibersihkan dan di-*spatial-join* ke masing-masing kecamatan.
- `scripts/prepare-surabaya-data.mjs` — Skrip Node.js untuk generasi batas kecamatan, *spatial join*, deduplikasi, dan agregasi data.

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

Untuk memperbarui atau memvalidasi ulang data GeoJSON:

```bash
node scripts/prepare-surabaya-data.mjs
```

Untuk build produksi:

```bash
npm run build
```
