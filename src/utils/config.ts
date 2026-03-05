import type { SpeedConfig, SpeedMode } from '../types/index.js';

export const RATE_LIMITS = {
  MAX_FOLLOWS_PER_DAY: 400,
  MAX_FOLLOWS_PER_HOUR: 40,
  RATE_LIMIT_BACKOFF_MS: 30 * 60 * 1000,
  RATE_LIMIT_MAX_BACKOFF_MS: 60 * 60 * 1000,
} as const;

export const SPEED_CONFIGS: Record<SpeedMode, SpeedConfig> = {
  fast: {
    followsPerHour: 40,
    delayMinMs: 60_000,
    delayMaxMs: 120_000,
    dailyCap: 400,
    breakInterval: 30,
    breakDurationMs: 5 * 60_000,
  },
  normal: {
    followsPerHour: 25,
    delayMinMs: 120_000,
    delayMaxMs: 180_000,
    dailyCap: 300,
    breakInterval: 25,
    breakDurationMs: 5 * 60_000,
  },
  safe: {
    followsPerHour: 15,
    delayMinMs: 180_000,
    delayMaxMs: 300_000,
    dailyCap: 200,
    breakInterval: 20,
    breakDurationMs: 10 * 60_000,
  },
  stealth: {
    followsPerHour: 8,
    delayMinMs: 300_000,
    delayMaxMs: 600_000,
    dailyCap: 100,
    breakInterval: 15,
    breakDurationMs: 15 * 60_000,
  },
} as const;

export function getSpeedConfig(mode: SpeedMode): SpeedConfig {
  return SPEED_CONFIGS[mode];
}

export const URLS = {
  BASE: 'https://x.com',
  HOME: 'https://x.com/home',
  LOGIN: 'https://x.com/login',
  PROFILE: (username: string) => `https://x.com/${username}`,
} as const;

export const SELECTORS = {
  LOGGED_IN_INDICATOR: '[data-testid="SideNav_NewTweet_Button"]',
  FOLLOW_BUTTON: '[data-testid="placementTracking"] [role="button"]',
  FOLLOW_BUTTON_TEXT: '[data-testid="placementTracking"] [role="button"] span span',
  USER_NOT_FOUND: '[data-testid="empty_state_header_text"]',
  USER_SUSPENDED: 'text=Account suspended',
  CONFIRM_BUTTON: '[data-testid="confirmationSheetConfirm"]',
} as const;

export const DATA_PATHS = {
  PROGRESS_FILE: 'data/progress.json',
  LOGS_DIR: 'logs',
} as const;
