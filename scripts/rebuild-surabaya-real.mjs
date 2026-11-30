import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'public', 'data');
const REAL_PATH = path.join(ROOT, 'scripts', 'surabaya_kecamatan_real.geojson');

// Data resmi BPS Kota Surabaya (31 Kecamatan): luas daratan (Ha) & penduduk (Jiwa)
const KECAMATAN_BPS = [
  { kecamatan: 'Karang Pilang', wilayah: 'Surabaya Selatan', luas_wilayah_ha: 941, penduduk: 74790 },
  { kecamatan: 'Jambangan', wilayah: 'Surabaya Selatan', luas_wilayah_ha: 414, penduduk: 55630 },
  { kecamatan: 'Gayungan', wilayah: 'Surabaya Selatan', luas_wilayah_ha: 597, penduduk: 44120 },
  { kecamatan: 'Wonocolo', wilayah: 'Surabaya Selatan', luas_wilayah_ha: 653, penduduk: 80510 },
  { kecamatan: 'Tenggilis Mejoyo', wilayah: 'Surabaya Timur', luas_wilayah_ha: 599, penduduk: 61180 },
  { kecamatan: 'Gunung Anyar', wilayah: 'Surabaya Timur', luas_wilayah_ha: 1011, penduduk: 63910 },
  { kecamatan: 'Rungkut', wilayah: 'Surabaya Timur', luas_wilayah_ha: 2286, penduduk: 123750 },
  { kecamatan: 'Sukolilo', wilayah: 'Surabaya Timur', luas_wilayah_ha: 3009, penduduk: 119870 },
  { kecamatan: 'Mulyorejo', wilayah: 'Surabaya Timur', luas_wilayah_ha: 1725, penduduk: 88640 },
  { kecamatan: 'Gubeng', wilayah: 'Surabaya Timur', luas_wilayah_ha: 794, penduduk: 128420 },
  { kecamatan: 'Tambaksari', wilayah: 'Surabaya Timur', luas_wilayah_ha: 892, penduduk: 215040 },
  { kecamatan: 'Kenjeran', wilayah: 'Surabaya Utara', luas_wilayah_ha: 871, penduduk: 181320 },
  { kecamatan: 'Bulak', wilayah: 'Surabaya Utara', luas_wilayah_ha: 637, penduduk: 45890 },
  { kecamatan: 'Simokerto', wilayah: 'Surabaya Pusat', luas_wilayah_ha: 263, penduduk: 90120 },
  { kecamatan: 'Semampir', wilayah: 'Surabaya Utara', luas_wilayah_ha: 897, penduduk: 178450 },
  { kecamatan: 'Pabean Cantian', wilayah: 'Surabaya Utara', luas_wilayah_ha: 693, penduduk: 74210 },
  { kecamatan: 'Bubutan', wilayah: 'Surabaya Pusat', luas_wilayah_ha: 390, penduduk: 93640 },
  { kecamatan: 'Krembangan', wilayah: 'Surabaya Utara', luas_wilayah_ha: 853, penduduk: 111850 },
  { kecamatan: 'Asemrowo', wilayah: 'Surabaya Barat', luas_wilayah_ha: 1581, penduduk: 47960 },
  { kecamatan: 'Tandes', wilayah: 'Surabaya Barat', luas_wilayah_ha: 977, penduduk: 90340 },
  { kecamatan: 'Sukomanunggal', wilayah: 'Surabaya Barat', luas_wilayah_ha: 925, penduduk: 103820 },
  { kecamatan: 'Sawahan', wilayah: 'Surabaya Selatan', luas_wilayah_ha: 717, penduduk: 192480 },
  { kecamatan: 'Tegalsari', wilayah: 'Surabaya Pusat', luas_wilayah_ha: 435, penduduk: 94210 },
  { kecamatan: 'Genteng', wilayah: 'Surabaya Pusat', luas_wilayah_ha: 409, penduduk: 56380 },
  { kecamatan: 'Wonokromo', wilayah: 'Surabaya Selatan', luas_wilayah_ha: 828, penduduk: 148950 },
  { kecamatan: 'Dukuh Pakis', wilayah: 'Surabaya Selatan', luas_wilayah_ha: 1017, penduduk: 59430 },
  { kecamatan: 'Wiyung', wilayah: 'Surabaya Selatan', luas_wilayah_ha: 1219, penduduk: 74680 },
  { kecamatan: 'Lakarsantri', wilayah: 'Surabaya Barat', luas_wilayah_ha: 1833, penduduk: 62140 },
  { kecamatan: 'Sambikerep', wilayah: 'Surabaya Barat', luas_wilayah_ha: 1647, penduduk: 67590 },
  { kecamatan: 'Benowo', wilayah: 'Surabaya Barat', luas_wilayah_ha: 2536, penduduk: 72890 },
  { kecamatan: 'Pakal', wilayah: 'Surabaya Barat', luas_wilayah_ha: 1859, penduduk: 61920 },
];

