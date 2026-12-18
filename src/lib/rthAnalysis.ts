export type RthStatus = 'terpenuhi' | 'mendekati' | 'kurang' | 'kritis';
export type ChoroplethMode = 'uu26_persen' | 'permen_kapita' | 'none';

export interface SearchPlaceItem {
  id: string;
  label: string;
  sublabel: string;
  type: 'kecamatan' | 'rth';
  kecamatan: string;
  kategori?: string;
  coords?: [number, number];
}

export interface TeamMember {
  name: string;
  nim: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  { name: 'Muhammad Khairul Fakih', nim: '24081010041' },
  { name: 'Nur Azizah Dwi Kartini Putri', nim: '24081010161' },
  { name: 'Naufal Fathan Akbar', nim: '24081010222' },
  { name: 'Moch Khorifudin Ardiansyah', nim: '24081010244' },
  { name: 'Taqiyya Indartono', nim: '24081010247' },
  { name: 'Dandy Totti Firmansyah', nim: '24081010258' },
];

export const ACADEMIC_INFO = {
  course: 'Sistem Informasi Spasial',
  program: 'Program Studi Informatika',
  faculty: 'Fakultas Ilmu Komputer',
  university: 'UPN "Veteran" Jawa Timur (UPNVJT)',
  bpsCitation: 'BPS Kota Surabaya (2024). Kota Surabaya Dalam Angka 2024.',
  boundaryCitation:
    'HDX / BPS Indonesia (2020). Subnational Administrative Boundaries Kode 3578 (31 Kecamatan / 154 Kelurahan).',
  rthCitation:
    'OpenStreetMap Contributors & Inventarisasi RTH Publik Pemkot Surabaya (2025/2026) — 1.374 poligon RTH.',
  rthLimitation:
    'Cakupan data RTH berbasis peta terbuka OSM & inventarisasi publik; RTH skala mikro (taman RT/halaman privat/jalur hijau sempit) berpotensi belum seluruhnya terdigitasi.',
};

export interface KecamatanProperties {
  kecamatan: string;
  wilayah: string;
  jumlah_kelurahan?: number;
  center_lat: number;
  center_lng: number;
  luas_wilayah_ha: number;
  penduduk: number;
  rth_taman_ha: number;
  rth_mangrove_ha: number;
  rth_olahraga_ha: number;
  rth_pemakaman_ha: number;
  total_rth_ha: number;
  count_taman: number;
  count_mangrove: number;
  count_olahraga: number;
  count_pemakaman: number;
  jumlah_objek_rth: number;
  sumber_batas?: string;
}

export interface KecamatanAnalysis extends KecamatanProperties {
  // UU 26/2007 & Permen ATR/BPN 14/2022 (Target 20% RTH Publik)
  target20PersenHa: number;
  persenRth: number;
  selisih20PersenHa: number; // positif = surplus, negatif = defisit
  defisit20PersenHa: number;

  // Permen PU 05/PRT/M/2008 & SNI 03-1733-2004 (20 m²/jiwa & Hirarki Taman)
  rthPerKapitaM2: number;
  target20M2Ha: number;
  selisihKapitaHa: number;
  defisitKapitaHa: number;
  targetTamanKecamatanHa: number;
  defisitTamanKecamatanHa: number;
  rekomendasiUnitTaman: number; // ekivalen taman kecamatan @ 2,4 Ha untuk menutup defisit 20% UU 26/2007
  rekomendasiTamanAktifUnit: number; // unit taman kecamatan @ 2,4 Ha untuk menutup defisit taman aktif 0,2 m²/jiwa

  // Hirarki Kebutuhan Standar Permen PU 05/2008 berdasarkan jumlah penduduk
  standarTamanKecamatanUnit: number; // 1 unit (2,4 Ha) per 120.000 jiwa
  standarTamanKelurahanUnit: number; // 1 unit (0,9 Ha) per 30.000 jiwa
  standarTamanRwUnit: number; // 1 unit (0,125 Ha) per 2.500 jiwa

  // Status & Prioritas
  status: RthStatus;
  statusKapita: RthStatus;
  prioritasScore: number;
}

