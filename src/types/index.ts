// Core domain types for the Auto-Pilot Breaker app.
// Mirrors the data model in the project spec (questions + entries).

export type Direction = 'WANTED_LIFE' | 'HATED_LIFE' | 'UNKNOWN';

export interface Question {
  id: string;
  /** Scheduled time of day, 'HH:mm' (24h). */
  time: string;
  text: string;
  enabled: boolean;
  sortOrder: number;
  /** ISO timestamp. */
  createdAt: string;
  /** ISO timestamp. */
  updatedAt: string;
}

export interface Entry {
  id: string;
  questionId: string;
  /** Calendar date the entry belongs to, 'yyyy-MM-dd'. */
  date: string;
  /** The question's scheduled time at answer time, 'HH:mm'. */
  scheduledTime: string;
  /** ISO timestamp when the user answered. */
  answeredAt: string;
  answerText: string;
  emotion?: string;
  /** 1..5 */
  energyScore?: number;
  direction?: Direction;
  avoidanceType?: string;
  actionText?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

/** Payload used when creating or updating an entry from the UI. */
export interface EntryInput {
  questionId: string;
  date: string;
  scheduledTime: string;
  answerText: string;
  emotion?: string;
  energyScore?: number;
  direction?: Direction;
  avoidanceType?: string;
  actionText?: string;
  tags: string[];
}

/** Payload used when creating or updating a question from Settings. */
export interface QuestionInput {
  time: string;
  text: string;
  enabled: boolean;
  sortOrder?: number;
}

// ---- Export ----

export type ExportFormat = 'markdown' | 'json' | 'csv';

export type ExportRangeKey = 'today' | 'last7' | 'last30' | 'all' | 'custom';

export interface DateRange {
  /** inclusive, 'yyyy-MM-dd' */
  start: string;
  /** inclusive, 'yyyy-MM-dd' */
  end: string;
}

// ---- Notifications ----

export type NotificationPermissionState =
  | 'default'
  | 'granted'
  | 'denied'
  | 'unsupported';

export interface NotificationClickPayload {
  type: 'notification-click';
  questionId: string;
  scheduledTime: string;
  date: string;
}

// ---- Stats ----

export interface CompletionStat {
  date: string;
  answered: number;
  total: number;
  /** 0..1 */
  rate: number;
}

export interface FrequencyItem {
  key: string;
  label: string;
  count: number;
}

export interface EnergyTrendPoint {
  date: string;
  average: number | null;
  count: number;
}

export interface QuestionEnergy {
  questionId: string;
  questionText: string;
  time: string;
  average: number | null;
  count: number;
}

export interface DirectionRatio {
  WANTED_LIFE: number;
  HATED_LIFE: number;
  UNKNOWN: number;
  total: number;
}

export interface TodaySummary {
  answered: number;
  total: number;
  averageEnergy: number | null;
  topEmotion: string | null;
  direction: DirectionRatio;
}
