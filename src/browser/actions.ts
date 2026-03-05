import type { Page } from 'playwright';
import type { FollowResult, UserStatus, FollowFailReason } from '../types/index.js';
import { URLS } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import { sleep, randomDelay } from '../core/humanizer.js';

async function browseProfileLikeHuman(page: Page): Promise<void> {
  const viewportHeight = await page.evaluate(() => window.innerHeight);
  
  const actionCount = randomDelay(3, 6);
  
  for (let i = 0; i < actionCount; i++) {
    const action = weightedRandomAction();
    
    switch (action) {
      case 'scroll_down': {
        const amount = randomDelay(200, 600);
        await page.evaluate((a) => window.scrollBy({ top: a, behavior: 'smooth' }), amount);
        await sleep(randomDelay(500, 1500));
        break;
      }
      
      case 'scroll_up': {
        const amount = randomDelay(100, 300);
        await page.evaluate((a) => window.scrollBy({ top: -a, behavior: 'smooth' }), amount);
        await sleep(randomDelay(400, 1000));
        break;
      }
      
      case 'read_post': {
        await sleep(randomDelay(2000, 5000));
        break;
      }
      
      case 'click_post': {
        const clicked = await tryClickPost(page);
        if (clicked) {
          await sleep(randomDelay(2000, 5000));
          await scrollInsidePost(page);
          await page.goBack({ waitUntil: 'domcontentloaded' });
          await sleep(randomDelay(800, 1500));
        }
        break;
      }
      
      case 'click_image': {
        const clicked = await tryClickImage(page);
        if (clicked) {
          await sleep(randomDelay(1500, 4000));
          await page.keyboard.press('Escape');
          await sleep(randomDelay(500, 1000));
        }
        break;
      }
      
      case 'watch_video': {
        const found = await tryWatchVideo(page);
        if (found) {
          await sleep(randomDelay(3000, 8000));
        }
        break;
      }
      
      case 'hover_profile_pic': {
        const avatar = await page.$('[data-testid="Tweet-User-Avatar"]');
        if (avatar) {
          const box = await avatar.boundingBox();
          if (box) {
            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: randomDelay(5, 15) });
            await sleep(randomDelay(800, 2000));
          }
        }
        break;
      }
      
      case 'mouse_wander': {
        const x = randomDelay(100, 700);
        const y = randomDelay(150, viewportHeight - 100);
        await page.mouse.move(x, y, { steps: randomDelay(10, 30) });
        await sleep(randomDelay(300, 800));
        break;
      }
      
      case 'pause': {
        await sleep(randomDelay(1000, 3000));
        break;
      }
    }
  }
  
  if (Math.random() < 0.6) {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await sleep(randomDelay(500, 1000));
  }
}

function weightedRandomAction(): string {
  const weights: [string, number][] = [
    ['scroll_down', 30],
    ['scroll_up', 8],
    ['read_post', 20],
    ['click_post', 10],
    ['click_image', 8],
    ['watch_video', 6],
    ['hover_profile_pic', 5],
    ['mouse_wander', 8],
    ['pause', 5],
  ];
  
  const totalWeight = weights.reduce((sum, [, w]) => sum + w, 0);
  let random = Math.random() * totalWeight;
  
  for (const [action, weight] of weights) {
    random -= weight;
    if (random <= 0) return action;
  }
  return 'scroll_down';
}

