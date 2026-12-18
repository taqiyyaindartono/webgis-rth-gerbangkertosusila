'use client';

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import MapWrapper from '@/components/MapWrapper';
import KecamatanTable from '@/components/KecamatanTable';
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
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
  HelpCircle,
  Lightbulb,
  BookOpen,
} from 'lucide-react';
import {
  ACADEMIC_INFO,
  classifyStatusByPercent,
  exportAnalysisToCsv,
  getLaymanAnalogy,
  simulateRthAddition,
  STATUS_META,
  summarizeSurabaya,
  TEAM_MEMBERS,
  type ChoroplethMode,
  type KecamatanAnalysis,
  type RthStatus,
  type SearchPlaceItem,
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

export default function Home() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  // Mobile 2-mode bottom sheet: starts compact (false) so >80% map stays visible
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'analysis' | 'priority' | 'info'>('analysis');
  const [analyses, setAnalyses] = useState<KecamatanAnalysis[]>([]);
  const [rthSearchItems, setRthSearchItems] = useState<SearchPlaceItem[]>([]);
  const [selectedKecamatan, setSelectedKecamatan] = useState<string>('all');
  const [choroplethMode, setChoroplethMode] = useState<ChoroplethMode>('uu26_persen');
  const [flyToCoord, setFlyToCoord] = useState<[number, number] | null>(null);
  const [resetViewTrigger, setResetViewTrigger] = useState(0);
  const [isTableOpen, setIsTableOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Floating quick search bar state
  const [quickQuery, setQuickQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsGuideOpen(false);
        setIsSearchFocused(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, []);

  // Interactive government planning simulator ("What-If" penambahan RTH)
  const [simUnitTaman, setSimUnitTaman] = useState<number>(0);

  const [prioritySearch, setPrioritySearch] = useState('');
  const [priorityStatusFilter, setPriorityStatusFilter] = useState<'all' | RthStatus>('all');

  const handleKecamatanDataLoaded = useCallback((loaded: KecamatanAnalysis[]) => {
    setAnalyses(loaded);
  }, []);

  const handleSearchIndexLoaded = useCallback((items: SearchPlaceItem[]) => {
    setRthSearchItems(items);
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
    setActiveTab('analysis');
    setIsMobileExpanded(false);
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

  // Combined search index: 31 Kecamatan + curated landmarks + named GeoJSON RTHs
  const quickSearchResults = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return [];

    const kecHits: SearchPlaceItem[] = analyses
      .filter(
        (a) =>
          a.kecamatan.toLowerCase().includes(q) || a.wilayah.toLowerCase().includes(q)
      )
      .slice(0, 5)
      .map((a) => ({
        id: `kec-${a.kecamatan}`,
        label: `Kecamatan ${a.kecamatan}`,
        sublabel: `${a.wilayah} · RTH ${a.persenRth}% (${STATUS_META[a.status].shortLabel})`,
        type: 'kecamatan',
        kecamatan: a.kecamatan,
      }));

    const seenRth = new Set<string>();
    const landmarkHits: SearchPlaceItem[] = SURABAYA_LANDMARKS.filter(
      (lm) =>
        lm.name.toLowerCase().includes(q) || lm.kecamatan.toLowerCase().includes(q)
    )
      .slice(0, 4)
      .map((lm) => {
        seenRth.add(lm.name.toLowerCase());
        return {
          id: `lm-${lm.name}`,
          label: lm.name,
          sublabel: `Kec. ${lm.kecamatan} · ${lm.note}`,
          type: 'rth',
          kecamatan: lm.kecamatan,
          coords: lm.coords,
        };
      });

    const rthHits = rthSearchItems
      .filter(
        (item) =>
          !seenRth.has(item.label.toLowerCase()) &&
          (item.label.toLowerCase().includes(q) || item.kecamatan.toLowerCase().includes(q))
      )
      .slice(0, 6);

    return [...kecHits, ...landmarkHits, ...rthHits].slice(0, 8);
  }, [quickQuery, analyses, rthSearchItems]);

  const handleSelectQuickResult = useCallback(
    (item: SearchPlaceItem) => {
      setQuickQuery('');
      setIsSearchFocused(false);
      setIsMobileExpanded(false);
      if (item.type === 'kecamatan') {
        handleSelectKecamatan(item.kecamatan);
      } else {
        setSelectedKecamatan(item.kecamatan);
        setSimUnitTaman(0);
        setActiveTab('analysis');
        if (item.coords) setFlyToCoord([...item.coords]);
      }
    },
    [handleSelectKecamatan]
  );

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
        shortTitle: `Kec. ${selectedAnalysis.kecamatan}`,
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
    const statusKota = classifyStatusByPercent(citySummary.persenRthKota);

    const sumStdKec = analyses.reduce((s, a) => s + a.standarTamanKecamatanUnit, 0);
    const sumStdKel = analyses.reduce((s, a) => s + a.standarTamanKelurahanUnit, 0);
    const sumStdRw = analyses.reduce((s, a) => s + a.standarTamanRwUnit, 0);

    return {
      title: 'Kota Surabaya (31 Kecamatan)',
      shortTitle: 'Kota Surabaya',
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

  const displayedRthHa =
    simUnitTaman > 0 ? simResult.projectedRthHa : activeMetrics.totalRthHa;
  const displayedPersen = simUnitTaman > 0 ? simResult.projectedPersen : activeMetrics.persenRth;
  const displayedKapita =
    simUnitTaman > 0 ? simResult.projectedKapitaM2 : activeMetrics.rthPerKapitaM2;
  const displayedDefisitHa =
    simUnitTaman > 0 ? simResult.projectedDefisitHa : activeMetrics.defisit20PersenHa;
  const displayedSelisihHa =
    simUnitTaman > 0
      ? Math.round((simResult.projectedRthHa - activeMetrics.target20PersenHa) * 100) / 100
      : activeMetrics.selisih20PersenHa;
  const displayedStatus = simUnitTaman > 0 ? simResult.projectedStatus : activeMetrics.status;
  const statusMeta = STATUS_META[displayedStatus];

  const laymanAnalogy = useMemo(
    () => getLaymanAnalogy(displayedDefisitHa, displayedKapita),
    [displayedDefisitHa, displayedKapita]
  );

  const progressWidthPct = Math.min(100, Math.max(2, (displayedPersen / 30) * 100));
  const kapitaProgressPct = Math.min(100, Math.max(2, (displayedKapita / 30) * 100));

  const totalAreaDenom = Math.max(0.01, activeMetrics.totalRthHa);
  const pctAreaTaman = (activeMetrics.tamanHa / totalAreaDenom) * 100;
  const pctAreaMangrove = (activeMetrics.mangroveHa / totalAreaDenom) * 100;
  const pctAreaOlahraga = (activeMetrics.olahragaHa / totalAreaDenom) * 100;
  const pctAreaPemakaman = (activeMetrics.pemakamanHa / totalAreaDenom) * 100;

  return (
    <main className="h-screen w-screen overflow-hidden relative bg-slate-100 text-slate-900">
      {/* FLOATING QUICK SEARCH BAR + ? CARA BACA PETA */}
      <div
        className={`fixed top-3 md:top-4 z-[1050] pointer-events-none flex items-start justify-start md:justify-center transition-all duration-300 left-3 right-[124px] sm:right-[168px] ${
          isSidebarOpen
            ? 'md:left-[456px] md:right-[168px] lg:right-[328px]'
            : 'md:left-[64px] md:right-[168px] lg:right-[328px]'
        }`}
      >
        <div className="w-full max-w-md flex items-center gap-1.5 pointer-events-auto">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={quickQuery}
              onFocus={() => {
                if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
                setIsSearchFocused(true);
              }}
              onBlur={() => {
                blurTimerRef.current = setTimeout(() => setIsSearchFocused(false), 180);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && quickSearchResults.length > 0) {
                  e.preventDefault();
                  handleSelectQuickResult(quickSearchResults[0]);
                } else if (e.key === 'Escape') {
                  setIsSearchFocused(false);
                }
              }}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Cari kecamatan atau taman (mis. Kenjeran, Taman Bungkul)..."
              aria-label="Cari kecamatan atau taman di Surabaya"
              className="w-full pl-8 pr-8 py-2 text-xs rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-[0_4px_16px_rgba(15,23,42,0.08)] text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
            {quickQuery && (
              <button
                type="button"
                onClick={() => setQuickQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {isSearchFocused && quickQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-72 overflow-y-auto z-[1200]">
                {quickSearchResults.length === 0 ? (
                  <div className="px-3.5 py-3 text-xs text-slate-500">
                    Tidak ditemukan lokasi dengan kata &ldquo;{quickQuery}&rdquo;.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {quickSearchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleSelectQuickResult(item)}
                        className="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {item.label}
                          </div>
                          <div className="text-[10.5px] text-slate-500 truncate">
                            {item.sublabel}
                          </div>
                        </div>
                        <span
                          className={`text-[9.5px] font-semibold px-1.5 py-0.5 rounded flex-shrink-0 ${
                            item.type === 'kecamatan'
                              ? 'bg-sky-50 text-sky-700 border border-sky-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {item.type === 'kecamatan' ? 'Kecamatan' : 'RTH'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsGuideOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-[0_4px_16px_rgba(15,23,42,0.08)] text-xs font-semibold text-slate-700 hover:text-emerald-800 hover:bg-white transition-colors cursor-pointer flex-shrink-0"
            title="Panduan Cara Baca Peta (3 Langkah)"
            aria-label="Cara baca peta"
          >
            <HelpCircle className="w-4 h-4 text-emerald-700" />
            <span className="hidden lg:inline">Cara Baca</span>
          </button>
        </div>
      </div>

      {/* FLOATING CRISP LIGHT CIVIC DSS INSPECTOR (Desktop: Left Sheet, Mobile: 2-Mode Bottom Sheet) */}
      <aside
        className={`fixed inset-x-3 bottom-3 md:inset-auto md:top-4 md:left-4 md:bottom-4 md:w-[388px] z-[1100] rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-[0_12px_36px_rgba(15,23,42,0.12)] flex flex-col overflow-hidden transition-all duration-300 ease-out ${
          isMobileExpanded ? 'h-[78vh] md:h-auto' : 'h-auto md:h-auto'
        } ${
          isSidebarOpen
            ? 'md:translate-x-0 md:opacity-100'
            : 'md:-translate-x-[calc(100%+24px)] md:opacity-0 md:pointer-events-none'
        }`}
      >
        {/* MOBILE COMPACT BAR (Visible on < md; keeps >80% map free when collapsed) */}
        <div className="md:hidden px-3.5 pt-2 pb-2.5 bg-white">
          <button
            type="button"
            onClick={() => setIsMobileExpanded((prev) => !prev)}
            className="w-full flex flex-col items-center cursor-pointer"
            aria-label={isMobileExpanded ? 'Ciutkan panel bawah' : 'Perluas panel analisis'}
          >
            <span className="w-9 h-1 rounded-full bg-slate-300 mb-2" />
          </button>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setIsMobileExpanded((prev) => !prev)}
              className="min-w-0 flex-1 text-left flex items-center gap-2 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13.5px] font-bold text-slate-900 truncate">
                    {activeMetrics.shortTitle}
                  </span>
                  <span className="font-mono text-xs font-bold text-emerald-800">
                    {displayedPersen}%
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-500 truncate">
                  {displayedRthHa.toLocaleString('id-ID')} Ha &bull;{' '}
                  {displayedKapita.toLocaleString('id-ID')} m&sup2;/jiwa
                  {simUnitTaman > 0 ? ' (Simulasi)' : ''}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusMeta.badgeClass}`}
              >
                {statusMeta.shortLabel}
              </span>
              <button
                type="button"
                onClick={() => setIsTableOpen(true)}
                className="p-1.5 rounded-lg bg-emerald-700 text-white cursor-pointer"
                title="Buka Tabel 31 Kecamatan"
                aria-label="Tabel 31 Kecamatan"
              >
                <Table2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMobileExpanded((prev) => !prev)}
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer"
              >
                {isMobileExpanded ? (
                  <>
                    <span>Tutup</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Detail</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* FULL INSPECTOR BODY (Always visible on desktop, toggled by isMobileExpanded on mobile) */}
        <div
          className={`${
            isMobileExpanded ? 'flex' : 'hidden md:flex'
          } flex-1 flex-col min-h-0 overflow-hidden`}
        >
          {/* Desktop Header */}
          <header className="hidden md:flex px-4 pt-3.5 pb-3 border-b border-slate-200/80 bg-gradient-to-b from-emerald-50/70 to-white flex-col gap-2.5">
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
                <div className="text-[10px] font-medium text-slate-500">
                  {simUnitTaman > 0 ? 'RTH Simulasi' : 'RTH Eksisting'}
                </div>
                <div className="text-[14px] font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {displayedRthHa.toLocaleString('id-ID')}{' '}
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
          <div className="px-4 py-2.5 border-y md:border-t-0 border-slate-200/80 bg-white space-y-2.5">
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
                title="Buka Matriks 31 Kecamatan, Cetak PDF & Ekspor CSV"
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Tabel 31 Kec</span>
              </button>
            </div>

            <div className="grid grid-cols-3 p-0.5 bg-slate-100 border border-slate-200/80 rounded-xl text-[11.5px]">
              <button
                onClick={() => setActiveTab('analysis')}
                className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'analysis'
                    ? 'bg-white text-emerald-800 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Analisis &amp; Simulasi
              </button>
              <button
                onClick={() => setActiveTab('priority')}
                className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'priority'
                    ? 'bg-white text-emerald-800 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Prioritas (31)
              </button>
              <button
                onClick={() => setActiveTab('info')}
                className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'info'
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
            {/* TAB 1: ANALISIS, BAHASA AWAM, STANDAR UNIT & SIMULASI */}
            {activeTab === 'analysis' && (
              <div className="space-y-3.5">
                {/* Ringkasan Bahasa Awam (Analogi Visual) */}
                <section className="p-3 rounded-xl bg-sky-50/80 border border-sky-200/90 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-sky-950">
                    <Lightbulb className="w-3.5 h-3.5 text-sky-700" />
                    <span>Ringkasan Bahasa Awam</span>
                  </div>
                  <div className="text-[11.5px] text-slate-700 space-y-1 leading-snug">
                    <div>
                      {laymanAnalogy.footballFieldsDeficit > 0 ? (
                        <>
                          Kekurangan RTH setara{' '}
                          <strong className="text-red-700 font-mono">
                            ±{laymanAnalogy.footballFieldsDeficit.toLocaleString('id-ID')} lapangan sepak bola
                          </strong>{' '}
                          <span className="text-[10.5px] text-slate-500">(1 lapangan ≈ 0,7 Ha)</span>.
                        </>
                      ) : (
                        <strong className="text-emerald-800">
                          Luas ruang hijau sudah melampaui target minimal 20% wilayah.
                        </strong>
                      )}
                    </div>
                    <div>
                      Jatah per warga: <strong className="text-slate-900">{laymanAnalogy.kapitaHeadline}</strong>.{' '}
                      <span className="text-[10.5px] text-slate-600">{laymanAnalogy.kapitaDetail}</span>
                    </div>
                  </div>
                </section>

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
                        {displayedSelisihHa >= 0 ? 'Surplus Lahan' : 'Defisit Lahan'}
                        {simUnitTaman > 0 ? ' (Simulasi)' : ''}
                      </div>
                      <div
                        className={`font-mono font-bold text-[12.5px] ${
                          displayedSelisihHa >= 0
                            ? 'text-emerald-700'
                            : 'text-red-600'
                        }`}
                      >
                        {displayedSelisihHa >= 0
                          ? `+${displayedSelisihHa.toLocaleString('id-ID')}`
                          : displayedSelisihHa.toLocaleString('id-ID')}{' '}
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
                      className={`h-full rounded-full transition-all duration-300 ${
                        displayedKapita >= 20 ? 'bg-emerald-600' : 'bg-sky-600'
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
                  className={`p-3 rounded-xl border text-[11.5px] leading-relaxed space-y-1.5 ${
                    activeMetrics.defisit20PersenHa > 0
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
                      className={`px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        priorityStatusFilter === pill.id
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
                          setIsMobileExpanded(false);
                        }}
                        className={`w-full py-2.5 px-2 -mx-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected ? 'bg-emerald-50' : 'hover:bg-slate-50'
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

            {/* TAB 3: REGULASI, SITASI AKADEMIK, LANDMARK & TIM UPNVJT */}
            {activeTab === 'info' && (
              <div className="space-y-4 text-[11.5px]">
                <section className="space-y-2">
                  <h2 className="text-[12.5px] font-bold text-slate-900 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Dasar Peraturan &amp; Sitasi Akademik</span>
                  </h2>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2 text-slate-700 leading-relaxed">
                    <p>
                      <strong>1. UU No. 26/2007 (Pasal 29) &amp; Permen ATR/BPN 14/2022:</strong>{' '}
                      Proporsi RTH Publik minimal <strong>20%</strong> dari luas wilayah daratan tiap kecamatan.
                    </p>
                    <p>
                      <strong>2. Permen PU 05/PRT/M/2008 &amp; SNI 03-1733-2004:</strong> Standar RTH
                      per kapita <strong>20 m&sup2;/jiwa</strong>, Taman Kecamatan{' '}
                      <strong>2,4 Ha / 120.000 jiwa</strong>, Taman Kelurahan{' '}
                      <strong>0,9 Ha / 30.000 jiwa</strong> (radius 500 m), dan Taman RW{' '}
                      <strong>0,125 Ha / 2.500 jiwa</strong> (radius 300 m).
                    </p>
                    <div className="pt-1.5 border-t border-slate-200/80 space-y-1 text-[10.5px]">
                      <div className="font-semibold text-slate-800">Rujukan &amp; Cakupan Data:</div>
                      <p>&bull; {ACADEMIC_INFO.bpsCitation}</p>
                      <p>&bull; {ACADEMIC_INFO.boundaryCitation}</p>
                      <p>&bull; {ACADEMIC_INFO.rthCitation}</p>
                      <p className="italic text-slate-600">{ACADEMIC_INFO.rthLimitation}</p>
                    </div>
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
                  <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                    <div className="text-[12px] font-bold text-emerald-950">
                      Tim Penyusun — {ACADEMIC_INFO.course}
                    </div>
                    <div className="text-[10.5px] text-emerald-800 mt-0.5">
                      {ACADEMIC_INFO.program} &bull; {ACADEMIC_INFO.faculty} &bull;{' '}
                      {ACADEMIC_INFO.university}
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {TEAM_MEMBERS.map((m, i) => (
                      <div key={m.nim} className="py-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[10.5px] font-semibold text-slate-400 w-4">
                            {i + 1}.
                          </span>
                          <span className="font-medium text-slate-800 truncate">{m.name}</span>
                        </div>
                        <span className="font-mono text-[10.5px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded flex-shrink-0">
                          {m.nim}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2 border-t border-slate-200/80 bg-slate-50/90 flex items-center justify-between text-[10px] text-slate-500 font-mono">
            <span>SIP-RTH Surabaya &bull; UPNVJT</span>
            <span>HDX-BPS 3578 &bull; WGS 84</span>
          </div>
        </div>
      </aside>

      {/* Desktop Sidebar Toggle Button when closed */}
      {!isSidebarOpen && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="hidden md:flex fixed top-4 left-4 z-[1000] p-2.5 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-[0_4px_16px_rgba(15,23,42,0.10)] text-slate-800 hover:bg-white transition-colors cursor-pointer"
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
          onSearchIndexLoaded={handleSearchIndexLoaded}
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

      {/* Quick 3-Step Layman Guide Modal (? Cara Baca Peta) */}
      {isGuideOpen && (
        <div
          className="fixed inset-0 z-[2100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          onClick={() => setIsGuideOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 bg-emerald-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-emerald-700" />
                <h2 className="text-sm font-bold text-slate-900">
                  Cara Baca Peta RTH Surabaya (3 Langkah)
                </h2>
              </div>
              <button
                onClick={() => setIsGuideOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
                aria-label="Tutup panduan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center flex-shrink-0">
                  1
                </span>
                <div>
                  <div className="font-bold text-slate-900">Pahami Warna Wilayah (Merah–Hijau)</div>
                  <p className="mt-0.5">
                    <span className="text-emerald-700 font-semibold">Hijau</span> = RTH sudah cukup
                    (&ge;20%), <span className="text-amber-700 font-semibold">Kuning</span> = mendekati
                    (10–20%), <span className="text-orange-700 font-semibold">Oranye</span> = kurang
                    (5–10%), dan <span className="text-red-600 font-semibold">Merah</span> = kritis
                    (&lt;5%, prioritas pengadaan lahan pemerintah).
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center flex-shrink-0">
                  2
                </span>
                <div>
                  <div className="font-bold text-slate-900">Klik Kecamatan atau Cari Lokasi</div>
                  <p className="mt-0.5">
                    Klik poligon kecamatan mana saja di peta atau ketik nama taman/kecamatan di kotak
                    pencarian atas. Panel analisis otomatis menampilkan kekurangan luas RTH dalam
                    Hektar, setara lapangan sepak bola, serta kebutuhan unit taman.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center flex-shrink-0">
                  3
                </span>
                <div>
                  <div className="font-bold text-slate-900">
                    Uji Simulasi &amp; Cek Radius Jangkauan Taman
                  </div>
                  <p className="mt-0.5">
                    Geser slider <b>Simulasi Tambah Taman</b> untuk melihat dampak penambahan taman
                    baru (@2,4 Ha). Nyalakan <b>Radius Jangkauan (300m / 500m)</b> di panel legenda
                    kanan untuk melihat area permukiman yang belum terjangkau taman (<i>blank spot</i>).
                  </p>
                </div>
              </div>
            </div>

            <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setIsGuideOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
