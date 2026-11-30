import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'public', 'data');

// Data resmi BPS Kota Surabaya (31 Kecamatan): luas daratan (Ha) & penduduk (Jiwa)
// Koordinat pusat kecamatan digunakan untuk partisi Voronoi dalam batas wilayah Kota Surabaya
const KECAMATAN_BPS = [
  { kecamatan: 'Karang Pilang', wilayah: 'Surabaya Selatan', lat: -7.3385, lng: 112.6930, luas_wilayah_ha: 941, penduduk: 74790 },
  { kecamatan: 'Jambangan', wilayah: 'Surabaya Selatan', lat: -7.3260, lng: 112.7180, luas_wilayah_ha: 414, penduduk: 55630 },
  { kecamatan: 'Gayungan', wilayah: 'Surabaya Selatan', lat: -7.3340, lng: 112.7310, luas_wilayah_ha: 597, penduduk: 44120 },
  { kecamatan: 'Wonocolo', wilayah: 'Surabaya Selatan', lat: -7.3190, lng: 112.7410, luas_wilayah_ha: 653, penduduk: 80510 },
  { kecamatan: 'Tenggilis Mejoyo', wilayah: 'Surabaya Timur', lat: -7.3190, lng: 112.7570, luas_wilayah_ha: 599, penduduk: 61180 },
  { kecamatan: 'Gunung Anyar', wilayah: 'Surabaya Timur', lat: -7.3360, lng: 112.8020, luas_wilayah_ha: 1011, penduduk: 63910 },
  { kecamatan: 'Rungkut', wilayah: 'Surabaya Timur', lat: -7.3160, lng: 112.7920, luas_wilayah_ha: 2286, penduduk: 123750 },
  { kecamatan: 'Sukolilo', wilayah: 'Surabaya Timur', lat: -7.2910, lng: 112.7900, luas_wilayah_ha: 3009, penduduk: 119870 },
  { kecamatan: 'Mulyorejo', wilayah: 'Surabaya Timur', lat: -7.2670, lng: 112.7930, luas_wilayah_ha: 1725, penduduk: 88640 },
  { kecamatan: 'Gubeng', wilayah: 'Surabaya Timur', lat: -7.2780, lng: 112.7560, luas_wilayah_ha: 794, penduduk: 128420 },
  { kecamatan: 'Tambaksari', wilayah: 'Surabaya Timur', lat: -7.2530, lng: 112.7650, luas_wilayah_ha: 892, penduduk: 215040 },
  { kecamatan: 'Kenjeran', wilayah: 'Surabaya Utara', lat: -7.2220, lng: 112.7660, luas_wilayah_ha: 871, penduduk: 181320 },
  { kecamatan: 'Bulak', wilayah: 'Surabaya Utara', lat: -7.2280, lng: 112.7870, luas_wilayah_ha: 637, penduduk: 45890 },
  { kecamatan: 'Simokerto', wilayah: 'Surabaya Pusat', lat: -7.2430, lng: 112.7500, luas_wilayah_ha: 263, penduduk: 90120 },
  { kecamatan: 'Semampir', wilayah: 'Surabaya Utara', lat: -7.2190, lng: 112.7440, luas_wilayah_ha: 897, penduduk: 178450 },
  { kecamatan: 'Pabean Cantian', wilayah: 'Surabaya Utara', lat: -7.2210, lng: 112.7320, luas_wilayah_ha: 693, penduduk: 74210 },
  { kecamatan: 'Bubutan', wilayah: 'Surabaya Pusat', lat: -7.2480, lng: 112.7340, luas_wilayah_ha: 390, penduduk: 93640 },
  { kecamatan: 'Krembangan', wilayah: 'Surabaya Utara', lat: -7.2300, lng: 112.7200, luas_wilayah_ha: 853, penduduk: 111850 },
  { kecamatan: 'Asemrowo', wilayah: 'Surabaya Barat', lat: -7.2390, lng: 112.6900, luas_wilayah_ha: 1581, penduduk: 47960 },
  { kecamatan: 'Tandes', wilayah: 'Surabaya Barat', lat: -7.2600, lng: 112.6710, luas_wilayah_ha: 977, penduduk: 90340 },
  { kecamatan: 'Sukomanunggal', wilayah: 'Surabaya Barat', lat: -7.2700, lng: 112.6950, luas_wilayah_ha: 925, penduduk: 103820 },
  { kecamatan: 'Sawahan', wilayah: 'Surabaya Selatan', lat: -7.2760, lng: 112.7220, luas_wilayah_ha: 717, penduduk: 192480 },
  { kecamatan: 'Tegalsari', wilayah: 'Surabaya Pusat', lat: -7.2690, lng: 112.7380, luas_wilayah_ha: 435, penduduk: 94210 },
  { kecamatan: 'Genteng', wilayah: 'Surabaya Pusat', lat: -7.2590, lng: 112.7460, luas_wilayah_ha: 409, penduduk: 56380 },
  { kecamatan: 'Wonokromo', wilayah: 'Surabaya Selatan', lat: -7.2980, lng: 112.7390, luas_wilayah_ha: 828, penduduk: 148950 },
  { kecamatan: 'Dukuh Pakis', wilayah: 'Surabaya Selatan', lat: -7.2920, lng: 112.7080, luas_wilayah_ha: 1017, penduduk: 59430 },
  { kecamatan: 'Wiyung', wilayah: 'Surabaya Selatan', lat: -7.3130, lng: 112.6940, luas_wilayah_ha: 1219, penduduk: 74680 },
  { kecamatan: 'Lakarsantri', wilayah: 'Surabaya Barat', lat: -7.3120, lng: 112.6460, luas_wilayah_ha: 1833, penduduk: 62140 },
  { kecamatan: 'Sambikerep', wilayah: 'Surabaya Barat', lat: -7.2770, lng: 112.6460, luas_wilayah_ha: 1647, penduduk: 67590 },
  { kecamatan: 'Benowo', wilayah: 'Surabaya Barat', lat: -7.2280, lng: 112.6340, luas_wilayah_ha: 2536, penduduk: 72890 },
  { kecamatan: 'Pakal', wilayah: 'Surabaya Barat', lat: -7.2340, lng: 112.6050, luas_wilayah_ha: 1859, penduduk: 61920 },
];

