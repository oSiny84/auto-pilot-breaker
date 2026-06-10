import { getDB } from './database';
import type { Entry, EntryInput } from '../types';
import { createId } from '../utils/id';
import { nowIso } from '../utils/date';

/** All entries for a single date, ordered by scheduled time. */
export async function getEntriesByDate(date: string): Promise<Entry[]> {
  const db = await getDB();
  const entries = await db.getAllFromIndex('entries', 'by-date', date);
  return entries.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
}

export async function getEntry(id: string): Promise<Entry | undefined> {
  const db = await getDB();
  return db.get('entries', id);
}

/** The (at most one) entry answering a given question on a given date. */
export async function getEntryByDateAndQuestion(
  date: string,
  questionId: string,
): Promise<Entry | undefined> {
  const db = await getDB();
  return db.getFromIndex('entries', 'by-date-question', [date, questionId]);
}

/** Every entry, newest first. */
export async function getAllEntries(): Promise<Entry[]> {
  const db = await getDB();
  const entries = await db.getAll('entries');
  return sortByDateTimeDesc(entries);
}

/** Entries whose date falls within [start, end] inclusive, newest first. */
export async function getEntriesInRange(start: string, end: string): Promise<Entry[]> {
  const db = await getDB();
  const range = IDBKeyRange.bound(start, end);
  const entries = await db.getAllFromIndex('entries', 'by-date', range);
  return sortByDateTimeDesc(entries);
}

export async function createEntry(input: EntryInput): Promise<Entry> {
  const db = await getDB();
  const now = nowIso();
  const entry: Entry = {
    id: createId(),
    questionId: input.questionId,
    date: input.date,
    scheduledTime: input.scheduledTime,
    answeredAt: now,
    answerText: input.answerText,
    emotion: input.emotion,
    energyScore: input.energyScore,
    direction: input.direction,
    avoidanceType: input.avoidanceType,
    actionText: input.actionText,
    tags: input.tags ?? [],
    createdAt: now,
    updatedAt: now,
  };
  await db.put('entries', entry);
  return entry;
}

export async function updateEntry(
  id: string,
  patch: Partial<Omit<Entry, 'id' | 'createdAt'>>,
): Promise<Entry> {
  const db = await getDB();
  const existing = await db.get('entries', id);
  if (!existing) {
    throw new Error(`기록을 찾을 수 없습니다: ${id}`);
  }
  const updated: Entry = {
    ...existing,
    ...patch,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: nowIso(),
  };
  await db.put('entries', updated);
  return updated;
}

export async function deleteEntry(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('entries', id);
}

export async function clearEntries(): Promise<void> {
  const db = await getDB();
  await db.clear('entries');
}

function sortByDateTimeDesc(entries: Entry[]): Entry[] {
  return entries.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.scheduledTime.localeCompare(a.scheduledTime);
  });
}
