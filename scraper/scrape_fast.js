const scrape = require('website-scraper').default;
const path = require('path');
const fs = require('fs');

async function run() {
  const sitemapUrl = 'https://hermes-doc.aigc.green/sitemap.xml';
  const response = await fetch(sitemapUrl);
  const text = await response.text();
  const urls = text.match(/<loc>(.*?)<\/loc>/g).map(l => l.replace(/<\/?loc>/g, ''));

  console.log(`Found ${urls.length} URLs in sitemap. Starting download...`);

  const options = {
    urls: urls,
    directory: path.resolve(__dirname, '../dist_new'),
    recursive: true,
    maxRecursiveDepth: 1, 
    requestConcurrency: 5, // 降低一点并发，更稳健
    filenameGenerator: 'bySiteStructure',
    urlFilter: (url) => url.startsWith('https://hermes-doc.aigc.green/'),
    sources: [
      { selector: 'img', attr: 'src' },
      { selector: 'link', attr: 'href' },
      { selector: 'script', attr: 'src' },
      { selector: 'link[rel="icon"]', attr: 'href' },
      { selector: 'a', attr: 'href' },
    ],
    subdirectories: [
      { directory: 'img', extensions: ['.jpg', '.png', '.svg', '.gif', '.ico'] },
      { directory: 'js', extensions: ['.js'] },
      { directory: 'css', extensions: ['.css'] },
      { directory: 'fonts', extensions: ['.woff', '.woff2', '.ttf', '.otf'] },
    ],
  };

  class ProgressPlugin {
    apply(registerAction) {
      let downloaded = 0;
      registerAction('afterResponse', async ({response}) => {
        downloaded++;
        if (response.url.endsWith('.html') || downloaded % 10 === 0) {
            console.log(`[${downloaded}] Downloaded: ${response.url}`);
        }
        return response;
      });
    }
  }

  options.plugins = [new ProgressPlugin()];

  if (fs.existsSync(options.directory)) {
    fs.rmSync(options.directory, { recursive: true, force: true });
  }

  scrape(options).then((result) => {
    console.log('Website successfully downloaded');
    
    // 自动整理目录
    const finalDist = path.resolve(__dirname, '../dist');
    if (fs.existsSync(finalDist)) {
        fs.rmSync(finalDist, { recursive: true, force: true });
    }
    fs.mkdirSync(finalDist, { recursive: true });
    const downloadedDir = path.join(options.directory, 'hermes-doc.aigc.green');
    if (fs.existsSync(downloadedDir)) {
        fs.readdirSync(downloadedDir).forEach(f => {
            fs.renameSync(path.join(downloadedDir, f), path.join(finalDist, f));
        });
        fs.rmSync(options.directory, { recursive: true, force: true });
        console.log('Dist directory organized.');
      }
  }).catch((err) => {
    console.error('Error occurred during scraping:', err);
  });
}

run();
