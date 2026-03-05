import chalk from 'chalk';
import type { SessionStats, FollowResult } from '../types/index.js';

export function createSessionStats(): SessionStats {
  return {
    totalAttempted: 0,
    successful: 0,
    alreadyFollowing: 0,
    notFound: 0,
    privatePending: 0,
    rateLimited: 0,
    otherErrors: 0,
    startTime: new Date(),
  };
}

export function updateStats(stats: SessionStats, result: FollowResult): void {
  stats.totalAttempted++;

  if (result.success) {
    stats.successful++;
    return;
  }

  switch (result.reason) {
    case 'already_following':
      stats.alreadyFollowing++;
      break;
    case 'not_found':
      stats.notFound++;
      break;
    case 'private_pending':
      stats.privatePending++;
      break;
    case 'rate_limited':
      stats.rateLimited++;
      break;
    default:
      stats.otherErrors++;
  }
}

export function finalizeStats(stats: SessionStats): void {
  stats.endTime = new Date();
  stats.durationMs = stats.endTime.getTime() - stats.startTime.getTime();
}

export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
}

export function printStatsSummary(stats: SessionStats): void {
  finalizeStats(stats);

  console.log('\n' + chalk.bold('═══════════════════════════════════════'));
  console.log(chalk.bold('           SESSION SUMMARY'));
  console.log(chalk.bold('═══════════════════════════════════════\n'));

  console.log(chalk.cyan('Total Attempted:   ') + stats.totalAttempted);
  console.log(chalk.green('Successful:        ') + stats.successful);
  console.log(chalk.blue('Already Following: ') + stats.alreadyFollowing);
  console.log(chalk.yellow('Not Found:         ') + stats.notFound);
  console.log(chalk.magenta('Pending (Private): ') + stats.privatePending);
  console.log(chalk.red('Rate Limited:      ') + stats.rateLimited);
  console.log(chalk.gray('Other Errors:      ') + stats.otherErrors);

  if (stats.durationMs) {
    console.log('\n' + chalk.cyan('Duration: ') + formatDuration(stats.durationMs));
  }

  const successRate = stats.totalAttempted > 0
    ? ((stats.successful / stats.totalAttempted) * 100).toFixed(1)
    : '0';
  console.log(chalk.cyan('Success Rate: ') + successRate + '%');

  console.log('\n' + chalk.bold('═══════════════════════════════════════\n'));
}
