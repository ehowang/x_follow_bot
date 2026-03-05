import fs from 'node:fs/promises';
import path from 'node:path';
import type { ProgressState, SpeedMode, FailedFollow, FollowFailReason } from '../types/index.js';
import { DATA_PATHS } from './config.js';

function generateSessionId(): string {
  const date = new Date().toISOString().split('T')[0];
  const random = Math.random().toString(36).substring(2, 8);
  return `${date}-${random}`;
}

export async function loadProgress(): Promise<ProgressState | null> {
  try {
    const data = await fs.readFile(DATA_PATHS.PROGRESS_FILE, 'utf-8');
    return JSON.parse(data) as ProgressState;
  } catch {
    return null;
  }
}

export async function saveProgress(state: ProgressState): Promise<void> {
  const dir = path.dirname(DATA_PATHS.PROGRESS_FILE);
  await fs.mkdir(dir, { recursive: true });
  state.lastUpdated = new Date().toISOString();
  await fs.writeFile(DATA_PATHS.PROGRESS_FILE, JSON.stringify(state, null, 2));
}

export async function clearProgress(): Promise<void> {
  await fs.unlink(DATA_PATHS.PROGRESS_FILE).catch(() => {});
}

export function createProgressState(
  inputFile: string,
  usernames: string[],
  mode: SpeedMode
): ProgressState {
  return {
    sessionId: generateSessionId(),
    inputFile,
    mode,
    totalUsers: usernames.length,
    completed: [],
    failed: [],
    pending: [...usernames],
    startedAt: new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
  };
}

export function markCompleted(state: ProgressState, username: string): void {
  state.completed.push(username);
  state.pending = state.pending.filter((u) => u !== username);
}

export function markFailed(
  state: ProgressState,
  username: string,
  reason: FollowFailReason
): void {
  const failedEntry: FailedFollow = {
    username,
    reason,
    timestamp: new Date().toISOString(),
  };
  state.failed.push(failedEntry);
  state.pending = state.pending.filter((u) => u !== username);
}
