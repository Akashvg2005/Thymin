import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  getRedirectResult,
  linkWithPopup,
  linkWithRedirect,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  unlink,
  type User as FirebaseUser,
} from 'firebase/auth';
import { getFirebaseServices, isFirebaseConfigured } from '../lib/firebase';

function formatAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/configuration-not-found':
      return 'Firebase Authentication is not enabled yet for this project. Open Firebase Console → Authentication → Sign-in method and enable Email/Password and Google.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is disabled in Firebase Console → Authentication → Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized yet. Add thymin-app.web.app in Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/credential-already-in-use':
      return 'That Google account is already linked to another Thymin user.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a password. Log in with your email first, then link Google from Settings.';
    case 'auth/provider-already-linked':
      return 'Google is already linked to this account.';
    case 'auth/requires-recent-login':
      return 'For your security, please log out and log back in before changing account links.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Please choose a password of at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password did not match.';
    case 'auth/internal-error':
      return 'Browser privacy settings or Google sign-in iframe failed to load. Allow popups/cookies for thymin-app.web.app or try Email & Password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please pause for a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network unavailable. Check your connection and try again.';
    default:
      return err instanceof Error ? err.message : 'Could not complete sign-in.';
  }
}

export interface AuthUser {
  uid: string;
  email: string;
  mode: 'firebase' | 'local';
  providerIds: string[];
  displayName?: string | null;
}

function mapFirebaseUser(fbUser: FirebaseUser): AuthUser {
  return {
    uid: fbUser.uid,
    email: fbUser.email ?? '',
    mode: 'firebase',
    providerIds: fbUser.providerData.map((p) => p.providerId),
    displayName: fbUser.displayName,
  };
}

function makeGoogleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

interface LocalAccountRecord {
  uid: string;
  email: string;
  passwordHash: string;
}

export interface GoogleSignInResult {
  needsRegistration: boolean;
  email?: string;
}

export interface PendingRegisterPrompt {
  email: string;
  message: string;
}

const GOOGLE_INTENT_KEY = 'thymin_google_intent';
const GOOGLE_REDIRECT_TRIED_KEY = 'thymin_google_redirect_tried';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isFirebase: boolean;
  pendingRegisterPrompt: PendingRegisterPrompt | null;
  clearPendingRegisterPrompt: () => void;
  signUp: (email: string, password: string) => Promise<void>;
  logIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: (intent: 'login' | 'signup') => Promise<GoogleSignInResult>;
  linkGoogleAccount: () => Promise<void>;
  unlinkGoogleAccount: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logOut: () => Promise<void>;
  deleteCurrentAuth: () => Promise<void>;
}

const LOCAL_ACCOUNTS_KEY = 'mindmotion_local_accounts_v1';
const LOCAL_SESSION_KEY = 'mindmotion_local_session_v1';

