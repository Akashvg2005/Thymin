import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import type {
  CheckIn,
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
}

export interface DataRepository {
  loadAll(uid: string): Promise<UserDataSnapshot>;
  saveProfile(profile: UserProfile): Promise<void>;
  saveCheckIn(uid: string, checkIn: CheckIn): Promise<void>;
  saveSession(uid: string, session: SessionRecord): Promise<void>;
  saveJournalEntry(uid: string, entry: JournalEntry): Promise<void>;
  deleteJournalEntry(uid: string, entryId: string): Promise<void>;
  deleteAllUserData(uid: string): Promise<void>;
}

const LOCAL_PREFIX = 'mindmotion_data_v1_';

function readLocalStore(uid: string): UserDataSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + uid);
    if (!raw) {
      return { profile: null, checkins: [], sessions: [], journal: [] };
    }
    const parsed = JSON.parse(raw) as Partial<UserDataSnapshot>;
    return {
      profile: parsed.profile ?? null,
      checkins: Array.isArray(parsed.checkins) ? parsed.checkins : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      journal: Array.isArray(parsed.journal) ? parsed.journal : [],
    };
  } catch {
    return { profile: null, checkins: [], sessions: [], journal: [] };
  }
}

function writeLocalStore(uid: string, data: UserDataSnapshot): void {
  localStorage.setItem(LOCAL_PREFIX + uid, JSON.stringify(data));
}

export const localRepository: DataRepository = {
  async loadAll(uid) {
    return readLocalStore(uid);
  },
  async saveProfile(profile) {
    const data = readLocalStore(profile.uid);
    data.profile = profile;
    writeLocalStore(profile.uid, data);
  },
  async saveCheckIn(uid, checkIn) {
    const data = readLocalStore(uid);
    const idx = data.checkins.findIndex((c) => c.date === checkIn.date);
    if (idx >= 0) data.checkins[idx] = checkIn;
    else data.checkins.push(checkIn);
    data.checkins.sort((a, b) => a.date.localeCompare(b.date));
    writeLocalStore(uid, data);
  },
  async saveSession(uid, session) {
    const data = readLocalStore(uid);
    const idx = data.sessions.findIndex((s) => s.id === session.id);
    if (idx >= 0) data.sessions[idx] = session;
    else data.sessions.push(session);
    data.sessions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    writeLocalStore(uid, data);
  },
  async saveJournalEntry(uid, entry) {
    const data = readLocalStore(uid);
    const idx = data.journal.findIndex((j) => j.id === entry.id);
    if (idx >= 0) data.journal[idx] = entry;
    else data.journal.push(entry);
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

export const firestoreRepository: DataRepository = {
  async loadAll(uid) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.loadAll(uid);
    const { db } = svc;
    const [profileSnap, checkinsSnap, sessionsSnap, journalSnap] =
      await Promise.all([
        getDoc(doc(db, 'users', uid)),
        getDocs(collection(db, 'users', uid, 'checkins')),
        getDocs(collection(db, 'users', uid, 'sessions')),
        getDocs(collection(db, 'users', uid, 'journal')),
      ]);

    const checkins = checkinsSnap.docs
      .map((d) => d.data() as CheckIn)
      .sort((a, b) => a.date.localeCompare(b.date));
    const sessions = sessionsSnap.docs
      .map((d) => d.data() as SessionRecord)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const journal = journalSnap.docs
      .map((d) => d.data() as JournalEntry)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      profile: profileSnap.exists() ? (profileSnap.data() as UserProfile) : null,
      checkins,
      sessions,
      journal,
    };
  },
  async saveProfile(profile) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.saveProfile(profile);
    await setDoc(doc(svc.db, 'users', profile.uid), profile, { merge: true });
  },
  async saveCheckIn(uid, checkIn) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.saveCheckIn(uid, checkIn);
    await setDoc(doc(svc.db, 'users', uid, 'checkins', checkIn.date), checkIn);
  },
  async saveSession(uid, session) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.saveSession(uid, session);
    await setDoc(doc(svc.db, 'users', uid, 'sessions', session.id), session);
  },
  async saveJournalEntry(uid, entry) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.saveJournalEntry(uid, entry);
    await setDoc(doc(svc.db, 'users', uid, 'journal', entry.id), entry);
  },
  async deleteJournalEntry(uid, entryId) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.deleteJournalEntry(uid, entryId);
    await deleteDoc(doc(svc.db, 'users', uid, 'journal', entryId));
  },
  async deleteAllUserData(uid) {
    const svc = getFirebaseServices();
    if (!svc) return localRepository.deleteAllUserData(uid);
    const { db } = svc;
    const subcollections = ['checkins', 'sessions', 'journal'];
    const refs = [];
    for (const sub of subcollections) {
      const snap = await getDocs(collection(db, 'users', uid, sub));
      snap.docs.forEach((d) => refs.push(d.ref));
    }
    refs.push(doc(db, 'users', uid));

    // Firestore writeBatch supports at most 500 operations per commit.
    const CHUNK_SIZE = 450;
    for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      refs.slice(i, i + CHUNK_SIZE).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  },
};

export function getRepository(): DataRepository {
  return getFirebaseServices() ? firestoreRepository : localRepository;
}
