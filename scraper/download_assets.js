const fs = require('fs');
const path = require('path');

async function run() {
  const chunks = new Set();
  const baseUrl = 'https://hermes-doc.aigc.green';
  const dist = path.resolve(__dirname, '../dist');

  function scan(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const p = path.join(dir, file);
      if (fs.statSync(p).isDirectory()) {
        scan(p);
      } else if (file === 'index.html') {
        const content = fs.readFileSync(p, 'utf8');
        // Catch all /assets/ references
        const matches = content.match(/\/assets\/[a-zA-Z0-9.\-_/]+\.[a-z0-9]+/g);
        if (matches) {
          matches.forEach(m => chunks.add(m));
        }
        // Catch all /img/ references
        const imgMatches = content.match(/\/img\/[a-zA-Z0-9.\-_/]+\.[a-z0-9]+/g);
        if (imgMatches) {
          imgMatches.forEach(m => chunks.add(m));
        }
      }
    }
  }

  scan(dist);
  console.log(`Found ${chunks.size} assets to check`);

  for (const asset of chunks) {
    const url = baseUrl + asset;
    // Relative path in dist
    const relPath = asset.startsWith('/') ? asset.substring(1) : asset;
    const dest = path.join(dist, relPath);

    if (!fs.existsSync(dest)) {
      console.log(`Downloading missing asset: ${asset}`);
      const dir = path.dirname(dest);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      try {
        const res = await fetch(url);
        if (res.ok) {
          const buffer = await res.arrayBuffer();
          fs.writeFileSync(dest, Buffer.from(buffer));
        } else {
          console.error(`Failed to download ${url}: ${res.status}`);
        }
      } catch (e) {
        console.error(`Error downloading ${url}: ${e.message}`);
      }
    }
  }
  console.log('All assets processed');
}

run();
