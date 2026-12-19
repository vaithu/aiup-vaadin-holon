// Renders every phone in the reference pages to PNG, light and dark.
// Usage: node render.js [outDir]        (needs: npm i -D playwright, and a Chromium)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const out = process.argv[2] || 'out'; fs.mkdirSync(out, { recursive: true });
  const dir = path.join(__dirname, 'reference');
  const browser = await chromium.launch();
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) {
    const page = await browser.newPage({ viewport: { width: 1400, height: 1200 }, deviceScaleFactor: 2 });
    await page.goto('file://' + path.join(dir, file)); await page.waitForTimeout(600);
    const ids = await page.$$eval('.phone[id]', els => els.map(e => e.id));
    for (const scheme of ['light', 'dark']) {
      await page.click(`#scheme [data-s=${scheme}]`);
      for (const id of ids) await page.locator('#' + id).screenshot({ path: path.join(out, `${path.basename(file, '.html')}-${id}-${scheme}.png`) });
    }
    await page.close();
  }
  await browser.close();
})();