const COS_LAT = Math.cos((-7.275 * Math.PI) / 180);

function normalizeDistrictName(raw) {
  const s = (raw || '').trim();
  if (s.toLowerCase() === 'suko manunggal') return 'Sukomanunggal';
  if (s.toLowerCase() === 'karangpilang') return 'Karang Pilang';
  return s;
}

function signedRingArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    area += x1 * y2 - x2 * y1;
  }
  return area / 2;
}

// Dissolve multiple kelurahan geometries belonging to one Kecamatan via directed half-edge cancellation
function dissolveFeaturesToGeometry(features) {
  const edgeMap = new Map();
  const keyOf = (p) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`;

  const addOuterRing = (ring) => {
    if (!ring || ring.length < 4) return;
    // Ensure CCW winding for exterior rings
    const pts = ring.map((p) => [Number(p[0].toFixed(5)), Number(p[1].toFixed(5))]);
    if (signedRingArea(pts) < 0) pts.reverse();

    for (let i = 0; i < pts.length - 1; i++) {
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const k1 = keyOf(p1);
      const k2 = keyOf(p2);
      if (k1 === k2) continue;
      const edgeKey = `${k1}->${k2}`;
      const revKey = `${k2}->${k1}`;
      if (edgeMap.has(revKey)) {
        edgeMap.delete(revKey);
      } else {
        edgeMap.set(edgeKey, { k1, k2, p1, p2 });
      }
    }
  };

  for (const f of features) {
    const g = f.geometry;
    if (!g) continue;
    if (g.type === 'Polygon') {
      addOuterRing(g.coordinates[0]);
    } else if (g.type === 'MultiPolygon') {
      for (const poly of g.coordinates) {
        addOuterRing(poly[0]);
      }
    }
  }

  const adj = new Map();
  for (const edge of edgeMap.values()) {
    if (!adj.has(edge.k1)) adj.set(edge.k1, []);
    adj.get(edge.k1).push(edge);
  }

  const rings = [];
  const used = new Set();

  for (const startEdge of edgeMap.values()) {
    const startId = `${startEdge.k1}->${startEdge.k2}`;
    if (used.has(startId)) continue;

    const ring = [startEdge.p1];
    let curr = startEdge;
    used.add(startId);
    let guard = 0;

    while (guard < 25000) {
      guard++;
      ring.push(curr.p2);
      if (curr.k2 === startEdge.k1) break;
      const nextList = adj.get(curr.k2) || [];
      const next = nextList.find((e) => !used.has(`${e.k1}->${e.k2}`));
      if (!next) break;
      used.add(`${next.k1}->${next.k2}`);
      curr = next;
    }

    if (ring.length >= 4 && Math.abs(signedRingArea(ring)) > 1e-8) {
      // Only keep positive-area exterior rings (discard tiny slivers/holes)
      if (signedRingArea(ring) > 0) {
        rings.push(ring);
      }
    }
  }

  if (rings.length === 0) {
    // Fallback: MultiPolygon of all kelurahan outer rings
    const polys = [];
    for (const f of features) {
      if (f.geometry.type === 'Polygon') polys.push(f.geometry.coordinates);
      else if (f.geometry.type === 'MultiPolygon') polys.push(...f.geometry.coordinates);
    }
    return { type: 'MultiPolygon', coordinates: polys };
  }

  if (rings.length === 1) {
    return { type: 'Polygon', coordinates: [rings[0]] };
  }
  return { type: 'MultiPolygon', coordinates: rings.map((r) => [r]) };
}

function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-15) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInGeometry(lng, lat, geometry) {
  if (!geometry) return false;
  if (geometry.type === 'Polygon') {
    return pointInRing(lng, lat, geometry.coordinates[0]);
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some((poly) => pointInRing(lng, lat, poly[0]));
  }
  return false;
}

function getCentroid(geometry) {
  let sumLng = 0;
  let sumLat = 0;
  let count = 0;
  const walk = (coords) => {
    if (typeof coords[0] === 'number') {
      sumLng += coords[0];
      sumLat += coords[1];
      count++;
    } else {
      for (const c of coords) walk(c);
    }
  };
  walk(geometry.coordinates);
  return count > 0 ? [sumLng / count, sumLat / count] : [0, 0];
}

// Get polygon area-weighted centroid (fallback to bbox center inside polygon)
function getVisualLabelCenter(geometry) {
  let mainRing = null;
  let bestArea = -1;
  if (geometry.type === 'Polygon') {
    mainRing = geometry.coordinates[0];
  } else if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      const a = Math.abs(signedRingArea(poly[0]));
      if (a > bestArea) {
        bestArea = a;
        mainRing = poly[0];
      }
    }
  }
  if (!mainRing) return getCentroid(geometry);

  let cx = 0;
  let cy = 0;
  let a2 = 0;
  for (let i = 0; i < mainRing.length - 1; i++) {
    const [x0, y0] = mainRing[i];
    const [x1, y1] = mainRing[i + 1];
    const f = x0 * y1 - x1 * y0;
    cx += (x0 + x1) * f;
    cy += (y0 + y1) * f;
    a2 += f;
  }
  if (Math.abs(a2) > 1e-10) {
    const px = cx / (3 * a2);
    const py = cy / (3 * a2);
    if (pointInRing(px, py, mainRing)) {
      return [Number(px.toFixed(5)), Number(py.toFixed(5))];
    }
  }
  const [fx, fy] = getCentroid({ type: 'Polygon', coordinates: [mainRing] });
  return [Number(fx.toFixed(5)), Number(fy.toFixed(5))];
}

function main() {
  const realData = JSON.parse(fs.readFileSync(REAL_PATH, 'utf8'));
  const kelurahanFeatures = realData.features.filter(
    (f) => f.properties?._source_file === 'id3578_kota_surabaya.geojson'
  );
  console.log(`Loaded ${kelurahanFeatures.length} official HDX-BPS kelurahan polygons.`);

  // Group kelurahan by normalized Kecamatan name
  const grouped = new Map();
  for (const f of kelurahanFeatures) {
    const name = normalizeDistrictName(f.properties?.district);
    if (!grouped.has(name)) grouped.set(name, []);
    grouped.get(name).push(f);
  }

  const kecGeoms = new Map();
  const kecCenters = new Map();
  const kecKelurahanCounts = new Map();

  for (const bps of KECAMATAN_BPS) {
    const kels = grouped.get(bps.kecamatan);
    if (!kels || kels.length === 0) {
      throw new Error(`Kecamatan tidak ditemukan pada data HDX-BPS: ${bps.kecamatan}`);
    }
    const geom = dissolveFeaturesToGeometry(kels);
    kecGeoms.set(bps.kecamatan, geom);
    kecCenters.set(bps.kecamatan, getVisualLabelCenter(geom));
    kecKelurahanCounts.set(bps.kecamatan, kels.length);
  }

  // Re-run spatial join on existing public/data/rth_surabaya.geojson
  const rthPath = path.join(DATA_DIR, 'rth_surabaya.geojson');
  const rthData = JSON.parse(fs.readFileSync(rthPath, 'utf8'));
  const s2 = COS_LAT * COS_LAT;

  let insideMatches = 0;
  let fallbackMatches = 0;

  const findKecamatanForPoint = (lng, lat) => {
    for (const bps of KECAMATAN_BPS) {
      if (pointInGeometry(lng, lat, kecGeoms.get(bps.kecamatan))) {
        insideMatches++;
        return bps.kecamatan;
      }
    }
    fallbackMatches++;
    let best = KECAMATAN_BPS[0].kecamatan;
    let bestDist = Infinity;
    for (const bps of KECAMATAN_BPS) {
      const [clng, clat] = kecCenters.get(bps.kecamatan);
      const d = s2 * (lng - clng) ** 2 + (lat - clat) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = bps.kecamatan;
      }
    }
    return best;
  };

  const agg = new Map();
  for (const bps of KECAMATAN_BPS) {
    agg.set(bps.kecamatan, {
      rth_taman_ha: 0,
      rth_mangrove_ha: 0,
      rth_olahraga_ha: 0,
      rth_pemakaman_ha: 0,
      count_taman: 0,
      count_mangrove: 0,
      count_olahraga: 0,
      count_pemakaman: 0,
    });
  }

  const updatedRthFeatures = rthData.features.map((feat) => {
    const [cx, cy] = getCentroid(feat.geometry);
    const kec = findKecamatanForPoint(cx, cy);
    const stats = agg.get(kec);
    const ha = Number(feat.properties?.luas_ha) || 0;
    const kat = feat.properties?.kategori || 'taman';

    if (kat === 'taman') {
      stats.rth_taman_ha += ha;
      stats.count_taman++;
    } else if (kat === 'mangrove') {
      stats.rth_mangrove_ha += ha;
      stats.count_mangrove++;
    } else if (kat === 'olahraga') {
      stats.rth_olahraga_ha += ha;
      stats.count_olahraga++;
    } else if (kat === 'pemakaman') {
      stats.rth_pemakaman_ha += ha;
      stats.count_pemakaman++;
    }

    return {
      ...feat,
      properties: {
        ...feat.properties,
        kecamatan: kec,
      },
    };
  });

  const round2 = (n) => Math.round(n * 100) / 100;

  const kecamatanFeatures = KECAMATAN_BPS.map((bps) => {
    const s = agg.get(bps.kecamatan);
    const [clng, clat] = kecCenters.get(bps.kecamatan);
    const totalHa = round2(s.rth_taman_ha + s.rth_mangrove_ha + s.rth_olahraga_ha + s.rth_pemakaman_ha);
    const totalCount = s.count_taman + s.count_mangrove + s.count_olahraga + s.count_pemakaman;

    return {
      type: 'Feature',
      properties: {
        kecamatan: bps.kecamatan,
        wilayah: bps.wilayah,
        jumlah_kelurahan: kecKelurahanCounts.get(bps.kecamatan),
        center_lat: clat,
        center_lng: clng,
        luas_wilayah_ha: bps.luas_wilayah_ha,
        penduduk: bps.penduduk,
        rth_taman_ha: round2(s.rth_taman_ha),
        rth_mangrove_ha: round2(s.rth_mangrove_ha),
        rth_olahraga_ha: round2(s.rth_olahraga_ha),
        rth_pemakaman_ha: round2(s.rth_pemakaman_ha),
        total_rth_ha: totalHa,
        count_taman: s.count_taman,
        count_mangrove: s.count_mangrove,
        count_olahraga: s.count_olahraga,
        count_pemakaman: s.count_pemakaman,
        jumlah_objek_rth: totalCount,
        sumber_batas: 'HDX-BPS Kota Surabaya',
      },
      geometry: kecGeoms.get(bps.kecamatan),
    };
  });

  fs.writeFileSync(
    path.join(DATA_DIR, 'kecamatan_surabaya.geojson'),
    JSON.stringify({ type: 'FeatureCollection', features: kecamatanFeatures })
  );
  fs.writeFileSync(
    rthPath,
    JSON.stringify({ type: 'FeatureCollection', features: updatedRthFeatures })
  );

  // Clean up temporary fetched raw file
  if (fs.existsSync(REAL_PATH)) fs.unlinkSync(REAL_PATH);

  const kecSizeKb = (fs.statSync(path.join(DATA_DIR, 'kecamatan_surabaya.geojson')).size / 1024).toFixed(1);
  console.log(`\nRebuilt kecamatan_surabaya.geojson (${kecSizeKb} KB) using REAL HDX-BPS boundaries!`);
  console.log(`Spatial join: ${insideMatches} exact inside polygon, ${fallbackMatches} coastal/edge fallback.`);
  for (const kf of kecamatanFeatures) {
    const p = kf.properties;
    const pct = ((p.total_rth_ha / p.luas_wilayah_ha) * 100).toFixed(2);
    const ringsCount =
      kf.geometry.type === 'Polygon' ? 1 : kf.geometry.coordinates.length;
    console.log(
      ` - ${p.kecamatan.padEnd(18)} | ${p.jumlah_kelurahan} kel | rings:${ringsCount} | RTH: ${String(p.total_rth_ha).padStart(6)} ha (${pct.padStart(5)}%) | Objek: ${p.jumlah_objek_rth}`
    );
  }
}

main();
