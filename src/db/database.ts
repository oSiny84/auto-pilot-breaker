import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DB_NAME, DB_VERSION } from '../utils/constants';
import type { Entry, Question } from '../types';
import { runMigrations } from './migrations';

/**
 * IndexedDB schema. We use IndexedDB (the web-native local store) rather than
 * SQLite so the app is a zero-config, server-less PWA, but the logical model is
 * identical to the SQLite design in the spec: two "tables" (object stores) for
 * questions and entries, with indexes that back the queries our repositories run.
 */
export interface ApbDB extends DBSchema {
  questions: {
    key: string;
    value: Question;
    indexes: { 'by-sortOrder': number };
  };
  entries: {
    key: string;
    value: Entry;
    indexes: {
      'by-date': string;
      'by-questionId': string;
      'by-date-question': [string, string];
    };
  };
}

let dbPromise: Promise<IDBPDatabase<ApbDB>> | null = null;

/** Open (or reuse) the singleton database connection. */
export function getDB(): Promise<IDBPDatabase<ApbDB>> {
  if (!dbPromise) {
    if (typeof indexedDB === 'undefined') {
      return Promise.reject(
        new Error('이 브라우저는 IndexedDB를 지원하지 않아 데이터를 저장할 수 없습니다.'),
      );
    }
    dbPromise = openDB<ApbDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, newVersion) {
        runMigrations(db, oldVersion, newVersion ?? DB_VERSION);
      },
    });
  }
  return dbPromise;
}

/** Close the connection (mainly useful for tests / full data reset). */
export async function closeDB(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
}
