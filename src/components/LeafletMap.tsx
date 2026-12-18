'use client';

import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  Marker,
  Circle,
  LayerGroup,
  ScaleControl,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import type { GeoJsonObject, Feature, FeatureCollection } from 'geojson';
import {
  Layers,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Tag,
  Radar,
} from 'lucide-react';
import {
  analyzeKecamatan,
  escapeHtml,
  STATUS_META,
  type ChoroplethMode,
  type KecamatanAnalysis,
  type KecamatanProperties,
  type SearchPlaceItem,
} from '@/lib/rthAnalysis';

const SURABAYA_BOUNDS: L.LatLngBoundsExpression = [
  [-7.42, 112.50],
  [-7.12, 112.92],
];

const DEFAULT_CENTER_DESKTOP: [number, number] = [-7.272, 112.715];
const DEFAULT_CENTER_MOBILE: [number, number] = [-7.272, 112.735];
const MIN_ZOOM = 11;
const MAX_ZOOM = 18;

const GENERIC_RTH_NAMES = new Set([
  'lapangan olahraga publik',
  'taman & ruang terbuka hijau',
  'hutan kota & sabuk hijau',
  'taman kota & alun-alun',
  'kawasan hutan lindung / mangrove',
  'rth pemakaman umum',
]);

const THEMATIC_STYLES = {
  taman: {
    fillColor: '#16a34a',
    color: '#14532d',
    weight: 1,
    opacity: 0.95,
    fillOpacity: 0.78,
    label: 'Taman Kota & Alun-Alun',
  },
  mangrove: {
    fillColor: '#115e59',
    color: '#042f2e',
    weight: 1,
    opacity: 0.95,
    fillOpacity: 0.78,
    label: 'Hutan Kota & Mangrove',
  },
  olahraga: {
    fillColor: '#d97706',
    color: '#78350f',
    weight: 1,
    opacity: 0.95,
    fillOpacity: 0.78,
    label: 'Lapangan Olahraga & Rekreasi',
  },
  pemakaman: {
    fillColor: '#0284c7',
    color: '#0c4a6e',
    weight: 1,
    opacity: 0.95,
    fillOpacity: 0.75,
    label: 'RTH Pemakaman',
  },
  hover: {
    weight: 2.5,
    color: '#ffffff',
    fillOpacity: 0.95,
  },
};

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}

function getDefaultView(): { center: [number, number]; zoom: number } {
  return isMobileViewport()
    ? { center: DEFAULT_CENTER_MOBILE, zoom: 11 }
    : { center: DEFAULT_CENTER_DESKTOP, zoom: 12 };
}

function getFeatureCentroidLatLng(feat: Feature): [number, number] | null {
  if (!feat.geometry || !('coordinates' in feat.geometry)) return null;
  let sumLng = 0;
  let sumLat = 0;
  let count = 0;
  const walk = (coords: unknown) => {
    if (!Array.isArray(coords) || coords.length === 0) return;
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      sumLng += coords[0];
      sumLat += coords[1];
      count++;
      return;
    }
    for (const c of coords) walk(c);
  };
  walk(feat.geometry.coordinates);
  return count > 0 ? [sumLat / count, sumLng / count] : null;
}

function calculateFeatureAreaHa(feat: Feature): number {
  if (typeof feat.properties?.luas_ha === 'number' && feat.properties.luas_ha > 0) {
    return feat.properties.luas_ha;
  }
  if (!feat.geometry) return 0;

  const latFactor = 111132;
  const lngFactor = 110420;

  const getRingArea = (ring: number[][]) => {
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

  let totalHa = 0;
  if (feat.geometry.type === 'Polygon') {
    totalHa += getRingArea(feat.geometry.coordinates[0]);
  } else if (feat.geometry.type === 'MultiPolygon') {
    feat.geometry.coordinates.forEach((poly) => {
      totalHa += getRingArea(poly[0]);
    });
  }
  return Math.round(totalHa * 100) / 100;
}

function getFeatureBounds(feature: Feature): L.LatLngBounds | null {
  try {
    const layer = L.geoJSON(feature);
    const bounds = layer.getBounds();
    return bounds.isValid() ? bounds : null;
  } catch {
    return null;
  }
}

function MapAutoResizer() {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
    const t1 = setTimeout(() => map.invalidateSize(), 150);
    const t2 = setTimeout(() => map.invalidateSize(), 500);

    const container = map.getContainer();
    if (typeof ResizeObserver !== 'undefined' && container) {
      const ro = new ResizeObserver(() => {
        map.invalidateSize();
      });
      ro.observe(container);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        ro.disconnect();
      };
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [map]);

  return null;
}

