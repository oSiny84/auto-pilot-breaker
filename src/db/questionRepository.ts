import type { IDBPDatabase } from 'idb';
import { getDB, type ApbDB } from './database';
import type { Question, QuestionInput } from '../types';
import { createId } from '../utils/id';
import { nowIso } from '../utils/date';

/** All questions, ordered by sortOrder. */
export async function getAllQuestions(): Promise<Question[]> {
  const db = await getDB();
  return db.getAllFromIndex('questions', 'by-sortOrder');
}

/** Only enabled questions, ordered by sortOrder. */
export async function getEnabledQuestions(): Promise<Question[]> {
  const all = await getAllQuestions();
  return all.filter((q) => q.enabled);
}

export async function getQuestion(id: string): Promise<Question | undefined> {
  const db = await getDB();
  return db.get('questions', id);
}

export async function countQuestions(): Promise<number> {
  const db = await getDB();
  return db.count('questions');
}

async function nextSortOrder(db: IDBPDatabase<ApbDB>): Promise<number> {
  const all = await db.getAllFromIndex('questions', 'by-sortOrder');
  return all.length === 0 ? 0 : Math.max(...all.map((q) => q.sortOrder)) + 1;
}

export async function createQuestion(input: QuestionInput): Promise<Question> {
  const db = await getDB();
  const now = nowIso();
  const question: Question = {
    id: createId(),
    time: input.time,
    text: input.text.trim(),
    enabled: input.enabled,
    sortOrder: input.sortOrder ?? (await nextSortOrder(db)),
    createdAt: now,
    updatedAt: now,
  };
  await db.put('questions', question);
  return question;
}

export async function updateQuestion(
  id: string,
  patch: Partial<Omit<Question, 'id' | 'createdAt'>>,
): Promise<Question> {
  const db = await getDB();
  const existing = await db.get('questions', id);
  if (!existing) {
    throw new Error(`질문을 찾을 수 없습니다: ${id}`);
  }
  const updated: Question = {
    ...existing,
    ...patch,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: nowIso(),
  };
  await db.put('questions', updated);
  return updated;
}

export async function deleteQuestion(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('questions', id);
}

/** Insert many questions in a single transaction (used by seed/restore). */
export async function bulkInsertQuestions(questions: Question[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('questions', 'readwrite');
  await Promise.all(questions.map((q) => tx.store.put(q)));
  await tx.done;
}

export async function clearQuestions(): Promise<void> {
  const db = await getDB();
  await db.clear('questions');
}
