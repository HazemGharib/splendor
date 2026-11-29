import { chromium } from '@playwright/test';

const BASE = 'http://127.0.0.1:4173';
const CONSENT_KEY = 'splendor_analytics_consent_v1';

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome-stable',
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

async function prepare(page) {
  await page.addInitScript((key) => {
    localStorage.setItem(key, 'rejected');
    // clear saved game keys
    for (const k of [...Object.keys(localStorage)]) {
      if (k !== key && (k.includes('splendor') || k.includes('game') || k.includes('Game'))) {
        localStorage.removeItem(k);
      }
    }
  }, CONSENT_KEY);
}

const page = await browser.newPage();
await prepare(page);

await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.screenshot({ path: '/opt/cursor/artifacts/after_desktop_1440x900.png' });
await page.getByRole('button', { name: 'Start Game' }).click();
await page.waitForTimeout(800);
await page.screenshot({ path: '/opt/cursor/artifacts/after_board_desktop_1440x900.png' });

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.screenshot({ path: '/opt/cursor/artifacts/after_mobile_390x844.png' });
await page.getByRole('button', { name: 'Start Game' }).click();
await page.waitForTimeout(800);
await page.screenshot({ path: '/opt/cursor/artifacts/after_board_mobile_390x844.png' });

console.log('after screenshots refreshed');
await browser.close();
