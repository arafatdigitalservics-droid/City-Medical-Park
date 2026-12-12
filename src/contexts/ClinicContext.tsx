import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../firebase';
import {
  ClinicSettings,
  DoctorProfile,
  MedicalService,
  OperationType,
  Testimonial,
  UserAccount,
  UserPrivateProfile,
} from '../types';
import {
  DEFAULT_DOCTORS,
  DEFAULT_SERVICES,
  DEFAULT_TESTIMONIALS,
  VERIFIED_CLINIC_SETTINGS,
} from '../data/defaultClinicData';

interface ClinicContextValue {
  authReady: boolean;
  user: User | null;
  userAccount: UserAccount | null;
  privateProfile: UserPrivateProfile | null;
  isAdmin: boolean;
  authError: string | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
  clinicSettings: ClinicSettings;
  services: MedicalService[];
  doctors: DoctorProfile[];
  testimonials: Testimonial[];
  loadingPublicData: boolean;
  isDatabaseSeeded: boolean;
  refreshPublicData: () => Promise<void>;
}

const ClinicContext = createContext<ClinicContextValue | undefined>(undefined);

export const ClinicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [privateProfile, setPrivateProfile] = useState<UserPrivateProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [clinicSettings, setClinicSettings] = useState<ClinicSettings>(VERIFIED_CLINIC_SETTINGS);
  const [services, setServices] = useState<MedicalService[]>(DEFAULT_SERVICES);
  const [doctors, setDoctors] = useState<DoctorProfile[]>(DEFAULT_DOCTORS);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(DEFAULT_TESTIMONIALS);
  const [loadingPublicData, setLoadingPublicData] = useState(true);
  const [isDatabaseSeeded, setIsDatabaseSeeded] = useState(false);

  const loadUserRecords = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const isBootstrappedAdmin =
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
      firebaseUser.emailVerified;

    let adminDocExists = false;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', uid));
      adminDocExists = adminSnap.exists();
    } catch {
      adminDocExists = false;
    }

    const resolvedAdmin = isBootstrappedAdmin || adminDocExists;
    setIsAdmin(resolvedAdmin);

    // Ensure user account doc exists
    const userDocRef = doc(db, 'users', uid);
    try {
      const userSnap = await getDoc(userDocRef);
      if (userSnap.exists()) {
        setUserAccount(userSnap.data() as UserAccount);
      } else if (firebaseUser.emailVerified) {
        const displayName = (firebaseUser.displayName || firebaseUser.email || 'Patient').slice(0, 120);
        const newAccount: UserAccount = {
          uid,
          displayName,
          role: resolvedAdmin ? 'admin' : 'patient',
        };
        await setDoc(userDocRef, {
          ...newAccount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setUserAccount(newAccount);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }

    // Ensure private profile doc exists
    const privateRef = doc(db, 'users', uid, 'private', 'profile');
    try {
      const privateSnap = await getDoc(privateRef);
      if (privateSnap.exists()) {
        setPrivateProfile(privateSnap.data() as UserPrivateProfile);
      } else if (firebaseUser.emailVerified && firebaseUser.email) {
        const initialPrivate: UserPrivateProfile = {
          uid,
          email: firebaseUser.email.slice(0, 150),
          phone: '',
          dateOfBirth: '',
          gender: '',
          address: '',
          emergencyContact: '',
          bloodGroup: '',
          allergies: '',
        };
        await setDoc(privateRef, {
          ...initialPrivate,
          updatedAt: serverTimestamp(),
        });
        setPrivateProfile(initialPrivate);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}/private/profile`);
    }
  }, []);

  const refreshUserProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    await loadUserRecords(auth.currentUser);
  }, [loadUserRecords]);

  const refreshPublicData = useCallback(async () => {
    setLoadingPublicData(true);
    try {
      const [settingsSnap, servicesSnap, doctorsSnap, testimonialsSnap] = await Promise.all([
        getDoc(doc(db, 'clinicSettings', 'main')),
        getDocs(query(collection(db, 'services'), orderBy('sortOrder', 'asc'), limit(50))),
        getDocs(query(collection(db, 'doctors'), limit(50))),
        getDocs(
          query(
            collection(db, 'testimonials'),
            where('approved', '==', true),
            limit(25)
          )
        ),
      ]);

      if (settingsSnap.exists()) {
        const data = settingsSnap.data() as Omit<ClinicSettings, 'id'>;
        const normalizedRaw = (data.email || '').trim().toLowerCase();
        const resolvedEmail =
          !normalizedRaw ||
          normalizedRaw === 'care@citymedicalpark.qa' ||
          normalizedRaw === 'citymp@gmail.com'
            ? VERIFIED_CLINIC_SETTINGS.email
            : data.email;
        setClinicSettings({
          id: settingsSnap.id,
          ...data,
          email: resolvedEmail,
        });
        setIsDatabaseSeeded(true);
      } else {
        setClinicSettings(VERIFIED_CLINIC_SETTINGS);
        setIsDatabaseSeeded(false);
      }

      if (!servicesSnap.empty) {
        const list = servicesSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MedicalService, 'id'>),
        }));
        setServices(list);
      } else {
        setServices(DEFAULT_SERVICES);
      }

      if (!doctorsSnap.empty) {
        const list = doctorsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DoctorProfile, 'id'>),
        }));
        setDoctors(list);
      } else {
        setDoctors(DEFAULT_DOCTORS);
      }

      if (!testimonialsSnap.empty) {
        const list = testimonialsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Testimonial, 'id'>),
        }));
        setTestimonials(list);
      } else {
        setTestimonials(DEFAULT_TESTIMONIALS);
      }
    } catch (error) {
      console.warn('Public data fetch fallback applied:', error);
    } finally {
      setLoadingPublicData(false);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    void refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        void loadUserRecords(firebaseUser).finally(() => setAuthReady(true));
      } else {
        setUserAccount(null);
        setPrivateProfile(null);
        setIsAdmin(false);
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [loadUserRecords]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      await loadUserRecords(credential.user);
      return credential.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to complete Google sign-in.';
      setAuthError(msg);
      return null;
    } finally {
      setSigningIn(false);
    }
  }, [loadUserRecords]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setUserAccount(null);
    setPrivateProfile(null);
    setIsAdmin(false);
  }, []);

  const value = useMemo<ClinicContextValue>(
    () => ({
      authReady,
      user,
      userAccount,
      privateProfile,
      isAdmin,
      authError,
      signingIn,
      signInWithGoogle,
      signOutUser,
      refreshUserProfile,
      clinicSettings,
      services,
      doctors,
      testimonials,
      loadingPublicData,
      isDatabaseSeeded,
      refreshPublicData,
    }),
    [
      authReady,
      user,
      userAccount,
      privateProfile,
      isAdmin,
      authError,
      signingIn,
      signInWithGoogle,
      signOutUser,
      refreshUserProfile,
      clinicSettings,
      services,
      doctors,
      testimonials,
      loadingPublicData,
      isDatabaseSeeded,
      refreshPublicData,
    ]
  );

  return <ClinicContext.Provider value={value}>{children}</ClinicContext.Provider>;
};

export function useClinic(): ClinicContextValue {
  const ctx = useContext(ClinicContext);
  if (!ctx) {
    throw new Error('useClinic must be used within a ClinicProvider');
  }
  return ctx;
}
