import { initializeApp, getApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  updateProfile,
  onIdTokenChanged,
  type Auth,
  type User as FirebaseUser,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

// Public Firebase Client SDK configuration (never contains Admin SDK secrets)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBqg-O7ZdxXf8cyNFQjxbWtlQ6NUHj6ua4',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'spacex-ccc40.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'spacex-ccc40',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'spacex-ccc40.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '762136780852',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:762136780852:web:8b5471a59bf5aa11ab6a61',
};

export const isFirebaseConfigured = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY' &&
  firebaseConfig.projectId
);

let app: FirebaseApp | undefined;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (error) {
    console.error('Failed to initialize Firebase:', error);
  }
}

export { auth, db };

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  createdAt: string;
  providerId: string;
  role: 'super_admin' | 'user';
}

export async function extractVerifiedRole(
  user: FirebaseUser,
  forceRefresh = false
): Promise<'super_admin' | 'user'> {
  try {
    const tokenResult = await user.getIdTokenResult(forceRefresh);
    return tokenResult.claims?.role === 'super_admin' ? 'super_admin' : 'user';
  } catch {
    return 'user';
  }
}

export async function getCurrentFirebaseToken(forceRefresh = false): Promise<string | null> {
  if (!auth?.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export async function getVerifiedRoleFromFirebase(
  forceRefresh = false
): Promise<'super_admin' | 'user'> {
  if (!auth?.currentUser) return 'user';
  return extractVerifiedRole(auth.currentUser, forceRefresh);
}

export async function buildProfileFromFirebaseUser(
  u: FirebaseUser,
  forceRefresh = false
): Promise<UserProfile> {
  const role = await extractVerifiedRole(u, forceRefresh);
  const providerId = u.providerData?.[0]?.providerId || 'password';
  return {
    uid: u.uid,
    email: u.email,
    displayName: u.displayName || (u.email ? u.email.split('@')[0] : 'Commander'),
    photoURL: u.photoURL,
    emailVerified: u.emailVerified,
    createdAt: u.metadata.creationTime || new Date().toISOString(),
    providerId,
    role,
  };
}

export function subscribeToFirebaseAuth(
  callback: (profile: UserProfile | null) => void
): () => void {
  if (!auth) return () => {};
  return onIdTokenChanged(auth, async (fbUser) => {
    if (!fbUser) {
      callback(null);
      return;
    }
    const profile = await buildProfileFromFirebaseUser(fbUser, false);
    callback(profile);
  });
}

export const loginUser = async (email: string, pass: string): Promise<UserProfile> => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase Auth is not initialized.');
  }
  const userCredential = await signInWithEmailAndPassword(auth, email, pass);
  return buildProfileFromFirebaseUser(userCredential.user, true);
};

export const registerUser = async (
  email: string,
  pass: string,
  displayName: string
): Promise<UserProfile> => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase Auth is not initialized.');
  }
  const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
  const u = userCredential.user;
  await updateProfile(u, { displayName });
  // Newly registered users ALWAYS receive role: 'user'
  return buildProfileFromFirebaseUser(u, true);
};

export const loginWithGoogle = async (): Promise<UserProfile> => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase Auth is not initialized.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const userCredential = await signInWithPopup(auth, provider);
  return buildProfileFromFirebaseUser(userCredential.user, true);
};

export const logoutUser = async (): Promise<void> => {
  if (auth) {
    await signOut(auth);
  }
};

export const resetPassword = async (email: string): Promise<void> => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase Auth is not initialized.');
  }
  await sendPasswordResetEmail(auth, email);
};
