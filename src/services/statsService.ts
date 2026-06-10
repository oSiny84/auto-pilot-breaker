import type {
  CompletionStat,
  DirectionRatio,
  EnergyTrendPoint,
  Entry,
  FrequencyItem,
  Question,
  QuestionEnergy,
  TodaySummary,
} from '../types';
import { ALIVE_EMOTION, DEAD_EMOTION } from '../utils/constants';

// All functions here are pure: screens pass in entries/questions and get back
// computed stats. No DB or UI concerns (spec section 9, 14).

function round(value: number, digits = 1): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

/** Count occurrences of each string, returned as items sorted by count desc. */
function countBy(values: string[]): FrequencyItem[] {
  const map = new Map<string, number>();
  for (const v of values) {
    map.set(v, (map.get(v) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([key, count]) => ({ key, label: key, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/** Mean of energyScore over entries that have one. Null if none. */
export function averageEnergy(entries: Entry[]): number | null {
  const values = entries
    .map((e) => e.energyScore)
    .filter((v): v is number => typeof v === 'number');
  if (values.length === 0) return null;
  return round(values.reduce((a, b) => a + b, 0) / values.length);
}

export function emotionFrequency(entries: Entry[]): FrequencyItem[] {
  return countBy(entries.map((e) => e.emotion).filter((v): v is string => !!v));
}

export function avoidanceFrequency(entries: Entry[]): FrequencyItem[] {
  return countBy(entries.map((e) => e.avoidanceType).filter((v): v is string => !!v));
}

export function topTags(entries: Entry[], limit = 10): FrequencyItem[] {
  const tags = entries.flatMap((e) => e.tags ?? []);
  return countBy(tags).slice(0, limit);
}

export function directionRatio(entries: Entry[]): DirectionRatio {
  const ratio: DirectionRatio = { WANTED_LIFE: 0, HATED_LIFE: 0, UNKNOWN: 0, total: 0 };
  for (const e of entries) {
    if (e.direction) {
      ratio[e.direction] += 1;
      ratio.total += 1;
    }
  }
  return ratio;
}

/**
 * Per-date completion (spec 9.1). `enabledCount` is the denominator (active
 * questions). Answered counts distinct answered questions, capped at the total.
 */
export function completionStats(
  entries: Entry[],
  enabledCount: number,
  dates: string[],
): CompletionStat[] {
  const answeredByDate = new Map<string, Set<string>>();
  for (const e of entries) {
    if (!answeredByDate.has(e.date)) answeredByDate.set(e.date, new Set());
    answeredByDate.get(e.date)!.add(e.questionId);
  }
  return dates.map((date) => {
    const answered = Math.min(answeredByDate.get(date)?.size ?? 0, enabledCount || Infinity);
    const total = enabledCount;
    return { date, answered, total, rate: total > 0 ? Math.min(answered / total, 1) : 0 };
  });
}

/** Overall completion rate across the given dates. */
export function completionRate(stats: CompletionStat[]): number {
  const totalAnswered = stats.reduce((a, s) => a + s.answered, 0);
  const totalSlots = stats.reduce((a, s) => a + s.total, 0);
  return totalSlots > 0 ? round(totalAnswered / totalSlots, 2) : 0;
}

/** Average energy per date (spec 9.2 / stat 4). */
export function energyTrend(entries: Entry[], dates: string[]): EnergyTrendPoint[] {
  const byDate = new Map<string, number[]>();
  for (const e of entries) {
    if (typeof e.energyScore === 'number') {
      if (!byDate.has(e.date)) byDate.set(e.date, []);
      byDate.get(e.date)!.push(e.energyScore);
    }
  }
  return dates.map((date) => {
    const values = byDate.get(date) ?? [];
    return {
      date,
      count: values.length,
      average: values.length ? round(values.reduce((a, b) => a + b, 0) / values.length) : null,
    };
  });
}

/** Average energy per question (stat 5). */
export function perQuestionEnergy(entries: Entry[], questions: Question[]): QuestionEnergy[] {
  return questions.map((q) => {
    const values = entries
      .filter((e) => e.questionId === q.id)
      .map((e) => e.energyScore)
      .filter((v): v is number => typeof v === 'number');
    return {
      questionId: q.id,
      questionText: q.text,
      time: q.time,
      count: values.length,
      average: values.length ? round(values.reduce((a, b) => a + b, 0) / values.length) : null,
    };
  });
}

/** Entries tagged with / mentioning "살아있음" (stat 9). */
export function aliveEntries(entries: Entry[]): Entry[] {
  return entries.filter(
    (e) => e.emotion === ALIVE_EMOTION || e.answerText.includes('살아있'),
  );
}

/** Entries tagged with / mentioning "죽어있음" (stat 10). */
export function deadEntries(entries: Entry[]): Entry[] {
  return entries.filter(
    (e) => e.emotion === DEAD_EMOTION || e.answerText.includes('죽어있'),
  );
}

/** Today summary card for HomeScreen (spec 3.1). */
export function todaySummary(
  todayEntries: Entry[],
  enabledQuestions: Question[],
): TodaySummary {
  const total = enabledQuestions.length;
  const answered = new Set(todayEntries.map((e) => e.questionId)).size;
  const emotions = emotionFrequency(todayEntries);
  return {
    answered: Math.min(answered, total || answered),
    total,
    averageEnergy: averageEnergy(todayEntries),
    topEmotion: emotions[0]?.label ?? null,
    direction: directionRatio(todayEntries),
  };
}