export interface SurabayaSummary {
  totalKecamatan: number;
  totalKelurahan: number;
  totalLuasHa: number;
  totalPenduduk: number;
  totalRthHa: number;
  totalObjekRth: number;
  rthTamanHa: number;
  rthMangroveHa: number;
  rthOlahragaHa: number;
  rthPemakamanHa: number;
  countTaman: number;
  countMangrove: number;
  countOlahraga: number;
  countPemakaman: number;
  persenRthKota: number;
  target20PersenKotaHa: number;
  defisitKotaHa: number;
  rthPerKapitaKotaM2: number;
  jumlahTerpenuhi: number;
  jumlahMendekati: number;
  jumlahKurang: number;
  jumlahKritis: number;
  totalDefisitAgregatKecamatanHa: number;
}

export interface LaymanAnalogy {
  footballFieldsDeficit: number;
  kapitaHeadline: string;
  kapitaDetail: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const round1 = (n: number) => Math.round(n * 10) / 10;

export function classifyStatusByPercent(persenRth: number): RthStatus {
  if (persenRth >= 20) return 'terpenuhi';
  if (persenRth >= 10) return 'mendekati';
  if (persenRth >= 5) return 'kurang';
  return 'kritis';
}

export function classifyStatusByKapita(m2PerJiwa: number): RthStatus {
  if (m2PerJiwa >= 20) return 'terpenuhi';
  if (m2PerJiwa >= 10) return 'mendekati';
  if (m2PerJiwa >= 5) return 'kurang';
  return 'kritis';
}

// Terjemahkan metrik teknis ke analogi ruang sehari-hari (1 lapangan sepak bola ≈ 0,7 Ha)
export function getLaymanAnalogy(defisitHa: number, rthPerKapitaM2: number): LaymanAnalogy {
  const footballFieldsDeficit = defisitHa > 0 ? Math.max(1, Math.round(defisitHa / 0.7)) : 0;

  if (rthPerKapitaM2 < 2) {
    return {
      footballFieldsDeficit,
      kapitaHeadline: 'Lebih sempit dari 1 kasur single',
      kapitaDetail: `Tiap warga rata-rata hanya mendapat ${rthPerKapitaM2.toLocaleString('id-ID')} m² (kasur single ≈ 2 m²; standar ideal 20 m²).`,
    };
  }
  if (rthPerKapitaM2 < 5) {
    return {
      footballFieldsDeficit,
      kapitaHeadline: 'Seluas kamar mandi kecil (±4 m²)',
      kapitaDetail: `Jatah ruang hijau ${rthPerKapitaM2.toLocaleString('id-ID')} m²/orang masih jauh di bawah standar ideal 1 kamar luas (20 m²).`,
    };
  }
  if (rthPerKapitaM2 < 10) {
    return {
      footballFieldsDeficit,
      kapitaHeadline: 'Sekitar separuh kamar tidur standar',
      kapitaDetail: `Jatah ${rthPerKapitaM2.toLocaleString('id-ID')} m²/orang kira-kira seluas kamar kos mini (3×3 m), target idealnya 20 m².`,
    };
  }
  if (rthPerKapitaM2 < 20) {
    return {
      footballFieldsDeficit,
      kapitaHeadline: 'Sekitar 1 kamar tidur standar (12–16 m²)',
      kapitaDetail: `Jatah ${rthPerKapitaM2.toLocaleString('id-ID')} m²/orang mulai mendekati standar ideal 20 m² per warga.`,
    };
  }
  return {
    footballFieldsDeficit,
    kapitaHeadline: 'Setara kamar tidur luas + teras (≥20 m²)',
    kapitaDetail: `Jatah ${rthPerKapitaM2.toLocaleString('id-ID')} m²/orang telah memenuhi standar kenyamanan ruang hijau Permen PU 05/2008.`,
  };
}

export const STATUS_META: Record<
  RthStatus,
  {
    label: string;
    shortLabel: string;
    color: string;
    fillColor: string;
    badgeClass: string;
    dotClass: string;
    description: string;
  }
> = {
  terpenuhi: {
    label: 'Terpenuhi',
    shortLabel: 'Terpenuhi',
    color: '#047857',
    fillColor: '#10b981',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
    description: 'Memenuhi target minimal regulasi',
  },
  mendekati: {
    label: 'Mendekati Target',
    shortLabel: 'Mendekati',
    color: '#b45309',
    fillColor: '#f59e0b',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    description: 'Perlu penguatan ruang terbuka tambahan',
  },
  kurang: {
    label: 'Kurang RTH',
    shortLabel: 'Kurang',
    color: '#c2410c',
    fillColor: '#f97316',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    dotClass: 'bg-orange-500',
    description: 'Defisit signifikan, perlu pembebasan lahan',
  },
  kritis: {
    label: 'Kritis',
    shortLabel: 'Kritis',
    color: '#b91c1c',
    fillColor: '#ef4444',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    dotClass: 'bg-red-500',
    description: 'Prioritas intervensi darurat pemerintah',
  },
};

export function analyzeKecamatan(props: KecamatanProperties): KecamatanAnalysis {
  const luas = Math.max(1, props.luas_wilayah_ha);
  const penduduk = Math.max(1, props.penduduk);
  const totalRth = props.total_rth_ha || 0;

  // 1. UU 26/2007 & Permen ATR/BPN 14/2022 (Target 20% Luas Wilayah)
  const target20PersenHa = round2(luas * 0.2);
  const persenRth = round2((totalRth / luas) * 100);
  const selisih20PersenHa = round2(totalRth - target20PersenHa);
  const defisit20PersenHa = Math.max(0, round2(target20PersenHa - totalRth));

  // 2. Permen PU 05/PRT/M/2008 & SNI 03-1733-2004
  const rthPerKapitaM2 = round2((totalRth * 10000) / penduduk);
  const target20M2Ha = round2((penduduk * 20) / 10000);
  const selisihKapitaHa = round2(totalRth - target20M2Ha);
  const defisitKapitaHa = Math.max(0, round2(target20M2Ha - totalRth));

  // Standar Taman Kecamatan: 0,2 m²/jiwa atau minimal 2,4 Ha (24.000 m²)
  const targetTamanKecamatanHa = round2(Math.max(2.4, (penduduk * 0.2) / 10000));
  const defisitTamanKecamatanHa = Math.max(0, round2(targetTamanKecamatanHa - props.rth_taman_ha));

  // Hirarki unit taman sesuai Permen PU 05/PRT/M/2008 berdasarkan populasi kecamatan
  const standarTamanKecamatanUnit = Math.max(1, Math.ceil(penduduk / 120000));
  const standarTamanKelurahanUnit = Math.max(
    props.jumlah_kelurahan || 1,
    Math.ceil(penduduk / 30000)
  );
  const standarTamanRwUnit = Math.max(1, Math.ceil(penduduk / 2500));

  // Ekivalen jumlah unit Taman Kecamatan standar (2,4 Ha / unit)
  const rekomendasiUnitTaman = defisit20PersenHa > 0 ? Math.ceil(defisit20PersenHa / 2.4) : 0;
  const rekomendasiTamanAktifUnit =
    defisitTamanKecamatanHa > 0 ? Math.ceil(defisitTamanKecamatanHa / 2.4) : 0;

  const status = classifyStatusByPercent(persenRth);
  const statusKapita = classifyStatusByKapita(rthPerKapitaM2);

  // Skor prioritas intervensi pemerintah (lebih tinggi = lebih mendesak)
  const deficitRatio = Math.max(0, 20 - persenRth) / 20;
  const populationFactor = penduduk / 100000;
  const prioritasScore = round1(deficitRatio * 70 + populationFactor * 30);

  return {
    ...props,
    target20PersenHa,
    persenRth,
    selisih20PersenHa,
    defisit20PersenHa,
    rthPerKapitaM2,
    target20M2Ha,
    selisihKapitaHa,
    defisitKapitaHa,
    targetTamanKecamatanHa,
    defisitTamanKecamatanHa,
    rekomendasiUnitTaman,
    rekomendasiTamanAktifUnit,
    standarTamanKecamatanUnit,
    standarTamanKelurahanUnit,
    standarTamanRwUnit,
    status,
    statusKapita,
    prioritasScore,
  };
}

export function simulateRthAddition(
  luasWilayahHa: number,
  penduduk: number,
  currentRthHa: number,
  addedHa: number
) {
  const projectedRthHa = round2(currentRthHa + addedHa);
  const target20Ha = round2(luasWilayahHa * 0.2);
  const projectedPersen = luasWilayahHa > 0 ? round2((projectedRthHa / luasWilayahHa) * 100) : 0;
  const projectedDefisitHa = Math.max(0, round2(target20Ha - projectedRthHa));
  const projectedKapitaM2 = penduduk > 0 ? round2((projectedRthHa * 10000) / penduduk) : 0;
  const projectedStatus = classifyStatusByPercent(projectedPersen);

  return {
    projectedRthHa,
    projectedPersen,
    projectedDefisitHa,
    projectedKapitaM2,
    projectedStatus,
  };
}

export function summarizeSurabaya(analyses: KecamatanAnalysis[]): SurabayaSummary {
  const totalKelurahan = analyses.reduce((s, a) => s + (a.jumlah_kelurahan || 0), 0);
  const totalLuasHa = round2(analyses.reduce((s, a) => s + a.luas_wilayah_ha, 0));
  const totalPenduduk = analyses.reduce((s, a) => s + a.penduduk, 0);
  const totalRthHa = round2(analyses.reduce((s, a) => s + a.total_rth_ha, 0));
  const totalObjekRth = analyses.reduce((s, a) => s + a.jumlah_objek_rth, 0);
  const rthTamanHa = round2(analyses.reduce((s, a) => s + a.rth_taman_ha, 0));
  const rthMangroveHa = round2(analyses.reduce((s, a) => s + a.rth_mangrove_ha, 0));
  const rthOlahragaHa = round2(analyses.reduce((s, a) => s + a.rth_olahraga_ha, 0));
  const rthPemakamanHa = round2(analyses.reduce((s, a) => s + a.rth_pemakaman_ha, 0));
  const countTaman = analyses.reduce((s, a) => s + a.count_taman, 0);
  const countMangrove = analyses.reduce((s, a) => s + a.count_mangrove, 0);
  const countOlahraga = analyses.reduce((s, a) => s + a.count_olahraga, 0);
  const countPemakaman = analyses.reduce((s, a) => s + a.count_pemakaman, 0);

  const persenRthKota = totalLuasHa > 0 ? round2((totalRthHa / totalLuasHa) * 100) : 0;
  const target20PersenKotaHa = round2(totalLuasHa * 0.2);
  const defisitKotaHa = Math.max(0, round2(target20PersenKotaHa - totalRthHa));
  const rthPerKapitaKotaM2 = totalPenduduk > 0 ? round2((totalRthHa * 10000) / totalPenduduk) : 0;

  return {
    totalKecamatan: analyses.length,
    totalKelurahan,
    totalLuasHa,
    totalPenduduk,
    totalRthHa,
    totalObjekRth,
    rthTamanHa,
    rthMangroveHa,
    rthOlahragaHa,
    rthPemakamanHa,
    countTaman,
    countMangrove,
    countOlahraga,
    countPemakaman,
    persenRthKota,
    target20PersenKotaHa,
    defisitKotaHa,
    rthPerKapitaKotaM2,
    jumlahTerpenuhi: analyses.filter((a) => a.status === 'terpenuhi').length,
    jumlahMendekati: analyses.filter((a) => a.status === 'mendekati').length,
    jumlahKurang: analyses.filter((a) => a.status === 'kurang').length,
    jumlahKritis: analyses.filter((a) => a.status === 'kritis').length,
    totalDefisitAgregatKecamatanHa: round2(analyses.reduce((s, a) => s + a.defisit20PersenHa, 0)),
  };
}

export function exportAnalysisToCsv(analyses: KecamatanAnalysis[]): void {
  const sorted = [...analyses].sort((a, b) => b.prioritasScore - a.prioritasScore);
  const headers = [
    'Peringkat Prioritas',
    'Kecamatan',
    'Wilayah',
    'Jumlah Kelurahan',
    'Luas Wilayah (Ha)',
    'Penduduk (Jiwa)',
    'RTH Eksisting (Ha)',
    'Persentase RTH (%)',
    'Target 20% UU 26/2007 (Ha)',
    'Selisih/Defisit 20% (Ha)',
    'RTH per Kapita (m2/jiwa)',
    'Target 20 m2/jiwa (Ha)',
    'Target Taman Kecamatan 0.2 m2/jiwa (Ha)',
    'Standar Taman Kecamatan (Unit @2.4 Ha)',
    'Standar Taman Kelurahan (Unit @0.9 Ha)',
    'Standar Taman RW (Unit @0.125 Ha)',
    'Taman Eksisting (Ha)',
    'Hutan/Mangrove Eksisting (Ha)',
    'Lapangan Olahraga (Ha)',
    'Pemakaman (Ha)',
    'Jumlah Objek RTH',
    'Status Kecukupan (UU 26/2007)',
    'Estimasi Tambahan Taman @2.4 Ha (Unit)',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = sorted.map((a, idx) => [
    idx + 1,
    a.kecamatan,
    a.wilayah,
    a.jumlah_kelurahan || 0,
    a.luas_wilayah_ha,
    a.penduduk,
    a.total_rth_ha,
    a.persenRth,
    a.target20PersenHa,
    a.selisih20PersenHa,
    a.rthPerKapitaM2,
    a.target20M2Ha,
    a.targetTamanKecamatanHa,
    a.standarTamanKecamatanUnit,
    a.standarTamanKelurahanUnit,
    a.standarTamanRwUnit,
    a.rth_taman_ha,
    a.rth_mangrove_ha,
    a.rth_olahraga_ha,
    a.rth_pemakaman_ha,
    a.jumlah_objek_rth,
    STATUS_META[a.status].label,
    a.rekomendasiUnitTaman,
  ]);

  const csvContent =
    '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'laporan-kebutuhan-rth-surabaya-31-kecamatan.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Buka jendela cetak A4 Landscape bersih (siap Save as PDF) agar bebas dari artefak tile Leaflet
export function printKecamatanReport(analyses: KecamatanAnalysis[]): void {
  const sorted = [...analyses].sort((a, b) => b.prioritasScore - a.prioritasScore);
  const summary = summarizeSurabaya(analyses);
  const printedDate = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const rowsHtml = sorted
    .map((a, idx) => {
      const meta = STATUS_META[a.status];
      const selisih =
        a.selisih20PersenHa >= 0
          ? `+${a.selisih20PersenHa.toLocaleString('id-ID')}`
          : a.selisih20PersenHa.toLocaleString('id-ID');
      return `
        <tr>
          <td class="c">#${idx + 1}</td>
          <td><strong>${escapeHtml(a.kecamatan)}</strong><div class="sub">${escapeHtml(a.wilayah)} (${a.jumlah_kelurahan || 0} Kel)</div></td>
          <td class="r">${a.penduduk.toLocaleString('id-ID')}</td>
          <td class="r">${a.luas_wilayah_ha.toLocaleString('id-ID')}</td>
          <td class="r"><strong>${a.total_rth_ha.toLocaleString('id-ID')}</strong> (${a.persenRth}%)</td>
          <td class="r">${a.target20PersenHa.toLocaleString('id-ID')}</td>
          <td class="r ${a.selisih20PersenHa >= 0 ? 'ok' : 'bad'}">${selisih}</td>
          <td class="r">${a.rthPerKapitaM2.toLocaleString('id-ID')}</td>
          <td class="c"><span class="badge" style="color:${meta.color};border-color:${meta.fillColor};background:${meta.fillColor}18">${meta.shortLabel}</span></td>
          <td>${a.standarTamanKecamatanUnit} Kec / ${a.standarTamanKelurahanUnit} Kel / ${a.standarTamanRwUnit} RW</td>
          <td class="r">${a.rekomendasiUnitTaman > 0 ? `±${a.rekomendasiUnitTaman} unit` : 'Terpenuhi'}</td>
        </tr>`;
    })
    .join('');

  const teamHtml = TEAM_MEMBERS.map(
    (m, i) => `<li>${i + 1}. ${escapeHtml(m.name)} (${escapeHtml(m.nim)})</li>`
  ).join('');

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan Kebutuhan RTH 31 Kecamatan Kota Surabaya — SIP-RTH</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; font-size: 10px; line-height: 1.4; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #047857; padding-bottom: 8px; margin-bottom: 10px; }
    h1 { font-size: 15px; margin: 0; color: #064e3b; }
    .subtitle { font-size: 10.5px; color: #475569; margin-top: 2px; }
    .meta { text-align: right; font-size: 9.5px; color: #475569; }
    .kpi { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; }
    .kpi-card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 7px 9px; background: #f8fafc; }
    .kpi-label { font-size: 9px; color: #64748b; text-transform: uppercase; letter-spacing: 0.03em; }
    .kpi-val { font-size: 13px; font-weight: 700; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th, td { border: 1px solid #cbd5e1; padding: 4px 6px; }
    th { background: #ecfdf5; color: #065f46; font-weight: 700; font-size: 9.2px; text-align: left; }
    td.r, th.r { text-align: right; font-variant-numeric: tabular-nums; }
    td.c, th.c { text-align: center; }
    .sub { font-size: 8.5px; color: #64748b; }
    .ok { color: #047857; font-weight: 700; }
    .bad { color: #b91c1c; font-weight: 700; }
    .badge { display: inline-block; padding: 1px 6px; border-radius: 99px; border: 1px solid; font-weight: 700; font-size: 8.5px; }
    .foot { display: grid; grid-template-columns: 1.5fr 1fr; gap: 12px; font-size: 9px; color: #334155; border-top: 1px solid #cbd5e1; padding-top: 8px; page-break-inside: avoid; }
    .foot h3 { margin: 0 0 4px 0; font-size: 10px; color: #0f172a; }
    ul { margin: 0; padding-left: 14px; columns: 2; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>LAPORAN ANALISIS KEBUTUHAN RUANG TERBUKA HIJAU (RTH) KOTA SURABAYA</h1>
      <div class="subtitle">Evaluasi 31 Kecamatan Berdasarkan UU No. 26/2007, Permen ATR/BPN 14/2022, Permen PU 05/2008 &amp; SNI 03-1733-2004</div>
    </div>
    <div class="meta">
      <div><strong>SIP-RTH Surabaya</strong> &bull; Dicetak: ${escapeHtml(printedDate)}</div>
      <div>${escapeHtml(ACADEMIC_INFO.course)} &bull; ${escapeHtml(ACADEMIC_INFO.program)} &bull; ${escapeHtml(ACADEMIC_INFO.university)}</div>
    </div>
  </header>

  <section class="kpi">
    <div class="kpi-card">
      <div class="kpi-label">RTH Eksisting Kota Surabaya</div>
      <div class="kpi-val">${summary.totalRthHa.toLocaleString('id-ID')} Ha (${summary.persenRthKota}%)</div>
      <div class="sub">Luas Daratan: ${summary.totalLuasHa.toLocaleString('id-ID')} Ha · ${summary.totalObjekRth.toLocaleString('id-ID')} poligon</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Target 20% &amp; Defisit Kota</div>
      <div class="kpi-val" style="color:#b91c1c">-${summary.defisitKotaHa.toLocaleString('id-ID')} Ha</div>
      <div class="sub">Target Min. 20% UU 26/2007: ${summary.target20PersenKotaHa.toLocaleString('id-ID')} Ha</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Kepatuhan 31 Kecamatan</div>
      <div class="kpi-val">${summary.jumlahTerpenuhi} Terpenuhi · ${summary.jumlahKritis} Kritis</div>
      <div class="sub">${summary.jumlahMendekati} Mendekati · ${summary.jumlahKurang} Kurang</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Rasio Per Kapita Kota</div>
      <div class="kpi-val">${summary.rthPerKapitaKotaM2.toLocaleString('id-ID')} m&sup2;/jiwa</div>
      <div class="sub">Penduduk: ${summary.totalPenduduk.toLocaleString('id-ID')} jiwa (Target: 20 m&sup2;/jiwa)</div>
    </div>
  </section>

  <table>
    <thead>
      <tr>
        <th class="c">Rank</th>
        <th>Kecamatan &amp; Wilayah</th>
        <th class="r">Penduduk</th>
        <th class="r">Luas (Ha)</th>
        <th class="r">RTH Eksisting (Ha / %)</th>
        <th class="r">Target 20% (Ha)</th>
        <th class="r">Selisih (Ha)</th>
        <th class="r">m&sup2;/Jiwa</th>
        <th class="c">Status</th>
        <th>Standar Unit Permen PU</th>
        <th class="r">Tutup 20% (@2,4 Ha)</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <footer class="foot">
    <div>
      <h3>Sitasi Data &amp; Dasar Peraturan</h3>
      <div>&bull; ${escapeHtml(ACADEMIC_INFO.bpsCitation)}</div>
      <div>&bull; ${escapeHtml(ACADEMIC_INFO.boundaryCitation)}</div>
      <div>&bull; ${escapeHtml(ACADEMIC_INFO.rthCitation)}</div>
      <div>&bull; <em>Catatan cakupan:</em> ${escapeHtml(ACADEMIC_INFO.rthLimitation)}</div>
    </div>
    <div>
      <h3>Tim Penyusun (${escapeHtml(ACADEMIC_INFO.faculty)} — ${escapeHtml(ACADEMIC_INFO.university)})</h3>
      <ul>${teamHtml}</ul>
    </div>
  </footer>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1180,height=780');
  if (!win) {
    // shortcut: fallback if browser blocks pop-ups
    window.print();
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
