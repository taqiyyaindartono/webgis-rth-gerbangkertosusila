import fs from 'node:fs';
import path from 'node:path';

const OUT_PATH = path.join(process.cwd(), 'scripts', 'surabaya_kecamatan_real.geojson');

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'SIP-RTH-Surabaya-GIS-Project/1.0' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function main() {
  // List contents of id35_jawa_timur in JfrAziz/indonesia-district
  const jatimUrl =
    'https://api.github.com/repos/JfrAziz/indonesia-district/contents/id35_jawa_timur';
  const jatimItems = await fetchJson(jatimUrl);
  const sbyDir = jatimItems.find(
    (item) => item.name.includes('3578') || item.name.toLowerCase().includes('surabaya')
  );
  if (!sbyDir) {
    throw new Error(
      'Folder 3578 tidak ditemukan. Isi id35_jawa_timur: ' +
        jatimItems.map((i) => i.name).join(', ')
    );
  }
  console.log('Found Surabaya entry:', sbyDir.name, sbyDir.type, sbyDir.path);

  const features = [];

  if (sbyDir.type === 'file' && sbyDir.download_url) {
    const fc = await fetchJson(sbyDir.download_url);
    if (fc.features) features.push(...fc.features);
  } else {
    const subItems = await fetchJson(
      `https://api.github.com/repos/JfrAziz/indonesia-district/contents/${sbyDir.path}`
    );
    const geojsonFiles = subItems.filter((i) => i.name.endsWith('.geojson'));
    console.log(`Found ${geojsonFiles.length} kecamatan geojson files in ${sbyDir.path}`);

    // Download all 31 kecamatan files in parallel batches of 8
    for (let i = 0; i < geojsonFiles.length; i += 8) {
      const batch = geojsonFiles.slice(i, i + 8);
      const results = await Promise.all(
        batch.map(async (file) => {
          const data = await fetchJson(file.download_url);
          return { fileName: file.name, data };
        })
      );
      for (const { fileName, data } of results) {
        if (data.type === 'FeatureCollection' && Array.isArray(data.features)) {
          // If the file contains kelurahan polygons inside the kecamatan, preserve or tag them with kecamatan fileName
          for (const f of data.features) {
            features.push({
              ...f,
              properties: {
                ...(f.properties || {}),
                _source_file: fileName,
              },
            });
          }
        } else if (data.type === 'Feature') {
          features.push({
            ...data,
            properties: {
              ...(data.properties || {}),
              _source_file: fileName,
            },
          });
        }
      }
    }
  }

  fs.writeFileSync(OUT_PATH, JSON.stringify({ type: 'FeatureCollection', features }));
  console.log(`Saved ${features.length} features to ${OUT_PATH}`);
  console.log(
    'Sample properties:',
    features.slice(0, 5).map((f) => f.properties)
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
