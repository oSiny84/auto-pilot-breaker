import { create } from 'zustand';
import type {
  Entry,
  EntryInput,
  NotificationPermissionState,
  Question,
  QuestionInput,
} from '../types';
import * as questionRepo from '../db/questionRepository';
import * as entryRepo from '../db/entryRepository';
import { restoreDefaultQuestions, seedDefaultQuestionsIfEmpty } from '../db/seed';
import * as notify from '../services/notificationService';
import { todayStr } from '../utils/date';

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

interface AppState {
  initialized: boolean;
  loading: boolean;
  error: string | null;

  questions: Question[];
  todayDate: string;
  todayEntries: Entry[];

  notifPermission: NotificationPermissionState;
  notifEnabled: boolean;
  notifSupported: boolean;

  init: () => Promise<void>;
  refreshToday: () => Promise<void>;
  reloadQuestions: () => Promise<void>;

  saveEntry: (input: EntryInput, id?: string) => Promise<Entry>;
  removeEntry: (id: string) => Promise<void>;

  addQuestion: (input: QuestionInput) => Promise<void>;
  editQuestion: (id: string, patch: Partial<QuestionInput>) => Promise<void>;
  deleteQuestion: (id: string) => Promise<void>;
  toggleQuestion: (id: string, enabled: boolean) => Promise<void>;
  restoreDefaults: () => Promise<void>;

  clearAllEntries: () => Promise<void>;

  requestNotifPermission: () => Promise<NotificationPermissionState>;
  setNotifEnabled: (enabled: boolean) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  loading: false,
  error: null,

  questions: [],
  todayDate: todayStr(),
  todayEntries: [],

  notifPermission: notify.getPermissionState(),
  notifEnabled: notify.areNotificationsEnabled(),
  notifSupported: notify.isSupported(),

  init: async () => {
    if (get().initialized || get().loading) return;
    set({ loading: true, error: null });
    try {
      await seedDefaultQuestionsIfEmpty();
      const questions = await questionRepo.getAllQuestions();
      const date = todayStr();
      const todayEntries = await entryRepo.getEntriesByDate(date);
      set({
        questions,
        todayDate: date,
        todayEntries,
        notifPermission: notify.getPermissionState(),
        notifEnabled: notify.areNotificationsEnabled(),
        notifSupported: notify.isSupported(),
        initialized: true,
        loading: false,
      });
      // Refresh permission asynchronously (needed on native Capacitor).
      void notify.refreshPermissionState().then((p) => set({ notifPermission: p }));
      // Best-effort scheduling; don't block UI.
      void notify.scheduleAll(questions);
    } catch (e) {
      set({ loading: false, error: errorMessage(e) });
    }
  },

  refreshToday: async () => {
    const date = todayStr();
    const todayEntries = await entryRepo.getEntriesByDate(date);
    set({ todayDate: date, todayEntries });
  },

  reloadQuestions: async () => {
    const questions = await questionRepo.getAllQuestions();
    set({ questions });
    void notify.scheduleAll(questions);
  },

  saveEntry: async (input, id) => {
    const entry = id
      ? await entryRepo.updateEntry(id, input)
      : await entryRepo.createEntry(input);
    if (input.date === get().todayDate) {
      await get().refreshToday();
    }
    return entry;
  },

  removeEntry: async (id) => {
    await entryRepo.deleteEntry(id);
    await get().refreshToday();
  },

  addQuestion: async (input) => {
    await questionRepo.createQuestion(input);
    await get().reloadQuestions();
  },

  editQuestion: async (id, patch) => {
    await questionRepo.updateQuestion(id, patch);
    await get().reloadQuestions();
  },

  deleteQuestion: async (id) => {
    await questionRepo.deleteQuestion(id);
    await get().reloadQuestions();
  },

  toggleQuestion: async (id, enabled) => {
    await questionRepo.updateQuestion(id, { enabled });
    await get().reloadQuestions();
  },

  restoreDefaults: async () => {
    await restoreDefaultQuestions();
    await get().reloadQuestions();
    await get().refreshToday();
  },

  clearAllEntries: async () => {
    await entryRepo.clearEntries();
    await get().refreshToday();
  },

  requestNotifPermission: async () => {
    const permission = await notify.requestPermission();
    set({ notifPermission: permission });
    if (permission === 'granted') {
      notify.setNotificationsEnabled(true);
      set({ notifEnabled: true });
      await notify.scheduleAll(get().questions);
    }
    return permission;
  },

  setNotifEnabled: async (enabled) => {
    notify.setNotificationsEnabled(enabled);
    set({ notifEnabled: enabled });
    if (enabled && get().notifPermission === 'granted') {
      await notify.scheduleAll(get().questions);
    } else {
      await notify.cancelAll();
    }
  },
}));