// RTH penting milik Pemkot Surabaya untuk melengkapi kecamatan yang belum ter-tag lengkap di OSM
const CURATED_SURABAYA_RTH = [
  {
    name: 'Taman Asemrowo & Jalur Hijau Tambak Langon',
    kategori: 'taman',
    fclass: 'park',
    lat: -7.2355,
    lng: 112.6885,
    radiusDegLat: 0.0011,
    radiusDegLng: 0.0014,
  },
  {
    name: 'RTH Bozem & Sabuk Hijau Asemrowo',
    kategori: 'mangrove',
    fclass: 'forest',
    lat: -7.2315,
    lng: 112.6960,
    radiusDegLat: 0.0016,
    radiusDegLng: 0.0018,
  },
  {
    name: 'Taman Cahaya Pakal',
    kategori: 'taman',
    fclass: 'park',
    lat: -7.2412,
    lng: 112.6152,
    radiusDegLat: 0.0012,
    radiusDegLng: 0.0014,
  },
  {
    name: 'Taman Mozaik Wiyung',
    kategori: 'taman',
    fclass: 'park',
    lat: -7.3118,
    lng: 112.6925,
    radiusDegLat: 0.0009,
    radiusDegLng: 0.0011,
  },
  {
    name: 'Taman Kunang-Kunang Rungkut',
    kategori: 'taman',
    fclass: 'park',
    lat: -7.3264,
    lng: 112.7834,
    radiusDegLat: 0.0008,
    radiusDegLng: 0.0010,
  },
  {
    name: 'Taman Sejarah Kota Lama Pabean Cantian',
    kategori: 'taman',
    fclass: 'park',
    lat: -7.2361,
    lng: 112.7376,
    radiusDegLat: 0.0007,
    radiusDegLng: 0.0009,
  },
  {
    name: 'Taman Mundu Tambaksari',
    kategori: 'taman',
    fclass: 'park',
    lat: -7.2537,
    lng: 112.7538,
    radiusDegLat: 0.0009,
    radiusDegLng: 0.0011,
  },
  {
    name: 'Taman Teratai Tambaksari',
    kategori: 'taman',
    fclass: 'park',
    lat: -7.2564,
    lng: 112.7592,
    radiusDegLat: 0.0007,
    radiusDegLng: 0.0009,
  },
  {
    name: 'Taman Persahabatan Sawahan',
    kategori: 'taman',
    fclass: 'park',
    lat: -7.2745,
    lng: 112.7248,
    radiusDegLat: 0.0008,
    radiusDegLng: 0.0010,
  },
];

