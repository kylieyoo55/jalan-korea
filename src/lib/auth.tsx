// Firebase Auth provider for Jalan Korea v2.0 (Google, Apple, Email/Password) + graceful local-only mode.
import * as AppleAuthentication from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';
import {
  GoogleAuthProvider,
  OAuthProvider,
  User,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  getRedirectResult,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { firebaseAuth, firebaseEnabled, firestoreDb } from './firebase';

WebBrowser.maybeCompleteAuthSession();

export type AppSession = {
  user: {
    id: string;
    email?: string;
    user_metadata?: { full_name?: string; name?: string };
  };
  access_token?: string;
};

function needAuth() {
  if (!firebaseAuth) throw new Error('Firebase credentials are not configured yet (EXPO_PUBLIC_FIREBASE_*).');
  return firebaseAuth;
}

function mapUser(u: User, token?: string): AppSession {
  return {
    user: {
      id: u.uid,
      email: u.email ?? undefined,
      user_metadata: { full_name: u.displayName ?? undefined, name: u.displayName ?? undefined },
    },
    access_token: token,
  };
}

export function formatAuthError(e: unknown): string {
  const err = e as { code?: string; message?: string };
  const code = err?.code || '';
  const byCode: Record<string, string> = {
    'auth/unauthorized-domain': 'Unauthorized domain. Please add jalan-korea.vercel.app in Firebase Auth settings.',
    'auth/popup-blocked': 'Popup was blocked. Please allow popups or try again.',
    'auth/network-request-failed': 'Network error. Please check your connection.',
    'auth/invalid-credential': 'Invalid email or password. Please check and try again.',
    'auth/email-already-in-use': 'This email is already registered. Please sign in instead.',
    'auth/weak-password': 'Password must be at least 6 characters.',
  };
  return byCode[code] || err?.message || String(e);
}

export async function signInWithGoogle() {
  const auth = needAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  if (Platform.OS === 'web') {
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, provider);
        return;
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      throw new Error(formatAuthError(e));
    }
  }
}

export async function signInWithApple() {
  const auth = needAuth();
  const provider = new OAuthProvider('apple.com');
  provider.addScope('email');
  provider.addScope('name');
  if (Platform.OS === 'web') {
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/popup-blocked') { await signInWithRedirect(auth, provider); return; }
      if (code === 'auth/popup-closed-by-user') return;
      throw new Error(formatAuthError(e));
    }
    return;
  }
  if (Platform.OS !== 'ios') throw new Error('Apple Sign-In is supported on iOS and Web.');
  const cred = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  });
  if (!cred.identityToken) throw new Error('No identity token from Apple.');
  const res = await signInWithCredential(auth, provider.credential({ idToken: cred.identityToken }));
  const name = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ');
  if (name && !res.user.displayName) await updateProfile(res.user, { displayName: name });
}

export async function signInWithEmail(email: string, password: string) {
  try { await signInWithEmailAndPassword(needAuth(), email, password); }
  catch (e) { throw new Error(formatAuthError(e)); }
}

export async function signUpWithEmail(email: string, password: string) {
  try { await createUserWithEmailAndPassword(needAuth(), email, password); return false; }
  catch (e) { throw new Error(formatAuthError(e)); }
}

export async function signOut() {
  if (firebaseAuth) await firebaseSignOut(firebaseAuth);
}

type AuthCtx = {
  session: AppSession | null;
  ready: boolean;
  isAdmin: boolean;
  enabled: boolean;
  authError: string | null;
  clearAuthError: () => void;
  getIdToken: () => Promise<string | undefined>;
};

const Ctx = createContext<AuthCtx>({
  session: null,
  ready: false,
  isAdmin: false,
  enabled: false,
  authError: null,
  clearAuthError: () => {},
  getIdToken: async () => undefined,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AppSession | null>(null);
  const [ready, setReady] = useState(!firebaseEnabled);
  const [adminOf, setAdminOf] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const clearAuthError = useCallback(() => setAuthError(null), []);

  useEffect(() => {
    if (!firebaseAuth) return;
    return onAuthStateChanged(firebaseAuth, async (user) => {
      if (!user) { setSession(null); setAdminOf(null); setReady(true); return; }
      const token = await user.getIdToken().catch(() => undefined);
      setAuthError(null);
      setSession(mapUser(user, token));
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!firebaseAuth || Platform.OS !== 'web') return;
    getRedirectResult(firebaseAuth).catch((e) => setAuthError(formatAuthError(e)));
  }, []);

  const uid = session?.user.id;
  useEffect(() => {
    if (!firestoreDb || !uid) return;
    let alive = true;
    getDoc(doc(firestoreDb, 'jalankorea_admins', uid))
      .then((snap) => { if (alive) setAdminOf(snap.exists() ? uid : null); })
      .catch(() => { if (alive) setAdminOf(null); });
    return () => { alive = false; };
  }, [uid]);

  const ADMIN_EMAILS = new Set(['kylieyoo55@gmail.com']);
  const devEmail = __DEV__ ? process.env.EXPO_PUBLIC_DEV_ADMIN_EMAIL : undefined;
  const emailLower = session?.user.email?.toLowerCase();
  const isAdmin = !!uid && (adminOf === uid || (!!emailLower && ADMIN_EMAILS.has(emailLower)) || (!!devEmail && session?.user.email === devEmail));

  const getIdToken = async () => {
    const u = firebaseAuth?.currentUser;
    if (!u) return undefined;
    return u.getIdToken(true).catch(() => undefined);
  };

  return (
    <Ctx.Provider value={{ session, ready, isAdmin, enabled: firebaseEnabled, authError, clearAuthError, getIdToken }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
