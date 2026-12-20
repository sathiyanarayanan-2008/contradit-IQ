'use client';

import { DEFAULT_TEAM_DETAILS } from './constants';
import { buildDemoCases } from './demo-cases';
import { ForensicCase, TeamDetails } from '@/types/forensic';

const DB_NAME = 'contradictiq_local_demo_v1';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const LS_CASES_KEY = 'contradictiq_cases_v1';
const LS_TEAM_KEY = 'contradictiq_team_v1';
const LS_PREFS_KEY = 'contradictiq_prefs_v1';

export interface WorkspacePrefs {
  useOptionalAi: boolean;
  reviewerName: string;
}

const DEFAULT_PREFS: WorkspacePrefs = {
  useOptionalAi: false,
  reviewerName: 'Authorized Reviewer',
};

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet<T>(key: string, value: T): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function loadCasesFromLocalStore(): Promise<ForensicCase[]> {
  if (typeof window === 'undefined') {
    return buildDemoCases();
  }

  const fromIdb = await idbGet<ForensicCase[]>(LS_CASES_KEY);
  if (Array.isArray(fromIdb) && fromIdb.length > 0) {
    return fromIdb;
  }

  try {
    const raw = window.localStorage.getItem(LS_CASES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ForensicCase[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        await idbSet(LS_CASES_KEY, parsed);
        return parsed;
      }
    }
  } catch {
    // ignore storage parse failure
  }

  const seeded = await buildDemoCases();
  await saveCasesToLocalStore(seeded);
  return seeded;
}

export async function saveCasesToLocalStore(cases: ForensicCase[]): Promise<void> {
  if (typeof window === 'undefined') return;
  await idbSet(LS_CASES_KEY, cases);
  try {
    window.localStorage.setItem(LS_CASES_KEY, JSON.stringify(cases));
  } catch {
    // ignore quota error if IndexedDB succeeded
  }
}

export async function loadTeamDetails(): Promise<TeamDetails> {
  if (typeof window === 'undefined') return DEFAULT_TEAM_DETAILS;
  const fromIdb = await idbGet<TeamDetails>(LS_TEAM_KEY);
  if (fromIdb) return fromIdb;
  try {
    const raw = window.localStorage.getItem(LS_TEAM_KEY);
    if (raw) return JSON.parse(raw) as TeamDetails;
  } catch {
    // ignore
  }
  return DEFAULT_TEAM_DETAILS;
}

export async function saveTeamDetails(details: TeamDetails): Promise<void> {
  if (typeof window === 'undefined') return;
  await idbSet(LS_TEAM_KEY, details);
  try {
    window.localStorage.setItem(LS_TEAM_KEY, JSON.stringify(details));
  } catch {
    // ignore
  }
}

export async function loadWorkspacePrefs(): Promise<WorkspacePrefs> {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  const fromIdb = await idbGet<WorkspacePrefs>(LS_PREFS_KEY);
  if (fromIdb) return { ...DEFAULT_PREFS, ...fromIdb };
  try {
    const raw = window.localStorage.getItem(LS_PREFS_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as WorkspacePrefs) };
  } catch {
    // ignore
  }
  return DEFAULT_PREFS;
}

export async function saveWorkspacePrefs(prefs: WorkspacePrefs): Promise<void> {
  if (typeof window === 'undefined') return;
  await idbSet(LS_PREFS_KEY, prefs);
  try {
    window.localStorage.setItem(LS_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}
