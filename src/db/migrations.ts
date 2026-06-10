import type { IDBPDatabase } from 'idb';
import type { ApbDB } from './database';

/**
 * Schema migrations, applied inside IndexedDB's `upgrade` transaction. Each
 * version bump (DB_VERSION in constants.ts) adds a guarded block here. This is
 * the IndexedDB analogue of the SQL CREATE TABLE / ALTER migrations in the spec.
 */
export function runMigrations(
  db: IDBPDatabase<ApbDB>,
  oldVersion: number,
  _newVersion: number,
): void {
  // v1: initial schema — questions + entries stores and their indexes.
  if (oldVersion < 1) {
    const questions = db.createObjectStore('questions', { keyPath: 'id' });
    questions.createIndex('by-sortOrder', 'sortOrder');

    const entries = db.createObjectStore('entries', { keyPath: 'id' });
    entries.createIndex('by-date', 'date');
    entries.createIndex('by-questionId', 'questionId');
    entries.createIndex('by-date-question', ['date', 'questionId']);
  }

  // Future migrations go here, e.g.:
  // if (oldVersion < 2) { ... }
}
