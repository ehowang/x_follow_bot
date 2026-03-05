#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import type { SpeedMode, FollowCommandOptions, ExportCommandOptions } from './types/index.js';
import { logger } from './utils/logger.js';
import { loadProgress, clearProgress } from './utils/progress.js';
import { runFollowSession } from './core/follower.js';
import { launchBrowser, closeBrowser, ensureLoggedIn } from './browser/session.js';
import { exportFollowingList } from './core/exporter.js';

const program = new Command();

program
  .name('x-follow-bot')
  .description('CLI tool to follow X/Twitter users from a list in a human-like manner')
  .version('1.0.0');

program
  .command('follow')
  .description('Follow users from a list')
  .option('-f, --file <path>', 'Path to file containing usernames')
  .option('--stdin', 'Read usernames from stdin')
  .option(
    '-m, --mode <mode>',
    'Speed mode: fast, normal, safe, stealth',
    'normal'
  )
  .option('-s, --shuffle', 'Randomize the order of users', false)
  .option('-r, --resume', 'Resume from last saved progress', false)
  .option('-d, --dry-run', 'Show what would be done without making changes', false)
  .action(async (options) => {
    await logger.init();

    const validModes: SpeedMode[] = ['fast', 'normal', 'safe', 'stealth'];
    if (!validModes.includes(options.mode)) {
      console.error(chalk.red(`Invalid mode: ${options.mode}. Must be one of: ${validModes.join(', ')}`));
      process.exit(1);
    }

    if (!options.file && !options.stdin && !options.resume) {
      console.error(chalk.red('Must specify --file, --stdin, or --resume'));
      process.exit(1);
    }

    const commandOptions: FollowCommandOptions = {
      file: options.file,
      stdin: options.stdin,
      mode: options.mode as SpeedMode,
      shuffle: options.shuffle,
      resume: options.resume,
      dryRun: options.dryRun,
    };

    await runFollowSession(commandOptions);
  });

program
  .command('export')
  .description('Export your following list to a file')
  .option('-o, --output <path>', 'Output file path', 'following.txt')
  .option('--format <format>', 'Output format: txt, json, csv', 'txt')
  .action(async (options) => {
    await logger.init();

    const validFormats = ['txt', 'json', 'csv'];
    if (!validFormats.includes(options.format)) {
      console.error(chalk.red(`Invalid format: ${options.format}. Must be one of: ${validFormats.join(', ')}`));
      process.exit(1);
    }

    const exportOptions: ExportCommandOptions = {
      output: options.output,
      format: options.format,
    };

    try {
      const page = await launchBrowser();
      await ensureLoggedIn(page);
      await exportFollowingList(page, exportOptions.output, exportOptions.format);
    } finally {
      await closeBrowser();
    }
  });

program
  .command('status')
  .description('Show current progress status')
  .action(async () => {
    const progress = await loadProgress();

    if (!progress) {
      console.log(chalk.yellow('No saved progress found'));
      return;
    }

    console.log('\n' + chalk.cyan('═══════════════════════════════════════'));
    console.log(chalk.cyan('         SAVED PROGRESS'));
    console.log(chalk.cyan('═══════════════════════════════════════\n'));

    console.log(chalk.white(`Session ID:  ${progress.sessionId}`));
    console.log(chalk.white(`Input file:  ${progress.inputFile}`));
    console.log(chalk.white(`Mode:        ${progress.mode}`));
    console.log(chalk.white(`Started:     ${progress.startedAt}`));
    console.log(chalk.white(`Last update: ${progress.lastUpdated}`));
    console.log('');
    console.log(chalk.green(`Completed:   ${progress.completed.length}`));
    console.log(chalk.red(`Failed:      ${progress.failed.length}`));
    console.log(chalk.yellow(`Pending:     ${progress.pending.length}`));
    console.log(chalk.white(`Total:       ${progress.totalUsers}`));

    console.log('\n' + chalk.cyan('═══════════════════════════════════════\n'));
  });

program
  .command('reset')
  .description('Clear saved progress')
  .action(async () => {
    await clearProgress();
    console.log(chalk.green('Progress cleared'));
  });

program.parse();