function MapController({
  onMapReady,
  target,
  selectedKecamatan,
  kecamatanBoundsMap,
  resetTrigger = 0,
  onZoomChange,
}: {
  onMapReady: (map: L.Map) => void;
  target: [number, number] | null;
  selectedKecamatan: string;
  kecamatanBoundsMap: Map<string, L.LatLngBounds>;
  resetTrigger?: number;
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    onMapReady(map);
    const handleZoom = () => onZoomChange(map.getZoom());
    map.on('zoomend', handleZoom);
    return () => {
      map.off('zoomend', handleZoom);
    };
  }, [map, onMapReady, onZoomChange]);

  useEffect(() => {
    if (target) {
      map.flyTo(target, 16, { duration: 1.0 });
    }
  }, [target, map]);

  const prevKecamatanRef = useRef(selectedKecamatan);

  useEffect(() => {
    const kecChanged = prevKecamatanRef.current !== selectedKecamatan;
    prevKecamatanRef.current = selectedKecamatan;
    if (target) return;

    if (selectedKecamatan === 'all') {
      if (!kecChanged) return;
      const def = getDefaultView();
      map.flyTo(def.center, def.zoom, { duration: 0.9 });
      return;
    }
    const bounds = kecamatanBoundsMap.get(selectedKecamatan);
    if (bounds) {
      const mobile = isMobileViewport();
      map.flyToBounds(bounds, {
        paddingTopLeft: mobile ? [20, 68] : [410, 56],
        paddingBottomRight: mobile ? [20, 96] : [320, 48],
        maxZoom: 14,
        duration: 0.95,
      });
    }
  }, [selectedKecamatan, kecamatanBoundsMap, map, target]);

  useEffect(() => {
    if (resetTrigger > 0) {
      const def = getDefaultView();
      map.flyTo(def.center, def.zoom, { duration: 0.9 });
    }
  }, [resetTrigger, map]);

  return null;
}

export interface LeafletMapProps {
  onFeatureSelect?: (properties: Record<string, unknown>) => void;
  flyToCoord?: [number, number] | null;
  selectedKecamatan?: string;
  onSelectKecamatan?: (kecamatan: string) => void;
  choroplethMode?: ChoroplethMode;
  onChoroplethModeChange?: (mode: ChoroplethMode) => void;
  resetViewTrigger?: number;
  onResetAll?: () => void;
  onKecamatanDataLoaded?: (analyses: KecamatanAnalysis[]) => void;
  onSearchIndexLoaded?: (items: SearchPlaceItem[]) => void;
  isSidebarOpen?: boolean;
}

