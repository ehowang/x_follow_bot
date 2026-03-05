import type { Page } from 'playwright';
import type { SpeedMode, FollowCommandOptions, SessionStats } from '../types/index.js';
import { getSpeedConfig, RATE_LIMITS } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import {
  loadProgress,
  saveProgress,
  createProgressState,
  markCompleted,
  markFailed,
} from '../utils/progress.js';
import { createSessionStats, updateStats, printStatsSummary } from '../utils/stats.js';
import { parseUserListFromFile, parseUserListFromStdin } from './parser.js';
import {
  humanizedDelay,
  sleep,
  shuffleArray,
  shouldTakeBreak,
  formatTimeRemaining,
} from './humanizer.js';
import { launchBrowser, closeBrowser, ensureLoggedIn } from '../browser/session.js';
import { followUser } from '../browser/actions.js';
import chalk from 'chalk';

export async function runFollowSession(options: FollowCommandOptions): Promise<void> {
  const config = getSpeedConfig(options.mode);
  let page: Page | null = null;
  let stats: SessionStats | null = null;

  const cleanup = async () => {
    if (stats) {
      printStatsSummary(stats);
    }
    await closeBrowser();
  };

  process.on('SIGINT', async () => {
    logger.warn('Interrupted by user, saving progress...');
    await cleanup();
    process.exit(0);
  });

  try {
    let usernames: string[];

    if (options.resume) {
      const savedProgress = await loadProgress();
      if (savedProgress && savedProgress.pending.length > 0) {
        logger.info(`Resuming session ${savedProgress.sessionId}`);
        logger.info(`${savedProgress.completed.length} completed, ${savedProgress.pending.length} remaining`);
        usernames = savedProgress.pending;
      } else {
        logger.warn('No saved progress found, starting fresh');
        usernames = await loadUsernames(options);
      }
    } else {
      usernames = await loadUsernames(options);
    }

    if (usernames.length === 0) {
      logger.error('No usernames to follow');
      return;
    }

    if (options.shuffle) {
      usernames = shuffleArray(usernames);
      logger.info('Shuffled user list');
    }

    const progressState = createProgressState(
      options.file || 'stdin',
      usernames,
      options.mode
    );

    stats = createSessionStats();

    printSessionInfo(options.mode, usernames.length, config.dailyCap);

    if (options.dryRun) {
      logger.info('Dry run mode - no actions will be taken');
      for (const username of usernames) {
        logger.info(`Would follow: @${username}`);
      }
      return;
    }

    page = await launchBrowser();
    await ensureLoggedIn(page);

    let followCount = 0;

    for (const username of usernames) {
      if (followCount >= config.dailyCap) {
        logger.warn(`Daily cap of ${config.dailyCap} reached. Stopping.`);
        break;
      }

      if (shouldTakeBreak(followCount, config.breakInterval)) {
        const breakDuration = config.breakDurationMs;
        logger.info(`Taking a ${formatTimeRemaining(breakDuration)} break...`);
        await sleep(breakDuration);
      }

      const result = await followUser(page, username);
      updateStats(stats, result);

      if (result.success) {
        markCompleted(progressState, username);
      } else if (result.reason) {
        markFailed(progressState, username, result.reason);
      }

      await saveProgress(progressState);
      followCount++;

      if (followCount < usernames.length) {
        const delay = humanizedDelay(config);
        logger.debug(`Waiting ${formatTimeRemaining(delay)} before next follow...`);
        await sleep(delay);
      }
    }

    logger.success('Follow session completed!');
  } catch (error) {
    logger.error('Session error', { error: error instanceof Error ? error.message : String(error) });
    throw error;
  } finally {
    await cleanup();
  }
}

async function loadUsernames(options: FollowCommandOptions): Promise<string[]> {
  if (options.stdin) {
    logger.info('Reading usernames from stdin...');
    return parseUserListFromStdin();
  }

  if (options.file) {
    logger.info(`Reading usernames from ${options.file}...`);
    return parseUserListFromFile(options.file);
  }

  throw new Error('No input source specified. Use --file or --stdin');
}

function printSessionInfo(mode: SpeedMode, totalUsers: number, dailyCap: number): void {
  const config = getSpeedConfig(mode);
  const estimatedTimeMs = totalUsers * ((config.delayMinMs + config.delayMaxMs) / 2);

  console.log('\n' + chalk.cyan('═══════════════════════════════════════'));
  console.log(chalk.cyan('         X FOLLOW BOT SESSION'));
  console.log(chalk.cyan('═══════════════════════════════════════\n'));

  console.log(chalk.white(`Mode:           ${mode}`));
  console.log(chalk.white(`Users to follow: ${totalUsers}`));
  console.log(chalk.white(`Daily cap:      ${dailyCap}`));
  console.log(chalk.white(`Delay range:    ${config.delayMinMs / 1000}s - ${config.delayMaxMs / 1000}s`));
  console.log(chalk.white(`Estimated time: ${formatTimeRemaining(estimatedTimeMs)}`));

  console.log('\n' + chalk.cyan('═══════════════════════════════════════\n'));
}
