export type SpeedMode = 'fast' | 'normal' | 'safe' | 'stealth';

export interface FollowResult {
  username: string;
  success: boolean;
  reason?: FollowFailReason;
  timestamp: Date;
}

export type FollowFailReason =
  | 'not_found'
  | 'already_following'
  | 'private_pending'
  | 'rate_limited'
  | 'blocked'
  | 'suspended'
  | 'invalid_username'
  | 'network_error'
  | 'unknown';

export interface SpeedConfig {
  followsPerHour: number;
  delayMinMs: number;
  delayMaxMs: number;
  dailyCap: number;
  breakInterval: number;
  breakDurationMs: number;
}

export interface ProgressState {
  sessionId: string;
  inputFile: string;
  mode: SpeedMode;
  totalUsers: number;
  completed: string[];
  failed: FailedFollow[];
  pending: string[];
  startedAt: string;
  lastUpdated: string;
}

export interface FailedFollow {
  username: string;
  reason: FollowFailReason;
  timestamp: string;
}

export interface SessionStats {
  totalAttempted: number;
  successful: number;
  alreadyFollowing: number;
  notFound: number;
  privatePending: number;
  rateLimited: number;
  otherErrors: number;
  startTime: Date;
  endTime?: Date;
  durationMs?: number;
}

export interface FollowCommandOptions {
  file?: string;
  stdin?: boolean;
  mode: SpeedMode;
  shuffle: boolean;
  resume: boolean;
  dryRun: boolean;
}

export interface ExportCommandOptions {
  output: string;
  format: 'txt' | 'json' | 'csv';
}

export interface UserStatus {
  exists: boolean;
  isFollowing: boolean;
  isPrivate: boolean;
  isPending: boolean;
  isBlocked: boolean;
  isSuspended: boolean;
}

export type LogLevel = 'debug' | 'info' | 'success' | 'warn' | 'error';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: Record<string, unknown>;
}
