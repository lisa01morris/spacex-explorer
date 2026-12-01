import 'dotenv/config';
import type { Firestore } from 'firebase-admin/firestore';
import { FieldValue } from 'firebase-admin/firestore';
import {
  initFirebaseAdmin,
  INITIAL_SUPER_ADMIN_EMAIL,
} from '../server/firebaseAdmin';

/**
 * Trusted, one-time server-side Super Admin bootstrap script.
 *
 * Security invariants:
 * - Runs strictly from a trusted server/CLI environment with Admin SDK credentials.
 * - Never exposed as an HTTP route or client-side action.
 * - Refuses to run if a Super Admin has already been provisioned (strictly one-time).
 * - Writes an immutable audit log entry and bootstrap lock document.
 *
 * Usage:
 *   npm run provision:super-admin
 */
async function provisionInitialSuperAdmin() {
  console.log('\n[AETHERIS] One-Time Super Admin Bootstrap Starting...');
  console.log(`[AETHERIS] Designated Initial Super Admin Email: ${INITIAL_SUPER_ADMIN_EMAIL}`);

  const { initialized, auth, db, projectId, error } = initFirebaseAdmin();
  if (!initialized || !auth || !db) {
    console.error(`\n[ERROR] Cannot initialize Firebase Admin SDK: ${error}`);
    console.error(
      'Set FIREBASE_SERVICE_ACCOUNT_KEY (JSON or Base64 JSON) or GOOGLE_APPLICATION_CREDENTIALS in your server environment and retry.'
    );
    process.exit(1);
  }

  console.log(`[AETHERIS] Connected to Firebase Project: ${projectId}`);

  // 1. Check strict one-time bootstrap lock in Firestore
  const lockRef = db.collection('system').doc('superAdminBootstrap');
  const existingLock = await lockRef.get();
  if (existingLock.exists && existingLock.data()?.provisioned === true) {
    const data = existingLock.data();
    console.error(
      `\n[ABORTED] One-time Super Admin bootstrap was already completed on ${
        data?.provisionedAt?.toDate?.()?.toISOString?.() || 'a previous run'
      } for ${data?.email || 'unknown'}.`
    );
    console.error(
      'To add additional administrators safely, sign in as the existing Super Admin and use the authenticated Director Console.'
    );
    process.exit(1);
  }

  // 2. Scan existing Firebase Auth users to ensure no super_admin claim exists yet
  let nextPageToken: string | undefined;
  do {
    const page = await auth.listUsers(1000, nextPageToken);
    const existingSuperAdmins = page.users.filter(
      (u) => u.customClaims && u.customClaims.role === 'super_admin'
    );
    if (existingSuperAdmins.length > 0) {
      console.error(
        `\n[ABORTED] A user with role=super_admin already exists (${existingSuperAdmins
          .map((u) => u.email || u.uid)
          .join(', ')}). One-time provisioning refuses to overwrite or duplicate.`
      );
      process.exit(1);
    }
    nextPageToken = page.pageToken;
  } while (nextPageToken);

  // 3. Look up the designated Google/Firebase user by email (do not auto-create orphan accounts)
  let targetUser;
  try {
    targetUser = await auth.getUserByEmail(INITIAL_SUPER_ADMIN_EMAIL);
  } catch (err: any) {
    if (err?.code === 'auth/user-not-found') {
      console.error(
        `\n[ACTION REQUIRED] Firebase Auth user "${INITIAL_SUPER_ADMIN_EMAIL}" does not exist yet.`
      );
      console.error(
        `Please sign in once with ${INITIAL_SUPER_ADMIN_EMAIL} using Google SSO in the AETHERIS app, then re-run: npm run provision:super-admin`
      );
      process.exit(1);
    }
    throw err;
  }

  // 4. Set custom claim role: 'super_admin' (server-side authoritative)
  const previousClaims = { ...(targetUser.customClaims || {}) };
  const mergedClaims = {
    ...previousClaims,
    role: 'super_admin',
  };
  await auth.setCustomUserClaims(targetUser.uid, mergedClaims);

  // 5. Atomically write bootstrap lock, user record, and immutable audit log (revert claim on failure)
  try {
    await recordBootstrapTransaction(db, {
      uid: targetUser.uid,
      email: (targetUser.email || INITIAL_SUPER_ADMIN_EMAIL).toLowerCase(),
      displayName: targetUser.displayName || 'AETHERIS Super Admin',
      photoURL: targetUser.photoURL || '',
    });
  } catch (err) {
    await auth.setCustomUserClaims(targetUser.uid, previousClaims).catch(() => {});
    throw err;
  }

  console.log('\n[SUCCESS] Initial Super Admin provisioned securely.');
  console.log(`  UID   : ${targetUser.uid}`);
  console.log(`  Email : ${targetUser.email}`);
  console.log('  Claim : { role: "super_admin" }');
  console.log('  Lock  : system/superAdminBootstrap created (one-time lock active)');
  console.log('  Audit : audit_logs entry recorded');
  console.log(
    '\nIMPORTANT: If the user is already signed in on a browser, they must refresh their ID token (or sign out and back in) for the new super_admin claim to take effect.'
  );
}

async function recordBootstrapTransaction(
  db: Firestore,
  user: { uid: string; email: string; displayName: string; photoURL: string }
) {
  const lockRef = db.collection('system').doc('superAdminBootstrap');
  const userRef = db.collection('users').doc(user.uid);
  const auditRef = db.collection('audit_logs').doc();

  await db.runTransaction(async (tx) => {
    const lockSnap = await tx.get(lockRef);
    if (lockSnap.exists && lockSnap.data()?.provisioned === true) {
      throw new Error('Bootstrap lock already finalized concurrently.');
    }

    const nowIso = new Date().toISOString();

    tx.set(lockRef, {
      provisioned: true,
      uid: user.uid,
      email: user.email,
      provisionedAt: FieldValue.serverTimestamp(),
      method: 'trusted_cli_one_time',
    });

    tx.set(
      userRef,
      {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        role: 'super_admin',
        status: 'active',
        updatedAt: nowIso,
      },
      { merge: true }
    );

    tx.set(auditRef, {
      actorUid: 'SYSTEM_BOOTSTRAP_CLI',
      actorEmail: 'system-cli@aetheris.internal',
      action: 'INITIAL_SUPER_ADMIN_PROVISIONED',
      targetUid: user.uid,
      targetEmail: user.email,
      details: `One-time Firebase Admin SDK provisioning granted super_admin custom claim to ${user.email}.`,
      timestamp: nowIso,
      outcome: 'allowed',
    });
  });
}

provisionInitialSuperAdmin().catch((err) => {
  console.error('\n[FATAL] Provisioning failed:', err);
  process.exit(1);
});
