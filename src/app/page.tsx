'use client';

import React, { useState, useCallback, useMemo } from 'react';
import MapWrapper from '@/components/MapWrapper';
import KecamatanTable from '@/components/KecamatanTable';
import {
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Search,
  Table2,
  Download,
  Scale,
  Users,
  Trees,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  SlidersHorizontal,
  RotateCcw,
  Building2,
} from 'lucide-react';
import {
  exportAnalysisToCsv,
  simulateRthAddition,
  STATUS_META,
  summarizeSurabaya,
  type ChoroplethMode,
  type KecamatanAnalysis,
  type RthStatus,
} from '@/lib/rthAnalysis';

interface SurabayaLandmark {
  name: string;
  kecamatan: string;
  category: 'taman' | 'mangrove' | 'olahraga';
  coords: [number, number];
  note: string;
}

const SURABAYA_LANDMARKS: SurabayaLandmark[] = [
  {
    name: 'Alun-Alun Surabaya (Balai Pemuda)',
    kecamatan: 'Genteng',
    category: 'taman',
    coords: [-7.2625, 112.7455],
    note: 'Plaza publik & galeri seni bawah tanah',
  },
  {
    name: 'Taman Bungkul',
    kecamatan: 'Wonokromo',
    category: 'taman',
    coords: [-7.2914, 112.7399],
    note: 'Taman kota ikonik & ruang publik aktif',
  },
  {
    name: 'Kebun Raya Mangrove Gunung Anyar',
    kecamatan: 'Gunung Anyar',
    category: 'mangrove',
    coords: [-7.3405, 112.8455],
    note: 'Kebun raya mangrove konservasi pesisir timur',
  },
  {
    name: 'Ekowisata Mangrove Wonorejo',
    kecamatan: 'Rungkut',
    category: 'mangrove',
    coords: [-7.3077, 112.8211],
    note: 'Sabuk hijau lindung pantai timur Surabaya',
  },
  {
    name: 'Taman Harmoni Keputih',
    kecamatan: 'Sukolilo',
    category: 'taman',
    coords: [-7.2952, 112.8030],
    note: 'Revitalisasi eks TPA menjadi taman kota',
  },
  {
    name: 'Hutan Kota Pakal Benowo',
    kecamatan: 'Benowo',
    category: 'mangrove',
    coords: [-7.2348, 112.6208],
    note: 'Hutan kota & ruang resapan Surabaya Barat',
  },
  {
    name: 'Taman Cahaya Pakal',
    kecamatan: 'Pakal',
    category: 'taman',
    coords: [-7.2412, 112.6152],
    note: 'Taman rekreasi keluarga Surabaya Barat',
  },
  {
    name: 'Taman Asemrowo',
    kecamatan: 'Asemrowo',
    category: 'taman',
    coords: [-7.2355, 112.6885],
    note: 'RTH penyangga kawasan pergudangan',
  },
  {
    name: 'Stadion Gelora Bung Tomo (GBT)',
    kecamatan: 'Benowo',
    category: 'olahraga',
    coords: [-7.2307, 112.6215],
    note: 'Kompleks olahraga & sabuk hijau barat',
  },
  {
    name: 'Stadion Gelora 10 Nopember',
    kecamatan: 'Tambaksari',
    category: 'olahraga',
    coords: [-7.2535, 112.7551],
    note: 'Kompleks olahraga cagar budaya',
  },
];

const TEAM_MEMBERS = [
  { name: 'Naufal Fathan Akbar', role: 'GIS & Spatial Analyst', tag: 'Mata Kuliah GIS' },
  { name: 'Taqiya Indartono', role: 'WebGIS & DSS Developer', tag: 'Kota Surabaya' },
  { name: 'Muhammad Khorifudin', role: 'Urban Planner & Regulasi', tag: 'UU 26/2007' },
];

