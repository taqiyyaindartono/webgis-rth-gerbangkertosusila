import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SIP-RTH Surabaya | WebGIS Analisis Kebutuhan RTH Kota Surabaya',
  description:
    'Sistem Pendukung Keputusan (DSS) Pemerintahan untuk Analisis Kecukupan & Kebutuhan Ruang Terbuka Hijau (RTH) 31 Kecamatan di Kota Surabaya berdasarkan UU 26/2007, Permen ATR/BPN 14/2022, dan Permen PU 05/2008.',
  keywords: [
    'WebGIS',
    'RTH',
    'Surabaya',
    'Ruang Terbuka Hijau',
    'UU 26/2007',
    'Permen PU 05/2008',
    'DSS Tata Ruang',
    'UPNVJT',
    'Sistem Informasi Spasial',
  ],
  authors: [{ name: 'Kelompok Sistem Informasi Spasial — Prodi Informatika FIK UPNVJT' }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/leaflet.css" />
      </head>
      <body className="h-full w-full overflow-hidden flex flex-col bg-slate-100 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
