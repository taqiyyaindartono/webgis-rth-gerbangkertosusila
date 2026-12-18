'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Download,
  Printer,
  Search,
  MapPin,
  ArrowUpDown,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import {
  ACADEMIC_INFO,
  exportAnalysisToCsv,
  printKecamatanReport,
  STATUS_META,
  summarizeSurabaya,
  type KecamatanAnalysis,
  type RthStatus,
} from '@/lib/rthAnalysis';

type SortKey = 'prioritas' | 'persen_asc' | 'kapita_asc' | 'defisit_desc' | 'nama_asc';

interface KecamatanTableProps {
  isOpen: boolean;
  onClose: () => void;
  analyses: KecamatanAnalysis[];
  selectedKecamatan: string;
  onSelectKecamatan: (kecamatan: string) => void;
}

export default function KecamatanTable({
  isOpen,
  onClose,
  analyses,
  selectedKecamatan,
  onSelectKecamatan,
}: KecamatanTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RthStatus>('all');
  const [wilayahFilter, setWilayahFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('prioritas');

  const summary = useMemo(() => summarizeSurabaya(analyses), [analyses]);

  const rankedPrioritasMap = useMemo(() => {
    const sorted = [...analyses].sort((a, b) => b.prioritasScore - a.prioritasScore);
    const map = new Map<string, number>();
    sorted.forEach((item, idx) => map.set(item.kecamatan, idx + 1));
    return map;
  }, [analyses]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = analyses.filter((a) => {
      const matchSearch =
        !q ||
        a.kecamatan.toLowerCase().includes(q) ||
        a.wilayah.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || a.status === statusFilter;
      const matchWilayah = wilayahFilter === 'all' || a.wilayah === wilayahFilter;
      return matchSearch && matchStatus && matchWilayah;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'prioritas') return b.prioritasScore - a.prioritasScore;
      if (sortBy === 'persen_asc') return a.persenRth - b.persenRth;
      if (sortBy === 'kapita_asc') return a.rthPerKapitaM2 - b.rthPerKapitaM2;
      if (sortBy === 'defisit_desc') return b.defisit20PersenHa - a.defisit20PersenHa;
      return a.kecamatan.localeCompare(b.kecamatan, 'id');
    });
  }, [analyses, search, statusFilter, wilayahFilter, sortBy]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center p-2 sm:p-6 bg-slate-900/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 bg-slate-50/80">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-emerald-700">
              Decision Support System &bull; Pemerintah Kota Surabaya
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Matriks Kebutuhan &amp; Prioritas RTH 31 Kecamatan
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => printKecamatanReport(analyses)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
              title="Cetak atau Simpan Laporan PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / PDF</span>
            </button>
            <button
              onClick={() => exportAnalysisToCsv(analyses)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
              title="Unduh Data Mentah CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh CSV</span>
              <span className="sm:hidden">CSV</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
              aria-label="Tutup tabel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="p-2.5 sm:p-3 rounded-xl bg-white border border-slate-200/90">
            <div className="text-[10.5px] font-medium text-slate-500">
              RTH Eksisting Surabaya
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-sm sm:text-lg font-bold font-mono tabular-nums text-slate-900">
                {summary.totalRthHa.toLocaleString('id-ID')} Ha
              </span>
              <span className="text-xs font-mono font-semibold text-amber-700">
                ({summary.persenRthKota}%)
              </span>
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              Target 20%: {summary.target20PersenKotaHa.toLocaleString('id-ID')} Ha
            </div>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl bg-white border border-slate-200/90">
            <div className="text-[10.5px] font-medium text-slate-500">
              Kepatuhan 31 Kecamatan
            </div>
            <div className="mt-0.5 flex items-center gap-2.5 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {summary.jumlahTerpenuhi} Cukup
              </span>
              <span className="inline-flex items-center gap-1 text-red-600">
                <AlertTriangle className="w-3.5 h-3.5" />
                {summary.jumlahKritis} Kritis
              </span>
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {summary.jumlahMendekati} Mendekati &bull; {summary.jumlahKurang} Kurang
            </div>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl bg-white border border-slate-200/90">
            <div className="text-[10.5px] font-medium text-slate-500">
              Defisit Lahan (Agregat)
            </div>
            <div className="mt-0.5 text-sm sm:text-lg font-bold font-mono tabular-nums text-red-600">
              {summary.totalDefisitAgregatKecamatanHa.toLocaleString('id-ID')} Ha
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              Akumulasi kecamatan defisit
            </div>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl bg-white border border-slate-200/90">
            <div className="text-[10.5px] font-medium text-slate-500">
              Rasio Per Kapita Kota
            </div>
            <div className="mt-0.5 text-sm sm:text-lg font-bold font-mono tabular-nums text-slate-900">
              {summary.rthPerKapitaKotaM2.toLocaleString('id-ID')} m&sup2;/jiwa
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              Standar Permen PU: 20 m&sup2;/jiwa
            </div>
          </div>
        </div>

        {/* Filters Toolbar */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 flex flex-wrap items-center gap-2 bg-white">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama kecamatan..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-100 border border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25"
            />
          </div>

          <select
            value={wilayahFilter}
            onChange={(e) => setWilayahFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-100 border border-slate-200 text-slate-800 cursor-pointer"
          >
            <option value="all">Semua Wilayah</option>
            <option value="Surabaya Pusat">Surabaya Pusat</option>
            <option value="Surabaya Utara">Surabaya Utara</option>
            <option value="Surabaya Timur">Surabaya Timur</option>
            <option value="Surabaya Selatan">Surabaya Selatan</option>
            <option value="Surabaya Barat">Surabaya Barat</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | RthStatus)}
            className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-100 border border-slate-200 text-slate-800 cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="kritis">Kritis (&lt;5%)</option>
            <option value="kurang">Kurang (5–10%)</option>
            <option value="mendekati">Mendekati (10–20%)</option>
            <option value="terpenuhi">Terpenuhi (&ge;20%)</option>
          </select>

          <div className="inline-flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-100 border border-slate-200 text-slate-800 cursor-pointer"
            >
              <option value="prioritas">Urut: Prioritas</option>
              <option value="persen_asc">Urut: % RTH Terendah</option>
              <option value="kapita_asc">Urut: m&sup2;/Jiwa Terendah</option>
              <option value="defisit_desc">Urut: Defisit Terbesar</option>
              <option value="nama_asc">Urut: Nama A–Z</option>
            </select>
          </div>
        </div>

        {/* Scrollable Content: Mobile Card View (< md) + Desktop Table (>= md) */}
        <div className="flex-1 overflow-auto bg-slate-50/40 md:bg-white">
          {/* Mobile Vertical Card List */}
          <div className="md:hidden p-3 space-y-2.5">
            {filteredAndSorted.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Tidak ada kecamatan yang cocok dengan filter saat ini.
              </div>
            ) : (
            filteredAndSorted.map((item) => {
              const rank = rankedPrioritasMap.get(item.kecamatan) ?? '-';
              const meta = STATUS_META[item.status];
              const isSelected = selectedKecamatan === item.kecamatan;

              return (
                <div
                  key={item.kecamatan}
                  className={`p-3 rounded-xl border bg-white shadow-2xs space-y-2 ${
                    isSelected ? 'border-emerald-500 ring-1 ring-emerald-500/30' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-slate-400">
                          #{rank}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900">{item.kecamatan}</h3>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.wilayah} &bull; {item.penduduk.toLocaleString('id-ID')} jiwa &bull;{' '}
                        {item.luas_wilayah_ha.toLocaleString('id-ID')} Ha
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border flex-shrink-0 ${meta.badgeClass}`}
                    >
                      {meta.shortLabel} ({item.persenRth}%)
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-[11px] pt-1 border-t border-slate-100">
                    <div>
                      <div className="text-[10px] text-slate-500">RTH Eksisting</div>
                      <div className="font-mono font-bold text-slate-900">
                        {item.total_rth_ha.toLocaleString('id-ID')} Ha
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Selisih 20%</div>
                      <div
                        className={`font-mono font-bold ${
                          item.selisih20PersenHa >= 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {item.selisih20PersenHa >= 0
                          ? `+${item.selisih20PersenHa.toLocaleString('id-ID')}`
                          : item.selisih20PersenHa.toLocaleString('id-ID')}{' '}
                        Ha
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Per Kapita</div>
                      <div className="font-mono font-bold text-slate-900">
                        {item.rthPerKapitaM2.toLocaleString('id-ID')} m&sup2;
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 gap-2">
                    <div className="text-[10.5px] text-slate-600">
                      Standar: <b>{item.standarTamanKecamatanUnit}</b> Kec &bull;{' '}
                      <b>{item.standarTamanKelurahanUnit}</b> Kel &bull;{' '}
                      <b>{item.standarTamanRwUnit}</b> RW
                    </div>
                    <button
                      onClick={() => {
                        onSelectKecamatan(item.kecamatan);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer flex-shrink-0"
                    >
                      <MapPin className="w-3 h-3" />
                      Fokus Peta
                    </button>
                  </div>
                </div>
              );
            })
            )}
          </div>

          {/* Desktop 11-Column Table */}
          <table className="hidden md:table w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 text-center">Rank</th>
                <th className="py-2.5 px-3">Kecamatan &amp; Wilayah</th>
                <th className="py-2.5 px-3 text-right">Penduduk (BPS)</th>
                <th className="py-2.5 px-3 text-right">Luas Wilayah</th>
                <th className="py-2.5 px-3 text-right">RTH Eksisting</th>
                <th className="py-2.5 px-3 text-right">Target 20% UU</th>
                <th className="py-2.5 px-3 text-right">Selisih / Defisit</th>
                <th className="py-2.5 px-3 text-right">m&sup2;/Jiwa</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3">Kebutuhan Taman (Permen PU)</th>
                <th className="py-2.5 px-3 text-center">Peta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-xs text-slate-500">
                    Tidak ada kecamatan yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
              filteredAndSorted.map((item) => {
                const rank = rankedPrioritasMap.get(item.kecamatan) ?? '-';
                const meta = STATUS_META[item.status];
                const isSelected = selectedKecamatan === item.kecamatan;

                return (
                  <tr
                    key={item.kecamatan}
                    className={`transition-colors ${
                      isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-500">
                      #{rank}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{item.kecamatan}</div>
                      <div className="text-[10.5px] text-slate-500">
                        {item.wilayah} &bull; {item.jumlah_kelurahan || 0} kel &bull;{' '}
                        {item.jumlah_objek_rth} RTH
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.penduduk.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.luas_wilayah_ha.toLocaleString('id-ID')} Ha
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      <div className="font-semibold text-slate-900">
                        {item.total_rth_ha.toLocaleString('id-ID')} Ha
                      </div>
                      <div className="text-[10.5px] text-slate-500">{item.persenRth}%</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.target20PersenHa.toLocaleString('id-ID')} Ha
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums ${
                        item.selisih20PersenHa >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {item.selisih20PersenHa >= 0
                        ? `+${item.selisih20PersenHa.toLocaleString('id-ID')}`
                        : item.selisih20PersenHa.toLocaleString('id-ID')}{' '}
                      Ha
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.rthPerKapitaM2.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${meta.badgeClass}`}
                      >
                        {meta.shortLabel}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-slate-700">
                      <div>
                        Min. <b>{item.standarTamanKecamatanUnit}</b> Tmn Kec,{' '}
                        <b>{item.standarTamanKelurahanUnit}</b> Kel
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {item.rekomendasiUnitTaman > 0
                          ? `Tutup 20%: ±${item.rekomendasiUnitTaman} unit (@2,4 Ha)`
                          : 'Target 20% terpenuhi'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => {
                          onSelectKecamatan(item.kecamatan);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-emerald-700 hover:text-white text-slate-700 text-[11px] font-medium transition-colors cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" />
                        Fokus
                      </button>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Citation */}
        <div className="px-4 sm:px-5 py-2.5 border-t border-slate-200 bg-slate-50 text-[10.5px] text-slate-600 flex flex-wrap justify-between gap-2">
          <span>
            Rujukan: {ACADEMIC_INFO.bpsCitation} &bull; {ACADEMIC_INFO.boundaryCitation}
          </span>
          <span className="font-mono font-medium">
            {filteredAndSorted.length} / 31 kecamatan
          </span>
        </div>
      </div>
    </div>
  );
}
