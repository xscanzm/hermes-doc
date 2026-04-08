const fs = require('fs');
const path = require('path');

const branding = '皮皮智能 周一';
const dist = path.resolve(__dirname, '../dist');

function processFiles(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const p = path.join(dir, file);
    if (fs.statSync(p).isDirectory()) {
      processFiles(p);
    } else if (file === 'index.html') {
      let content = fs.readFileSync(p, 'utf8');
      
      // 1. Update Navbar Title
      content = content.replace(
        '<b class="navbar__title text--truncate">Hermes Agent</b>',
        `<b class="navbar__title text--truncate">Hermes Agent | ${branding}</b>`
      );

      // 2. Update Browser Title
      content = content.replace(
        /<title>(.*?)<\/title>/,
        `<title>$1 | ${branding}</title>`
      );

      // 3. Add to Footer
      // Docusaurus 3 usually has a footer__copyright div if enabled, or we can append to footer__links
      const footerLinksEnd = content.indexOf('</div></div></div></footer>');
      if (footerLinksEnd !== -1) {
          const footerInjection = `<div class="footer__bottom text--center"><div class="footer__copyright">Built with Hermes | <strong>${branding}</strong></div></div>`;
          content = content.substring(0, footerLinksEnd) + footerInjection + content.substring(footerLinksEnd);
      }

      fs.writeFileSync(p, content);
    }
  }
}

processFiles(dist);
console.log('Branding applied successfully to all pages.');
