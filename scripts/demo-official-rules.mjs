/**
 * Records a short desktop + mobile demo of official-rules UX.
 * Usage: node scripts/demo-official-rules.mjs
 * Requires: Vite at http://127.0.0.1:5173 and Playwright chromium.
 */
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.DEMO_URL || 'http://127.0.0.1:5173';
const OUT_DIR = '/opt/cursor/artifacts';
mkdirSync(OUT_DIR, { recursive: true });

async function dismissConsent(page) {
  const reject = page.getByRole('button', { name: /reject|decline|no thanks/i });
  if (await reject.isVisible({ timeout: 1500 }).catch(() => false)) {
    await reject.click();
  }
}

async function waitStore(page) {
  await page.waitForFunction(() => Boolean(window.__SPLENDOR_STORE__), null, {
    timeout: 15000,
  });
}

async function runDesktop(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: join(OUT_DIR, 'demo-raw'), size: { width: 1440, height: 900 } },
  });
  const page = await context.newPage();
  await page.goto(BASE);
  await dismissConsent(page);
  await waitStore(page);

  // How to Play from setup
  await page.getByRole('button', { name: 'How to Play' }).click();
  await page.waitForTimeout(1800);
  await page.getByRole('button', { name: 'Close help' }).click();
  await page.waitForTimeout(400);

  // Pass & play so we can see the other seat's face-down reserved cards
  await page.getByRole('button', { name: /vs AI|Pass & play/i }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Start Game' }).click();
  await page.waitForTimeout(800);

  // Reserve from Level 1 deck
  const deckBtn = page.getByRole('button', {
    name: /Reserve top Level 1 card/i,
  });
  await deckBtn.click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'End Turn' }).click();
  await page.waitForTimeout(900);

  // Expand first opponent / previous player panel to show face-down reserved
  const reservedLabel = page.getByText(/Reserved Cards \(1\/3\)/).first();
  // Open collapsed player area if needed
  const playerToggle = page.locator('button[aria-label*="player details"]').first();
  if (await playerToggle.isVisible().catch(() => false)) {
    await playerToggle.click();
    await page.waitForTimeout(600);
  }
  await reservedLabel.scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(1200);

  // Discard-to-10: seed 10 tokens, take 3, End Turn → discard modal
  await page.evaluate(() => {
    const store = window.__SPLENDOR_STORE__;
    store.setState((s) => {
      s.currentPlayerIndex = 0;
      s.hasPerformedAction = false;
      s.pendingAction = null;
      s.awaitingTokenDiscard = false;
      s.pendingNobleChoices = null;
      s.players[0].tokens = {
        emerald: 2,
        diamond: 2,
        sapphire: 2,
        onyx: 2,
        ruby: 2,
        gold: 0,
      };
      s.tokenSupply = {
        emerald: 4,
        diamond: 4,
        sapphire: 4,
        onyx: 4,
        ruby: 4,
        gold: 5,
      };
    });
  });
  await page.waitForTimeout(400);

  // Click three different gems
  for (const gem of ['emerald', 'diamond', 'sapphire']) {
    await page.getByRole('button', { name: new RegExp(`${gem} gems in supply`, 'i') }).click();
    await page.waitForTimeout(200);
  }
  await page.getByRole('button', { name: 'End Turn' }).click();
  await page.waitForTimeout(700);
  // Discard three
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: /Return one/i }).first().click();
    await page.waitForTimeout(250);
  }
  await page.getByRole('button', { name: 'Confirm' }).click();
  await page.waitForTimeout(900);

  // Noble choice
  await page.evaluate(() => {
    const store = window.__SPLENDOR_STORE__;
    store.setState((s) => {
      s.currentPlayerIndex = 0;
      s.hasPerformedAction = true;
      s.awaitingTokenDiscard = false;
      s.pendingNobleChoices = null;
      s.players[0].bonuses = {
        emerald: 3,
        diamond: 3,
        sapphire: 3,
        onyx: 0,
        ruby: 0,
      };
      s.nobles = [
        {
          id: 'demo-n1',
          name: 'Catherine de Medici',
          prestige: 3,
          requirements: { emerald: 3, diamond: 3, sapphire: 3 },
        },
        {
          id: 'demo-n2',
          name: 'Anne of Brittany',
          prestige: 3,
          requirements: { emerald: 3, diamond: 3, sapphire: 0, onyx: 0, ruby: 0 },
        },
      ];
    });
    store.getState().endTurn();
  });
  await page.waitForTimeout(1000);
  // Click a noble tile (button or clickable)
  const noblePick = page.locator('[class*="cursor-pointer"]').filter({ hasText: /./ }).first();
  // Prefer clicking within the modal content
  const modal = page.getByText('Choose a Noble');
  await modal.waitFor({ timeout: 5000 });
  await page.locator('div').filter({ hasText: 'Catherine de Medici' }).first().click({ force: true }).catch(async () => {
    await page.locator('button, [role="button"]').filter({ hasText: /Catherine|Anne|Medici|Brittany/i }).first().click({ force: true });
  });
  // Fallback: call selectNoble via store if UI click misses
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const s = window.__SPLENDOR_STORE__.getState();
    if (s.pendingNobleChoices?.length) {
      s.selectNoble(s.pendingNobleChoices[0].id);
    }
  });
  await page.waitForTimeout(1000);

  // Last round banner, then final scores
  await page.evaluate(() => {
    const store = window.__SPLENDOR_STORE__;
    store.setState((s) => {
      s.phase = 'playing';
      s.lastRound = true;
      s.currentPlayerIndex = 1;
      s.hasPerformedAction = false;
      s.awaitingTokenDiscard = false;
      s.pendingNobleChoices = null;
      s.players[0].prestige = 16;
      s.players[0].cards = [
        { id: 'x1', level: 1, prestige: 1, bonus: 'emerald', cost: {} },
        { id: 'x2', level: 1, prestige: 0, bonus: 'diamond', cost: {} },
      ];
      s.players[1].prestige = 15;
      s.players[1].cards = [
        { id: 'y1', level: 1, prestige: 1, bonus: 'ruby', cost: {} },
      ];
      s.winner = null;
    });
  });
  await page.waitForTimeout(1400);
  await page.evaluate(() => {
    const store = window.__SPLENDOR_STORE__;
    store.setState((s) => {
      s.hasPerformedAction = true;
    });
    store.getState().endTurn();
  });
  await page.waitForTimeout(2200);

  await context.close();
  return context;
}