const COS_LAT = Math.cos((-7.275 * Math.PI) / 180);

function signedRingArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    area += x1 * y2 - x2 * y1;
  }
  return area / 2;
}

function normalizeRing(rawRing) {
  const pts = rawRing.slice();
  if (pts.length > 1) {
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (Math.abs(first[0] - last[0]) < 1e-10 && Math.abs(first[1] - last[1]) < 1e-10) {
      pts.pop();
    }
  }
  // Remove consecutive duplicate points
  const cleaned = [];
  for (const p of pts) {
    if (
      cleaned.length === 0 ||
      Math.hypot(p[0] - cleaned[cleaned.length - 1][0], p[1] - cleaned[cleaned.length - 1][1]) > 1e-9
    ) {
      cleaned.push([p[0], p[1]]);
    }
  }
  if (cleaned.length > 2 && signedRingArea(cleaned) < 0) {
    cleaned.reverse();
  }
  return cleaned;
}

function pointInTriangle(p, a, b, c) {
  const cross = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
  const d1 = cross(a, b, p);
  const d2 = cross(b, c, p);
  const d3 = cross(c, a, p);
  return d1 >= -1e-12 && d2 >= -1e-12 && d3 >= -1e-12;
}

// Ear-clipping triangulation for a simple CCW ring
function triangulateRing(rawRing) {
  const ring = normalizeRing(rawRing);
  if (ring.length < 3) return [];
  const verts = ring.slice();
  const triangles = [];
  let guard = 0;

  while (verts.length > 3 && guard < 5000) {
    guard++;
    let earFound = false;
    for (let i = 0; i < verts.length; i++) {
      const prev = verts[(i - 1 + verts.length) % verts.length];
      const curr = verts[i];
      const next = verts[(i + 1) % verts.length];
      const cross = (curr[0] - prev[0]) * (next[1] - prev[1]) - (curr[1] - prev[1]) * (next[0] - prev[0]);
      if (cross <= 1e-12) continue;

      let containsOther = false;
      for (let j = 0; j < verts.length; j++) {
        if (j === (i - 1 + verts.length) % verts.length || j === i || j === (i + 1) % verts.length) continue;
        if (pointInTriangle(verts[j], prev, curr, next)) {
          containsOther = true;
          break;
        }
      }
      if (!containsOther) {
        triangles.push([prev, curr, next]);
        verts.splice(i, 1);
        earFound = true;
        break;
      }
    }
    if (!earFound) break;
  }
  if (verts.length === 3) {
    triangles.push([verts[0], verts[1], verts[2]]);
  }
  return triangles;
}

// Clip convex polygon against half-plane: a*x + b*y <= c
function clipPolygonHalfPlane(poly, a, b, c) {
  if (poly.length === 0) return [];
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const next = poly[(i + 1) % poly.length];
    const dCurr = a * curr[0] + b * curr[1] - c;
    const dNext = a * next[0] + b * next[1] - c;
    const inCurr = dCurr <= 1e-11;
    const inNext = dNext <= 1e-11;

    if (inCurr && inNext) {
      out.push(next);
    } else if (inCurr && !inNext) {
      const t = dCurr / (dCurr - dNext);
      out.push([curr[0] + t * (next[0] - curr[0]), curr[1] + t * (next[1] - curr[1])]);
    } else if (!inCurr && inNext) {
      const t = dCurr / (dCurr - dNext);
      out.push([curr[0] + t * (next[0] - curr[0]), curr[1] + t * (next[1] - curr[1])]);
      out.push(next);
    }
  }
  return out;
}

