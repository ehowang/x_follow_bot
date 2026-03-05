import fs from 'node:fs/promises';
import path from 'node:path';
import chalk from 'chalk';
import type { LogLevel, LogEntry } from '../types/index.js';
import { DATA_PATHS } from './config.js';

class Logger {
  private logFile: string | null = null;

  async init(): Promise<void> {
    const logsDir = DATA_PATHS.LOGS_DIR;
    await fs.mkdir(logsDir, { recursive: true });
    const date = new Date().toISOString().split('T')[0];
    this.logFile = path.join(logsDir, `follow-${date}.log`);
  }

  private formatMessage(level: LogLevel, message: string, data?: Record<string, unknown>): string {
    const timestamp = new Date().toISOString();
    const dataStr = data ? ` ${JSON.stringify(data)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${dataStr}`;
  }

  private async writeToFile(entry: LogEntry): Promise<void> {
    if (!this.logFile) return;
    const line = `[${entry.timestamp}] [${entry.level.toUpperCase()}] ${entry.message}${entry.data ? ` ${JSON.stringify(entry.data)}` : ''}\n`;
    await fs.appendFile(this.logFile, line).catch(() => {});
  }

  private log(level: LogLevel, message: string, data?: Record<string, unknown>): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      data,
    };

    const formatted = this.formatMessage(level, message, data);

    switch (level) {
      case 'debug':
        this.writeToFile(entry);
        break;
      case 'info':
        console.log(chalk.blue('ℹ'), formatted);
        this.writeToFile(entry);
        break;
      case 'success':
        console.log(chalk.green('✓'), formatted);
        this.writeToFile(entry);
        break;
      case 'warn':
        console.log(chalk.yellow('⚠'), formatted);
        this.writeToFile(entry);
        break;
      case 'error':
        console.error(chalk.red('✗'), formatted);
        this.writeToFile(entry);
        break;
    }
  }

  debug(message: string, data?: Record<string, unknown>): void {
    this.log('debug', message, data);
  }

  info(message: string, data?: Record<string, unknown>): void {
    this.log('info', message, data);
  }

  success(message: string, data?: Record<string, unknown>): void {
    this.log('success', message, data);
  }

  warn(message: string, data?: Record<string, unknown>): void {
    this.log('warn', message, data);
  }

  error(message: string, data?: Record<string, unknown>): void {
    this.log('error', message, data);
  }
}

export const logger = new Logger();
