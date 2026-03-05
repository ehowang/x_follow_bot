import fs from 'node:fs/promises';
import type { Page } from 'playwright';
import { URLS } from '../utils/config.js';
import { logger } from '../utils/logger.js';

export async function exportFollowingList(
  page: Page,
  outputPath: string,
  format: 'txt' | 'json' | 'csv'
): Promise<void> {
  logger.info('Fetching your following list...');

  await page.goto(URLS.HOME, { waitUntil: 'domcontentloaded' });

  const profileLink = await page.$('[data-testid="AppTabBar_Profile_Link"]');
  if (!profileLink) {
    throw new Error('Could not find profile link. Make sure you are logged in.');
  }

  await profileLink.click();
  await page.waitForLoadState('domcontentloaded');

  const followingLink = await page.$('a[href$="/following"]');
  if (!followingLink) {
    throw new Error('Could not find following link on profile page.');
  }

  await followingLink.click();
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(2000);

  const usernames: string[] = [];
  let previousCount = 0;
  let noChangeCount = 0;

  while (noChangeCount < 3) {
    const userCells = await page.$$('[data-testid="UserCell"]');

    for (const cell of userCells) {
      const usernameElement = await cell.$('[dir="ltr"] > span');
      if (usernameElement) {
        const text = await usernameElement.textContent();
        if (text && text.startsWith('@')) {
          const username = text.slice(1);
          if (!usernames.includes(username)) {
            usernames.push(username);
          }
        }
      }
    }

    if (usernames.length === previousCount) {
      noChangeCount++;
    } else {
      noChangeCount = 0;
      previousCount = usernames.length;
    }

    await page.evaluate(() => window.scrollBy(0, 500));
    await page.waitForTimeout(1000);
  }

  logger.info(`Found ${usernames.length} accounts you're following`);

  let content: string;
  switch (format) {
    case 'json':
      content = JSON.stringify(usernames, null, 2);
      break;
    case 'csv':
      content = 'username\n' + usernames.map((u) => `@${u}`).join('\n');
      break;
    case 'txt':
    default:
      content = usernames.map((u) => `@${u}`).join('\n');
  }

  await fs.writeFile(outputPath, content);
  logger.success(`Exported following list to ${outputPath}`);
}