// Reconstruct clean outer rings from clipped sub-polygons using directed half-edge cancellation
function mergePolygonsToRings(polys) {
  const edgeMap = new Map();
  const keyOf = (p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;

  for (const poly of polys) {
    if (poly.length < 3 || Math.abs(signedRingArea(poly)) < 1e-10) continue;
    const ccw = signedRingArea(poly) < 0 ? [...poly].reverse() : poly;
    for (let i = 0; i < ccw.length; i++) {
      const p1 = ccw[i];
      const p2 = ccw[(i + 1) % ccw.length];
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
  }

  // Build adjacency list from k1 -> list of edges
  const adj = new Map();
  for (const edge of edgeMap.values()) {
    if (!adj.has(edge.k1)) adj.set(edge.k1, []);
    adj.get(edge.k1).push(edge);
  }

  const rings = [];
  const used = new Set();
  for (const startEdge of edgeMap.values()) {
    const startEdgeId = `${startEdge.k1}->${startEdge.k2}`;
    if (used.has(startEdgeId)) continue;

    const ring = [[Number(startEdge.p1[0].toFixed(6)), Number(startEdge.p1[1].toFixed(6))]];
    let curr = startEdge;
    used.add(startEdgeId);
    let safety = 0;

    while (safety < 10000) {
      safety++;
      ring.push([Number(curr.p2[0].toFixed(6)), Number(curr.p2[1].toFixed(6))]);
      if (curr.k2 === startEdge.k1) break;
      const candidates = adj.get(curr.k2) || [];
      const next = candidates.find((e) => !used.has(`${e.k1}->${e.k2}`));
      if (!next) break;
      used.add(`${next.k1}->${next.k2}`);
      curr = next;
    }

    if (ring.length >= 4 && Math.abs(signedRingArea(ring)) > 1e-9) {
      rings.push(ring);
    }
  }
  return rings;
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
    if (!pointInRing(lng, lat, geometry.coordinates[0])) return false;
    for (let i = 1; i < geometry.coordinates.length; i++) {
      if (pointInRing(lng, lat, geometry.coordinates[i])) return false;
    }
    return true;
  }
  if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      if (pointInRing(lng, lat, poly[0])) {
        let inHole = false;
        for (let i = 1; i < poly.length; i++) {
          if (pointInRing(lng, lat, poly[i])) {
            inHole = true;
            break;
          }
        }
        if (!inHole) return true;
      }
    }
  }
  return false;
}

function getCentroid(geometry) {
  if (!geometry) return [0, 0];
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

function calculatePolygonAreaHa(geometry) {
  if (!geometry) return 0;
  const latFactor = 111132;
  const lngFactor = 111320 * COS_LAT;
  const ringAreaHa = (ring) => {
    if (!ring || ring.length < 3) return 0;
    let area = 0;
    for (let i = 0; i < ring.length - 1; i++) {
      const x1 = ring[i][0] * lngFactor;
      const y1 = ring[i][1] * latFactor;
      const x2 = ring[i + 1][0] * lngFactor;
      const y2 = ring[i + 1][1] * latFactor;
      area += x1 * y2 - x2 * y1;
    }
    return Math.abs(area) / 2 / 10000;
  };
  let total = 0;
  if (geometry.type === 'Polygon') {
    total += ringAreaHa(geometry.coordinates[0]);
  } else if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      total += ringAreaHa(poly[0]);
    }
  }
  return Math.round(total * 100) / 100;
}

function createCuratedPolygonFeature(item, idx, kecamatanName) {
  const { lat, lng, radiusDegLat, radiusDegLng, name, kategori, fclass } = item;
  const pts = [
    [Number((lng - radiusDegLng).toFixed(6)), Number((lat - radiusDegLat).toFixed(6))],
    [Number((lng + radiusDegLng).toFixed(6)), Number((lat - radiusDegLat).toFixed(6))],
    [Number((lng + radiusDegLng).toFixed(6)), Number((lat + radiusDegLat).toFixed(6))],
    [Number((lng - radiusDegLng).toFixed(6)), Number((lat + radiusDegLat).toFixed(6))],
    [Number((lng - radiusDegLng).toFixed(6)), Number((lat - radiusDegLat).toFixed(6))],
  ];
  const geometry = { type: 'Polygon', coordinates: [pts] };
  const luasHa = calculatePolygonAreaHa(geometry);
  return {
    type: 'Feature',
    properties: {
      name,
      kategori,
      fclass,
      code: fclass === 'forest' ? 7201 : 7202,
      osm_id: `pemkot_sby_${idx + 1}`,
      kab_kota: 'Kota Surabaya',
      kecamatan: kecamatanName,
      luas_ha: luasHa,
      sumber: 'Inventarisasi Pemkot Surabaya',
    },
    geometry,
  };
}

