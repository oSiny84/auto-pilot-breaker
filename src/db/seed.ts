import type { Question } from '../types';
import { DEFAULT_QUESTIONS } from '../utils/constants';
import { createId } from '../utils/id';
import { nowIso } from '../utils/date';
import {
  bulkInsertQuestions,
  clearQuestions,
  countQuestions,
} from './questionRepository';

/** Build fresh Question rows from the default schedule (spec section 12). */
export function buildDefaultQuestions(): Question[] {
  const now = nowIso();
  return DEFAULT_QUESTIONS.map((q, index) => ({
    id: createId(),
    time: q.time,
    text: q.text,
    enabled: true,
    sortOrder: index,
    createdAt: now,
    updatedAt: now,
  }));
}

/**
 * Seed the six default questions on first launch only.
 * Returns true if seeding happened.
 */
export async function seedDefaultQuestionsIfEmpty(): Promise<boolean> {
  const count = await countQuestions();
  if (count > 0) return false;
  await bulkInsertQuestions(buildDefaultQuestions());
  return true;
}

/** Restore the default question set (Settings → "기본 질문 복원"). */
export async function restoreDefaultQuestions(): Promise<void> {
  await clearQuestions();
  await bulkInsertQuestions(buildDefaultQuestions());
}
