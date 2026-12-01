import 'dotenv/config';
import fs from 'node:fs';
import {
  cert,
  getApp,
  getApps,
  initializeApp,
  type ServiceAccount,
} from 'firebase-admin/app';
import { getAuth, type Auth, type DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

export type VerifiedRole = 'super_admin' | 'user';

export interface VerifiedTokenResult {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  emailVerified: boolean;
  role: VerifiedRole;
  claims: Record<string, unknown>;
}

export const INITIAL_SUPER_ADMIN_EMAIL = (
  process.env.INITIAL_SUPER_ADMIN_EMAIL || 'luckmanorg@gmail.com'
).toLowerCase();

export const FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID || 'spacex-ccc40';

let adminAuthInstance: Auth | null = null;
let adminDbInstance: Firestore | null = null;
let initAttempted = false;
let initError: string | null = null;

function parseServiceAccountFromEnv(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  if (!raw) return null;

  try {
    if (raw.startsWith('{')) {
      return JSON.parse(raw) as ServiceAccount;
    }
    const decoded = Buffer.from(raw, 'base64').toString('utf8');
    return JSON.parse(decoded) as ServiceAccount;
  } catch (err: any) {
    initError = `Invalid FIREBASE_SERVICE_ACCOUNT_KEY format: ${err?.message || 'parse failed'}`;
    return null;
  }
}

export function initFirebaseAdmin(): {
  initialized: boolean;
  auth: Auth | null;
  db: Firestore | null;
  projectId: string;
  error: string | null;
} {
  if (initAttempted) {
    return {
      initialized: Boolean(adminAuthInstance && adminDbInstance),
      auth: adminAuthInstance,
      db: adminDbInstance,
      projectId: FIREBASE_PROJECT_ID,
      error: initError,
    };
  }

  initAttempted = true;

  try {
    let app;
    if (getApps().length === 0) {
      const serviceAccount = parseServiceAccountFromEnv();
      const gacPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();

      if (serviceAccount) {
        const saProjectId =
          serviceAccount.projectId || (serviceAccount as Record<string, any>).project_id;
        if (saProjectId && saProjectId !== FIREBASE_PROJECT_ID) {
          initError = `Service account project (${saProjectId}) does not match FIREBASE_PROJECT_ID (${FIREBASE_PROJECT_ID}).`;
          return {
            initialized: false,
            auth: null,
            db: null,
            projectId: FIREBASE_PROJECT_ID,
            error: initError,
          };
        }
        app = initializeApp({
          credential: cert(serviceAccount),
          projectId: saProjectId || FIREBASE_PROJECT_ID,
        });
      } else if (gacPath && fs.existsSync(gacPath)) {
        const fileJson = JSON.parse(fs.readFileSync(gacPath, 'utf8')) as ServiceAccount &
          Record<string, any>;
        const saProjectId = fileJson.projectId || fileJson.project_id;
        if (saProjectId && saProjectId !== FIREBASE_PROJECT_ID) {
          initError = `Service account project (${saProjectId}) does not match FIREBASE_PROJECT_ID (${FIREBASE_PROJECT_ID}).`;
          return {
            initialized: false,
            auth: null,
            db: null,
            projectId: FIREBASE_PROJECT_ID,
            error: initError,
          };
        }
        app = initializeApp({
          credential: cert(fileJson),
          projectId: saProjectId || FIREBASE_PROJECT_ID,
        });
      } else {
        initError =
          'Server-side Firebase Admin credentials are not configured. Set FIREBASE_SERVICE_ACCOUNT_KEY or GOOGLE_APPLICATION_CREDENTIALS.';
        return {
          initialized: false,
          auth: null,
          db: null,
          projectId: FIREBASE_PROJECT_ID,
          error: initError,
        };
      }
    } else {
      app = getApp();
    }

    adminAuthInstance = getAuth(app);
    adminDbInstance = getFirestore(app);
    initError = null;
  } catch (err: any) {
    initError = err?.message || 'Failed to initialize Firebase Admin SDK.';
    adminAuthInstance = null;
    adminDbInstance = null;
  }

  return {
    initialized: Boolean(adminAuthInstance && adminDbInstance),
    auth: adminAuthInstance,
    db: adminDbInstance,
    projectId: FIREBASE_PROJECT_ID,
    error: initError,
  };
}

export function isAdminSdkConfigured(): boolean {
  const { initialized } = initFirebaseAdmin();
  return initialized;
}

export async function verifyFirebaseIdToken(
  idToken: string,
  checkRevoked = true
): Promise<VerifiedTokenResult> {
  const { initialized, auth, error } = initFirebaseAdmin();
  if (!initialized || !auth) {
    const err: any = new Error(error || 'Firebase Admin SDK is not initialized.');
    err.statusCode = 503;
    throw err;
  }

  const decoded: DecodedIdToken = await auth.verifyIdToken(idToken, checkRevoked);
  const claimedRole = decoded.role === 'super_admin' ? 'super_admin' : 'user';

  return {
    uid: decoded.uid,
    email: (decoded.email || '').toLowerCase(),
    displayName: typeof decoded.name === 'string' ? decoded.name : '',
    photoURL: typeof decoded.picture === 'string' ? decoded.picture : '',
    emailVerified: Boolean(decoded.email_verified),
    role: claimedRole,
    claims: decoded as unknown as Record<string, unknown>,
  };
}
