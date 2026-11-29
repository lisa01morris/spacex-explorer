import { initializeApp, getApp, getApps } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  signInWithPopup, 
  GoogleAuthProvider,
  sendPasswordResetEmail,
  updateProfile,
  type User as FirebaseUser
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Environment variables with user fallback
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBqg-O7ZdxXf8cyNFQjxbWtlQ6NUHj6ua4",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "spacex-ccc40.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "spacex-ccc40",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "spacex-ccc40.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "762136780852",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:762136780852:web:8b5471a59bf5aa11ab6a61",
};

// Check if config exists and is not placeholder
export const isFirebaseConfigured = !!(
  firebaseConfig.apiKey && 
  firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY' &&
  firebaseConfig.projectId
);

let app;
let auth: any = null;
let db: any = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (error) {
    console.error('Failed to initialize real Firebase:', error);
  }
}

export { auth, db };

// Mock storage for local test mode
const MOCK_USERS_KEY = 'slipmint_portal_mock_users';
const MOCK_SESSION_KEY = 'slipmint_portal_mock_session';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  createdAt: string;
  providerId: string;
}

// Helpers for mock auth
const getMockUsers = (): Record<string, any> => {
  const data = localStorage.getItem(MOCK_USERS_KEY);
  return data ? JSON.parse(data) : {};
};

const saveMockUser = (user: any) => {
  const users = getMockUsers();
  users[user.email.toLowerCase()] = user;
  localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
};

// Wrap authentication functions to support mock mode fallback
export const loginUser = async (email: string, pass: string, useMock = false): Promise<UserProfile> => {
  if (isFirebaseConfigured && !useMock) {
    if (!auth) throw new Error('Firebase Auth is not initialized.');
    const userCredential = await signInWithEmailAndPassword(auth, email, pass);
    const u = userCredential.user;
    return {
      uid: u.uid,
      email: u.email,
      displayName: u.displayName || email.split('@')[0],
      photoURL: u.photoURL,
      emailVerified: u.emailVerified,
      createdAt: u.metadata.creationTime || new Date().toISOString(),
      providerId: 'password',
    };
  } else {
    // Mock Auth Flow
    await new Promise(resolve => setTimeout(resolve, 800)); // Simulate network latency
    const users = getMockUsers();
    const user = users[email.toLowerCase()];
    if (!user || user.password !== pass) {
      throw new Error('auth/invalid-credential: The email or password entered is incorrect.');
    }
    const session = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: null,
      emailVerified: true,
      createdAt: user.createdAt,
      providerId: 'password',
    };
    localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(session));
    return session;
  }
};

export const registerUser = async (email: string, pass: string, displayName: string, useMock = false): Promise<UserProfile> => {
  if (isFirebaseConfigured && !useMock) {
    if (!auth) throw new Error('Firebase Auth is not initialized.');
    const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
    const u = userCredential.user;
    await updateProfile(u, { displayName });
    return {
      uid: u.uid,
      email: u.email,
      displayName: displayName,
      photoURL: u.photoURL,
      emailVerified: u.emailVerified,
      createdAt: u.metadata.creationTime || new Date().toISOString(),
      providerId: 'password',
    };
  } else {
    // Mock Auth Flow
    await new Promise(resolve => setTimeout(resolve, 1000));
    const users = getMockUsers();
    if (users[email.toLowerCase()]) {
      throw new Error('auth/email-already-in-use: The email address is already in use by another account.');
    }
    const newUser = {
      uid: 'mock-uid-' + Math.random().toString(36).substr(2, 9),
      email,
      password: pass,
      displayName,
      createdAt: new Date().toISOString(),
    };
    saveMockUser(newUser);
    const session = {
      uid: newUser.uid,
      email: newUser.email,
      displayName: newUser.displayName,
      photoURL: null,
      emailVerified: true,
      createdAt: newUser.createdAt,
      providerId: 'password',
    };
    localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(session));
    return session;
  }
};

export const loginWithGoogle = async (useMock = false): Promise<UserProfile> => {
  if (isFirebaseConfigured && !useMock) {
    if (!auth) throw new Error('Firebase Auth is not initialized.');
    const provider = new GoogleAuthProvider();
    // Prefer popup for AI Studio preview environment
    const userCredential = await signInWithPopup(auth, provider);
    const u = userCredential.user;
    return {
      uid: u.uid,
      email: u.email,
      displayName: u.displayName,
      photoURL: u.photoURL,
      emailVerified: u.emailVerified,
      createdAt: u.metadata.creationTime || new Date().toISOString(),
      providerId: 'google.com',
    };
  } else {
    // Mock Google Sign-In Flow
    await new Promise(resolve => setTimeout(resolve, 1200));
    const randId = Math.random().toString(36).substr(2, 9);
    const session = {
      uid: 'mock-google-uid-' + randId,
      email: `google.user.${randId}@gmail.com`,
      displayName: `Google Explorer ${randId.slice(0, 4)}`,
      photoURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${randId}`,
      emailVerified: true,
      createdAt: new Date().toISOString(),
      providerId: 'google.com',
    };
    localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(session));
    return session;
  }
};

export const logoutUser = async (useMock = false): Promise<void> => {
  if (isFirebaseConfigured && !useMock) {
    if (!auth) throw new Error('Firebase Auth is not initialized.');
    await signOut(auth);
  } else {
    localStorage.removeItem(MOCK_SESSION_KEY);
  }
};

export const resetPassword = async (email: string, useMock = false): Promise<void> => {
  if (isFirebaseConfigured && !useMock) {
    if (!auth) throw new Error('Firebase Auth is not initialized.');
    await sendPasswordResetEmail(auth, email);
  } else {
    await new Promise(resolve => setTimeout(resolve, 800));
    const users = getMockUsers();
    if (!users[email.toLowerCase()]) {
      throw new Error('auth/user-not-found: There is no user record corresponding to this identifier.');
    }
  }
};

export const getSessionUser = (): UserProfile | null => {
  const session = localStorage.getItem(MOCK_SESSION_KEY);
  return session ? JSON.parse(session) : null;
};
