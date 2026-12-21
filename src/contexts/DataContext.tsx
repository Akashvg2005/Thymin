import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getLocalDateKey } from '../lib/date';
import { generateDailyPlan } from '../lib/coachService';
import type { PlanOptions } from '../lib/coachEngine';
import { hasThreeConsecutiveLowMoods } from '../lib/safety';
import { getRepository } from '../lib/storage';
import type {
  CheckIn,
  ConsentFlags,
  ExportPayload,
  GeneratedPlanResult,
  JournalEntry,
  SessionRecord,
  ThemeId,
  UiStyle,
  UserProfile,
} from '../types/domain';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';

interface DataContextValue {
  profile: UserProfile | null;
  checkins: CheckIn[];
  sessions: SessionRecord[];
  journal: JournalEntry[];
  todayCheckIn: CheckIn | null;
  activePlan: GeneratedPlanResult | null;
  loadingData: boolean;
  crisisOpen: boolean;
  openCrisis: () => void;
  closeCrisis: () => void;
  supportBannerActive: boolean;
  saveProfile: (partial: Partial<UserProfile>) => Promise<UserProfile>;
  updateThemeAndPersist: (theme: ThemeId) => Promise<void>;
  updateUiStyleAndPersist: (style: UiStyle) => Promise<void>;
  updateConsent: (patch: Partial<ConsentFlags>) => Promise<void>;
  submitCheckIn: (input: Omit<CheckIn, 'date' | 'timestamp'>) => Promise<{
    checkIn: CheckIn;
    plan: GeneratedPlanResult;
    crisisDetected: boolean;
  }>;
  regeneratePlan: (options?: PlanOptions) => Promise<GeneratedPlanResult | null>;
  logSession: (record: Omit<SessionRecord, 'id' | 'createdAt'>) => Promise<SessionRecord>;
  logRestDay: () => Promise<SessionRecord>;
  saveJournalEntry: (input: {
    id?: string;
    title: string;
    body: string;
    promptUsed?: string;
  }) => Promise<JournalEntry>;
  deleteJournalEntry: (id: string) => Promise<void>;
  buildExport: () => ExportPayload;
  deleteAccountAndData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

function createDefaultProfile(uid: string, email: string, theme: ThemeId): UserProfile {
  const now = new Date().toISOString();
  return {
    uid,
    email,
    firstName: '',
    ageConfirmed: false,
    activityLevel: 'light',
    physicalGoals: ['Healthy habits'],
    mentalGoals: ['Calm'],
    practicePreferences: ['Breathing', 'Mindfulness'],
    equipment: ['None'],
    sessionMinutes: 15,
    countryCode: 'IN',
    theme,
    consent: {
      wellbeingData: true,
      journalNotes: true,
      coachPersonalization: true,
      shareNotesWithCoach: false,
      updatedAt: now,
    },
    onboardingComplete: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, deleteCurrentAuth } = useAuth();
  const { theme, setTheme, uiStyle, setUiStyle } = useTheme();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [activePlan, setActivePlan] = useState<GeneratedPlanResult | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [crisisOpen, setCrisisOpen] = useState(false);

  const repo = useMemo(() => getRepository(), []);
  const todayKey = getLocalDateKey();

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    async function load() {
      if (!user) {
        setProfile(null);
        setCheckins([]);
        setSessions([]);
        setJournal([]);
        setActivePlan(null);
        setLoadingData(false);
        return;
      }
      setLoadingData(true);
      const snapshot = await repo.loadAll(user.uid);
      if (cancelled) return;
      const loadedProfile =
        snapshot.profile ?? createDefaultProfile(user.uid, user.email, theme);
      setProfile(loadedProfile);
      setCheckins(snapshot.checkins);
      setSessions(snapshot.sessions);
      setJournal(snapshot.journal);
      if (snapshot.activePlan?.date === todayKey) {
        setActivePlan(snapshot.activePlan);
      }
      if (snapshot.profile?.theme) {
        setTheme(snapshot.profile.theme);
      }
      if (snapshot.profile?.uiStyle) {
        setUiStyle(snapshot.profile.uiStyle);
      }
      setLoadingData(false);

      // Keep UI synced in real time across phone & desktop via Firebase RTDB
      unsubscribe = repo.subscribe(user.uid, (live) => {
        if (live.profile) {
          setProfile(live.profile);
          if (live.profile.theme) setTheme(live.profile.theme);
          if (live.profile.uiStyle) setUiStyle(live.profile.uiStyle);
        }
        setCheckins(live.checkins);
        setSessions(live.sessions);
        setJournal(live.journal);
        if (live.activePlan?.date === todayKey) {
          setActivePlan(live.activePlan);
        }
      });
    }
    load();
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
    // Intentionally omit theme/uiStyle so switching appearance doesn't reload everything
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, repo, setTheme, setUiStyle, todayKey]);

  const todayCheckIn = useMemo(
    () => checkins.find((c) => c.date === todayKey) ?? null,
    [checkins, todayKey],
  );

  // Restore plan automatically if today's check-in exists
  useEffect(() => {
    let cancelled = false;
    async function hydratePlan() {
      if (!profile || !todayCheckIn || activePlan?.date === todayKey) return;
      const plan = await generateDailyPlan(
        profile,
        todayCheckIn,
        checkins,
        sessions,
      );
      if (!cancelled) {
        setActivePlan(plan);
        if (plan.plan.safetyFlag === 'crisis') {
          setCrisisOpen(true);
        }
      }
    }
    hydratePlan();
    return () => {
      cancelled = true;
    };
  }, [profile, todayCheckIn, checkins, sessions, todayKey, activePlan?.date]);

  const supportBannerActive = useMemo(
    () => hasThreeConsecutiveLowMoods(checkins),
    [checkins],
  );

  const saveProfile = useCallback(
    async (partial: Partial<UserProfile>) => {
      if (!user) throw new Error('Not signed in');
      const base = profile ?? createDefaultProfile(user.uid, user.email, theme);
      const next: UserProfile = {
        ...base,
        uiStyle: base.uiStyle ?? uiStyle,
        ...partial,
        consent: partial.consent ?? base.consent,
        updatedAt: new Date().toISOString(),
      };
      setProfile(next);
      await repo.saveProfile(next);
      return next;
    },
    [user, profile, theme, uiStyle, repo],
  );

  const updateThemeAndPersist = useCallback(
    async (nextTheme: ThemeId) => {
      setTheme(nextTheme);
      if (user && profile) {
        await saveProfile({ theme: nextTheme });
      }
    },
    [setTheme, user, profile, saveProfile],
  );

  const updateUiStyleAndPersist = useCallback(
    async (nextStyle: UiStyle) => {
      setUiStyle(nextStyle);
      if (user && profile) {
        await saveProfile({ uiStyle: nextStyle });
      }
    },
    [setUiStyle, user, profile, saveProfile],
  );

  const updateConsent = useCallback(
    async (patch: Partial<ConsentFlags>) => {
      if (!profile) return;
      const nextConsent: ConsentFlags = {
        ...profile.consent,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      await saveProfile({ consent: nextConsent });
    },
    [profile, saveProfile],
  );

  const submitCheckIn = useCallback(
    async (input: Omit<CheckIn, 'date' | 'timestamp'>) => {
      if (!user || !profile) throw new Error('Not signed in');
      const checkIn: CheckIn = {
        date: todayKey,
        mood: input.mood,
        energy: input.energy,
        stress: input.stress,
        note: input.note?.trim() || undefined,
        timestamp: new Date().toISOString(),
      };

      // Always run plan/safety evaluation immediately even if storage consent is off
      const nextHistory = [
        ...checkins.filter((c) => c.date !== todayKey),
        checkIn,
      ];
      const plan = await generateDailyPlan(
        profile,
        checkIn,
        nextHistory,
        sessions,
      );

      // Privacy by default: only persist mood/energy/stress if wellbeingData consent is ON
      if (profile.consent.wellbeingData) {
        const toStore: CheckIn = profile.consent.journalNotes
          ? checkIn
          : { ...checkIn, note: undefined };
        setCheckins(nextHistory.sort((a, b) => a.date.localeCompare(b.date)));
        await repo.saveCheckIn(user.uid, toStore);
      }

      setActivePlan(plan);
      await repo.saveActivePlan(user.uid, plan);
      const crisisDetected = plan.plan.safetyFlag === 'crisis';
      if (crisisDetected) {
        setCrisisOpen(true);
      }
      return { checkIn, plan, crisisDetected };
    },
    [user, profile, todayKey, checkins, sessions, repo],
  );

  const regeneratePlan = useCallback(
    async (options?: PlanOptions) => {
      if (!profile) return null;
      const seedCheckIn: CheckIn = todayCheckIn ?? {
        date: todayKey,
        mood: 3,
        energy: 3,
        stress: 3,
        timestamp: new Date().toISOString(),
      };
      const plan = await generateDailyPlan(
        profile,
        seedCheckIn,
        checkins,
        sessions,
        options,
      );
      setActivePlan(plan);
      if (user) {
        await repo.saveActivePlan(user.uid, plan);
      }
      return plan;
    },
    [user, profile, todayCheckIn, todayKey, checkins, sessions, repo],
  );

  const logSession = useCallback(
    async (record: Omit<SessionRecord, 'id' | 'createdAt'>) => {
      if (!user) throw new Error('Not signed in');
      const full: SessionRecord = {
        ...record,
        id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      };
      setSessions((prev) => [full, ...prev]);
      await repo.saveSession(user.uid, full);
      return full;
    },
    [user, repo],
  );

  const logRestDay = useCallback(async () => {
    const restPlan = {
      level: 'gentle' as const,
      body: [],
      mind: [],
      explanation: 'Intentional rest day—recovery builds physical and mental strength.',
      safetyFlag: null,
    };
    return logSession({
      date: todayKey,
      mode: 'mind',
      level: 'gentle',
      completed: true,
      isRestDay: true,
      totalSeconds: 0,
      bodySeconds: 0,
      mindSeconds: 0,
      plan: restPlan,
      planSource: 'rule-engine',
    });
  }, [logSession, todayKey]);

  const saveJournalEntry = useCallback(
    async (input: { id?: string; title: string; body: string; promptUsed?: string }) => {
      if (!user || !profile) throw new Error('Not signed in');
      if (!profile.consent.journalNotes) {
        throw new Error('Journal storage is turned off in your Privacy Settings.');
      }
      const now = new Date().toISOString();
      const existing = input.id ? journal.find((j) => j.id === input.id) : undefined;
      const entry: JournalEntry = {
        id: existing?.id ?? `jrn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: existing?.date ?? todayKey,
        title: input.title.trim() || 'Quiet note',
        body: input.body.trim(),
        promptUsed: input.promptUsed ?? existing?.promptUsed,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      setJournal((prev) => {
        const filtered = prev.filter((j) => j.id !== entry.id);
        return [entry, ...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      });
      await repo.saveJournalEntry(user.uid, entry);
      return entry;
    },
    [user, profile, journal, todayKey, repo],
  );

  const deleteJournalEntry = useCallback(
    async (id: string) => {
      if (!user) return;
      setJournal((prev) => prev.filter((j) => j.id !== id));
      await repo.deleteJournalEntry(user.uid, id);
    },
    [user, repo],
  );

  const buildExport = useCallback((): ExportPayload => {
    return {
      exportedAt: new Date().toISOString(),
      app: 'Thymin',
      version: '1.0.0',
      profile,
      checkins,
      sessions,
      journal,
    };
  }, [profile, checkins, sessions, journal]);

  const deleteAccountAndData = useCallback(async () => {
    if (!user) return;
    await repo.deleteAllUserData(user.uid);
    await deleteCurrentAuth();
    setProfile(null);
    setCheckins([]);
    setSessions([]);
    setJournal([]);
    setActivePlan(null);
  }, [user, repo, deleteCurrentAuth]);

  return (
    <DataContext.Provider
      value={{
        profile,
        checkins,
        sessions,
        journal,
        todayCheckIn,
        activePlan,
        loadingData,
        crisisOpen,
        openCrisis: () => setCrisisOpen(true),
        closeCrisis: () => setCrisisOpen(false),
        supportBannerActive,
        saveProfile,
        updateThemeAndPersist,
        updateUiStyleAndPersist,
        updateConsent,
        submitCheckIn,
        regeneratePlan,
        logSession,
        logRestDay,
        saveJournalEntry,
        deleteJournalEntry,
        buildExport,
        deleteAccountAndData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
