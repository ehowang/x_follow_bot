import type { SpeedConfig } from '../types/index.js';

export function randomDelay(minMs: number, maxMs: number): number {
  return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
}

export function gaussianRandom(mean: number, stdDev: number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return num * stdDev + mean;
}

export function humanizedDelay(config: SpeedConfig): number {
  const mean = (config.delayMinMs + config.delayMaxMs) / 2;
  const stdDev = (config.delayMaxMs - config.delayMinMs) / 4;
  const delay = gaussianRandom(mean, stdDev);
  return Math.max(config.delayMinMs, Math.min(config.delayMaxMs, Math.floor(delay)));
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function shouldTakeBreak(followCount: number, breakInterval: number): boolean {
  return followCount > 0 && followCount % breakInterval === 0;
}

export function formatTimeRemaining(ms: number): string {
  const minutes = Math.ceil(ms / 60000);
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}