async function tryClickPost(page: Page): Promise<boolean> {
  try {
    const tweets = await page.$$('[data-testid="tweet"]');
    if (tweets.length === 0) return false;
    
    const visibleTweets: typeof tweets = [];
    for (const tweet of tweets.slice(0, 5)) {
      if (await tweet.isVisible()) {
        visibleTweets.push(tweet);
      }
    }
    if (visibleTweets.length === 0) return false;
    
    const tweet = visibleTweets[Math.floor(Math.random() * visibleTweets.length)];
    const tweetText = await tweet.$('[data-testid="tweetText"]');
    if (tweetText) {
      await tweetText.click();
      await page.waitForLoadState('domcontentloaded');
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

async function tryClickImage(page: Page): Promise<boolean> {
  try {
    const images = await page.$$('[data-testid="tweetPhoto"]');
    if (images.length === 0) return false;
    
    for (const img of images.slice(0, 3)) {
      if (await img.isVisible()) {
        await img.click();
        await sleep(500);
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

async function tryWatchVideo(page: Page): Promise<boolean> {
  try {
    const videos = await page.$$('video');
    if (videos.length === 0) return false;
    
    for (const video of videos.slice(0, 2)) {
      if (await video.isVisible()) {
        const box = await video.boundingBox();
        if (box) {
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          return true;
        }
      }
    }
  } catch {
    return false;
  }
  return false;
}

async function scrollInsidePost(page: Page): Promise<void> {
  const scrolls = randomDelay(1, 3);
  for (let i = 0; i < scrolls; i++) {
    await page.evaluate(() => window.scrollBy({ top: 200, behavior: 'smooth' }));
    await sleep(randomDelay(1000, 2500));
  }
}

export async function navigateToProfile(page: Page, username: string): Promise<boolean> {
  try {
    await page.goto(URLS.PROFILE(username), {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await sleep(randomDelay(2000, 3000));
    return true;
  } catch {
    return false;
  }
}

export async function getUserStatus(page: Page): Promise<UserStatus> {
  const status: UserStatus = {
    exists: true,
    isFollowing: false,
    isPrivate: false,
    isPending: false,
    isBlocked: false,
    isSuspended: false,
  };

  await sleep(1000);

  const pageContent = await page.content();
  
  const notExistPatterns = [
    "This account doesn't exist",
    '此帐号不存在',
    '此帳號不存在',
    'Something went wrong',
    '出错了',
  ];
  if (notExistPatterns.some((p) => pageContent.includes(p))) {
    status.exists = false;
    return status;
  }

  const suspendedPatterns = ['Account suspended', '帐号已被冻结', '帳號已被凍結'];
  if (suspendedPatterns.some((p) => pageContent.includes(p))) {
    status.isSuspended = true;
    return status;
  }

  const unfollowButton = await page.$('[data-testid$="-unfollow"]');
  if (unfollowButton) {
    status.isFollowing = true;
    return status;
  }

  const pendingButton = await page.$('[data-testid$="-pending"]');
  if (pendingButton) {
    status.isPending = true;
    return status;
  }

  const lockIcon = await page.$('[data-testid="icon-lock"]');
  if (lockIcon) {
    status.isPrivate = true;
  }

  return status;
}

async function findFollowButton(page: Page): Promise<ReturnType<Page['$']>> {
  const followSelector = '[data-testid$="-follow"]';
  
  try {
    const button = await page.$(followSelector);
    if (button) {
      const isVisible = await button.isVisible();
      if (isVisible) {
        logger.debug('Found follow button via data-testid');
        return button;
      }
    }
  } catch {
  }

  const unfollowSelector = '[data-testid$="-unfollow"]';
  try {
    const button = await page.$(unfollowSelector);
    if (button) {
      logger.debug('Found unfollow button - user is already following');
      return null;
    }
  } catch {
  }

  logger.debug('No follow button found with data-testid selector');
  return null;
}

export async function clickFollowButton(page: Page): Promise<boolean> {
  try {
    const followButton = await findFollowButton(page);
    if (!followButton) {
      logger.debug('Follow button not found');
      return false;
    }

    await followButton.scrollIntoViewIfNeeded();
    await sleep(randomDelay(300, 800));
    await followButton.click();
    await sleep(randomDelay(1000, 2000));

    return true;
  } catch (error) {
    logger.debug('Error clicking follow button', { error: String(error) });
    return false;
  }
}

export async function verifyFollowSuccess(page: Page): Promise<boolean> {
  await sleep(2000);
  
  const allButtons = await page.$$eval('button[data-testid], div[role="button"][data-testid]', (buttons) =>
    buttons.map((b) => ({
      testid: b.getAttribute('data-testid'),
      text: b.textContent?.trim().substring(0, 30),
    }))
  );
  logger.debug('Buttons with data-testid:', { buttons: JSON.stringify(allButtons) });

  const unfollowButton = await page.$('[data-testid$="-unfollow"]');
  if (unfollowButton) {
    logger.debug('Found unfollow button');
    return true;
  }

  const pendingButton = await page.$('[data-testid$="-pending"]');
  if (pendingButton) {
    logger.debug('Found pending button');
    return true;
  }

  const followButton = await page.$('[data-testid$="-follow"]');
  if (!followButton) {
    logger.debug('Follow button gone');
    return true;
  }

  logger.debug('Follow button still present');
  const status = await getUserStatus(page);
  return status.isFollowing || status.isPending;
}

export async function followUser(page: Page, username: string): Promise<FollowResult> {
  const result: FollowResult = {
    username,
    success: false,
    timestamp: new Date(),
  };

  const navigated = await navigateToProfile(page, username);
  if (!navigated) {
    result.reason = 'network_error';
    logger.error(`Failed to navigate to @${username}`);
    return result;
  }

  logger.debug(`Browsing @${username}'s profile...`);
  await browseProfileLikeHuman(page);

  const status = await getUserStatus(page);

  if (!status.exists) {
    result.reason = 'not_found';
    logger.warn(`User @${username} not found`);
    return result;
  }

  if (status.isSuspended) {
    result.reason = 'suspended';
    logger.warn(`User @${username} is suspended`);
    return result;
  }

  if (status.isFollowing) {
    result.reason = 'already_following';
    result.success = true;
    logger.info(`Already following @${username}`);
    return result;
  }

  if (status.isPending) {
    result.reason = 'private_pending';
    result.success = true;
    logger.info(`Follow request already pending for @${username}`);
    return result;
  }

  const clicked = await clickFollowButton(page);
  if (!clicked) {
    result.reason = 'unknown';
    logger.error(`Could not click follow button for @${username}`);
    return result;
  }

  const success = await verifyFollowSuccess(page);
  if (success) {
    result.success = true;
    if (status.isPrivate) {
      result.reason = 'private_pending';
      logger.success(`Sent follow request to @${username} (private account)`);
    } else {
      logger.success(`Followed @${username}`);
    }
  } else {
    result.reason = 'rate_limited' as FollowFailReason;
    logger.warn(`Follow may have failed for @${username} - possible rate limit`);
  }

  return result;
}
