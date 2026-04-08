const scrape = require('website-scraper').default;
const PuppeteerPlugin = require('website-scraper-puppeteer').default;
const path = require('path');
const fs = require('fs');

async function run() {
  const sitemapUrl = 'https://hermes-doc.aigc.green/sitemap.xml';
  const response = await fetch(sitemapUrl);
  const text = await response.text();
  const urls = text.match(/<loc>(.*?)<\/loc>/g).map(l => l.replace(/<\/?loc>/g, ''));

  console.log(`Found ${urls.length} URLs in sitemap`);

  const options = {
    urls: urls,
    directory: path.resolve(__dirname, '../dist_temp'),
    plugins: [
      new PuppeteerPlugin({
        launchOptions: { headless: 'new' },
        scrollToBottom: { timeout: 1000, viewportN: 1 }, 
        blockNavigation: false,
      })
    ],
    recursive: true,
    maxRecursiveDepth: 1, 
    requestConcurrency: 5, 
    filenameGenerator: 'bySiteStructure',
    urlFilter: (url) => url.startsWith('https://hermes-doc.aigc.green/'),
    sources: [
      { selector: 'img', attr: 'src' },
      { selector: 'link', attr: 'href' }, // Catch all link tags (css, prefetch, etc.)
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

  if (fs.existsSync(options.directory)) {
    fs.rmSync(options.directory, { recursive: true, force: true });
  }

  scrape(options).then((result) => {
    console.log('Website successfully downloaded');
    // Move to dist
    const finalDist = path.resolve(__dirname, '../dist');
    if (fs.existsSync(finalDist)) {
        fs.rmSync(finalDist, { recursive: true, force: true });
    }
    fs.mkdirSync(finalDist);
    const downloadedDir = path.join(options.directory, 'hermes-doc.aigc.green');
    fs.readdirSync(downloadedDir).forEach(f => {
        fs.renameSync(path.join(downloadedDir, f), path.join(finalDist, f));
    });
    fs.rmSync(options.directory, { recursive: true, force: true });
    console.log('Cleanup finished');
  }).catch((err) => {
    console.error('Error occurred during scraping:', err);
  });
}

run();