export default function LeafletMap({
  onFeatureSelect,
  flyToCoord = null,
  selectedKecamatan = 'all',
  onSelectKecamatan,
  choroplethMode = 'uu26_persen',
  onChoroplethModeChange,
  resetViewTrigger = 0,
  onResetAll,
  onKecamatanDataLoaded,
  onSearchIndexLoaded,
  isSidebarOpen = true,
}: LeafletMapProps) {
  const initialView = useMemo(() => getDefaultView(), []);
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null);
  const [currentZoom, setCurrentZoom] = useState(initialView.zoom);
  const [rawTaman, setRawTaman] = useState<Feature[]>([]);
  const [rawMangrove, setRawMangrove] = useState<Feature[]>([]);
  const [rawOlahraga, setRawOlahraga] = useState<Feature[]>([]);
  const [rawPemakaman, setRawPemakaman] = useState<Feature[]>([]);
  const [kecamatanGeoJson, setKecamatanGeoJson] = useState<FeatureCollection | null>(null);
  const [analysisList, setAnalysisList] = useState<KecamatanAnalysis[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [activeBasemap, setActiveBasemap] = useState<'canvas' | 'street' | 'satellite'>('canvas');
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  // Permen PU 05/2008 service area buffer: 0 = Off, 300m = Skala RW, 500m = Skala Kelurahan
  const [serviceRadius, setServiceRadius] = useState<0 | 300 | 500>(0);
  const [visibleLayers, setVisibleLayers] = useState({
    taman: true,
    mangrove: true,
    olahraga: true,
    pemakaman: true,
  });
  // Collapse legend panel below lg (< 1024px) so search bar never collides on tablets/phones
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024
  );

  const onKecamatanDataLoadedRef = useRef(onKecamatanDataLoaded);
  useEffect(() => {
    onKecamatanDataLoadedRef.current = onKecamatanDataLoaded;
  }, [onKecamatanDataLoaded]);

  const onSearchIndexLoadedRef = useRef(onSearchIndexLoaded);
  useEffect(() => {
    onSearchIndexLoadedRef.current = onSearchIndexLoaded;
  }, [onSearchIndexLoaded]);

  useEffect(() => {
    let isMounted = true;

    async function loadSurabayaDatasets() {
      try {
        const [kecRes, rthRes] = await Promise.all([
          fetch('/data/kecamatan_surabaya.geojson'),
          fetch('/data/rth_surabaya.geojson'),
        ]);

        if (!kecRes.ok) {
          throw new Error('Gagal mengambil data batas 31 kecamatan Surabaya.');
        }
        if (!rthRes.ok) {
          throw new Error('Gagal mengambil data spasial RTH Kota Surabaya.');
        }

        const kecData: FeatureCollection = await kecRes.json();
        const rthData: FeatureCollection = await rthRes.json();

        const tamanFeats: Feature[] = [];
        const mangroveFeats: Feature[] = [];
        const olahragaFeats: Feature[] = [];
        const pemakamanFeats: Feature[] = [];
        const searchItems: SearchPlaceItem[] = [];
        const seenRthSearch = new Set<string>();

        (rthData.features || []).forEach((feat, idx) => {
          const kat = (feat.properties?.kategori as string) || 'taman';
          if (kat === 'mangrove') mangroveFeats.push(feat);
          else if (kat === 'olahraga') olahragaFeats.push(feat);
          else if (kat === 'pemakaman') pemakamanFeats.push(feat);
          else tamanFeats.push(feat);

          const rawName = ((feat.properties?.name as string) || '').trim();
          const kec = ((feat.properties?.kecamatan as string) || '').trim();
          const normName = rawName.toLowerCase();
          if (rawName && !GENERIC_RTH_NAMES.has(normName)) {
            const dedupKey = `${normName}::${kec.toLowerCase()}`;
            if (!seenRthSearch.has(dedupKey)) {
              const centroid = getFeatureCentroidLatLng(feat);
              if (centroid) {
                seenRthSearch.add(dedupKey);
                searchItems.push({
                  id: `rth-${idx}`,
                  label: rawName,
                  sublabel: `Kec. ${kec || 'Surabaya'} · ${
                    kat === 'mangrove'
                      ? 'Hutan/Mangrove'
                      : kat === 'olahraga'
                      ? 'Olahraga'
                      : kat === 'pemakaman'
                      ? 'Pemakaman'
                      : 'Taman Kota'
                  }`,
                  type: 'rth',
                  kecamatan: kec || 'all',
                  kategori: kat,
                  coords: centroid,
                });
              }
            }
          }
        });

        const analyses = (kecData.features || []).map((f) =>
          analyzeKecamatan(f.properties as unknown as KecamatanProperties)
        );

        if (isMounted) {
          setKecamatanGeoJson(kecData);
          setAnalysisList(analyses);
          setRawTaman(tamanFeats);
          setRawMangrove(mangroveFeats);
          setRawOlahraga(olahragaFeats);
          setRawPemakaman(pemakamanFeats);
          onKecamatanDataLoadedRef.current?.(analyses);
          onSearchIndexLoadedRef.current?.(searchItems);
        }
      } catch (err: unknown) {
        if (isMounted) {
          console.error('Error fetching Surabaya GeoJSON:', err);
          setFetchError(err instanceof Error ? err.message : 'Gagal memuat data GeoJSON Surabaya');
        }
      }
    }

    loadSurabayaDatasets();
    return () => {
      isMounted = false;
    };
  }, []);

  const analysisMap = useMemo(() => {
    const map = new Map<string, KecamatanAnalysis>();
    for (const a of analysisList) {
      map.set(a.kecamatan, a);
    }
    return map;
  }, [analysisList]);

  const kecamatanBoundsMap = useMemo(() => {
    const map = new Map<string, L.LatLngBounds>();
    if (!kecamatanGeoJson) return map;
    for (const f of kecamatanGeoJson.features) {
      const name = f.properties?.kecamatan as string | undefined;
      if (!name) continue;
      const b = getFeatureBounds(f);
      if (b) map.set(name, b);
    }
    return map;
  }, [kecamatanGeoJson]);

  const isMatchKecamatan = useCallback(
    (f: Feature) => {
      if (!selectedKecamatan || selectedKecamatan === 'all') return true;
      return f.properties?.kecamatan === selectedKecamatan;
    },
    [selectedKecamatan]
  );

  const tamanFeatures = useMemo(() => rawTaman.filter(isMatchKecamatan), [rawTaman, isMatchKecamatan]);
  const mangroveFeatures = useMemo(() => rawMangrove.filter(isMatchKecamatan), [rawMangrove, isMatchKecamatan]);
  const olahragaFeatures = useMemo(() => rawOlahraga.filter(isMatchKecamatan), [rawOlahraga, isMatchKecamatan]);
  const pemakamanFeatures = useMemo(() => rawPemakaman.filter(isMatchKecamatan), [rawPemakaman, isMatchKecamatan]);

  // Centroids of parks for Permen PU 05/2008 service area buffer (300m / 500m)
  const tamanCentroids = useMemo(() => {
    if (serviceRadius === 0) return [];
    const pts: Array<{ key: string; center: [number, number] }> = [];
    tamanFeatures.forEach((feat, idx) => {
      const c = getFeatureCentroidLatLng(feat);
      if (c) pts.push({ key: `buf-${idx}-${c[0].toFixed(4)}-${c[1].toFixed(4)}`, center: c });
    });
    return pts;
  }, [tamanFeatures, serviceRadius]);

  const tamanData = useMemo(
    () => (tamanFeatures.length > 0 ? ({ type: 'FeatureCollection', features: tamanFeatures } as GeoJsonObject) : null),
    [tamanFeatures]
  );
  const mangroveData = useMemo(
    () => (mangroveFeatures.length > 0 ? ({ type: 'FeatureCollection', features: mangroveFeatures } as GeoJsonObject) : null),
    [mangroveFeatures]
  );
  const olahragaData = useMemo(
    () => (olahragaFeatures.length > 0 ? ({ type: 'FeatureCollection', features: olahragaFeatures } as GeoJsonObject) : null),
    [olahragaFeatures]
  );
  const pemakamanData = useMemo(
    () => (pemakamanFeatures.length > 0 ? ({ type: 'FeatureCollection', features: pemakamanFeatures } as GeoJsonObject) : null),
    [pemakamanFeatures]
  );

  const handleZoomIn = useCallback(() => {
    if (mapInstance) mapInstance.zoomIn();
  }, [mapInstance]);

  const handleZoomOut = useCallback(() => {
    if (mapInstance) mapInstance.zoomOut();
  }, [mapInstance]);

  const handleResetView = useCallback(() => {
    if (mapInstance) {
      const def = getDefaultView();
      mapInstance.flyTo(def.center, def.zoom, { duration: 0.9 });
    }
    if (onResetAll) onResetAll();
  }, [mapInstance, onResetAll]);

  const createPopupContent = useCallback(
    (props: Record<string, unknown>, theme: { fillColor: string; label: string }, areaHa: number) => {
      const rawName = (props.name as string)?.trim();
      const fclass = (props.fclass as string) || '';
      const kecamatan = (props.kecamatan as string) || 'Kota Surabaya';
      const sumber = (props.sumber as string) || 'OpenStreetMap';
      const osmId = props.osm_id || '-';

      let name = rawName;
      if (!name) {
        if (fclass === 'forest') name = 'Kawasan Hutan / Sabuk Hijau RTH';
        else if (fclass === 'park') name = 'Taman Kota / Ruang Terbuka Hijau';
        else if (fclass === 'cemetery') name = 'RTH Pemakaman Publik';
        else if (fclass === 'grass') name = 'Lapangan Terbuka Hijau';
        else if (fclass === 'recreation_ground') name = 'Fasilitas Olahraga & Rekreasi Publik';
        else if (fclass === 'meadow') name = 'Padang Terbuka Alami';
        else name = theme.label;
      }

      const displayLuas = areaHa > 0 ? `${areaHa.toLocaleString('id-ID')} Ha` : '-';
      const safeName = escapeHtml(name);
      const safeKec = escapeHtml(kecamatan);
      const safeFclass = escapeHtml(fclass || 'RTH Publik');
      const safeSumber = escapeHtml(sumber);
      const safeOsmId = escapeHtml(String(osmId));

      return `
        <div style="font-family: 'Inter', system-ui, sans-serif; min-width: 245px; max-width: 300px; padding: 2px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="width: 8px; height: 8px; border-radius: 50%; background-color: ${theme.fillColor}; display: inline-block;"></span>
              <span style="font-size: 11px; font-weight: 600; color: #334155;">${escapeHtml(theme.label)}</span>
            </div>
            <span style="font-size: 10px; padding: 1px 6px; border-radius: 4px; background: #ecfdf5; color: #047857; font-weight: 600; border: 1px solid #a7f3d0;">Kec. ${safeKec}</span>
          </div>

          <h3 style="font-size: 13px; font-weight: 600; color: #0f172a; margin: 0 0 6px 0; line-height: 1.35;">${safeName}</h3>

          <div style="display: flex; flex-direction: column; gap: 4px; font-size: 11px; color: #475569;">
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748b;">Kecamatan:</span>
              <span style="font-weight: 600; color: #0f172a;">${safeKec}, Surabaya</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748b;">Estimasi luas:</span>
              <span style="font-weight: 600; font-family: 'JetBrains Mono', monospace; color: #047857;">${displayLuas}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748b;">Klasifikasi:</span>
              <span style="font-weight: 500; color: #1e293b;">${safeFclass}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748b;">Sumber:</span>
              <span style="font-weight: 500; color: #1e293b;">${safeSumber}</span>
            </div>
            <div style="margin-top: 4px; padding-top: 5px; border-top: 1px solid #f1f5f9;">
              <code style="display: inline-block; background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 1px 5px; border-radius: 4px; font-size: 9.5px; color: #334155;">id:${safeOsmId}</code>
            </div>
          </div>
        </div>
      `;
    },
    []
  );

  const bindRthFeatureEvents = useCallback(
    (
      feature: Feature,
      layer: L.Layer,
      defaultStyle: {
        fillColor: string;
        color: string;
        weight: number;
        opacity: number;
        fillOpacity: number;
        label: string;
      }
    ) => {
      const props = (feature.properties || {}) as Record<string, unknown>;
      const areaHa =
        typeof props.luas_ha === 'number' && props.luas_ha > 0
          ? props.luas_ha
          : calculateFeatureAreaHa(feature);

      const popupHtml = createPopupContent(props, defaultStyle, areaHa);
      layer.bindPopup(popupHtml, {
        maxWidth: 330,
        className: 'custom-leaflet-popup',
      });

      layer.on({
        mouseover: (e: L.LeafletMouseEvent) => {
          const targetLayer = e.target as L.Path;
          targetLayer.setStyle({
            weight: THEMATIC_STYLES.hover.weight,
            color: THEMATIC_STYLES.hover.color,
            fillOpacity: THEMATIC_STYLES.hover.fillOpacity,
          });
          if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
            targetLayer.bringToFront();
          }
        },
        mouseout: (e: L.LeafletMouseEvent) => {
          const targetLayer = e.target as L.Path;
          targetLayer.setStyle({
            fillColor: defaultStyle.fillColor,
            color: defaultStyle.color,
            weight: defaultStyle.weight,
            opacity: defaultStyle.opacity,
            fillOpacity: defaultStyle.fillOpacity,
          });
        },
        click: () => {
          if (onFeatureSelect) onFeatureSelect(props);
        },
      });
    },
    [createPopupContent, onFeatureSelect]
  );

  const getKecamatanStyle = useCallback(
    (feature?: Feature) => {
      const kecName = (feature?.properties?.kecamatan as string) || '';
      const analysis = analysisMap.get(kecName);
      const isSelected = selectedKecamatan !== 'all' && kecName === selectedKecamatan;
      const isSatellite = activeBasemap === 'satellite';

      if (choroplethMode === 'none' || !analysis) {
        return {
          color: isSelected ? '#0284c7' : isSatellite ? '#f8fafc' : '#475569',
          weight: isSelected ? 2.8 : 1.15,
          opacity: isSelected ? 1 : 0.75,
          dashArray: isSelected ? undefined : '4 4',
          fillColor: '#0284c7',
          fillOpacity: isSelected ? 0.1 : 0,
        };
      }

      const status =
        choroplethMode === 'permen_kapita' ? analysis.statusKapita : analysis.status;
      const meta = STATUS_META[status];

      return {
        color: isSelected ? '#0f172a' : '#ffffff',
        weight: isSelected ? 3 : 1.3,
        opacity: isSelected ? 1 : 0.9,
        fillColor: meta.fillColor,
        fillOpacity: isSelected ? 0.44 : selectedKecamatan === 'all' ? 0.34 : 0.14,
      };
    },
    [analysisMap, selectedKecamatan, activeBasemap, choroplethMode]
  );

  const bindKecamatanEvents = useCallback(
    (feature: Feature, layer: L.Layer) => {
      const kecName = (feature.properties?.kecamatan as string) || '';
      const analysis = analysisMap.get(kecName);
      if (!analysis) return;

      const status =
        choroplethMode === 'permen_kapita' ? analysis.statusKapita : analysis.status;
      const meta = STATUS_META[status];
      const defisitText =
        analysis.selisih20PersenHa >= 0
          ? `+${analysis.selisih20PersenHa.toLocaleString('id-ID')} Ha (Surplus)`
          : `${analysis.selisih20PersenHa.toLocaleString('id-ID')} Ha (Defisit)`;

      const tooltipHtml = `
        <div style="font-family: 'Inter', system-ui, sans-serif; min-width: 210px; padding: 3px 2px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:5px; padding-bottom:4px; border-bottom:1px solid #e2e8f0;">
            <div>
              <strong style="font-size:12.5px; color:#0f172a; display:block;">Kec. ${escapeHtml(analysis.kecamatan)}</strong>
              <span style="font-size:10px; color:#64748b;">${escapeHtml(analysis.wilayah)} · ${analysis.jumlah_kelurahan || 0} Kel</span>
            </div>
            <span style="font-size:10px; font-weight:700; color:${meta.color}; background:${meta.fillColor}20; border:1px solid ${meta.fillColor}40; padding:1px 6px; border-radius:99px;">${escapeHtml(meta.shortLabel)}</span>
          </div>
          <div style="font-size:11px; color:#334155; line-height:1.5;">
            <div style="display:flex; justify-content:space-between; gap:10px;">
              <span style="color:#64748b;">RTH Eksisting:</span>
              <b>${analysis.total_rth_ha.toLocaleString('id-ID')} Ha (${analysis.persenRth}%)</b>
            </div>
            <div style="display:flex; justify-content:space-between; gap:10px;">
              <span style="color:#64748b;">Target 20% UU:</span>
              <b>${analysis.target20PersenHa.toLocaleString('id-ID')} Ha</b>
            </div>
            <div style="display:flex; justify-content:space-between; gap:10px;">
              <span style="color:#64748b;">Selisih:</span>
              <b style="color:${analysis.selisih20PersenHa >= 0 ? '#047857' : '#dc2626'}">${defisitText}</b>
            </div>
            <div style="display:flex; justify-content:space-between; gap:10px;">
              <span style="color:#64748b;">Per Kapita:</span>
              <b>${analysis.rthPerKapitaM2.toLocaleString('id-ID')} m²/jiwa</b>
            </div>
          </div>
          <div style="margin-top:5px; font-size:9.5px; color:#0284c7; font-weight:500;">
            Klik poligon untuk analisis &amp; simulasi →
          </div>
        </div>
      `;

      layer.bindTooltip(tooltipHtml, {
        sticky: true,
        direction: 'top',
        opacity: 0.98,
        className: 'kecamatan-tooltip',
      });

      layer.on({
        mouseover: (e: L.LeafletMouseEvent) => {
          const targetLayer = e.target as L.Path;
          targetLayer.setStyle({
            weight: 2.8,
            color: '#0f172a',
            fillOpacity: choroplethMode === 'none' ? 0.14 : 0.48,
          });
        },
        mouseout: (e: L.LeafletMouseEvent) => {
          const targetLayer = e.target as L.Path;
          targetLayer.setStyle(getKecamatanStyle(feature));
        },
        click: () => {
          if (onSelectKecamatan) {
            onSelectKecamatan(kecName);
          }
        },
      });
    },
    [analysisMap, choroplethMode, getKecamatanStyle, onSelectKecamatan]
  );

  const kecamatanLabelMarkers = useMemo(() => {
    if (!showLabels || !showBoundaries) return null;
    return analysisList
      .filter((a) => currentZoom >= 12 || selectedKecamatan === a.kecamatan)
      .map((a) => {
        const isSelected = selectedKecamatan === a.kecamatan;
        const valText =
          choroplethMode === 'permen_kapita'
            ? `${a.rthPerKapitaM2.toLocaleString('id-ID')} m²`
            : `${a.persenRth.toLocaleString('id-ID')}%`;
        const icon = L.divIcon({
          className: 'kec-map-label',
          html: `<div class="kec-label-pill ${isSelected ? 'kec-label-selected' : ''}">
            <span>${escapeHtml(a.kecamatan)}</span>
            ${currentZoom >= 13 || isSelected ? `<span class="kec-label-val">${valText}</span>` : ''}
          </div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });
        return (
          <Marker
            key={`lbl-${a.kecamatan}-${isSelected}-${choroplethMode}-${currentZoom >= 13}`}
            position={[a.center_lat, a.center_lng]}
            icon={icon}
            interactive={false}
          />
        );
      });
  }, [analysisList, showLabels, showBoundaries, currentZoom, selectedKecamatan, choroplethMode]);

  return (
    <div className="relative w-full h-full min-h-[400px]">
      {fetchError && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[1000] bg-red-700 text-white text-xs px-3.5 py-1.5 rounded-lg border border-red-800 shadow-md">
          Perhatian: {fetchError}
        </div>
      )}

      <MapContainer
        center={initialView.center}
        zoom={initialView.zoom}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        maxBounds={SURABAYA_BOUNDS}
        maxBoundsViscosity={0.9}
        preferCanvas={true}
        scrollWheelZoom={true}
        zoomControl={false}
        className="w-full h-full z-0 outline-none bg-[#e8edf2]"
        style={{ width: '100%', height: '100%' }}
      >
        <MapAutoResizer />
        <MapController
          onMapReady={setMapInstance}
          target={flyToCoord}
          selectedKecamatan={selectedKecamatan}
          kecamatanBoundsMap={kecamatanBoundsMap}
          resetTrigger={resetViewTrigger}
          onZoomChange={setCurrentZoom}
        />
        <ScaleControl position="bottomright" imperial={false} />

        {activeBasemap === 'canvas' && (
          <>
            <TileLayer
              attribution="Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
              maxNativeZoom={16}
              maxZoom={18}
            />
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
              maxNativeZoom={16}
              maxZoom={18}
              opacity={0.75}
            />
          </>
        )}
        {activeBasemap === 'street' && (
          <TileLayer
            attribution="Tiles &copy; Esri &mdash; Source: Esri, DeLorme, NAVTEQ, USGS, Intermap, iPC, NRCAN, METI, TomTom"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
            maxZoom={18}
          />
        )}
        {activeBasemap === 'satellite' && (
          <>
            <TileLayer
              attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, USDA, USGS"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              maxZoom={18}
            />
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
              maxZoom={18}
              opacity={0.8}
            />
          </>
        )}

        {/* 31 Official HDX-BPS Kecamatan Boundaries & Choropleth */}
        {showBoundaries && kecamatanGeoJson ? (
          <GeoJSON
            key={`layer-kecamatan-${selectedKecamatan}-${activeBasemap}-${choroplethMode}`}
            data={kecamatanGeoJson}
            style={(feature) => getKecamatanStyle(feature as Feature)}
            onEachFeature={bindKecamatanEvents}
          />
        ) : null}

        {/* Service Area Buffer Layer (Permen PU 05/2008: 300m RW / 500m Kelurahan) */}
        {serviceRadius > 0 && tamanCentroids.length > 0 ? (
          <LayerGroup key={`buffer-${serviceRadius}-${selectedKecamatan}`}>
            {tamanCentroids.map((pt) => (
              <Circle
                key={pt.key}
                center={pt.center}
                radius={serviceRadius}
                interactive={false}
                pathOptions={{
                  color: '#059669',
                  weight: 1,
                  dashArray: '3 3',
                  fillColor: '#10b981',
                  fillOpacity: 0.14,
                }}
              />
            ))}
          </LayerGroup>
        ) : null}

        {/* RTH Layer 1: Taman Kota & Alun-Alun */}
        {visibleLayers.taman && tamanData ? (
          <GeoJSON
            key={`layer-taman-${selectedKecamatan}`}
            data={tamanData}
            style={() => ({
              fillColor: THEMATIC_STYLES.taman.fillColor,
              color: THEMATIC_STYLES.taman.color,
              weight: THEMATIC_STYLES.taman.weight,
              opacity: THEMATIC_STYLES.taman.opacity,
              fillOpacity: THEMATIC_STYLES.taman.fillOpacity,
            })}
            onEachFeature={(feat, layer) =>
              bindRthFeatureEvents(feat, layer, THEMATIC_STYLES.taman)
            }
          />
        ) : null}

        {/* RTH Layer 2: Hutan Kota & Mangrove */}
        {visibleLayers.mangrove && mangroveData ? (
          <GeoJSON
            key={`layer-mangrove-${selectedKecamatan}`}
            data={mangroveData}
            style={() => ({
              fillColor: THEMATIC_STYLES.mangrove.fillColor,
              color: THEMATIC_STYLES.mangrove.color,
              weight: THEMATIC_STYLES.mangrove.weight,
              opacity: THEMATIC_STYLES.mangrove.opacity,
              fillOpacity: THEMATIC_STYLES.mangrove.fillOpacity,
            })}
            onEachFeature={(feat, layer) =>
              bindRthFeatureEvents(feat, layer, THEMATIC_STYLES.mangrove)
            }
          />
        ) : null}

        {/* RTH Layer 3: Lapangan Olahraga */}
        {visibleLayers.olahraga && olahragaData ? (
          <GeoJSON
            key={`layer-olahraga-${selectedKecamatan}`}
            data={olahragaData}
            style={() => ({
              fillColor: THEMATIC_STYLES.olahraga.fillColor,
              color: THEMATIC_STYLES.olahraga.color,
              weight: THEMATIC_STYLES.olahraga.weight,
              opacity: THEMATIC_STYLES.olahraga.opacity,
              fillOpacity: THEMATIC_STYLES.olahraga.fillOpacity,
            })}
            onEachFeature={(feat, layer) =>
              bindRthFeatureEvents(feat, layer, THEMATIC_STYLES.olahraga)
            }
          />
        ) : null}

        {/* RTH Layer 4: Pemakaman */}
        {visibleLayers.pemakaman && pemakamanData ? (
          <GeoJSON
            key={`layer-pemakaman-${selectedKecamatan}`}
            data={pemakamanData}
            style={() => ({
              fillColor: THEMATIC_STYLES.pemakaman.fillColor,
              color: THEMATIC_STYLES.pemakaman.color,
              weight: THEMATIC_STYLES.pemakaman.weight,
              opacity: THEMATIC_STYLES.pemakaman.opacity,
              fillOpacity: THEMATIC_STYLES.pemakaman.fillOpacity,
            })}
            onEachFeature={(feat, layer) =>
              bindRthFeatureEvents(feat, layer, THEMATIC_STYLES.pemakaman)
            }
          />
        ) : null}

        {kecamatanLabelMarkers}
      </MapContainer>

      {/* Top-Left Zoom Controls (below search bar on mobile, beside sidebar on desktop) */}
      <div
        className={`absolute z-[900] pointer-events-auto transition-all duration-300 ease-out ${
          isSidebarOpen
            ? 'top-16 left-3 md:top-4 md:left-[412px]'
            : 'top-16 left-3 md:top-16 md:left-4'
        }`}
      >
        <div className="flex flex-col bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-[0_4px_16px_rgba(15,23,42,0.08)] overflow-hidden">
          <button
            type="button"
            onClick={handleZoomIn}
            className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-100 border-b border-slate-200/80 transition-colors cursor-pointer select-none"
            title="Perbesar Peta"
            aria-label="Zoom in"
          >
            <span className="text-lg font-medium leading-none">+</span>
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-100 border-b border-slate-200/80 transition-colors cursor-pointer select-none"
            title="Perkecil Peta"
            aria-label="Zoom out"
          >
            <span className="text-lg font-medium leading-none">&minus;</span>
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer select-none"
            title="Reset Tampilan Seluruh Surabaya"
            aria-label="Reset tampilan Surabaya"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Top-Right Layers, Choropleth, Service Area Buffer & Legend Panel */}
      <div className="absolute top-3 right-3 md:top-4 md:right-4 z-[900] pointer-events-auto">
        {isPanelCollapsed ? (
          <button
            onClick={() => setIsPanelCollapsed(false)}
            className="flex items-center gap-1.5 px-3 py-2 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-[0_4px_16px_rgba(15,23,42,0.08)] text-xs font-semibold text-slate-800 hover:bg-white transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-emerald-700" />
            <span className="hidden sm:inline">Peta &amp; Legenda</span>
            <span className="sm:hidden">Legenda</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>
        ) : (
          <div className="w-[calc(100vw-24px)] sm:w-76 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl shadow-[0_10px_30px_rgba(15,23,42,0.10)] overflow-hidden text-xs text-slate-800">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200/80 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-emerald-700" />
                <span className="font-semibold text-slate-900">Kontrol Peta &amp; Legenda</span>
              </div>
              <button
                onClick={() => setIsPanelCollapsed(true)}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer"
                aria-label="Ciutkan panel"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 space-y-3.5 max-h-[calc(100vh-110px)] overflow-y-auto">
              {/* Choropleth Mode Switcher */}
              <div>
                <div className="text-[11px] font-semibold text-slate-600 mb-1.5">
                  Mode Choropleth Kecamatan
                </div>
                <div className="grid grid-cols-3 p-0.5 bg-slate-100 rounded-lg border border-slate-200/70">
                  <button
                    onClick={() => onChoroplethModeChange?.('uu26_persen')}
                    className={`py-1.5 px-1.5 text-[11px] rounded-md transition-all text-center cursor-pointer ${
                      choroplethMode === 'uu26_persen'
                        ? 'bg-white text-emerald-800 shadow-sm font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Target 20%
                  </button>
                  <button
                    onClick={() => onChoroplethModeChange?.('permen_kapita')}
                    className={`py-1.5 px-1.5 text-[11px] rounded-md transition-all text-center cursor-pointer ${
                      choroplethMode === 'permen_kapita'
                        ? 'bg-white text-emerald-800 shadow-sm font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    m&sup2;/Jiwa
                  </button>
                  <button
                    onClick={() => onChoroplethModeChange?.('none')}
                    className={`py-1.5 px-1.5 text-[11px] rounded-md transition-all text-center cursor-pointer ${
                      choroplethMode === 'none'
                        ? 'bg-white text-emerald-800 shadow-sm font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Poligon RTH
                  </button>
                </div>

                {choroplethMode !== 'none' && (
                  <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10.5px] p-2 rounded-lg bg-slate-50 border border-slate-200/70">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-sm bg-[#10b981] flex-shrink-0 border border-emerald-700/20" />
                      <span className="text-slate-700 font-medium">
                        {choroplethMode === 'uu26_persen' ? 'Terpenuhi (≥20%)' : 'Terpenuhi (≥20 m²)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-sm bg-[#f59e0b] flex-shrink-0 border border-amber-700/20" />
                      <span className="text-slate-700 font-medium">
                        {choroplethMode === 'uu26_persen' ? 'Mendekati (10–20%)' : 'Mendekati (10–20 m²)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-sm bg-[#f97316] flex-shrink-0 border border-orange-700/20" />
                      <span className="text-slate-700 font-medium">
                        {choroplethMode === 'uu26_persen' ? 'Kurang (5–10%)' : 'Kurang (5–10 m²)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-sm bg-[#ef4444] flex-shrink-0 border border-red-700/20" />
                      <span className="text-slate-700 font-medium">
                        {choroplethMode === 'uu26_persen' ? 'Kritis (<5%)' : 'Kritis (<5 m²)'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Service Area Buffer Toggle (Permen PU 05/2008) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                    <Radar className="w-3 h-3 text-emerald-700" />
                    Radius Jangkauan Taman
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">Permen PU 05/08</span>
                </div>
                <div className="grid grid-cols-3 p-0.5 bg-slate-100 rounded-lg border border-slate-200/70">
                  {(
                    [
                      { val: 0, label: 'Mati' },
                      { val: 300, label: '300m RW' },
                      { val: 500, label: '500m Kel' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.val}
                      onClick={() => setServiceRadius(opt.val)}
                      className={`py-1.5 px-1.5 text-[11px] rounded-md transition-all text-center cursor-pointer ${
                        serviceRadius === opt.val
                          ? 'bg-white text-emerald-800 shadow-sm font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {serviceRadius > 0 && (
                  <p className="mt-1.5 text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200/80 rounded-md px-2 py-1 leading-snug">
                    Lingkaran hijau = cakupan <b>{tamanCentroids.length} taman</b> ({serviceRadius} m). Area di luar lingkaran menunjukkan <b>blank spot</b> layanan taman.
                  </p>
                )}
              </div>

              {/* Basemap Switcher */}
              <div>
                <div className="text-[11px] font-semibold text-slate-600 mb-1.5">Peta Dasar</div>
                <div className="grid grid-cols-3 p-0.5 bg-slate-100 rounded-lg border border-slate-200/70">
                  {(
                    [
                      { id: 'canvas', label: 'Ringkas' },
                      { id: 'street', label: 'Jalan' },
                      { id: 'satellite', label: 'Satelit' },
                    ] as const
                  ).map((bm) => (
                    <button
                      key={bm.id}
                      onClick={() => setActiveBasemap(bm.id)}
                      className={`py-1.5 px-2 text-[11px] rounded-md transition-all text-center cursor-pointer ${
                        activeBasemap === bm.id
                          ? 'bg-white text-slate-900 shadow-sm font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {bm.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* RTH Category Layers */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-slate-600">Lapisan Tematik RTH</span>
                  <button
                    onClick={() => {
                      const allActive = Object.values(visibleLayers).every(Boolean);
                      setVisibleLayers({
                        taman: !allActive,
                        mangrove: !allActive,
                        olahraga: !allActive,
                        pemakaman: !allActive,
                      });
                    }}
                    className="text-[11px] font-medium text-emerald-700 hover:underline cursor-pointer"
                  >
                    {Object.values(visibleLayers).every(Boolean) ? 'Sembunyikan' : 'Tampilkan'}
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {(
                    [
                      { key: 'taman', count: tamanFeatures.length, style: THEMATIC_STYLES.taman, sub: 'Taman kota & alun-alun' },
                      { key: 'mangrove', count: mangroveFeatures.length, style: THEMATIC_STYLES.mangrove, sub: 'Hutan kota & mangrove' },
                      { key: 'olahraga', count: olahragaFeatures.length, style: THEMATIC_STYLES.olahraga, sub: 'Stadion & lapangan' },
                      { key: 'pemakaman', count: pemakamanFeatures.length, style: THEMATIC_STYLES.pemakaman, sub: 'Pemakaman umum' },
                    ] as const
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between py-1.5 hover:bg-slate-50 rounded-md px-1 -mx-1 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={visibleLayers[item.key]}
                          onChange={(e) =>
                            setVisibleLayers((prev) => ({ ...prev, [item.key]: e.target.checked }))
                          }
                          className="rounded border-slate-300 accent-emerald-700 cursor-pointer"
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: item.style.fillColor }}
                        />
                        <div>
                          <div className="font-medium text-slate-800 leading-tight">
                            {item.style.label}
                          </div>
                          <div className="text-[10px] text-slate-500">{item.sub}</div>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-slate-600 tabular-nums">
                        {item.count.toLocaleString('id-ID')}
                      </span>
                    </label>
                  ))}

                  <label className="flex items-center justify-between py-1.5 hover:bg-slate-50 rounded-md px-1 -mx-1 cursor-pointer transition-colors">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={showBoundaries}
                        onChange={(e) => setShowBoundaries(e.target.checked)}
                        className="rounded border-slate-300 accent-emerald-700 cursor-pointer"
                      />
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0 border-2 border-slate-600" />
                      <div>
                        <div className="font-medium text-slate-800 leading-tight">
                          Batas 31 Kecamatan (BPS)
                        </div>
                        <div className="text-[10px] text-slate-500">Klik kecamatan untuk analisis</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-slate-600 tabular-nums">31</span>
                  </label>

                  <label className="flex items-center justify-between py-1.5 hover:bg-slate-50 rounded-md px-1 -mx-1 cursor-pointer transition-colors">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={showLabels}
                        onChange={(e) => setShowLabels(e.target.checked)}
                        className="rounded border-slate-300 accent-emerald-700 cursor-pointer"
                      />
                      <Tag className="w-3 h-3 text-slate-500 flex-shrink-0" />
                      <div>
                        <div className="font-medium text-slate-800 leading-tight">
                          Label Nama Kecamatan
                        </div>
                        <div className="text-[10px] text-slate-500">Tampil otomatis pada peta</div>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span>Batas: HDX-BPS 3578</span>
                <span>154 Kelurahan</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