function main() {
  const batasPath = path.join(DATA_DIR, 'batas_gerbangkertosusila.geojson');
  const rthPath = path.join(DATA_DIR, 'rth_gerbangkertosusila_lengkap.geojson');

  if (!fs.existsSync(batasPath) || !fs.existsSync(rthPath)) {
    throw new Error('File sumber batas_gerbangkertosusila.geojson atau rth_gerbangkertosusila_lengkap.geojson tidak ditemukan.');
  }

  const batasData = JSON.parse(fs.readFileSync(batasPath, 'utf8'));
  const sbyBoundary = batasData.features.find((f) => f.properties?.name === 'Kota Surabaya');
  if (!sbyBoundary) {
    throw new Error('Poligon batas Kota Surabaya tidak ditemukan.');
  }

  // 1. Triangulate Kota Surabaya boundary
  const sbyTriangles = [];
  if (sbyBoundary.geometry.type === 'Polygon') {
    sbyTriangles.push(...triangulateRing(sbyBoundary.geometry.coordinates[0]));
  } else if (sbyBoundary.geometry.type === 'MultiPolygon') {
    for (const poly of sbyBoundary.geometry.coordinates) {
      sbyTriangles.push(...triangulateRing(poly[0]));
    }
  }
  console.log(`Triangulasi batas Kota Surabaya: ${sbyTriangles.length} segitiga.`);

  // 2. Build 31 Kecamatan polygons via Voronoi clipping against Surabaya triangles
  const s2 = COS_LAT * COS_LAT;
  const kecamatanGeometries = new Map();

  for (let i = 0; i < KECAMATAN_BPS.length; i++) {
    const ki = KECAMATAN_BPS[i];
    const xi = ki.lng;
    const yi = ki.lat;
    const clippedPolys = [];

    for (const tri of sbyTriangles) {
      let poly = tri;
      for (let j = 0; j < KECAMATAN_BPS.length; j++) {
        if (i === j || poly.length === 0) continue;
        const kj = KECAMATAN_BPS[j];
        const xj = kj.lng;
        const yj = kj.lat;
        const a = 2 * s2 * (xj - xi);
        const b = 2 * (yj - yi);
        const c = s2 * (xj * xj - xi * xi) + (yj * yj - yi * yi);
        poly = clipPolygonHalfPlane(poly, a, b, c);
      }
      if (poly.length >= 3) {
        clippedPolys.push(poly);
      }
    }

    const rings = mergePolygonsToRings(clippedPolys);
    if (rings.length === 0) {
      throw new Error(`Gagal membentuk poligon kecamatan: ${ki.kecamatan}`);
    }
    const geometry =
      rings.length === 1
        ? { type: 'Polygon', coordinates: [rings[0]] }
        : { type: 'MultiPolygon', coordinates: rings.map((r) => [r]) };
    kecamatanGeometries.set(ki.kecamatan, geometry);
  }

  // 3. Filter, deduplicate, and spatial-join RTH Surabaya
  const rthRaw = JSON.parse(fs.readFileSync(rthPath, 'utf8'));
  const seenKeys = new Set();
  const sbyRthFeatures = [];

  const findKecamatanForPoint = (lng, lat) => {
    for (const k of KECAMATAN_BPS) {
      const geom = kecamatanGeometries.get(k.kecamatan);
      if (pointInGeometry(lng, lat, geom)) {
        return k.kecamatan;
      }
    }
    // Nearest seed fallback
    let best = KECAMATAN_BPS[0].kecamatan;
    let bestDist = Infinity;
    for (const k of KECAMATAN_BPS) {
      const d = s2 * (lng - k.lng) ** 2 + (lat - k.lat) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = k.kecamatan;
      }
    }
    return best;
  };

  for (const feat of rthRaw.features || []) {
    if (!feat.geometry) continue;
    const [cx, cy] = getCentroid(feat.geometry);
    const isKabSby = (feat.properties?.kab_kota || '').toLowerCase().includes('surabaya');
    const insideSby = pointInGeometry(cx, cy, sbyBoundary.geometry);
    if (!isKabSby && !insideSby) continue;
    // Also exclude out-of-bounds mis-tagged polygons far from Surabaya
    if (cy < -7.40 || cy > -7.14 || cx < 112.54 || cx > 112.89) continue;

    const kat = ['taman', 'mangrove', 'olahraga', 'pemakaman'].includes(feat.properties?.kategori)
      ? feat.properties.kategori
      : 'taman';
    const osmId = feat.properties?.osm_id ? `${feat.properties.osm_id}_${kat}` : null;
    if (osmId) {
      if (seenKeys.has(osmId)) continue;
      seenKeys.add(osmId);
    }

    const kecamatan = findKecamatanForPoint(cx, cy);
    const luasHa =
      typeof feat.properties?.luas_ha === 'number' && feat.properties.luas_ha > 0
        ? Math.round(feat.properties.luas_ha * 100) / 100
        : calculatePolygonAreaHa(feat.geometry);

    sbyRthFeatures.push({
      type: 'Feature',
      properties: {
        name: feat.properties?.name || '',
        kategori: kat,
        fclass: feat.properties?.fclass || 'park',
        code: feat.properties?.code || '',
        osm_id: feat.properties?.osm_id || '',
        kab_kota: 'Kota Surabaya',
        kecamatan,
        luas_ha: luasHa,
        sumber: 'OpenStreetMap',
      },
      geometry: feat.geometry,
    });
  }

  // Enrich with curated Pemkot Surabaya parks if not present by name
  const existingNames = new Set(
    sbyRthFeatures.map((f) => (f.properties.name || '').toLowerCase().trim()).filter(Boolean)
  );
  CURATED_SURABAYA_RTH.forEach((item, idx) => {
    const key = item.name.toLowerCase();
    if (!existingNames.has(key)) {
      const kec = findKecamatanForPoint(item.lng, item.lat);
      sbyRthFeatures.push(createCuratedPolygonFeature(item, idx, kec));
    }
  });

  // 4. Aggregate RTH metrics per Kecamatan
  const agg = new Map();
  for (const k of KECAMATAN_BPS) {
    agg.set(k.kecamatan, {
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

  for (const feat of sbyRthFeatures) {
    const kec = feat.properties.kecamatan;
    const stats = agg.get(kec);
    if (!stats) continue;
    const ha = feat.properties.luas_ha || 0;
    const kat = feat.properties.kategori;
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
  }

  const round2 = (n) => Math.round(n * 100) / 100;

  const kecamatanFeatures = KECAMATAN_BPS.map((k) => {
    const s = agg.get(k.kecamatan);
    const totalHa = round2(s.rth_taman_ha + s.rth_mangrove_ha + s.rth_olahraga_ha + s.rth_pemakaman_ha);
    const totalCount = s.count_taman + s.count_mangrove + s.count_olahraga + s.count_pemakaman;
    return {
      type: 'Feature',
      properties: {
        kecamatan: k.kecamatan,
        wilayah: k.wilayah,
        center_lat: k.lat,
        center_lng: k.lng,
        luas_wilayah_ha: k.luas_wilayah_ha,
        penduduk: k.penduduk,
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
      },
      geometry: kecamatanGeometries.get(k.kecamatan),
    };
  });

  // 5. Write clean Surabaya GeoJSON outputs
  fs.writeFileSync(
    path.join(DATA_DIR, 'kecamatan_surabaya.geojson'),
    JSON.stringify({ type: 'FeatureCollection', features: kecamatanFeatures })
  );
  fs.writeFileSync(
    path.join(DATA_DIR, 'rth_surabaya.geojson'),
    JSON.stringify({ type: 'FeatureCollection', features: sbyRthFeatures })
  );

  // 6. Remove old Gerbangkertosusila GeoJSON files
  const oldFiles = [
    'batas_gerbangkertosusila.geojson',
    'hutan_mangrove.geojson',
    'lapangan_olahraga.geojson',
    'olahraga_gerbangkertosusila.geojson',
    'pemakaman.geojson',
    'rth_gerbangkertosusila_final.geojson',
    'rth_gerbangkertosusila_lengkap.geojson',
    'taman_kota.geojson',
  ];
  for (const oldFile of oldFiles) {
    const target = path.join(DATA_DIR, oldFile);
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
      console.log(`Deleted old dataset: ${oldFile}`);
    }
  }

  // 7. Validation summary
  console.log(`\nGenerated kecamatan_surabaya.geojson: ${kecamatanFeatures.length} kecamatan`);
  console.log(`Generated rth_surabaya.geojson: ${sbyRthFeatures.length} RTH features`);
  for (const kf of kecamatanFeatures) {
    const p = kf.properties;
    const pct = ((p.total_rth_ha / p.luas_wilayah_ha) * 100).toFixed(2);
    console.log(
      ` - ${p.kecamatan.padEnd(18)} | Luas: ${String(p.luas_wilayah_ha).padStart(4)} ha | Penduduk: ${String(p.penduduk).padStart(6)} | RTH: ${String(p.total_rth_ha).padStart(6)} ha (${pct.padStart(5)}%) | Objek: ${p.jumlah_objek_rth}`
    );
  }
}

main();
