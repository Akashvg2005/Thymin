import { get, onValue, ref, remove, set } from 'firebase/database';
import type {
  CheckIn,
  GeneratedPlanResult,
  JournalEntry,
  SessionRecord,
  UserProfile,
} from '../types/domain';
import { getFirebaseServices } from './firebase';

export interface UserDataSnapshot {
  profile: UserProfile | null;
  checkins: CheckIn[];
  sessions: SessionRecord[];
  journal: JournalEntry[];
  activePlan: GeneratedPlanResult | null;
}

export interface DataRepository {
  loadAll(uid: string): Promise<UserDataSnapshot>;
  subscribe(uid: string, onChange: (snapshot: UserDataSnapshot) => void): () => void;
  saveProfile(profile: UserProfile): Promise<void>;
  saveCheckIn(uid: string, checkIn: CheckIn): Promise<void>;
  saveSession(uid: string, session: SessionRecord): Promise<void>;
  saveActivePlan(uid: string, plan: GeneratedPlanResult): Promise<void>;
  saveJournalEntry(uid: string, entry: JournalEntry): Promise<void>;
  deleteJournalEntry(uid: string, entryId: string): Promise<void>;
  deleteAllUserData(uid: string): Promise<void>;
}

const LOCAL_PREFIX = 'mindmotion_data_v1_';

/** Firebase Realtime Database rejects `undefined` anywhere in a payload. */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function normalizeSnapshot(raw: unknown): UserDataSnapshot {
  if (!raw || typeof raw !== 'object') {
    return {
      profile: null,
      checkins: [],
      sessions: [],
      journal: [],
      activePlan: null,
    };
  }
  const obj = raw as {
    profile?: UserProfile;
    checkins?: Record<string, CheckIn> | CheckIn[];
    sessions?: Record<string, SessionRecord> | SessionRecord[];
    journal?: Record<string, JournalEntry> | JournalEntry[];
    activePlan?: GeneratedPlanResult;
  };

  const toList = <T,>(val: Record<string, T> | T[] | undefined): T[] => {
    if (!val) return [];
    return Array.isArray(val) ? val : Object.values(val);
  };

  const checkins = toList(obj.checkins).sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const sessions = toList(obj.sessions).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const journal = toList(obj.journal).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );

  return {
    profile: obj.profile ?? null,
    checkins,
    sessions,
    journal,
    activePlan: obj.activePlan ?? null,
  };
}

function readLocalStore(uid: string): UserDataSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + uid);
    if (!raw) {
      return normalizeSnapshot(null);
    }
    return normalizeSnapshot(JSON.parse(raw));
  } catch {
    return normalizeSnapshot(null);
  }
}

function writeLocalStore(uid: string, data: UserDataSnapshot): void {
  localStorage.setItem(LOCAL_PREFIX + uid, JSON.stringify(stripUndefined(data)));
}

export const localRepository: DataRepository = {
  async loadAll(uid) {
    return readLocalStore(uid);
  },
  subscribe() {
    return () => {};
  },
  async saveProfile(profile) {
    const data = readLocalStore(profile.uid);
    data.profile = stripUndefined(profile);
    writeLocalStore(profile.uid, data);
  },
  async saveCheckIn(uid, checkIn) {
    const data = readLocalStore(uid);
    const clean = stripUndefined(checkIn);
    const idx = data.checkins.findIndex((c) => c.date === clean.date);
    if (idx >= 0) data.checkins[idx] = clean;
    else data.checkins.push(clean);
    data.checkins.sort((a, b) => a.date.localeCompare(b.date));
    writeLocalStore(uid, data);
  },
  async saveSession(uid, session) {
    const data = readLocalStore(uid);
    const clean = stripUndefined(session);
    const idx = data.sessions.findIndex((s) => s.id === clean.id);
    if (idx >= 0) data.sessions[idx] = clean;
    else data.sessions.push(clean);
    data.sessions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    writeLocalStore(uid, data);
  },
  async saveActivePlan(uid, plan) {
    const data = readLocalStore(uid);
    data.activePlan = stripUndefined(plan);
    writeLocalStore(uid, data);
  },
  async saveJournalEntry(uid, entry) {
    const data = readLocalStore(uid);
    const clean = stripUndefined(entry);
    const idx = data.journal.findIndex((j) => j.id === clean.id);
    if (idx >= 0) data.journal[idx] = clean;
    else data.journal.push(clean);
    data.journal.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    writeLocalStore(uid, data);
  },
  async deleteJournalEntry(uid, entryId) {
    const data = readLocalStore(uid);
    data.journal = data.journal.filter((j) => j.id !== entryId);
    writeLocalStore(uid, data);
  },
  async deleteAllUserData(uid) {
    localStorage.removeItem(LOCAL_PREFIX + uid);
  },
};

export const rtdbRepository: DataRepository = {
  async loadAll(uid) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.loadAll(uid);
    const snap = await get(ref(svc.rtdb, `users/${uid}`));
    return normalizeSnapshot(snap.exists() ? snap.val() : null);
  },
  subscribe(uid, onChange) {
    const svc = getFirebaseServices();
    if (!svc) return () => {};
    return onValue(ref(svc.rtdb, `users/${uid}`), (snap) => {
      if (!snap.exists()) return;
      onChange(normalizeSnapshot(snap.val()));
    });
  },
  async saveProfile(profile) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.saveProfile(profile);
    await set(ref(svc.rtdb, `users/${profile.uid}/profile`), stripUndefined(profile));
  },
  async saveCheckIn(uid, checkIn) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.saveCheckIn(uid, checkIn);
    await set(
      ref(svc.rtdb, `users/${uid}/checkins/${checkIn.date}`),
      stripUndefined(checkIn),
    );
  },
  async saveSession(uid, session) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.saveSession(uid, session);
    await set(
      ref(svc.rtdb, `users/${uid}/sessions/${session.id}`),
      stripUndefined(session),
    );
  },
  async saveActivePlan(uid, plan) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.saveActivePlan(uid, plan);
    await set(
      ref(svc.rtdb, `users/${uid}/activePlan`),
      stripUndefined(plan),
    );
  },
  async saveJournalEntry(uid, entry) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.saveJournalEntry(uid, entry);
    await set(
      ref(svc.rtdb, `users/${uid}/journal/${entry.id}`),
      stripUndefined(entry),
    );
  },
  async deleteJournalEntry(uid, entryId) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.deleteJournalEntry(uid, entryId);
    await remove(ref(svc.rtdb, `users/${uid}/journal/${entryId}`));
  },
  async deleteAllUserData(uid) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.deleteAllUserData(uid);
    await remove(ref(svc.rtdb, `users/${uid}`));
  },
};

export function getRepository(): DataRepository {
  return getFirebaseServices() ? rtdbRepository : localRepository;
}
