import { chromium, Browser, BrowserContext, Page } from 'playwright';
import chalk from 'chalk';
import path from 'node:path';
import os from 'node:os';
import { URLS, SELECTORS } from '../utils/config.js';
import { logger } from '../utils/logger.js';

let browser: Browser | null = null;
let context: BrowserContext | null = null;
let page: Page | null = null;

const USER_DATA_DIR = path.join(os.homedir(), '.x-follow-bot', 'browser-profile');

export async function launchBrowser(): Promise<Page> {
  logger.info('Launching browser...');

  context = await chromium.launchPersistentContext(USER_DATA_DIR, {
    headless: false,
    viewport: { width: 1280, height: 800 },
    args: [
      '--disable-blink-features=AutomationControlled',
      '--disable-dev-shm-usage',
      '--no-sandbox',
    ],
    ignoreDefaultArgs: ['--enable-automation'],
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  });

  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
  });

  const pages = context.pages();
  page = pages.length > 0 ? pages[0] : await context.newPage();
  
  return page;
}

export async function closeBrowser(): Promise<void> {
  if (context) {
    await context.close();
    context = null;
    page = null;
  }
  if (browser) {
    await browser.close();
    browser = null;
  }
}

export async function isLoggedIn(page: Page): Promise<boolean> {
  try {
    const currentUrl = page.url();
    if (!currentUrl.includes('x.com') && !currentUrl.includes('twitter.com')) {
      await page.goto(URLS.HOME, { waitUntil: 'domcontentloaded', timeout: 30000 });
    }
    await page.waitForTimeout(3000);

    const loggedInIndicator = await page.$(SELECTORS.LOGGED_IN_INDICATOR);
    return loggedInIndicator !== null;
  } catch {
    return false;
  }
}

export async function waitForManualLogin(page: Page): Promise<void> {
  console.log('\n' + chalk.yellow('═══════════════════════════════════════════════════════════════'));
  console.log(chalk.yellow('  Please log in to X/Twitter in the browser window'));
  console.log(chalk.yellow('  This tool will wait for you to complete the login process'));
  console.log(chalk.yellow('  '));
  console.log(chalk.cyan('  TIP: Your session will be saved for future runs'));
  console.log(chalk.yellow('═══════════════════════════════════════════════════════════════\n'));

  await page.goto(URLS.HOME, { waitUntil: 'domcontentloaded' });

  let attempts = 0;
  while (attempts < 300) {
    try {
      const loggedInIndicator = await page.$(SELECTORS.LOGGED_IN_INDICATOR);
      if (loggedInIndicator) {
        logger.success('Login detected! Continuing...');
        return;
      }
    } catch {
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
    attempts++;
  }

  throw new Error('Login timeout - please try again');
}

export async function ensureLoggedIn(page: Page): Promise<void> {
  const loggedIn = await isLoggedIn(page);
  if (!loggedIn) {
    await waitForManualLogin(page);
  } else {
    logger.success('Already logged in');
  }
}

export function getPage(): Page | null {
  return page;
}
