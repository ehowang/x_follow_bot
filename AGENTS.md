# AGENTS.md - x-follow-bot

> AI Agent Guidelines for the X Follow Bot project

## Project Overview

A CLI tool built with TypeScript + Playwright + Commander.js that follows X/Twitter users from a list in a human-like manner, respecting rate limits and platform rules.

**Tech Stack:** TypeScript, Node.js, Playwright, Commander.js, Chalk

---

## Build & Run Commands

```bash
# Install dependencies
npm install

# Development (with hot reload)
npm run dev -- follow -f users.txt

# Build for production
npm run build

# Run production build
npm start -- follow -f users.txt

# Type checking only (no emit)
npm run typecheck

# Linting
npm run lint
npm run lint:fix

# Run all tests
npm test

# Run single test file
npm test -- src/core/parser.test.ts

# Run tests matching pattern
npm test -- --grep "parser"

# Run tests in watch mode
npm run test:watch
```

---

## Project Structure

```
x_follow_bot/
├── src/
│   ├── index.ts              # CLI entry point (Commander.js)
│   ├── core/
│   │   ├── follower.ts       # Main follow orchestration logic
│   │   ├── parser.ts         # Input parsing (numbered & simple list formats)
│   │   ├── exporter.ts       # Export following list to file
│   │   └── humanizer.ts      # Random delays, shuffling, human-like behavior
│   ├── browser/
│   │   ├── session.ts        # Browser launch, login detection, cleanup
│   │   └── actions.ts        # X-specific actions (navigate, follow, check status)
│   ├── utils/
│   │   ├── logger.ts         # Console + file logging with chalk colors
│   │   ├── progress.ts       # Progress tracking, save/resume state
│   │   ├── stats.ts          # Statistics collection and summary
│   │   └── config.ts         # Speed modes, rate limit constants
│   └── types/
│       └── index.ts          # TypeScript interfaces and types
├── data/                     # Runtime data (gitignored)
│   └── progress.json
├── logs/                     # Activity logs (gitignored)
├── package.json
├── tsconfig.json
└── README.md
```

---

## Code Style Guidelines

### TypeScript

- **Strict mode enabled** - No `any` types unless absolutely necessary
- **Explicit return types** on all exported functions
- **Interface over type** for object shapes
- **Const assertions** for literal types: `as const`

### Imports

```typescript
// Order: 1) Node built-ins, 2) External packages, 3) Internal modules
// Use named imports, avoid default imports where possible

import path from 'node:path';
import fs from 'node:fs/promises';

import { chromium, Page, Browser } from 'playwright';
import { Command } from 'commander';
import chalk from 'chalk';

import { SpeedMode, FollowResult } from '@/types';
import { logger } from '@/utils/logger';
import { humanDelay } from '@/core/humanizer';
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Files | kebab-case | `follow-actions.ts` |
| Classes | PascalCase | `FollowSession` |
| Interfaces | PascalCase, prefix with I optional | `FollowResult` or `IFollowResult` |
| Functions | camelCase | `parseUserList()` |
| Constants | SCREAMING_SNAKE | `MAX_FOLLOWS_PER_DAY` |
| Variables | camelCase | `currentUser` |
| Private fields | prefix with `_` | `_browser` |

### Functions

```typescript
// Prefer async/await over Promise chains
// Use early returns to reduce nesting
// Keep functions small and focused (< 50 lines ideal)

export async function followUser(page: Page, username: string): Promise<FollowResult> {
  const normalizedUsername = username.replace(/^@/, '');
  
  // Early return for validation
  if (!normalizedUsername) {
    return { success: false, reason: 'invalid_username' };
  }

  // Main logic...
}
```

### Error Handling

```typescript
// Use custom error classes for domain errors
// Always log errors with context
// Graceful degradation over hard failures

export class RateLimitError extends Error {
  constructor(public retryAfterMs: number) {
    super(`Rate limited. Retry after ${retryAfterMs}ms`);
    this.name = 'RateLimitError';
  }
}

// Catching and handling
try {
  await followUser(page, username);
} catch (error) {
  if (error instanceof RateLimitError) {
    logger.warn(`Rate limited, waiting ${error.retryAfterMs}ms`);
    await delay(error.retryAfterMs);
    // Retry logic...
  } else {
    logger.error(`Failed to follow ${username}:`, error);
    throw error;
  }
}
```

### Playwright Patterns

```typescript
// Always use explicit waits, never arbitrary timeouts
await page.waitForSelector('[data-testid="follow"]');

// Use data-testid selectors when available (more stable)
await page.click('[data-testid="confirmationSheetConfirm"]');

// For human-like behavior, add random delays
await humanDelay(2000, 5000); // 2-5 seconds random

// Always handle navigation with waitUntil
await page.goto(`https://x.com/${username}`, { waitUntil: 'domcontentloaded' });
```

### Logging

```typescript
// Use structured logging with levels
logger.info('Starting follow session', { totalUsers: 130, mode: 'safe' });
logger.success(`Followed @${username}`);
logger.warn(`User @${username} not found, skipping`);
logger.error('Browser crashed', { error: err.message });

// Progress logs go to both console and file
// Debug logs only to file (verbose)
```

---

## Speed Modes & Rate Limits

| Mode | Follows/Hour | Delay Range | Daily Cap | Use Case |
|------|--------------|-------------|-----------|----------|
| `fast` | ~40 | 60-120s | 400 | Premium, urgent |
| `normal` | ~25 | 120-180s | 300 | Default balanced |
| `safe` | ~15 | 180-300s | 200 | Non-premium |
| `stealth` | ~8 | 300-600s | 100 | Maximum caution |

**Important:** X enforces ~400 follows/day hard limit. Exceeding triggers restrictions.

---

## Testing Guidelines

- **Unit tests** for parser, humanizer, stats, config
- **Integration tests** for browser actions (use Playwright test mode)
- **No mocking Playwright** - use actual browser in headless mode for integration tests
- Test files colocated: `parser.ts` -> `parser.test.ts`

```typescript
// Test naming: describe what, not how
describe('parseUserList', () => {
  it('extracts usernames from numbered list format', () => {
    const input = '125. @username\n126. @another';
    expect(parseUserList(input)).toEqual(['username', 'another']);
  });

  it('handles mixed formats with and without @ symbol', () => {
    // ...
  });
});
```

---

## Key Constants

```typescript
// src/utils/config.ts
export const RATE_LIMITS = {
  MAX_FOLLOWS_PER_DAY: 400,
  MAX_FOLLOWS_PER_HOUR: 40,
  RATE_LIMIT_BACKOFF_MS: 30 * 60 * 1000, // 30 minutes
  SESSION_BREAK_INTERVAL: 25, // Pause every N follows
  SESSION_BREAK_DURATION_MS: 5 * 60 * 1000, // 5 minute break
} as const;
```

---

## Git Conventions

- **Commit messages:** Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`)
- **Branch naming:** `feature/add-export`, `fix/rate-limit-handling`
- **No commits of:** `data/`, `logs/`, `.env`, `node_modules/`

---

## Common Gotchas

1. **X DOM changes frequently** - Use `data-testid` selectors, they're more stable
2. **Login detection** - Check for `[data-testid="SideNav_NewTweet_Button"]` presence
3. **Already following** - Button text is "Following", not "Follow"
4. **Private accounts** - Follow button exists but result is "pending"
5. **Rate limits** - No explicit error, just follows stop working. Detect by checking button state after click
