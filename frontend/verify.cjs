const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  const results = [];

  // Helper to wait and capture
  async function check(url, label, waitSelector = 'header') {
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForSelector(waitSelector, { timeout: 15000 });
      const shot = await page.screenshot({ fullPage: true, path: `${label}.png` });
      const title = await page.title();
      results.push({ label, url, title, ok: true });
      console.log(`✅ ${label}: ${title}`);
    } catch (e) {
      results.push({ label, url, ok: false, error: e.message });
      console.log(`❌ ${label}: ${e.message}`);
    }
  }

  await check('http://127.0.0.1:5173/', 'home');
  await check('http://127.0.0.1:5173/shop', 'shop');
  await check('http://127.0.0.1:5173/login', 'login');
  await check('http://127.0.0.1:5173/admin', 'admin-redirect');

  // Admin login flow
  try {
    await page.goto('http://127.0.0.1:5173/login', { waitUntil: 'networkidle' });
    await page.waitForSelector('form', { timeout: 10000 });
    await page.fill('input[type="email"]', 'haseebdeveloper786@gmail.com');
    await page.fill('input[type="password"]', '776830010112007raza');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin', { timeout: 15000 });
    await page.waitForSelector('text=LUXE Admin', { timeout: 10000 });
    const adminTitle = await page.title();
    await page.screenshot({ fullPage: true, path: 'admin.png' });
    results.push({ label: 'admin-login', ok: true, title: adminTitle });
    console.log(`✅ admin-login: ${adminTitle}`);
  } catch (e) {
    results.push({ label: 'admin-login', ok: false, error: e.message });
    console.log(`❌ admin-login: ${e.message}`);
  }

  await browser.close();

  const allOk = results.every(r => r.ok);
  console.log('\n' + (allOk ? '🎉 ALL CHECKS PASSED' : '⚠️ SOME CHECKS FAILED'));
  process.exit(allOk ? 0 : 1);
})();