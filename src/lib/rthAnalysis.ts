export type RthStatus = 'terpenuhi' | 'mendekati' | 'kurang' | 'kritis';
export type ChoroplethMode = 'uu26_persen' | 'permen_kapita' | 'none';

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
