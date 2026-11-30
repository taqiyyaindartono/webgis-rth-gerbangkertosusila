'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import type { LeafletMapProps } from './LeafletMap';

function MapLoadingFallback() {
  return (
    <div className="relative w-full h-full min-h-[500px] bg-slate-100 flex flex-col items-center justify-center p-6 select-none">
      <div className="flex flex-col items-center max-w-sm text-center">
        <div className="w-10 h-10 border-3 border-slate-300 border-t-emerald-700 rounded-full animate-spin mb-4" />

        <h4 className="text-sm font-semibold text-slate-800 tracking-tight">
          Memuat WebGIS RTH Kota Surabaya
        </h4>
        <p className="mt-1 text-xs text-slate-500">
          Menginisialisasi batas 31 kecamatan HDX-BPS dan layer spasial RTH...
        </p>

        <div className="w-40 h-1 bg-slate-200 rounded-full mt-4 overflow-hidden">
          <div className="h-full bg-emerald-700 rounded-full animate-indeterminate" />
        </div>
      </div>
    </div>
  );
}

const DynamicLeafletMap = dynamic<LeafletMapProps>(
  () => import('./LeafletMap'),
  {
    ssr: false,
    loading: () => <MapLoadingFallback />,
  }
);

export default function MapWrapper(props: LeafletMapProps) {
  return (
    <div className="relative w-full h-full min-h-[400px]">
      <DynamicLeafletMap {...props} />
    </div>
  );
}
