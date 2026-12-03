import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  updateProfile as updateFirebaseAuthProfile,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { CustomerProfile } from '../types/store';
import { OperationType, handleFirestoreError } from '../lib/firestoreError';

const BOOTSTRAP_ADMIN_EMAILS = new Set([
  'usitakatelvin@gmail.com',
  'plugpointsandaccessories@gmail.com',
]);

interface AuthContextValue {
  user: User | null;
  profile: CustomerProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isEmailVerified: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (params: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
  }) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  saveCustomerProfile: (data: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    state: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const syncUserDocuments = useCallback(async (firebaseUser: User) => {
    const email = (firebaseUser.email || '').toLowerCase();
    const emailVerified = firebaseUser.emailVerified;

    const bootstrapAdmin = emailVerified && BOOTSTRAP_ADMIN_EMAILS.has(email);
    let firestoreAdmin = false;

    if (emailVerified) {
      try {
        const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
        firestoreAdmin = adminDoc.exists();
      } catch {
        firestoreAdmin = false;
      }
    }

    setIsAdmin(bootstrapAdmin || firestoreAdmin);

    if (!emailVerified) {
      setProfile(null);
      return;
    }

    // Ensure profile exists for verified user
    const profileRef = doc(db, 'users', firebaseUser.uid);
    try {
      const snap = await getDoc(profileRef);
      if (!snap.exists()) {
        await setDoc(profileRef, {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          fullName: firebaseUser.displayName || email.split('@')[0] || 'Plugpoints Customer',
          phone: '',
          address: '',
          city: 'Ikeja',
          state: 'Lagos',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
    }
  }, []);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!firebaseUser) {
        setProfile(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      await syncUserDocuments(firebaseUser);

      if (firebaseUser.emailVerified) {
        unsubProfile = onSnapshot(
          doc(db, 'users', firebaseUser.uid),
          (snap) => {
            if (snap.exists()) {
              setProfile(snap.data() as CustomerProfile);
            }
            setLoading(false);
          },
          (err) => {
            setLoading(false);
            handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
          }
        );
      } else {
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, [syncUserDocuments]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        const msg =
          'Email/Password sign-in is not enabled yet in Firebase Console (Authentication -> Sign-in method -> Email/Password). Please enable it or use Google Sign-In.';
        setAuthError(msg);
        throw new Error(msg);
      }
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        const msg = 'Invalid email address or password.';
        setAuthError(msg);
        throw new Error(msg);
      }
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const registerWithEmail = useCallback(
    async (params: { email: string; password: string; fullName: string; phone: string }) => {
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
        await updateFirebaseAuthProfile(cred.user, { displayName: params.fullName.trim() });
        await sendEmailVerification(cred.user);
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed') {
          const msg =
            'Email/Password registration is not enabled yet in Firebase Console (Authentication -> Sign-in method -> Email/Password). Enable it in your Firebase Console or use Google Sign-In.';
          setAuthError(msg);
          throw new Error(msg);
        }
        if (code === 'auth/email-already-in-use') {
          const msg = 'An account with this email already exists. Please sign in instead.';
          setAuthError(msg);
          throw new Error(msg);
        }
        const msg = err instanceof Error ? err.message : 'Unable to create account.';
        setAuthError(msg);
        throw err;
      }
    },
    []
  );

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed);
    if (refreshed) {
      await syncUserDocuments(refreshed);
    }
  }, [syncUserDocuments]);

  const saveCustomerProfile = useCallback(
    async (data: {
      fullName: string;
      phone: string;
      address: string;
      city: string;
      state: string;
    }) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) {
        throw new Error('Please sign in with a verified email to update your profile.');
      }
      const uid = auth.currentUser.uid;
      const ref = doc(db, 'users', uid);
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            uid,
            email: auth.currentUser.email || '',
            fullName: data.fullName.trim().slice(0, 120),
            phone: data.phone.trim().slice(0, 32),
            address: data.address.trim().slice(0, 300),
            city: data.city.trim().slice(0, 80),
            state: data.state.trim().slice(0, 80),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            fullName: data.fullName.trim().slice(0, 120),
            phone: data.phone.trim().slice(0, 32),
            address: data.address.trim().slice(0, 300),
            city: data.city.trim().slice(0, 80),
            state: data.state.trim().slice(0, 80),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isEmailVerified: Boolean(user?.emailVerified),
        authError,
        clearAuthError,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resendVerification,
        refreshAuthUser,
        saveCustomerProfile,
        logout,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