async function hashLocalPassword(password: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(`mindmotion-local:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return btoa(password);
}

function readLocalAccounts(): LocalAccountRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as LocalAccountRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAccounts(accounts: LocalAccountRecord[]) {
  localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingRegisterPrompt, setPendingRegisterPrompt] =
    useState<PendingRegisterPrompt | null>(null);
  const checkingGoogleLoginRef = useRef(false);

  const clearPendingRegisterPrompt = useCallback(() => {
    setPendingRegisterPrompt(null);
  }, []);

  useEffect(() => {
    const svc = getFirebaseServices();
    if (!svc) {
      try {
        const raw = localStorage.getItem(LOCAL_SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AuthUser>;
          setUser({
            uid: parsed.uid ?? '',
            email: parsed.email ?? '',
            mode: 'local',
            providerIds: Array.isArray(parsed.providerIds)
              ? parsed.providerIds
              : ['password'],
          });
        }
      } catch {
        setUser(null);
      }
      setLoading(false);
      return;
    }

    // Complete redirect-based Google sign-in/linking on mobile browsers
    const redirectIntent = (() => {
      try {
        return sessionStorage.getItem(GOOGLE_INTENT_KEY);
      } catch {
        return null;
      }
    })();

    if (redirectIntent === 'login') {
      checkingGoogleLoginRef.current = true;
    }

    getRedirectResult(svc.auth)
      .then(async (res) => {
        try {
          sessionStorage.removeItem(GOOGLE_INTENT_KEY);
        } catch {
          // Ignore storage restrictions
        }
        if (!res?.user) return;
        const isNew = Boolean(getAdditionalUserInfo(res)?.isNewUser);
        if (redirectIntent === 'login' && isNew) {
          const email = res.user.email ?? '';
          try {
            await res.user.delete();
          } catch {
            await firebaseSignOut(svc.auth);
          }
          setUser(null);
          setPendingRegisterPrompt({
            email,
            message: email
              ? `No Thymin account exists for ${email} yet. Please register here to get started.`
              : 'No Thymin account exists for this Google account yet. Please register here to get started.',
          });
          return;
        }
        try {
          sessionStorage.removeItem(GOOGLE_REDIRECT_TRIED_KEY);
        } catch {
          // Ignore storage restrictions
        }
        setUser(mapFirebaseUser(res.user));
      })
      .catch((err) => {
        setPendingRegisterPrompt({
          email: '',
          message: formatAuthError(err),
        });
      })
      .finally(() => {
        if (redirectIntent === 'login') {
          checkingGoogleLoginRef.current = false;
        }
      });

    const unsub = onAuthStateChanged(svc.auth, (fbUser) => {
      // Prevent flashing onboarding while verifying a Google login intent
      if (checkingGoogleLoginRef.current && fbUser) {
        return;
      }
      if (fbUser) {
        setUser(mapFirebaseUser(fbUser));
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  async function signUp(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || password.length < 6) {
      throw new Error(
        'Please enter a valid email and a password of at least 6 characters.',
      );
    }
    const svc = getFirebaseServices();
    if (svc) {
      try {
        const cred = await createUserWithEmailAndPassword(
          svc.auth,
          cleanEmail,
          password,
        );
        setUser(mapFirebaseUser(cred.user));
        return;
      } catch (err) {
        throw new Error(formatAuthError(err));
      }
    }

    const accounts = readLocalAccounts();
    if (accounts.some((a) => a.email === cleanEmail)) {
      throw new Error(
        'An account with this email already exists on this device.',
      );
    }
    const uid = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const passwordHash = await hashLocalPassword(password);
    accounts.push({ uid, email: cleanEmail, passwordHash });
    writeLocalAccounts(accounts);

    const authUser: AuthUser = {
      uid,
      email: cleanEmail,
      mode: 'local',
      providerIds: ['password'],
    };
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(authUser));
    setUser(authUser);
  }

  async function logIn(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();
    const svc = getFirebaseServices();
    if (svc) {
      try {
        const cred = await signInWithEmailAndPassword(
          svc.auth,
          cleanEmail,
          password,
        );
        setUser(mapFirebaseUser(cred.user));
        return;
      } catch (err) {
        throw new Error(formatAuthError(err));
      }
    }

    const accounts = readLocalAccounts();
    const found = accounts.find((a) => a.email === cleanEmail);
    const passwordHash = await hashLocalPassword(password);
    if (!found || found.passwordHash !== passwordHash) {
      throw new Error('Email or password did not match on this device.');
    }
    const authUser: AuthUser = {
      uid: found.uid,
      email: found.email,
      mode: 'local',
      providerIds: ['password'],
    };
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(authUser));
    setUser(authUser);
  }

  async function signInWithGoogle(
    intent: 'login' | 'signup',
  ): Promise<GoogleSignInResult> {
    const svc = getFirebaseServices();
    if (!svc) {
      throw new Error(
        'Google sign-in requires cloud Firebase Authentication to be configured.',
      );
    }
    const provider = makeGoogleProvider();
    if (intent === 'login') {
      checkingGoogleLoginRef.current = true;
    }
    try {
      const cred = await signInWithPopup(svc.auth, provider);
      const isNew = Boolean(getAdditionalUserInfo(cred)?.isNewUser);

      // When logging in with an unregistered Google account, do NOT silently
      // create an account — remove the temp record and guide user to Register.
      if (intent === 'login' && isNew) {
        const email = cred.user.email ?? '';
        try {
          await cred.user.delete();
        } catch {
          await firebaseSignOut(svc.auth);
        }
        setUser(null);
        setPendingRegisterPrompt({
          email,
          message: email
            ? `No Thymin account exists for ${email} yet. Please register here to get started.`
            : 'No Thymin account exists for this Google account yet. Please register here to get started.',
        });
        return { needsRegistration: true, email };
      }

      setPendingRegisterPrompt(null);
      setUser(mapFirebaseUser(cred.user));
      return { needsRegistration: false, email: cred.user.email ?? undefined };
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      // Mobile / partitioned browsers may block popups or cross-origin iframes (auth/internal-error).
      // Fall back once to full-page redirect when safe to do so.
      const alreadyTriedRedirect = (() => {
        try {
          return sessionStorage.getItem(GOOGLE_REDIRECT_TRIED_KEY) === '1';
        } catch {
          return false;
        }
      })();
      if (
        code === 'auth/popup-blocked' ||
        (code === 'auth/internal-error' && !alreadyTriedRedirect)
      ) {
        try {
          sessionStorage.setItem(GOOGLE_INTENT_KEY, intent);
          sessionStorage.setItem(GOOGLE_REDIRECT_TRIED_KEY, '1');
        } catch {
          // Ignore storage restrictions
        }
        await signInWithRedirect(svc.auth, provider);
        return { needsRegistration: false };
      }
      throw new Error(formatAuthError(err));
    } finally {
      checkingGoogleLoginRef.current = false;
    }
  }

  async function linkGoogleAccount() {
    const svc = getFirebaseServices();
    if (!svc || !svc.auth.currentUser) {
      throw new Error(
        'Google account linking requires a signed-in cloud Firebase account.',
      );
    }
    const provider = makeGoogleProvider();
    try {
      const cred = await linkWithPopup(svc.auth.currentUser, provider);
      setUser(mapFirebaseUser(cred.user));
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        await linkWithRedirect(svc.auth.currentUser, provider);
        return;
      }
      throw new Error(formatAuthError(err));
    }
  }

  async function unlinkGoogleAccount() {
    const svc = getFirebaseServices();
    if (!svc || !svc.auth.currentUser) return;
    if (svc.auth.currentUser.providerData.length <= 1) {
      throw new Error(
        'Add another sign-in method before unlinking Google so you do not lose access.',
      );
    }
    try {
      const updated = await unlink(svc.auth.currentUser, 'google.com');
      setUser(mapFirebaseUser(updated));
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  }

  async function resetPassword(email: string) {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      throw new Error('Enter your email address above first.');
    }
    const svc = getFirebaseServices();
    if (!svc) {
      throw new Error(
        'Password reset emails are only available in cloud mode.',
      );
    }
    try {
      await sendPasswordResetEmail(svc.auth, cleanEmail);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  }

  async function logOut() {
    const svc = getFirebaseServices();
    if (svc) {
      await firebaseSignOut(svc.auth);
    } else {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    }
    setUser(null);
  }

  async function deleteCurrentAuth() {
    const svc = getFirebaseServices();
    if (svc && svc.auth.currentUser) {
      await svc.auth.currentUser.delete();
      setUser(null);
      return;
    }
    if (user) {
      const remaining = readLocalAccounts().filter((a) => a.uid !== user.uid);
      writeLocalAccounts(remaining);
    }
    localStorage.removeItem(LOCAL_SESSION_KEY);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebase: isFirebaseConfigured,
        pendingRegisterPrompt,
        clearPendingRegisterPrompt,
        signUp,
        logIn,
        signInWithGoogle,
        linkGoogleAccount,
        unlinkGoogleAccount,
        resetPassword,
        logOut,
        deleteCurrentAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