export default function Home() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'analysis' | 'priority' | 'info'>('analysis');
  const [analyses, setAnalyses] = useState<KecamatanAnalysis[]>([]);
  const [selectedKecamatan, setSelectedKecamatan] = useState<string>('all');
  const [choroplethMode, setChoroplethMode] = useState<ChoroplethMode>('uu26_persen');
  const [flyToCoord, setFlyToCoord] = useState<[number, number] | null>(null);
  const [resetViewTrigger, setResetViewTrigger] = useState(0);
  const [isTableOpen, setIsTableOpen] = useState(false);

  // Interactive government planning simulator ("What-If" penambahan RTH)
  const [simUnitTaman, setSimUnitTaman] = useState<number>(0);

  const [prioritySearch, setPrioritySearch] = useState('');
  const [priorityStatusFilter, setPriorityStatusFilter] = useState<'all' | RthStatus>('all');

  const handleKecamatanDataLoaded = useCallback((loaded: KecamatanAnalysis[]) => {
    setAnalyses(loaded);
  }, []);

  const handleSelectKecamatan = useCallback((kecName: string) => {
    setSelectedKecamatan(kecName);
    setFlyToCoord(null);
    setSimUnitTaman(0);
    if (kecName !== 'all') {
      setActiveTab('analysis');
    }
  }, []);

  const handleResetAll = useCallback(() => {
    setSelectedKecamatan('all');
    setFlyToCoord(null);
    setSimUnitTaman(0);
    setResetViewTrigger((prev) => prev + 1);
  }, []);

  const handleFlyToLandmark = useCallback((landmark: SurabayaLandmark) => {
    setSelectedKecamatan(landmark.kecamatan);
    setFlyToCoord([...landmark.coords]);
    setSimUnitTaman(0);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, []);

  const citySummary = useMemo(() => summarizeSurabaya(analyses), [analyses]);

  const sortedByName = useMemo(
    () => [...analyses].sort((a, b) => a.kecamatan.localeCompare(b.kecamatan, 'id')),
    [analyses]
  );

  const sortedByPriority = useMemo(
    () => [...analyses].sort((a, b) => b.prioritasScore - a.prioritasScore),
    [analyses]
  );

  const priorityRankMap = useMemo(() => {
    const map = new Map<string, number>();
    sortedByPriority.forEach((a, idx) => map.set(a.kecamatan, idx + 1));
    return map;
  }, [sortedByPriority]);

  const filteredPriorityList = useMemo(() => {
    const q = prioritySearch.trim().toLowerCase();
    return sortedByPriority.filter((a) => {
      const matchStatus = priorityStatusFilter === 'all' || a.status === priorityStatusFilter;
      const matchQuery =
        !q || a.kecamatan.toLowerCase().includes(q) || a.wilayah.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [sortedByPriority, prioritySearch, priorityStatusFilter]);

  const selectedAnalysis = useMemo(
    () => analyses.find((a) => a.kecamatan === selectedKecamatan) || null,
    [analyses, selectedKecamatan]
  );

  const activeMetrics = useMemo(() => {
    if (selectedAnalysis) {
      return {
        title: `Kecamatan ${selectedAnalysis.kecamatan}`,
        subtitle: `${selectedAnalysis.wilayah} · ${selectedAnalysis.jumlah_kelurahan || 0} Kelurahan · ${selectedAnalysis.penduduk.toLocaleString('id-ID')} jiwa`,
        luasWilayahHa: selectedAnalysis.luas_wilayah_ha,
        penduduk: selectedAnalysis.penduduk,
        totalRthHa: selectedAnalysis.total_rth_ha,
        totalObjek: selectedAnalysis.jumlah_objek_rth,
        persenRth: selectedAnalysis.persenRth,
        target20PersenHa: selectedAnalysis.target20PersenHa,
        selisih20PersenHa: selectedAnalysis.selisih20PersenHa,
        defisit20PersenHa: selectedAnalysis.defisit20PersenHa,
        rthPerKapitaM2: selectedAnalysis.rthPerKapitaM2,
        target20M2Ha: selectedAnalysis.target20M2Ha,
        targetTamanKecamatanHa: selectedAnalysis.targetTamanKecamatanHa,
        defisitTamanKecamatanHa: selectedAnalysis.defisitTamanKecamatanHa,
        rekomendasiUnitTaman: selectedAnalysis.rekomendasiUnitTaman,
        rekomendasiTamanAktifUnit: selectedAnalysis.rekomendasiTamanAktifUnit,
        standarTamanKecamatanUnit: selectedAnalysis.standarTamanKecamatanUnit,
        standarTamanKelurahanUnit: selectedAnalysis.standarTamanKelurahanUnit,
        standarTamanRwUnit: selectedAnalysis.standarTamanRwUnit,
        status: selectedAnalysis.status,
        tamanHa: selectedAnalysis.rth_taman_ha,
        mangroveHa: selectedAnalysis.rth_mangrove_ha,
        olahragaHa: selectedAnalysis.rth_olahraga_ha,
        pemakamanHa: selectedAnalysis.rth_pemakaman_ha,
        tamanCount: selectedAnalysis.count_taman,
        mangroveCount: selectedAnalysis.count_mangrove,
        olahragaCount: selectedAnalysis.count_olahraga,
        pemakamanCount: selectedAnalysis.count_pemakaman,
      };
    }

    const totalTamanUnit = Math.max(0, Math.ceil(citySummary.defisitKotaHa / 2.4));
    const targetTamanKotaHa = Math.round(((citySummary.totalPenduduk * 0.2) / 10000) * 100) / 100;
    const defisitTamanKotaHa = Math.max(
      0,
      Math.round((targetTamanKotaHa - citySummary.rthTamanHa) * 100) / 100
    );
    const statusKota: RthStatus =
      citySummary.persenRthKota >= 20
        ? 'terpenuhi'
        : citySummary.persenRthKota >= 10
          ? 'mendekati'
          : citySummary.persenRthKota >= 5
            ? 'kurang'
            : 'kritis';

    const sumStdKec = analyses.reduce((s, a) => s + a.standarTamanKecamatanUnit, 0);
    const sumStdKel = analyses.reduce((s, a) => s + a.standarTamanKelurahanUnit, 0);
    const sumStdRw = analyses.reduce((s, a) => s + a.standarTamanRwUnit, 0);

    return {
      title: 'Kota Surabaya (31 Kecamatan)',
      subtitle: `${citySummary.totalKelurahan || 154} Kelurahan · ${citySummary.totalPenduduk.toLocaleString('id-ID')} jiwa`,
      luasWilayahHa: citySummary.totalLuasHa,
      penduduk: citySummary.totalPenduduk,
      totalRthHa: citySummary.totalRthHa,
      totalObjek: citySummary.totalObjekRth,
      persenRth: citySummary.persenRthKota,
      target20PersenHa: citySummary.target20PersenKotaHa,
      selisih20PersenHa:
        Math.round((citySummary.totalRthHa - citySummary.target20PersenKotaHa) * 100) / 100,
      defisit20PersenHa: citySummary.defisitKotaHa,
      rthPerKapitaM2: citySummary.rthPerKapitaKotaM2,
      target20M2Ha: Math.round(((citySummary.totalPenduduk * 20) / 10000) * 100) / 100,
      targetTamanKecamatanHa: targetTamanKotaHa,
      defisitTamanKecamatanHa: defisitTamanKotaHa,
      rekomendasiUnitTaman: totalTamanUnit,
      rekomendasiTamanAktifUnit: Math.ceil(defisitTamanKotaHa / 2.4),
      standarTamanKecamatanUnit: sumStdKec,
      standarTamanKelurahanUnit: sumStdKel,
      standarTamanRwUnit: sumStdRw,
      status: statusKota,
      tamanHa: citySummary.rthTamanHa,
      mangroveHa: citySummary.rthMangroveHa,
      olahragaHa: citySummary.rthOlahragaHa,
      pemakamanHa: citySummary.rthPemakamanHa,
      tamanCount: citySummary.countTaman,
      mangroveCount: citySummary.countMangrove,
      olahragaCount: citySummary.countOlahraga,
      pemakamanCount: citySummary.countPemakaman,
    };
  }, [selectedAnalysis, citySummary, analyses]);

  // Live simulation result (each unit = 2.4 Ha Taman Kecamatan standar Permen PU 05/2008)
  const simAddedHa = Math.round(simUnitTaman * 2.4 * 10) / 10;
  const simResult = useMemo(
    () =>
      simulateRthAddition(
        activeMetrics.luasWilayahHa,
        activeMetrics.penduduk,
        activeMetrics.totalRthHa,
        simAddedHa
      ),
    [activeMetrics.luasWilayahHa, activeMetrics.penduduk, activeMetrics.totalRthHa, simAddedHa]
  );

  const displayedPersen = simUnitTaman > 0 ? simResult.projectedPersen : activeMetrics.persenRth;
  const displayedKapita = simUnitTaman > 0 ? simResult.projectedKapitaM2 : activeMetrics.rthPerKapitaM2;
  const displayedStatus = simUnitTaman > 0 ? simResult.projectedStatus : activeMetrics.status;
  const statusMeta = STATUS_META[displayedStatus];

  const progressWidthPct = Math.min(100, Math.max(2, (displayedPersen / 30) * 100));
  const kapitaProgressPct = Math.min(100, Math.max(2, (displayedKapita / 30) * 100));

  const totalAreaDenom = Math.max(0.01, activeMetrics.totalRthHa);
  const pctAreaTaman = (activeMetrics.tamanHa / totalAreaDenom) * 100;
  const pctAreaMangrove = (activeMetrics.mangroveHa / totalAreaDenom) * 100;
  const pctAreaOlahraga = (activeMetrics.olahragaHa / totalAreaDenom) * 100;
  const pctAreaPemakaman = (activeMetrics.pemakamanHa / totalAreaDenom) * 100;

  return (
    <main className="h-screen w-screen overflow-hidden relative bg-slate-100 text-slate-900">
      {/* FLOATING CRISP LIGHT CIVIC DSS INSPECTOR */}
      <aside
        className={`fixed inset-x-3 bottom-3 max-h-[62vh] md:inset-auto md:top-4 md:left-4 md:bottom-4 md:w-[388px] md:max-h-none z-[1100] rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-[0_12px_36px_rgba(15,23,42,0.12)] flex flex-col overflow-hidden transition-all duration-300 ease-out ${isSidebarOpen
            ? 'translate-y-0 md:translate-x-0 opacity-100'
            : 'translate-y-[calc(100%+24px)] md:translate-y-0 md:-translate-x-[calc(100%+24px)] opacity-0 pointer-events-none'
          }`}
      >
        <div className="pt-2 pb-0.5 flex justify-center md:hidden">
          <span className="w-9 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <header className="px-4 pt-2.5 md:pt-3.5 pb-3 border-b border-slate-200/80 bg-gradient-to-b from-emerald-50/70 to-white flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-800">
              <Building2 className="w-3.5 h-3.5 text-emerald-700" />
              <span>Pemkot Surabaya &bull; DSS Tata Ruang</span>
            </div>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-1 -mr-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer"
              aria-label="Tutup Panel"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h1 className="text-[16.5px] font-bold tracking-[-0.02em] text-slate-900 leading-snug truncate">
                {activeMetrics.title}
              </h1>
              <p className="text-[11.5px] text-slate-600 truncate mt-0.5">
                {activeMetrics.subtitle}
              </p>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border flex-shrink-0 ${statusMeta.badgeClass}`}
            >
              {statusMeta.shortLabel}
            </span>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-3 gap-2">
            <div className="px-2.5 py-2 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
              <div className="text-[10px] font-medium text-slate-500">RTH Eksisting</div>
              <div className="text-[14px] font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {activeMetrics.totalRthHa.toLocaleString('id-ID')}{' '}
                <span className="text-[10px] font-normal text-slate-500">Ha</span>
              </div>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
              <div className="text-[10px] font-medium text-slate-500">Rasio Luas</div>
              <div className="text-[14px] font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {displayedPersen}%
              </div>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
              <div className="text-[10px] font-medium text-slate-500">Per Kapita</div>
              <div className="text-[14px] font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {displayedKapita.toLocaleString('id-ID')}{' '}
                <span className="text-[10px] font-normal text-slate-500">m&sup2;</span>
              </div>
            </div>
          </div>
        </header>

        {/* Kecamatan Selector & Tabs */}
        <div className="px-4 py-2.5 border-b border-slate-200/80 bg-white space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <select
                aria-label="Pilih Kecamatan Surabaya"
                value={selectedKecamatan}
                onChange={(e) => handleSelectKecamatan(e.target.value)}
                className="w-full bg-slate-100 hover:bg-slate-200/70 border border-slate-200 text-slate-900 text-[12px] rounded-xl px-3 py-1.5 pr-7 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 font-medium cursor-pointer appearance-none transition-colors"
              >
                <option value="all">Semua 31 Kecamatan (Surabaya)</option>
                {sortedByName.map((k) => (
                  <option key={k.kecamatan} value={k.kecamatan}>
                    Kec. {k.kecamatan} ({k.persenRth}%)
                  </option>
                ))}
              </select>
              <ChevronRight className="w-3.5 h-3.5 absolute right-2.5 top-2 rotate-90 text-slate-500 pointer-events-none" />
            </div>

            <button
              onClick={() => setIsTableOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11.5px] font-semibold transition-colors cursor-pointer flex-shrink-0 shadow-xs"
              title="Buka Matriks 31 Kecamatan & Ekspor CSV"
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Tabel 31 Kec</span>
            </button>
          </div>

          <div className="grid grid-cols-3 p-0.5 bg-slate-100 border border-slate-200/80 rounded-xl text-[11.5px]">
            <button
              onClick={() => setActiveTab('analysis')}
              className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${activeTab === 'analysis'
                  ? 'bg-white text-emerald-800 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Analisis &amp; Simulasi
            </button>
            <button
              onClick={() => setActiveTab('priority')}
              className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${activeTab === 'priority'
                  ? 'bg-white text-emerald-800 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Prioritas (31)
            </button>
            <button
              onClick={() => setActiveTab('info')}
              className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${activeTab === 'info'
                  ? 'bg-white text-emerald-800 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Regulasi &amp; Tim
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
          {/* TAB 1: ANALISIS, STANDAR UNIT & SIMULASI */}
          {activeTab === 'analysis' && (
            <div className="space-y-3.5">
              {/* Evaluasi 1: UU 26/2007 */}
              <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-900">
                    <Scale className="w-3.5 h-3.5 text-emerald-700" />
                    <span>UU 26/2007 &amp; Permen ATR 14/2022</span>
                  </div>
                  <span className="text-[10.5px] font-mono font-semibold text-emerald-800 bg-emerald-100/80 px-1.5 py-0.5 rounded">
                    Min. 20%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <div className="text-slate-500">Target Minimal (20%)</div>
                    <div className="font-mono font-bold text-slate-900 text-[12.5px]">
                      {activeMetrics.target20PersenHa.toLocaleString('id-ID')} Ha
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-slate-500">
                      {activeMetrics.selisih20PersenHa >= 0 ? 'Surplus Lahan' : 'Defisit Lahan'}
                    </div>
                    <div
                      className={`font-mono font-bold text-[12.5px] ${activeMetrics.selisih20PersenHa >= 0
                          ? 'text-emerald-700'
                          : 'text-red-600'
                        }`}
                    >
                      {activeMetrics.selisih20PersenHa >= 0
                        ? `+${activeMetrics.selisih20PersenHa.toLocaleString('id-ID')}`
                        : activeMetrics.selisih20PersenHa.toLocaleString('id-ID')}{' '}
                      Ha
                    </div>
                  </div>
                </div>

                <div className="relative w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${progressWidthPct}%`,
                      backgroundColor: statusMeta.fillColor,
                    }}
                  />
                  <div
                    className="absolute top-0 bottom-0 left-[66.6%] w-0.5 bg-slate-900"
                    title="Ambang Batas Minimal 20%"
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-600">
                  <span>0%</span>
                  <span className="font-semibold text-slate-800">
                    Batas 20% ({activeMetrics.target20PersenHa.toLocaleString('id-ID')} Ha)
                  </span>
                  <span>30%</span>
                </div>
              </section>

              {/* Evaluasi 2: Permen PU 05/2008 & Hirarki Unit Taman */}
              <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-900">
                    <Users className="w-3.5 h-3.5 text-sky-700" />
                    <span>Permen PU 05/2008 &amp; SNI 1733</span>
                  </div>
                  <span className="text-[10.5px] font-mono font-semibold text-sky-800 bg-sky-100/80 px-1.5 py-0.5 rounded">
                    20 m&sup2;/jiwa
                  </span>
                </div>

                <div className="relative w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${displayedKapita >= 20 ? 'bg-emerald-600' : 'bg-sky-600'
                      }`}
                    style={{ width: `${kapitaProgressPct}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 left-[66.6%] w-0.5 bg-slate-900"
                    title="Target 20 m²/jiwa"
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-600">
                  <span>Eksisting: {displayedKapita.toLocaleString('id-ID')} m&sup2;/jiwa</span>
                  <span>Target: 20 m&sup2;/jiwa</span>
                </div>

                {/* Kebutuhan Unit Taman per Hirarki */}
                <div className="pt-1.5 border-t border-slate-200/80">
                  <div className="text-[10.5px] font-semibold text-slate-700 mb-1.5">
                    Kebutuhan Minimal Unit Taman (Berdasarkan Penduduk)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    <div className="p-2 rounded-lg bg-white border border-slate-200/80">
                      <div className="text-[13px] font-bold font-mono text-emerald-800">
                        {activeMetrics.standarTamanKecamatanUnit}
                      </div>
                      <div className="text-[9.5px] font-semibold text-slate-700">Tmn Kecamatan</div>
                      <div className="text-[9px] text-slate-500">@2,4 Ha</div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200/80">
                      <div className="text-[13px] font-bold font-mono text-emerald-800">
                        {activeMetrics.standarTamanKelurahanUnit}
                      </div>
                      <div className="text-[9.5px] font-semibold text-slate-700">Tmn Kelurahan</div>
                      <div className="text-[9px] text-slate-500">@0,9 Ha</div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200/80">
                      <div className="text-[13px] font-bold font-mono text-emerald-800">
                        {activeMetrics.standarTamanRwUnit}
                      </div>
                      <div className="text-[9.5px] font-semibold text-slate-700">Tmn RW</div>
                      <div className="text-[9px] text-slate-500">@0,125 Ha</div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Simulasi Interaktif Perencanaan Pemerintah */}
              <section className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/90 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-emerald-950">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Simulasi Tambah Taman (@2,4 Ha)</span>
                  </div>
                  {simUnitTaman > 0 && (
                    <button
                      onClick={() => setSimUnitTaman(0)}
                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-800 hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={selectedAnalysis ? 60 : 250}
                    step={1}
                    value={simUnitTaman}
                    onChange={(e) => setSimUnitTaman(Number(e.target.value))}
                    className="flex-1 accent-emerald-700 cursor-pointer"
                    aria-label="Simulasi penambahan unit taman kecamatan"
                  />
                  <span className="font-mono text-xs font-bold text-emerald-900 bg-white border border-emerald-200 px-2 py-0.5 rounded-md min-w-[68px] text-center">
                    +{simUnitTaman} unit
                  </span>
                </div>

                {simUnitTaman > 0 ? (
                  <div className="p-2 rounded-lg bg-white border border-emerald-200/80 text-[11px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Penambahan Lahan:</span>
                      <span className="font-mono font-bold text-emerald-700">
                        +{simAddedHa.toLocaleString('id-ID')} Ha
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Proyeksi Rasio &amp; Kapita:</span>
                      <span className="font-mono font-bold text-slate-900">
                        {simResult.projectedPersen}% &bull; {simResult.projectedKapitaM2} m&sup2;/jiwa
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Sisa Defisit 20%:</span>
                      <span className="font-mono font-bold text-slate-900">
                        {simResult.projectedDefisitHa > 0
                          ? `${simResult.projectedDefisitHa.toLocaleString('id-ID')} Ha`
                          : 'Terpenuhi (0 Ha)'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[10.5px] text-emerald-900/80">
                    Geser untuk mensimulasikan dampak pembangunan Taman Kecamatan baru terhadap target UU 26/2007.
                  </p>
                )}
              </section>

              {/* Rekomendasi Kebijakan Pemerintah */}
              <section
                className={`p-3 rounded-xl border text-[11.5px] leading-relaxed space-y-1.5 ${activeMetrics.defisit20PersenHa > 0
                    ? 'bg-amber-50/90 border-amber-200 text-slate-800'
                    : 'bg-emerald-50/90 border-emerald-200 text-slate-800'
                  }`}
              >
                <div className="flex items-center gap-1.5 font-semibold text-[12px] text-slate-900">
                  {activeMetrics.defisit20PersenHa > 0 ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span>Rekomendasi Perencanaan Pemerintah</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Target Minimal 20% Terpenuhi</span>
                    </>
                  )}
                </div>

                {activeMetrics.defisit20PersenHa > 0 ? (
                  <p className="text-slate-700">
                    {selectedAnalysis
                      ? `Kecamatan ${selectedAnalysis.kecamatan} (${selectedAnalysis.penduduk.toLocaleString('id-ID')} jiwa) baru mencapai ${selectedAnalysis.persenRth}% RTH (${selectedAnalysis.total_rth_ha.toLocaleString('id-ID')} Ha). Untuk mencapai mandat 20% UU 26/2007 diperlukan tambahan ${selectedAnalysis.defisit20PersenHa.toLocaleString('id-ID')} Ha (ekivalen ±${selectedAnalysis.rekomendasiUnitTaman} unit Taman Kecamatan @2,4 Ha).`
                      : `Agregat Kota Surabaya baru mencapai ${citySummary.persenRthKota}% RTH (${citySummary.totalRthHa.toLocaleString('id-ID')} Ha dari ${citySummary.totalLuasHa.toLocaleString('id-ID')} Ha). Terdapat ${citySummary.jumlahKritis} kecamatan berstatus Kritis (<5%) yang menjadi prioritas pengadaan lahan Pemkot.`}
                  </p>
                ) : (
                  <p className="text-slate-700">
                    Wilayah ini melampaui ambang minimal 20% RTH Publik sesuai UU 26/2007. Prioritas kebijakan diarahkan pada konservasi lahan hijau eksisting dan pemerataan taman aktif warga.
                  </p>
                )}
              </section>

              {/* Komposisi 4 Kategori RTH */}
              <section className="space-y-2">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <Trees className="w-3.5 h-3.5 text-emerald-700" />
                    Komposisi RTH Terpetakan
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {activeMetrics.totalObjek.toLocaleString('id-ID')} poligon
                  </span>
                </div>

                {/* Stacked Proportion Bar by Area */}
                <div className="w-full h-2 rounded-full overflow-hidden flex bg-slate-200">
                  <div style={{ width: `${pctAreaTaman}%`, backgroundColor: '#16a34a' }} />
                  <div style={{ width: `${pctAreaMangrove}%`, backgroundColor: '#115e59' }} />
                  <div style={{ width: `${pctAreaOlahraga}%`, backgroundColor: '#d97706' }} />
                  <div style={{ width: `${pctAreaPemakaman}%`, backgroundColor: '#0284c7' }} />
                </div>

                <div className="divide-y divide-slate-100 text-[12px]">
                  {[
                    {
                      label: 'Taman Kota & Alun-Alun',
                      color: '#16a34a',
                      ha: activeMetrics.tamanHa,
                      count: activeMetrics.tamanCount,
                    },
                    {
                      label: 'Hutan Kota & Mangrove',
                      color: '#115e59',
                      ha: activeMetrics.mangroveHa,
                      count: activeMetrics.mangroveCount,
                    },
                    {
                      label: 'Lapangan Olahraga',
                      color: '#d97706',
                      ha: activeMetrics.olahragaHa,
                      count: activeMetrics.olahragaCount,
                    },
                    {
                      label: 'RTH Pemakaman',
                      color: '#0284c7',
                      ha: activeMetrics.pemakamanHa,
                      count: activeMetrics.pemakamanCount,
                    },
                  ].map((cat) => (
                    <div key={cat.label} className="flex items-center justify-between py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <div className="truncate">
                          <div className="font-medium text-slate-800 truncate">{cat.label}</div>
                          <div className="text-[10.5px] font-mono text-slate-500">
                            {cat.count.toLocaleString('id-ID')} poligon
                          </div>
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-slate-900 text-[12px] tabular-nums pl-2">
                        {cat.ha.toLocaleString('id-ID')} Ha
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: PRIORITAS 31 KECAMATAN */}
          {activeTab === 'priority' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[12.5px] font-bold text-slate-900">
                    Urutan Prioritas Intervensi
                  </h2>
                  <p className="text-[10.5px] text-slate-500">
                    #1 = defisit RTH &amp; beban penduduk tertinggi
                  </p>
                </div>
                <button
                  onClick={() => exportAnalysisToCsv(analyses)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-700 hover:text-white text-slate-700 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  CSV
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={prioritySearch}
                  onChange={(e) => setPrioritySearch(e.target.value)}
                  placeholder="Cari kecamatan atau wilayah..."
                  className="w-full pl-8 pr-7 py-1.5 text-[12px] rounded-xl bg-slate-100 border border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25"
                />
                {prioritySearch && (
                  <button
                    onClick={() => setPrioritySearch('')}
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex gap-1 overflow-x-auto pb-1 text-[10.5px]">
                {(
                  [
                    { id: 'all', label: `Semua (${analyses.length})` },
                    { id: 'kritis', label: `Kritis (${citySummary.jumlahKritis})` },
                    { id: 'kurang', label: `Kurang (${citySummary.jumlahKurang})` },
                    { id: 'mendekati', label: `Mendekati (${citySummary.jumlahMendekati})` },
                    { id: 'terpenuhi', label: `Terpenuhi (${citySummary.jumlahTerpenuhi})` },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    onClick={() => setPriorityStatusFilter(pill.id)}
                    className={`px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors ${priorityStatusFilter === pill.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-slate-100">
                {filteredPriorityList.map((item) => {
                  const rank = priorityRankMap.get(item.kecamatan) ?? '-';
                  const meta = STATUS_META[item.status];
                  const isSelected = selectedKecamatan === item.kecamatan;
                  const barPct = Math.min(100, Math.max(3, (item.persenRth / 20) * 100));

                  return (
                    <button
                      key={item.kecamatan}
                      onClick={() => {
                        handleSelectKecamatan(item.kecamatan);
                        if (typeof window !== 'undefined' && window.innerWidth < 768) {
                          setIsSidebarOpen(false);
                        }
                      }}
                      className={`w-full py-2.5 px-2 -mx-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${isSelected ? 'bg-emerald-50' : 'hover:bg-slate-50'
                        }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10.5px] font-bold text-slate-400 w-5">
                            #{rank}
                          </span>
                          <span className="font-semibold text-[12px] text-slate-900 truncate">
                            {item.kecamatan}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-semibold border ${meta.badgeClass}`}
                          >
                            {item.persenRth}%
                          </span>
                        </div>
                        <div className="mt-1 pl-6 flex items-center gap-2">
                          <div className="w-16 h-1.5 rounded-full bg-slate-200 overflow-hidden flex-shrink-0">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${barPct}%`, backgroundColor: meta.fillColor }}
                            />
                          </div>
                          <span className="text-[10.5px] text-slate-600 truncate">
                            {item.defisit20PersenHa > 0
                              ? `Defisit ${item.defisit20PersenHa.toLocaleString('id-ID')} Ha · ${item.rthPerKapitaM2} m²/jiwa`
                              : `Surplus +${item.selisih20PersenHa.toLocaleString('id-ID')} Ha · ${item.rthPerKapitaM2} m²/jiwa`}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: REGULASI, LANDMARK & TIM */}
          {activeTab === 'info' && (
            <div className="space-y-4 text-[11.5px]">
              <section className="space-y-2">
                <h2 className="text-[12.5px] font-bold text-slate-900">
                  Dasar Peraturan &amp; Rumus
                </h2>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2 text-slate-700 leading-relaxed">
                  <p>
                    <strong>1. UU No. 26/2007 &amp; Permen ATR/BPN 14/2022:</strong> Proporsi RTH
                    Publik minimal <strong>20%</strong> dari luas wilayah daratan tiap kecamatan.
                  </p>
                  <p>
                    <strong>2. Permen PU 05/PRT/M/2008 &amp; SNI 03-1733-2004:</strong> Standar RTH
                    per kapita <strong>20 m&sup2;/jiwa</strong>, Taman Kecamatan{' '}
                    <strong>2,4 Ha / 120.000 jiwa</strong>, Taman Kelurahan{' '}
                    <strong>0,9 Ha / 30.000 jiwa</strong>, dan Taman RW{' '}
                    <strong>0,125 Ha / 2.500 jiwa</strong>.
                  </p>
                  <p>
                    <strong>3. Sumber Data Spasial:</strong> Batas administrasi resmi{' '}
                    <strong>HDX-BPS Kota Surabaya (31 Kecamatan / 154 Kelurahan)</strong>, data
                    kependudukan BPS Kota Surabaya, serta <strong>1.374 poligon RTH</strong> dari
                    OpenStreetMap &amp; inventarisasi Pemkot Surabaya.
                  </p>
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="text-[12.5px] font-bold text-slate-900">
                  Pintasan RTH Ikonik Surabaya
                </h2>
                <div className="divide-y divide-slate-100">
                  {SURABAYA_LANDMARKS.map((lm) => (
                    <button
                      key={lm.name}
                      onClick={() => handleFlyToLandmark(lm)}
                      className="w-full py-2 px-2 -mx-2 rounded-lg text-left hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 text-[12px] truncate">
                          {lm.name}
                        </div>
                        <div className="text-[10.5px] text-slate-500 truncate">
                          Kec. {lm.kecamatan} &bull; {lm.note}
                        </div>
                      </div>
                      <MapPin className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="text-[12.5px] font-bold text-slate-900">Tim Penyusun</h2>
                <div className="divide-y divide-slate-100">
                  {TEAM_MEMBERS.map((m, i) => (
                    <div key={i} className="py-2 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-slate-800">{m.role}</div>
                        <div className="text-[10.5px] text-slate-500">{m.name}</div>
                      </div>
                      <span className="font-mono text-[10.5px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        {m.tag}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Footer (extra left padding on desktop so Next.js dev badge never overlaps) */}
        <div className="pl-12 pr-4 md:px-4 py-2 border-t border-slate-200/80 bg-slate-50/90 flex items-center justify-between text-[10px] text-slate-500 font-mono">
          <span>SIP-RTH Surabaya</span>
          <span>HDX-BPS 3578 &bull; WGS 84</span>
        </div>
      </aside>

      {/* Sidebar Toggle Button when closed */}
      {!isSidebarOpen && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="fixed top-4 left-4 z-[1000] p-2.5 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-[0_4px_16px_rgba(15,23,42,0.10)] text-slate-800 hover:bg-white transition-colors cursor-pointer"
          aria-label="Buka Sidebar"
        >
          <Menu className="w-4 h-4" />
        </button>
      )}

      {/* Map View */}
      <section className="absolute inset-0 h-full w-full z-0 overflow-hidden bg-[#e8edf2]">
        <MapWrapper
          flyToCoord={flyToCoord}
          selectedKecamatan={selectedKecamatan}
          onSelectKecamatan={handleSelectKecamatan}
          choroplethMode={choroplethMode}
          onChoroplethModeChange={setChoroplethMode}
          onKecamatanDataLoaded={handleKecamatanDataLoaded}
          isSidebarOpen={isSidebarOpen}
          resetViewTrigger={resetViewTrigger}
          onResetAll={handleResetAll}
        />
      </section>

      {/* 31 Kecamatan Priority Matrix Modal */}
      <KecamatanTable
        isOpen={isTableOpen}
        onClose={() => setIsTableOpen(false)}
        analyses={analyses}
        selectedKecamatan={selectedKecamatan}
        onSelectKecamatan={handleSelectKecamatan}
      />
    </main>
  );
}