async function runMobile(browser) {
  const iPhone = devices['iPhone 12'];
  const context = await browser.newContext({
    ...iPhone,
    recordVideo: { dir: join(OUT_DIR, 'demo-raw'), size: { width: 390, height: 844 } },
  });
  const page = await context.newPage();
  await page.goto(BASE);
  await dismissConsent(page);
  await waitStore(page);

  await page.getByRole('button', { name: 'How to Play' }).click();
  await page.waitForTimeout(1200);
  await page.locator('[role="dialog"]').evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  }).catch(() => {});
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: 'Close help' }).click();

  // Pass & play for human-vs-human reserved visibility
  const modeBtn = page.getByRole('button', { name: /vs AI|Pass & play/i });
  if (await modeBtn.isVisible().catch(() => false)) {
    await modeBtn.click();
    await page.waitForTimeout(250);
  }
  await page.getByRole('button', { name: 'Start Game' }).click();
  await page.waitForTimeout(700);

  const deckBtn = page.getByRole('button', { name: /Reserve top Level 1 card/i });
  await deckBtn.scrollIntoViewIfNeeded();
  await deckBtn.click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'End Turn' }).click();
  await page.waitForTimeout(700);

  // Expand opponent to show face-down reserved card back
  const toggle = page.locator('button[aria-label*="player details"]').first();
  if (await toggle.isVisible().catch(() => false)) {
    await toggle.click();
    await page.waitForTimeout(900);
  }

  // Discard-to-10
  await page.evaluate(() => {
    const store = window.__SPLENDOR_STORE__;
    store.setState((s) => {
      s.currentPlayerIndex = 0;
      s.hasPerformedAction = false;
      s.pendingAction = null;
      s.awaitingTokenDiscard = false;
      s.pendingNobleChoices = null;
      s.players[0].tokens = {
        emerald: 2,
        diamond: 2,
        sapphire: 2,
        onyx: 2,
        ruby: 2,
        gold: 0,
      };
      s.tokenSupply = {
        emerald: 4,
        diamond: 4,
        sapphire: 4,
        onyx: 4,
        ruby: 4,
        gold: 5,
      };
    });
  });
  await page.waitForTimeout(300);
  for (const gem of ['emerald', 'diamond', 'sapphire']) {
    await page.getByRole('button', { name: new RegExp(`${gem} gems in supply`, 'i') }).click();
    await page.waitForTimeout(180);
  }
  await page.getByRole('button', { name: 'End Turn' }).click();
  await page.waitForTimeout(500);
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: /Return one/i }).first().click();
    await page.waitForTimeout(200);
  }
  await page.getByRole('button', { name: 'Confirm' }).click();
  await page.waitForTimeout(700);

  // Noble choice
  await page.evaluate(() => {
    const store = window.__SPLENDOR_STORE__;
    store.setState((s) => {
      s.currentPlayerIndex = 0;
      s.hasPerformedAction = true;
      s.awaitingTokenDiscard = false;
      s.pendingNobleChoices = null;
      s.players[0].bonuses = {
        emerald: 3,
        diamond: 3,
        sapphire: 3,
        onyx: 0,
        ruby: 0,
      };
      s.nobles = [
        {
          id: 'demo-n1',
          name: 'Catherine de Medici',
          prestige: 3,
          requirements: { emerald: 3, diamond: 3, sapphire: 3 },
        },
        {
          id: 'demo-n2',
          name: 'Anne of Brittany',
          prestige: 3,
          requirements: { emerald: 3, diamond: 3 },
        },
      ];
    });
    store.getState().endTurn();
  });
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    const s = window.__SPLENDOR_STORE__.getState();
    if (s.pendingNobleChoices?.length) {
      s.selectNoble(s.pendingNobleChoices[0].id);
    }
  });
  await page.waitForTimeout(700);

  // Last round + scores
  await page.evaluate(() => {
    const store = window.__SPLENDOR_STORE__;
    store.setState((s) => {
      s.phase = 'playing';
      s.lastRound = true;
      s.currentPlayerIndex = 1;
      s.hasPerformedAction = true;
      s.awaitingTokenDiscard = false;
      s.pendingNobleChoices = null;
      s.players[0].prestige = 16;
      s.players[0].cards = [
        { id: 'x1', level: 1, prestige: 1, bonus: 'emerald', cost: {} },
        { id: 'x2', level: 1, prestige: 0, bonus: 'diamond', cost: {} },
      ];
      s.players[1].prestige = 15;
      s.players[1].cards = [{ id: 'y1', level: 1, prestige: 1, bonus: 'ruby', cost: {} }];
      s.winner = null;
    });
    store.getState().endTurn();
  });
  await page.waitForTimeout(2200);

  await context.close();
}

const browser = await chromium.launch({ headless: true });
try {
  await runDesktop(browser);
  await runMobile(browser);
} finally {
  await browser.close();
}

// Rename newest videos to stable artifact names
import { readdirSync, renameSync, statSync } from 'node:fs';
const raw = join(OUT_DIR, 'demo-raw');
const files = readdirSync(raw)
  .filter((f) => f.endsWith('.webm'))
  .map((f) => ({ f, m: statSync(join(raw, f)).mtimeMs }))
  .sort((a, b) => a.m - b.m);

if (files[0]) {
  renameSync(join(raw, files[0].f), join(OUT_DIR, 'official-rules-demo-desktop.webm'));
}
if (files[1]) {
  renameSync(join(raw, files[1].f), join(OUT_DIR, 'official-rules-demo-mobile.webm'));
}

console.log('Demo videos written to', OUT_DIR);
console.log(readdirSync(OUT_DIR).filter((f) => f.includes('official-rules')));
