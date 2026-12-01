import express, { type Request, type Response, type NextFunction } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import {
  initFirebaseAdmin,
  verifyFirebaseIdToken,
  type VerifiedTokenResult,
} from './firebaseAdmin.js';
import {
  assertPiiEncryptionConfigured,
  decryptSensitivePii,
  encryptSensitivePii,
  isPiiEncryptionConfigured,
} from './piiCrypto.js';

export interface AuthenticatedRequest extends Request {
  authUser?: VerifiedTokenResult;
}

export interface OnboardingPayload {
  legalName: string;
  displayName?: string;
  country: string;
  dob: string;
  requiresComplianceVerification: boolean;
  residentialAddress?: string;
  requiresFinancialEligibility: boolean;
  annualIncome?: string;
  accountPreferences: {
    focusArea: 'missions' | 'research' | 'portfolio' | 'telemetry';
    experienceLevel: 'beginner' | 'intermediate' | 'advanced';
    emailAlerts: boolean;
  };
  privacyAcceptedAt: string;
  profileCompletionPct: number;
}

export interface PermittedProfileUpdates {
  displayName?: string;
  country?: string;
  onboardingCompleted?: boolean;
  investorStatus?: 'pending' | 'approved' | 'rejected';
  upgradeStatus?: 'none' | 'pending' | 'upgraded';
  accountPreferences?: {
    focusArea?: 'missions' | 'research' | 'portfolio' | 'telemetry';
    experienceLevel?: 'beginner' | 'intermediate' | 'advanced';
    emailAlerts?: boolean;
  };
}

export interface SelfProfileUpdates {
  displayName?: string;
  photoURL?: string;
  country?: string;
  savedMissions?: string[];
  favoriteSpacecraft?: string[];
  mfaEnabled?: boolean;
  accountPreferences?: {
    focusArea?: 'missions' | 'research' | 'portfolio' | 'telemetry';
    experienceLevel?: 'beginner' | 'intermediate' | 'advanced';
    emailAlerts?: boolean;
  };
}

export interface ServerStoreAdapter {
  listUsers(): Promise<Record<string, any>[]>;
  getUser(uid: string, options?: { includeSensitivePii?: boolean }): Promise<Record<string, any> | null>;
  syncUserSelf(
    authUser: VerifiedTokenResult,
    safeProfile: SelfProfileUpdates
  ): Promise<Record<string, any>>;
  requestUserUpgrade?(authUser: VerifiedTokenResult): Promise<Record<string, any>>;
  logUserActivity?(
    authUser: VerifiedTokenResult,
    action: string,
    details: string
  ): Promise<Record<string, any>>;
  submitUserOnboarding(authUser: VerifiedTokenResult, payload: OnboardingPayload): Promise<Record<string, any>>;
  updateUserProfileByAdmin(uid: string, updates: PermittedProfileUpdates): Promise<Record<string, any> | null>;
  updateUserStatus(uid: string, status: 'active' | 'suspended'): Promise<Record<string, any> | null>;
  updateUserVerification(uid: string, investorStatus: 'pending' | 'approved' | 'rejected'): Promise<Record<string, any> | null>;
  updateUserUpgradeStatus(uid: string, upgradeStatus: 'none' | 'pending' | 'upgraded'): Promise<Record<string, any> | null>;
  setCustomUserRole(uid: string, role: 'super_admin' | 'user'): Promise<void>;
  findUserByEmail(email: string): Promise<Record<string, any> | null>;
  listFundingRecords(uid?: string): Promise<Record<string, any>[]>;
  listFundingRequests(uid?: string): Promise<Record<string, any>[]>;
  createFundingRequest(
    authUser: VerifiedTokenResult,
    amountUsd: number,
    reason: string
  ): Promise<Record<string, any>>;
  processFundingRequestDecision(
    requestId: string,
    decision: 'approved' | 'rejected',
    adminMessage: string,
    reviewer: VerifiedTokenResult
  ): Promise<Record<string, any>>;
  listWithdrawals(uid?: string): Promise<Record<string, any>[]>;
  createWithdrawal(
    authUser: VerifiedTokenResult,
    amount: number,
    pinEntered?: string
  ): Promise<Record<string, any>>;
  processWithdrawalDecision(
    withdrawalId: string,
    decision: 'approved' | 'rejected',
    reviewer: VerifiedTokenResult
  ): Promise<Record<string, any>>;
  listPortfolioOversight(uid?: string): Promise<Record<string, any>[]>;
  listActivityLogs(uid?: string): Promise<Record<string, any>[]>;
  listAuditLogs(): Promise<Record<string, any>[]>;
  recordAuditLog(entry: {
    actorUid: string;
    actorEmail: string;
    action: string;
    targetUid?: string;
    targetEmail?: string;
    details: string;
    outcome?: 'allowed' | 'denied';
  }): Promise<void>;
}

function createFirestoreStoreAdapter(): ServerStoreAdapter {
  const getDbOrThrow = () => {
    const { initialized, db, error } = initFirebaseAdmin();
    if (!initialized || !db) {
      const err: any = new Error(error || 'Firebase Admin SDK is not configured.');
      err.statusCode = 503;
      throw err;
    }
    return db;
  };

  const getAuthOrThrow = () => {
    const { initialized, auth, error } = initFirebaseAdmin();
    if (!initialized || !auth) {
      const err: any = new Error(error || 'Firebase Admin SDK is not configured.');
      err.statusCode = 503;
      throw err;
    }
    return auth;
  };

  return {
    async listUsers() {
      const db = getDbOrThrow();
      const auth = getAuthOrThrow();
      const [authList, userSnap] = await Promise.all([
        auth.listUsers(1000),
        db.collection('users').get(),
      ]);

      const docMap = new Map<string, Record<string, any>>();
      userSnap.forEach((doc) => {
        docMap.set(doc.id, { uid: doc.id, ...doc.data() });
      });

      const merged: Record<string, any>[] = authList.users.map((au) => {
        const doc = docMap.get(au.uid) || {};
        const claimRole = au.customClaims?.role === 'super_admin' ? 'super_admin' : 'user';
        return {
          uid: au.uid,
          email: (au.email || doc.email || '').toLowerCase(),
          displayName: doc.displayName || au.displayName || (au.email ? au.email.split('@')[0] : 'Commander'),
          photoURL: doc.photoURL || au.photoURL || '',
          emailVerified: au.emailVerified,
          providerId: au.providerData?.[0]?.providerId || doc.providerId || 'password',
          role: claimRole,
          status: au.disabled ? 'suspended' : (doc.status || 'active'),
          createdAt: doc.createdAt || au.metadata.creationTime || new Date().toISOString(),
          savedMissions: Array.isArray(doc.savedMissions) ? doc.savedMissions : [],
          favoriteSpacecraft: Array.isArray(doc.favoriteSpacecraft) ? doc.favoriteSpacecraft : [],
          mfaEnabled: Boolean(doc.mfaEnabled),
          isInvestorRegistered: Boolean(doc.isInvestorRegistered),
          investorStatus: doc.investorStatus || undefined,
          legalName: doc.legalName,
          country: doc.country,
          requiresComplianceVerification: Boolean(doc.requiresComplianceVerification),
          requiresFinancialEligibility: Boolean(doc.requiresFinancialEligibility),
          ageVerified18Plus: Boolean(doc.ageVerified18Plus || doc.dob),
          hasComplianceAddress: Boolean(doc.hasComplianceAddress || doc.residentialAddress),
          hasFinancialEligibility: Boolean(doc.hasFinancialEligibility || doc.annualIncome),
          privacyAcceptedAt: doc.privacyAcceptedAt,
          onboardingCompleted: Boolean(doc.onboardingCompleted),
          onboardingCompletedAt: doc.onboardingCompletedAt,
          accountPreferences: doc.accountPreferences,
          profileCompletionPct: typeof doc.profileCompletionPct === 'number' ? doc.profileCompletionPct : 0,
          dob: doc.ageVerified18Plus || doc.dob ? '****-**-**' : undefined,
          residentialAddress: doc.hasComplianceAddress || doc.residentialAddress ? '[Restricted — Inspect Profile]' : undefined,
          annualIncome: doc.hasFinancialEligibility || doc.annualIncome ? '[Restricted — Inspect Profile]' : undefined,
          balance: typeof doc.balance === 'number' ? doc.balance : 0,
          upgradeStatus: doc.upgradeStatus || 'none',
        };
      });

      // Include any Firestore-only records not in Auth list (if any)
      for (const [uid, doc] of docMap.entries()) {
        if (!merged.some((m) => m.uid === uid)) {
          merged.push({
            uid,
            email: String(doc.email || '').toLowerCase(),
            displayName: doc.displayName || 'Commander',
            photoURL: doc.photoURL || '',
            emailVerified: Boolean(doc.emailVerified),
            providerId: doc.providerId || 'password',
            role: doc.role === 'super_admin' ? 'super_admin' : 'user',
            status: doc.status || 'active',
            createdAt: doc.createdAt || new Date().toISOString(),
            savedMissions: Array.isArray(doc.savedMissions) ? doc.savedMissions : [],
            favoriteSpacecraft: Array.isArray(doc.favoriteSpacecraft) ? doc.favoriteSpacecraft : [],
            mfaEnabled: Boolean(doc.mfaEnabled),
            isInvestorRegistered: Boolean(doc.isInvestorRegistered),
            investorStatus: doc.investorStatus || undefined,
            legalName: doc.legalName,
            country: doc.country,
            requiresComplianceVerification: Boolean(doc.requiresComplianceVerification),
            requiresFinancialEligibility: Boolean(doc.requiresFinancialEligibility),
            ageVerified18Plus: Boolean(doc.ageVerified18Plus || doc.dob),
            hasComplianceAddress: Boolean(doc.hasComplianceAddress || doc.residentialAddress),
            hasFinancialEligibility: Boolean(doc.hasFinancialEligibility || doc.annualIncome),
            privacyAcceptedAt: doc.privacyAcceptedAt,
            onboardingCompleted: Boolean(doc.onboardingCompleted),
            onboardingCompletedAt: doc.onboardingCompletedAt,
            accountPreferences: doc.accountPreferences,
            profileCompletionPct: typeof doc.profileCompletionPct === 'number' ? doc.profileCompletionPct : 0,
            dob: doc.ageVerified18Plus || doc.dob ? '****-**-**' : undefined,
            residentialAddress: doc.hasComplianceAddress || doc.residentialAddress ? '[Restricted — Inspect Profile]' : undefined,
            annualIncome: doc.hasFinancialEligibility || doc.annualIncome ? '[Restricted — Inspect Profile]' : undefined,
            balance: typeof doc.balance === 'number' ? doc.balance : 0,
            upgradeStatus: doc.upgradeStatus || 'none',
          });
        }
      }

      return merged;
    },

    async getUser(uid: string, options?: { includeSensitivePii?: boolean }) {
      const db = getDbOrThrow();
      const auth = getAuthOrThrow();
      const includeSensitive = Boolean(options?.includeSensitivePii);

      const [docSnap, privateSnap, authUser] = await Promise.all([
        db.collection('users').doc(uid).get(),
        includeSensitive ? db.collection('users').doc(uid).collection('private').doc('pii').get() : Promise.resolve(null),
        auth.getUser(uid).catch(() => null),
      ]);
      if (!docSnap.exists && !authUser) return null;

      const doc = docSnap.data() || {};
      const claimRole = authUser?.customClaims?.role === 'super_admin' ? 'super_admin' : 'user';
      const decrypted = includeSensitive
        ? decryptSensitivePii(privateSnap?.exists ? privateSnap.data() : undefined)
        : {};

      const baseRecord: Record<string, any> = {
        uid,
        email: (authUser?.email || doc.email || '').toLowerCase(),
        displayName: doc.displayName || authUser?.displayName || 'Commander',
        photoURL: doc.photoURL || authUser?.photoURL || '',
        emailVerified: Boolean(authUser?.emailVerified),
        providerId: authUser?.providerData?.[0]?.providerId || doc.providerId || 'password',
        role: claimRole,
        status: authUser?.disabled ? 'suspended' : (doc.status || 'active'),
        createdAt: doc.createdAt || authUser?.metadata.creationTime || new Date().toISOString(),
        savedMissions: Array.isArray(doc.savedMissions) ? doc.savedMissions : [],
        favoriteSpacecraft: Array.isArray(doc.favoriteSpacecraft) ? doc.favoriteSpacecraft : [],
        mfaEnabled: Boolean(doc.mfaEnabled),
        isInvestorRegistered: Boolean(doc.isInvestorRegistered),
        investorStatus: doc.investorStatus,
        country: doc.country,
        requiresComplianceVerification: Boolean(doc.requiresComplianceVerification),
        requiresFinancialEligibility: Boolean(doc.requiresFinancialEligibility),
        ageVerified18Plus: Boolean(doc.ageVerified18Plus || doc.dob || decrypted.dob),
        hasComplianceAddress: Boolean(doc.hasComplianceAddress || doc.residentialAddress || decrypted.residentialAddress),
        hasFinancialEligibility: Boolean(doc.hasFinancialEligibility || doc.annualIncome || decrypted.annualIncome),
        privacyAcceptedAt: doc.privacyAcceptedAt,
        onboardingCompleted: Boolean(doc.onboardingCompleted),
        onboardingCompletedAt: doc.onboardingCompletedAt,
        accountPreferences: doc.accountPreferences,
        profileCompletionPct: typeof doc.profileCompletionPct === 'number' ? doc.profileCompletionPct : 0,
        balance: typeof doc.balance === 'number' ? doc.balance : 0,
        upgradeStatus: doc.upgradeStatus || 'none',
      };

      if (includeSensitive) {
        baseRecord.legalName = decrypted.legalName || doc.legalName;
        baseRecord.dob = decrypted.dob || doc.dob;
        baseRecord.residentialAddress = decrypted.residentialAddress || doc.residentialAddress;
        baseRecord.annualIncome = decrypted.annualIncome || doc.annualIncome;
      }

      return baseRecord;
    },

    async syncUserSelf(authUser, safeProfile) {
      const db = getDbOrThrow();
      const userRef = db.collection('users').doc(authUser.uid);
      const snap = await userRef.get();
      const nowIso = new Date().toISOString();

      if (!snap.exists) {
        const initialDoc = {
          uid: authUser.uid,
          email: authUser.email,
          displayName: safeProfile.displayName || authUser.displayName || authUser.email.split('@')[0] || 'Commander',
          photoURL: safeProfile.photoURL || authUser.photoURL || '',
          role: authUser.role, // Strictly mirrors verified token custom claim, defaults to 'user'
          status: 'active',
          createdAt: nowIso,
          updatedAt: nowIso,
          savedMissions: Array.isArray(safeProfile.savedMissions) ? safeProfile.savedMissions : [],
          favoriteSpacecraft: Array.isArray(safeProfile.favoriteSpacecraft) ? safeProfile.favoriteSpacecraft : [],
          mfaEnabled: Boolean(safeProfile.mfaEnabled),
          onboardingCompleted: authUser.role === 'super_admin',
          profileCompletionPct: authUser.role === 'super_admin' ? 100 : 25,
          balance: 0,
          upgradeStatus: 'none',
        };
        await userRef.set(initialDoc);
        await db.collection('activity_logs').add({
          userId: authUser.uid,
          userEmail: authUser.email,
          action: 'Account Created',
          timestamp: nowIso,
          details: `Registered ${authUser.role} account centrally in Firestore ($0.00 initial simulated balance).`,
        });
        return initialDoc;
      }

      const existing = snap.data() || {};
      if (existing.status === 'suspended') {
        const err: any = new Error('This account has been suspended by flight directors.');
        err.statusCode = 403;
        throw err;
      }

      const updates: Record<string, any> = {
        email: authUser.email,
        role: authUser.role, // Always keep synced with authoritative token claim
        updatedAt: nowIso,
      };
      if (safeProfile.displayName !== undefined && safeProfile.displayName.trim()) {
        updates.displayName = safeProfile.displayName.trim().slice(0, 80);
      }
      if (safeProfile.photoURL !== undefined) updates.photoURL = safeProfile.photoURL;
      if (safeProfile.country !== undefined && safeProfile.country.trim()) {
        updates.country = safeProfile.country.trim().slice(0, 80);
      }
      if (Array.isArray(safeProfile.savedMissions)) updates.savedMissions = safeProfile.savedMissions;
      if (Array.isArray(safeProfile.favoriteSpacecraft)) updates.favoriteSpacecraft = safeProfile.favoriteSpacecraft;
      if (typeof safeProfile.mfaEnabled === 'boolean') updates.mfaEnabled = safeProfile.mfaEnabled;
      if (safeProfile.accountPreferences && typeof safeProfile.accountPreferences === 'object') {
        const existingPrefs = existing.accountPreferences || {};
        updates.accountPreferences = {
          ...existingPrefs,
          ...(safeProfile.accountPreferences.focusArea ? { focusArea: safeProfile.accountPreferences.focusArea } : {}),
          ...(safeProfile.accountPreferences.experienceLevel ? { experienceLevel: safeProfile.accountPreferences.experienceLevel } : {}),
          ...(typeof safeProfile.accountPreferences.emailAlerts === 'boolean'
            ? { emailAlerts: safeProfile.accountPreferences.emailAlerts }
            : {}),
        };
      }

      await userRef.set(updates, { merge: true });
      const updated = await this.getUser(authUser.uid, { includeSensitivePii: true });
      return updated || { uid: authUser.uid, ...updates };
    },

    async requestUserUpgrade(authUser) {
      const db = getDbOrThrow();
      const userRef = db.collection('users').doc(authUser.uid);
      const snap = await userRef.get();
      const existing = snap.data() || {};
      if (existing.status === 'suspended') {
        const err: any = new Error('Suspended accounts cannot request tier upgrades.');
        err.statusCode = 403;
        throw err;
      }
      if (existing.upgradeStatus === 'upgraded') {
        const err: any = new Error('Account is already upgraded to PRO tier.');
        err.statusCode = 409;
        throw err;
      }
      const nowIso = new Date().toISOString();
      await userRef.set({ upgradeStatus: 'pending', updatedAt: nowIso }, { merge: true });
      await db.collection('activity_logs').add({
        userId: authUser.uid,
        userEmail: authUser.email,
        action: 'Upgrade Requested',
        timestamp: nowIso,
        details: 'Requested an account tier upgrade to PRO level.',
      });
      return (await this.getUser(authUser.uid, { includeSensitivePii: true }))!;
    },

    async logUserActivity(authUser, action, details) {
      const db = getDbOrThrow();
      const nowIso = new Date().toISOString();
      const rec = {
        userId: authUser.uid,
        userEmail: authUser.email,
        action: action.slice(0, 80),
        timestamp: nowIso,
        details: details.slice(0, 400),
      };
      const ref = await db.collection('activity_logs').add(rec);
      return { id: ref.id, ...rec };
    },

    async submitUserOnboarding(authUser, payload) {
      assertPiiEncryptionConfigured();
      const db = getDbOrThrow();
      const userRef = db.collection('users').doc(authUser.uid);
      const privatePiiRef = userRef.collection('private').doc('pii');
      const snap = await userRef.get();
      const existing = snap.data() || {};
      if (existing.status === 'suspended') {
        const err: any = new Error('Suspended accounts cannot submit onboarding.');
        err.statusCode = 403;
        throw err;
      }
      const nowIso = new Date().toISOString();

      // Encrypt sensitive PII at rest in isolated server-only subcollection
      const encryptedEnvelope = encryptSensitivePii({
        legalName: payload.legalName,
        dob: payload.dob,
        residentialAddress: payload.requiresComplianceVerification ? (payload.residentialAddress || '') : '',
        annualIncome: payload.requiresFinancialEligibility ? (payload.annualIncome || '') : '',
      });

      await privatePiiRef.set(
        {
          ...encryptedEnvelope,
          updatedAt: nowIso,
          encryptionVersion: 'aes-256-gcm-v1',
        },
        { merge: true }
      );

      // Persist non-sensitive metadata on users/{uid} and strip any legacy plaintext PII fields
      const profileUpdate: Record<string, any> = {
        uid: authUser.uid,
        email: authUser.email,
        role: authUser.role,
        status: existing.status || 'active',
        createdAt: existing.createdAt || nowIso,
        updatedAt: nowIso,
        balance: typeof existing.balance === 'number' ? existing.balance : 0, // Strictly never auto-funded
        upgradeStatus: existing.upgradeStatus || 'none',
        savedMissions: Array.isArray(existing.savedMissions) ? existing.savedMissions : [],
        favoriteSpacecraft: Array.isArray(existing.favoriteSpacecraft) ? existing.favoriteSpacecraft : [],
        mfaEnabled: Boolean(existing.mfaEnabled),
        displayName: payload.displayName || existing.displayName || payload.legalName,
        country: payload.country,
        requiresComplianceVerification: payload.requiresComplianceVerification,
        requiresFinancialEligibility: payload.requiresFinancialEligibility,
        ageVerified18Plus: true,
        hasComplianceAddress: Boolean(payload.requiresComplianceVerification && payload.residentialAddress),
        hasFinancialEligibility: Boolean(payload.requiresFinancialEligibility && payload.annualIncome),
        accountPreferences: payload.accountPreferences,
        privacyAcceptedAt: payload.privacyAcceptedAt,
        onboardingCompleted: true,
        onboardingCompletedAt: existing.onboardingCompletedAt || nowIso,
        profileCompletionPct: payload.profileCompletionPct,
        // Scrub any legacy plaintext sensitive fields from the main user document
        dob: FieldValue.delete(),
        residentialAddress: FieldValue.delete(),
        annualIncome: FieldValue.delete(),
        legalName: FieldValue.delete(),
        ssn: FieldValue.delete(),
        withdrawalPin: FieldValue.delete(),
        passwordHash: FieldValue.delete(),
      };

      await userRef.set(profileUpdate, { merge: true });
      await db.collection('activity_logs').add({
        userId: authUser.uid,
        userEmail: authUser.email,
        action: 'Onboarding Completed',
        timestamp: nowIso,
        details: 'Completed structured onboarding profile (PII encrypted at rest). Initial simulated balance: $0.00.',
      });

      return (await this.getUser(authUser.uid, { includeSensitivePii: true }))!;
    },

    async updateUserProfileByAdmin(uid, updates) {
      const db = getDbOrThrow();
      const userRef = db.collection('users').doc(uid);
      const snap = await userRef.get();
      if (!snap.exists) {
        const authUser = await getAuthOrThrow().getUser(uid).catch(() => null);
        if (!authUser) return null;
      }

      const safePatch: Record<string, any> = {
        updatedAt: new Date().toISOString(),
      };
      if (typeof updates.displayName === 'string' && updates.displayName.trim()) {
        safePatch.displayName = updates.displayName.trim().slice(0, 80);
      }
      if (typeof updates.country === 'string' && updates.country.trim()) {
        safePatch.country = updates.country.trim().slice(0, 80);
      }
      if (typeof updates.onboardingCompleted === 'boolean') {
        safePatch.onboardingCompleted = updates.onboardingCompleted;
      }
      if (updates.investorStatus && ['pending', 'approved', 'rejected'].includes(updates.investorStatus)) {
        safePatch.investorStatus = updates.investorStatus;
        safePatch.isInvestorRegistered = true;
      }
      if (updates.upgradeStatus && ['none', 'pending', 'upgraded'].includes(updates.upgradeStatus)) {
        safePatch.upgradeStatus = updates.upgradeStatus;
      }
      if (updates.accountPreferences && typeof updates.accountPreferences === 'object') {
        const existingPrefs = snap.data()?.accountPreferences || {};
        safePatch.accountPreferences = {
          ...existingPrefs,
          ...(updates.accountPreferences.focusArea ? { focusArea: updates.accountPreferences.focusArea } : {}),
          ...(updates.accountPreferences.experienceLevel ? { experienceLevel: updates.accountPreferences.experienceLevel } : {}),
          ...(typeof updates.accountPreferences.emailAlerts === 'boolean' ? { emailAlerts: updates.accountPreferences.emailAlerts } : {}),
        };
      }

      await userRef.set(safePatch, { merge: true });
      return this.getUser(uid, { includeSensitivePii: true });
    },

    async updateUserStatus(uid, status) {
      const db = getDbOrThrow();
      const auth = getAuthOrThrow();
      await auth.updateUser(uid, { disabled: status === 'suspended' });
      if (status === 'suspended') {
        await auth.revokeRefreshTokens(uid).catch(() => {});
      }
      const userRef = db.collection('users').doc(uid);
      const nowIso = new Date().toISOString();
      await userRef.set({ status, updatedAt: nowIso }, { merge: true });
      const userData = (await userRef.get()).data();
      if (userData?.email) {
        await db.collection('activity_logs').add({
          userId: uid,
          userEmail: userData.email,
          action: status === 'suspended' ? 'Account Suspended' : 'Account Reactivated',
          timestamp: nowIso,
          details: `Account status changed to ${status} by Flight Director.`,
        });
      }
      return this.getUser(uid, { includeSensitivePii: true });
    },

    async updateUserVerification(uid, investorStatus) {
      const db = getDbOrThrow();
      const userRef = db.collection('users').doc(uid);
      const nowIso = new Date().toISOString();
      await userRef.set(
        { investorStatus, isInvestorRegistered: true, updatedAt: nowIso },
        { merge: true }
      );
      return this.getUser(uid, { includeSensitivePii: true });
    },

    async updateUserUpgradeStatus(uid, upgradeStatus) {
      const db = getDbOrThrow();
      const userRef = db.collection('users').doc(uid);
      const nowIso = new Date().toISOString();
      await userRef.set({ upgradeStatus, updatedAt: nowIso }, { merge: true });
      return this.getUser(uid, { includeSensitivePii: true });
    },

    async setCustomUserRole(uid, role) {
      const db = getDbOrThrow();
      const auth = getAuthOrThrow();
      const target = await auth.getUser(uid);
      await auth.setCustomUserClaims(uid, {
        ...(target.customClaims || {}),
        role,
      });
      await auth.revokeRefreshTokens(uid).catch(() => {});
      await db.collection('users').doc(uid).set(
        { role, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    },

    async findUserByEmail(email) {
      const auth = getAuthOrThrow();
      try {
        const userRecord = await auth.getUserByEmail(email.toLowerCase());
        return this.getUser(userRecord.uid);
      } catch (err: any) {
        if (err?.code === 'auth/user-not-found') return null;
        throw err;
      }
    },

    async listFundingRecords(uid) {
      const db = getDbOrThrow();
      let q: FirebaseFirestore.Query = db.collection('funding_records');
      if (uid) q = q.where('userId', '==', uid);
      const snap = await q.limit(200).get();
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Record<string, any>[];
      return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    },

    async listFundingRequests(uid) {
      const db = getDbOrThrow();
      let q: FirebaseFirestore.Query = db.collection('funding_requests');
      if (uid) q = q.where('userId', '==', uid);
      const snap = await q.limit(200).get();
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Record<string, any>[];
      return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    },

    async createFundingRequest(authUser, amountUsd, reason) {
      const db = getDbOrThrow();
      const userRef = db.collection('users').doc(authUser.uid);
      const reqRef = db.collection('funding_requests').doc();
      const nowIso = new Date().toISOString();

      const userSnap = await userRef.get();
      const userData = userSnap.data() || {};
      if (userData.status === 'suspended') {
        const err: any = new Error('Suspended accounts cannot submit funding requests.');
        err.statusCode = 403;
        throw err;
      }
      if (authUser.role !== 'super_admin' && userData.onboardingCompleted !== true) {
        const err: any = new Error('Please complete structured onboarding before submitting a funding request.');
        err.statusCode = 403;
        throw err;
      }

      const record = {
        userId: authUser.uid,
        userEmail: authUser.email,
        displayName: userData.displayName || authUser.displayName || authUser.email.split('@')[0],
        amountUsd,
        reason,
        simulated: true,
        status: 'pending',
        createdAt: nowIso,
      };
      await reqRef.set(record);
      await db.collection('activity_logs').add({
        userId: authUser.uid,
        userEmail: authUser.email,
        action: 'Simulated Funding Requested',
        timestamp: nowIso,
        details: `Submitted simulated demo allocation request for $${amountUsd.toLocaleString()} (status: pending).`,
      });
      return { id: reqRef.id, ...record };
    },

    async processFundingRequestDecision(requestId, decision, adminMessage, reviewer) {
      const db = getDbOrThrow();
      const reqRef = db.collection('funding_requests').doc(requestId);
      const nowIso = new Date().toISOString();

      return db.runTransaction(async (tx) => {
        const reqSnap = await tx.get(reqRef);
        if (!reqSnap.exists) {
          const err: any = new Error('Funding request not found.');
          err.statusCode = 404;
          throw err;
        }
        const reqData = reqSnap.data()!;
        if (reqData.status !== 'pending') {
          const err: any = new Error('Funding request has already been reviewed.');
          err.statusCode = 409;
          throw err;
        }
        if (reqData.simulated !== true) {
          const err: any = new Error('Only simulated educational funding requests are permitted.');
          err.statusCode = 400;
          throw err;
        }

        const userRef = db.collection('users').doc(reqData.userId);
        const userSnap = await tx.get(userRef);
        const userData = userSnap.data() || {};
        const currentBalance = typeof userData.balance === 'number' ? userData.balance : 0;

        if (decision === 'approved') {
          const nextBalance = Number((currentBalance + Number(reqData.amountUsd || 0)).toFixed(2));
          tx.set(
            userRef,
            { balance: nextBalance, updatedAt: nowIso },
            { merge: true }
          );
          const recRef = db.collection('funding_records').doc();
          tx.set(recRef, {
            userId: reqData.userId,
            userEmail: reqData.userEmail,
            displayName: reqData.displayName || userData.displayName || reqData.userEmail,
            type: 'simulated_allocation',
            asset: 'SIM-USD',
            amountUsd: Number(reqData.amountUsd || 0),
            status: 'completed',
            reference: requestId,
            createdAt: nowIso,
          });
        }

        const updatedRequest = {
          ...reqData,
          id: requestId,
          status: decision,
          adminMessage: adminMessage || (decision === 'approved' ? 'Simulated demo credit approved.' : 'Simulated funding request declined.'),
          reviewedBy: reviewer.email,
          reviewedAt: nowIso,
        };
        tx.update(reqRef, {
          status: decision,
          adminMessage: updatedRequest.adminMessage,
          reviewedBy: reviewer.email,
          reviewedAt: nowIso,
        });

        const logRef = db.collection('activity_logs').doc();
        tx.set(logRef, {
          userId: reqData.userId,
          userEmail: reqData.userEmail,
          action: decision === 'approved' ? 'Simulated Funding Approved' : 'Simulated Funding Rejected',
          timestamp: nowIso,
          details: `Request ${requestId} ($${Number(reqData.amountUsd).toLocaleString()} SIM) ${decision} by ${reviewer.email}.`,
        });

        return updatedRequest;
      });
    },

    async listWithdrawals(uid) {
      const db = getDbOrThrow();
      let q: FirebaseFirestore.Query = db.collection('withdrawals');
      if (uid) q = q.where('userId', '==', uid);
      const snap = await q.limit(200).get();
      return snap.docs.map((d) => {
        const { pinEntered: _scrubbedPin, ...safeData } = d.data() || {};
        return { id: d.id, ...safeData };
      });
    },

    async createWithdrawal(_authUser, _amount, _pinEntered) {
      const err: any = new Error('Real-money withdrawals are disabled in this educational/demo release.');
      err.statusCode = 403;
      throw err;
    },

    async processWithdrawalDecision(withdrawalId, decision, reviewer) {
      const db = getDbOrThrow();
      const wRef = db.collection('withdrawals').doc(withdrawalId);
      const nowIso = new Date().toISOString();

      return db.runTransaction(async (tx) => {
        const wSnap = await tx.get(wRef);
        if (!wSnap.exists) {
          const err: any = new Error('Withdrawal record not found.');
          err.statusCode = 404;
          throw err;
        }
        const wData = wSnap.data()!;
        if (wData.status !== 'pending') {
          const err: any = new Error('Withdrawal request has already been processed.');
          err.statusCode = 409;
          throw err;
        }

        const userRef = db.collection('users').doc(wData.userId);
        const userSnap = await tx.get(userRef);
        const userData = userSnap.data() || {};

        if (decision === 'approved') {
          const currentBalance = typeof userData.balance === 'number' ? userData.balance : 0;
          if (currentBalance < wData.amount) {
            const err: any = new Error('User balance is insufficient to approve withdrawal.');
            err.statusCode = 400;
            throw err;
          }
          tx.set(
            userRef,
            { balance: currentBalance - wData.amount, updatedAt: nowIso },
            { merge: true }
          );
        }

        const { pinEntered: _scrubbedPin, ...safeWData } = wData;
        const updatedWithdrawal = {
          ...safeWData,
          id: withdrawalId,
          status: decision,
          reviewedAt: nowIso,
          reviewedBy: reviewer.email,
        };
        tx.update(wRef, {
          status: decision,
          reviewedAt: nowIso,
          reviewedBy: reviewer.email,
        });

        return updatedWithdrawal;
      });
    },

    async listPortfolioOversight(uid) {
      const db = getDbOrThrow();
      if (uid) {
        const snap = await db.collection('users').doc(uid).collection('portfolio').get();
        return snap.docs.map((d) => ({ id: d.id, userId: uid, ...d.data() }));
      }
      const snap = await db.collectionGroup('portfolio').limit(300).get();
      return snap.docs.map((d) => ({ id: d.id, userId: d.ref.parent.parent?.id || '', ...d.data() }));
    },

    async listActivityLogs(uid) {
      const db = getDbOrThrow();
      let q: FirebaseFirestore.Query = db.collection('activity_logs');
      if (uid) q = q.where('userId', '==', uid);
      const snap = await q.limit(300).get();
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Record<string, any>[];
      return rows.sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));
    },

    async listAuditLogs() {
      const db = getDbOrThrow();
      const snap = await db.collection('audit_logs').limit(300).get();
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Array<Record<string, any>>;
      return list.sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));
    },

    async recordAuditLog(entry) {
      const { initialized, db } = initFirebaseAdmin();
      if (!initialized || !db) return;
      await db.collection('audit_logs').add({
        ...entry,
        timestamp: new Date().toISOString(),
        serverTimestamp: FieldValue.serverTimestamp(),
      });
    },
  };
}

export interface CreateServerAppOptions {
  tokenVerifier?: (idToken: string, checkRevoked?: boolean) => Promise<VerifiedTokenResult>;
  store?: ServerStoreAdapter;
  isConfigured?: () => boolean;
}

export function createServerApp(options: CreateServerAppOptions = {}) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const verifyToken = options.tokenVerifier || verifyFirebaseIdToken;
  const store = options.store || createFirestoreStoreAdapter();
  const checkConfigured =
    options.isConfigured ||
    (() => {
      const { initialized } = initFirebaseAdmin();
      return initialized;
    });

  // Require valid Firebase ID token in Authorization header
  const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        error: 'Unauthorized: Missing or malformed Authorization Bearer token.',
      });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'Unauthorized: Empty Bearer token.' });
      return;
    }

    if (!options.tokenVerifier && !checkConfigured()) {
      res.status(503).json({
        error:
          'Firebase Admin SDK is not configured on the server. Configure FIREBASE_SERVICE_ACCOUNT_KEY or GOOGLE_APPLICATION_CREDENTIALS.',
      });
      return;
    }

    try {
      const verified = await verifyToken(token, true);
      req.authUser = verified;
      next();
    } catch (err: any) {
      const status = err?.statusCode === 503 ? 503 : 401;
      res.status(status).json({
        error:
          status === 503
            ? err.message
            : 'Unauthorized: Invalid, expired, or revoked authentication token.',
      });
    }
  };

  // Enforce super_admin custom claim strictly
  const requireSuperAdmin = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    if (req.authUser.role !== 'super_admin') {
      await store
        .recordAuditLog({
          actorUid: req.authUser.uid,
          actorEmail: req.authUser.email,
          action: 'ADMIN_ACCESS_DENIED',
          details: `User attempted to access ${req.method} ${req.originalUrl} without super_admin custom claim.`,
          outcome: 'denied',
        })
        .catch(() => {});

      res.status(403).json({
        error: 'Forbidden: Super Admin custom claim is required for this resource.',
      });
      return;
    }

    next();
  };

  // Health & status check (no sensitive data)
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      adminSdkConfigured: checkConfigured(),
      piiEncryptionConfigured: isPiiEncryptionConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  // Verify caller session & authoritative role claim
  app.get('/api/auth/session', requireAuth, async (req: AuthenticatedRequest, res) => {
    const u = req.authUser!;
    let profile: Record<string, any> | null = null;
    try {
      profile = await store.getUser(u.uid);
    } catch {
      profile = null;
    }

    res.json({
      uid: u.uid,
      email: u.email,
      displayName: profile?.displayName || u.displayName || u.email.split('@')[0],
      photoURL: profile?.photoURL || u.photoURL || '',
      emailVerified: u.emailVerified,
      role: u.role,
      status: profile?.status || 'active',
      onboardingCompleted: Boolean(profile?.onboardingCompleted),
      balance: typeof profile?.balance === 'number' ? profile.balance : 0,
      claims: { role: u.role },
    });
  });

  // Self profile sync (strictly ignores privileged fields like role or balance)
  app.post('/api/users/sync', requireAuth, async (req: AuthenticatedRequest, res) => {
    const u = req.authUser!;
    const body = req.body || {};

    if (
      'role' in body ||
      'balance' in body ||
      'status' in body ||
      'upgradeStatus' in body ||
      'investorStatus' in body ||
      'onboardingCompleted' in body ||
      'ssn' in body ||
      'password' in body ||
      'passwordHash' in body ||
      'withdrawalPin' in body
    ) {
      await store
        .recordAuditLog({
          actorUid: u.uid,
          actorEmail: u.email,
          action: 'PRIVILEGED_FIELD_STRIPPED',
          details: 'Client attempted to pass protected or sensitive fields to /api/users/sync.',
          outcome: 'denied',
        })
        .catch(() => {});
      res.status(403).json({
        error: 'Forbidden: Clients cannot set privileged role, status, balance, or credential fields.',
      });
      return;
    }

    const prefsRaw = body.accountPreferences;
    let parsedPrefs: SelfProfileUpdates['accountPreferences'];
    if (prefsRaw && typeof prefsRaw === 'object') {
      parsedPrefs = {
        ...(typeof prefsRaw.focusArea === 'string' &&
        ['missions', 'research', 'portfolio', 'telemetry'].includes(prefsRaw.focusArea)
          ? { focusArea: prefsRaw.focusArea }
          : {}),
        ...(typeof prefsRaw.experienceLevel === 'string' &&
        ['beginner', 'intermediate', 'advanced'].includes(prefsRaw.experienceLevel)
          ? { experienceLevel: prefsRaw.experienceLevel }
          : {}),
        ...(typeof prefsRaw.emailAlerts === 'boolean' ? { emailAlerts: prefsRaw.emailAlerts } : {}),
      };
    }

    try {
      const synced = await store.syncUserSelf(u, {
        displayName: typeof body.displayName === 'string' ? body.displayName.slice(0, 80) : undefined,
        photoURL: typeof body.photoURL === 'string' ? body.photoURL.slice(0, 500) : undefined,
        country: typeof body.country === 'string' ? body.country.slice(0, 80) : undefined,
        savedMissions: Array.isArray(body.savedMissions)
          ? body.savedMissions.filter((x: unknown) => typeof x === 'string').slice(0, 50)
          : undefined,
        favoriteSpacecraft: Array.isArray(body.favoriteSpacecraft)
          ? body.favoriteSpacecraft.filter((x: unknown) => typeof x === 'string').slice(0, 20)
          : undefined,
        mfaEnabled: typeof body.mfaEnabled === 'boolean' ? body.mfaEnabled : undefined,
        accountPreferences: parsedPrefs,
      });
      res.json({ user: synced });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to sync user.' });
    }
  });

  // Centralized self-service profile updates (with automatic activity logging)
  app.patch('/api/users/me/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
    const u = req.authUser!;
    const body = req.body || {};
    if (
      'role' in body ||
      'balance' in body ||
      'status' in body ||
      'upgradeStatus' in body ||
      'investorStatus' in body ||
      'onboardingCompleted' in body ||
      'ssn' in body ||
      'password' in body ||
      'passwordHash' in body ||
      'withdrawalPin' in body
    ) {
      res.status(403).json({
        error: 'Forbidden: Privileged status, balance, role, and credential fields cannot be updated directly.',
      });
      return;
    }

    try {
      const prefsRaw = body.accountPreferences;
      const updated = await store.syncUserSelf(u, {
        displayName: typeof body.displayName === 'string' ? body.displayName.slice(0, 80) : undefined,
        photoURL: typeof body.photoURL === 'string' ? body.photoURL.slice(0, 500) : undefined,
        country: typeof body.country === 'string' ? body.country.slice(0, 80) : undefined,
        savedMissions: Array.isArray(body.savedMissions)
          ? body.savedMissions.filter((x: unknown) => typeof x === 'string').slice(0, 50)
          : undefined,
        favoriteSpacecraft: Array.isArray(body.favoriteSpacecraft)
          ? body.favoriteSpacecraft.filter((x: unknown) => typeof x === 'string').slice(0, 20)
          : undefined,
        mfaEnabled: typeof body.mfaEnabled === 'boolean' ? body.mfaEnabled : undefined,
        accountPreferences: prefsRaw && typeof prefsRaw === 'object' ? prefsRaw : undefined,
      });
      if (store.logUserActivity) {
        await store
          .logUserActivity(u, 'Profile Updated', 'Updated personal account preferences or security settings.')
          .catch(() => {});
      }
      res.json({ user: updated });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Profile update failed.' });
    }
  });

  // Centralized account tier upgrade request
  app.post('/api/users/me/upgrade-request', requireAuth, async (req: AuthenticatedRequest, res) => {
    const u = req.authUser!;
    try {
      if (!store.requestUserUpgrade) {
        res.status(501).json({ error: 'Upgrade workflow unavailable.' });
        return;
      }
      const user = await store.requestUserUpgrade(u);
      res.json({ user });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to submit upgrade request.' });
    }
  });

  // Centralized self-activity logging (authenticated user only)
  app.post('/api/users/activity', requireAuth, async (req: AuthenticatedRequest, res) => {
    const u = req.authUser!;
    const action = String(req.body?.action || '').trim();
    const details = String(req.body?.details || '').trim();
    if (!action || !details) {
      res.status(400).json({ error: 'Action and details are required.' });
      return;
    }
    try {
      const log = store.logUserActivity
        ? await store.logUserActivity(u, action, details)
        : { userId: u.uid, userEmail: u.email, action, details, timestamp: new Date().toISOString() };
      res.status(201).json({ log });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to record activity.' });
    }
  });

  // Structured onboarding submission (validates required fields, enforces age eligibility & privacy consent, starts at $0.00)
  app.post('/api/users/onboarding', requireAuth, async (req: AuthenticatedRequest, res) => {
    const u = req.authUser!;
    const body = req.body || {};

    if ('role' in body || 'balance' in body || 'status' in body) {
      await store
        .recordAuditLog({
          actorUid: u.uid,
          actorEmail: u.email,
          action: 'PRIVILEGED_FIELD_STRIPPED',
          details: 'Client attempted to pass protected role/balance/status fields during onboarding.',
          outcome: 'denied',
        })
        .catch(() => {});
      res.status(403).json({
        error: 'Forbidden: Clients cannot set role, status, or starting balance during onboarding.',
      });
      return;
    }

    const legalName = String(body.legalName || '').trim();
    const country = String(body.country || '').trim();
    const dob = String(body.dob || '').trim();
    const privacyAccepted = body.privacyAccepted === true;
    const requiresComplianceVerification = Boolean(body.requiresComplianceVerification);
    const residentialAddress = requiresComplianceVerification ? String(body.residentialAddress || '').trim() : '';
    const requiresFinancialEligibility = Boolean(body.requiresFinancialEligibility);
    const annualIncome = requiresFinancialEligibility ? String(body.annualIncome || '').trim() : '';

    if (legalName.length < 2 || legalName.length > 120) {
      res.status(400).json({ error: 'Full legal name is required (2–120 characters).' });
      return;
    }
    if (country.length < 2 || country.length > 80) {
      res.status(400).json({ error: 'Country is required.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      res.status(400).json({ error: 'Valid date of birth (YYYY-MM-DD) is required for age verification.' });
      return;
    }
    const birthDate = new Date(`${dob}T00:00:00Z`);
    if (Number.isNaN(birthDate.getTime())) {
      res.status(400).json({ error: 'Invalid date of birth.' });
      return;
    }
    const now = new Date();
    let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
    const monthDiff = now.getUTCMonth() - birthDate.getUTCMonth();
    if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birthDate.getUTCDate())) {
      age -= 1;
    }
    if (age < 18) {
      res.status(400).json({ error: 'You must be at least 18 years old to complete eligibility onboarding.' });
      return;
    }
    if (requiresComplianceVerification && residentialAddress.length < 6) {
      res.status(400).json({ error: 'Residential address is required when compliance verification is selected.' });
      return;
    }
    if (requiresFinancialEligibility && !annualIncome) {
      res.status(400).json({ error: 'Annual income tier is required when opting into adult financial service eligibility.' });
      return;
    }
    if (!privacyAccepted) {
      res.status(400).json({ error: 'You must review and accept the Privacy Notice before continuing.' });
      return;
    }

    const prefsRaw = body.accountPreferences || {};
    const focusArea = ['missions', 'research', 'portfolio', 'telemetry'].includes(prefsRaw.focusArea)
      ? prefsRaw.focusArea
      : 'missions';
    const experienceLevel = ['beginner', 'intermediate', 'advanced'].includes(prefsRaw.experienceLevel)
      ? prefsRaw.experienceLevel
      : 'beginner';
    const emailAlerts = Boolean(prefsRaw.emailAlerts);

    const completionParts = [
      Boolean(legalName),
      Boolean(country),
      Boolean(dob),
      Boolean(privacyAccepted),
      Boolean(focusArea),
      !requiresComplianceVerification || Boolean(residentialAddress),
      !requiresFinancialEligibility || Boolean(annualIncome),
    ];
    const profileCompletionPct = Math.round(
      (completionParts.filter(Boolean).length / completionParts.length) * 100
    );

    try {
      const user = await store.submitUserOnboarding(u, {
        legalName: legalName.slice(0, 120),
        displayName:
          typeof body.displayName === 'string' && body.displayName.trim()
            ? body.displayName.trim().slice(0, 80)
            : legalName.slice(0, 80),
        country: country.slice(0, 80),
        dob,
        requiresComplianceVerification,
        residentialAddress: residentialAddress.slice(0, 240),
        requiresFinancialEligibility,
        annualIncome: annualIncome.slice(0, 60),
        accountPreferences: {
          focusArea,
          experienceLevel,
          emailAlerts,
        },
        privacyAcceptedAt: new Date().toISOString(),
        profileCompletionPct,
      });

      res.status(200).json({ user });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to save onboarding.' });
    }
  });

  // Standard user's own profile & private financial records (strictly scoped to req.authUser.uid)
  app.get('/api/users/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    const u = req.authUser!;
    try {
      const [profile, fundingRequests, withdrawals, fundingRecords, activityLogs] = await Promise.all([
        store.getUser(u.uid, { includeSensitivePii: true }),
        store.listFundingRequests(u.uid),
        store.listWithdrawals(u.uid),
        store.listFundingRecords(u.uid),
        store.listActivityLogs(u.uid),
      ]);
      res.json({ profile, fundingRequests, withdrawals, fundingRecords, activityLogs });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to load profile.' });
    }
  });

  // Prevent cross-user access if a client requests another UID directly
  app.get('/api/users/:uid', requireAuth, async (req: AuthenticatedRequest, res) => {
    const targetUid = req.params.uid;
    if (req.authUser!.uid !== targetUid && req.authUser!.role !== 'super_admin') {
      res.status(403).json({ error: 'Forbidden: You can only access your own user record.' });
      return;
    }
    try {
      const profile = await store.getUser(targetUid, { includeSensitivePii: true });
      if (!profile) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      res.json({ user: profile });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Lookup failed.' });
    }
  });

  // User submits a simulated educational funding request (never transfers or credits real money)
  app.post('/api/funding-requests', requireAuth, async (req: AuthenticatedRequest, res) => {
    const u = req.authUser!;
    const body = req.body || {};

    if (body.realMoney === true || body.simulated === false || 'balance' in body || 'status' in body) {
      res.status(403).json({
        error: 'Forbidden: Only simulated educational funding requests (status=pending) are permitted; real-money deposits and self-funding are disabled.',
      });
      return;
    }

    const amountUsd = Number(body.amountUsd);
    const reason = String(body.reason || '').trim();
    if (!Number.isFinite(amountUsd) || amountUsd <= 0 || amountUsd > 1_000_000) {
      res.status(400).json({ error: 'Simulated funding amount must be between $1 and $1,000,000.' });
      return;
    }
    if (reason.length < 3 || reason.length > 300) {
      res.status(400).json({ error: 'Please provide a brief reason/purpose (3–300 characters).' });
      return;
    }

    try {
      const requestRecord = await store.createFundingRequest(u, Number(amountUsd.toFixed(2)), reason);
      res.status(201).json({ fundingRequest: requestRecord });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to submit funding request.' });
    }
  });

  // User views their own simulated funding request history & admin messages
  app.get('/api/funding-requests/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const fundingRequests = await store.listFundingRequests(req.authUser!.uid);
      res.json({ fundingRequests });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to load funding requests.' });
    }
  });

  // Real-money withdrawals are disabled in this educational/demo release
  app.post('/api/withdrawals', requireAuth, (_req: AuthenticatedRequest, res) => {
    res.status(403).json({
      error: 'Real-money withdrawals are disabled in this educational/demo release.',
    });
  });

  // ============================================================================
  // PROTECTED SUPER ADMIN ROUTES (/api/admin/*)
  // Every route below requires verified Firebase token AND role === 'super_admin'
  // ============================================================================

  app.get('/api/admin/overview', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const search = String(req.query.q || '').trim().toLowerCase();
      const [users, fundingRecords, fundingRequests, withdrawals, portfolioOversight, activityLogs, auditLogs] =
        await Promise.all([
          store.listUsers(),
          store.listFundingRecords(),
          store.listFundingRequests(),
          store.listWithdrawals(),
          store.listPortfolioOversight(),
          store.listActivityLogs(),
          store.listAuditLogs(),
        ]);

      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const newRegistrations = users.filter((u) => {
        const ts = Date.parse(u.createdAt || '');
        return !Number.isNaN(ts) && ts >= sevenDaysAgo;
      });

      const filteredUsers = search
        ? users.filter(
            (u) =>
              String(u.email || '').toLowerCase().includes(search) ||
              String(u.displayName || '').toLowerCase().includes(search) ||
              String(u.legalName || '').toLowerCase().includes(search) ||
              String(u.country || '').toLowerCase().includes(search) ||
              String(u.uid || '').toLowerCase().includes(search) ||
              String(u.role || '').toLowerCase().includes(search)
          )
        : users;

      // Mask highly sensitive PII in bulk listing; full decrypted details returned only via explicit /api/admin/users/:uid inspection
      const sanitizedUsers = filteredUsers.map((u) => ({
        ...u,
        ssn: undefined,
        withdrawalPin: undefined,
        passwordHash: undefined,
        dob: u.ageVerified18Plus || u.dob ? '****-**-**' : undefined,
        residentialAddress: u.hasComplianceAddress || u.residentialAddress ? '[Restricted — Inspect Profile]' : undefined,
        annualIncome: u.hasFinancialEligibility || u.annualIncome ? '[Restricted — Inspect Profile]' : undefined,
      }));

      res.json({
        metrics: {
          totalUsers: users.length,
          newRegistrationsCount: newRegistrations.length,
          activeUsers: users.filter((u) => u.status === 'active').length,
          suspendedUsers: users.filter((u) => u.status === 'suspended').length,
          onboardedUsers: users.filter((u) => Boolean(u.onboardingCompleted)).length,
          verifiedInvestors: users.filter((u) => u.investorStatus === 'approved').length,
          pendingVerifications: users.filter((u) => u.investorStatus === 'pending').length,
          pendingFundingRequests: fundingRequests.filter((f) => f.status === 'pending').length,
          pendingWithdrawals: withdrawals.filter((w) => w.status === 'pending').length,
          totalFundingRecords: fundingRecords.length,
        },
        users: sanitizedUsers,
        newRegistrations: newRegistrations.map((u) => ({
          uid: u.uid,
          email: u.email,
          displayName: u.displayName,
          createdAt: u.createdAt,
          role: u.role,
        })),
        fundingRecords,
        fundingRequests,
        withdrawals,
        portfolioOversight,
        activityLogs,
        auditLogs,
      });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to load overview.' });
    }
  });

  app.get('/api/admin/users/:uid', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const targetUid = req.params.uid;
      const user = await store.getUser(targetUid, { includeSensitivePii: true });
      if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      const [fundingRecords, fundingRequests, withdrawals, portfolio, activityLogs] = await Promise.all([
        store.listFundingRecords(targetUid),
        store.listFundingRequests(targetUid),
        store.listWithdrawals(targetUid),
        store.listPortfolioOversight(targetUid),
        store.listActivityLogs(targetUid),
      ]);

      await store.recordAuditLog({
        actorUid: req.authUser!.uid,
        actorEmail: req.authUser!.email,
        action: 'USER_PROFILE_INSPECTED',
        targetUid: user.uid,
        targetEmail: user.email,
        details: `Super Admin inspected profile, onboarding details, and simulated funding records for ${user.email}.`,
        outcome: 'allowed',
      });

      res.json({ user, fundingRecords, fundingRequests, withdrawals, portfolio, activityLogs });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Inspection failed.' });
    }
  });

  app.patch('/api/admin/users/:uid/status', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    const targetUid = req.params.uid;
    const status = req.body?.status;

    if (status !== 'active' && status !== 'suspended') {
      res.status(400).json({ error: 'Invalid status. Expected "active" or "suspended".' });
      return;
    }

    if (targetUid === req.authUser!.uid) {
      res.status(400).json({ error: 'Super Admin cannot suspend their own account.' });
      return;
    }

    try {
      const updated = await store.updateUserStatus(targetUid, status);
      if (!updated) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      await store.recordAuditLog({
        actorUid: req.authUser!.uid,
        actorEmail: req.authUser!.email,
        action: 'ACCOUNT_STATUS_UPDATED',
        targetUid: updated.uid,
        targetEmail: updated.email,
        details: `Changed account status for ${updated.email} to ${status}.`,
        outcome: 'allowed',
      });

      res.json({ user: updated });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Status update failed.' });
    }
  });

  app.patch('/api/admin/users/:uid/verification', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    const targetUid = req.params.uid;
    const investorStatus = req.body?.investorStatus;

    if (!['pending', 'approved', 'rejected'].includes(investorStatus)) {
      res.status(400).json({ error: 'Invalid verification status.' });
      return;
    }

    try {
      const updated = await store.updateUserVerification(targetUid, investorStatus);
      if (!updated) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      await store.recordAuditLog({
        actorUid: req.authUser!.uid,
        actorEmail: req.authUser!.email,
        action: 'VERIFICATION_STATUS_UPDATED',
        targetUid: updated.uid,
        targetEmail: updated.email,
        details: `Updated investor verification status for ${updated.email} to ${investorStatus}.`,
        outcome: 'allowed',
      });

      res.json({ user: updated });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Verification update failed.' });
    }
  });

  app.patch('/api/admin/users/:uid/upgrade-status', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    const targetUid = req.params.uid;
    const upgradeStatus = req.body?.upgradeStatus;

    if (!['none', 'pending', 'upgraded'].includes(upgradeStatus)) {
      res.status(400).json({ error: 'Invalid upgrade status.' });
      return;
    }

    try {
      const updated = await store.updateUserUpgradeStatus(targetUid, upgradeStatus);
      if (!updated) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      await store.recordAuditLog({
        actorUid: req.authUser!.uid,
        actorEmail: req.authUser!.email,
        action: 'UPGRADE_TIER_UPDATED',
        targetUid: updated.uid,
        targetEmail: updated.email,
        details: `Updated account tier for ${updated.email} to ${upgradeStatus}.`,
        outcome: 'allowed',
      });

      res.json({ user: updated });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Tier update failed.' });
    }
  });

  app.post('/api/admin/withdrawals/:id/decision', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    const withdrawalId = req.params.id;
    const decision = req.body?.decision;

    if (decision !== 'approved' && decision !== 'rejected') {
      res.status(400).json({ error: 'Decision must be "approved" or "rejected".' });
      return;
    }

    try {
      const result = await store.processWithdrawalDecision(withdrawalId, decision, req.authUser!);

      await store.recordAuditLog({
        actorUid: req.authUser!.uid,
        actorEmail: req.authUser!.email,
        action: 'WITHDRAWAL_DECISION',
        targetUid: result.userId,
        targetEmail: result.email,
        details: `Withdrawal ${withdrawalId} ($${Number(result.amount).toLocaleString()}) marked as ${decision}.`,
        outcome: 'allowed',
      });

      res.json({ withdrawal: result });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Withdrawal decision failed.' });
    }
  });

  // Update permitted user profile fields (Super Admin only; blocks arbitrary balance or role tampering)
  app.patch('/api/admin/users/:uid/profile', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    const targetUid = req.params.uid;
    const body = req.body || {};

    if ('balance' in body || 'role' in body || 'uid' in body) {
      await store
        .recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'ARBITRARY_BALANCE_EDIT_BLOCKED',
          targetUid,
          details: 'Blocked attempt to modify balance, role, or uid via profile update endpoint.',
          outcome: 'denied',
        })
        .catch(() => {});
      res.status(403).json({
        error: 'Forbidden: balance, role, and uid cannot be modified through profile updates.',
      });
      return;
    }

    try {
      const updated = await store.updateUserProfileByAdmin(targetUid, {
        displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
        country: typeof body.country === 'string' ? body.country : undefined,
        onboardingCompleted: typeof body.onboardingCompleted === 'boolean' ? body.onboardingCompleted : undefined,
        investorStatus: body.investorStatus,
        upgradeStatus: body.upgradeStatus,
        accountPreferences: body.accountPreferences,
      });
      if (!updated) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      await store.recordAuditLog({
        actorUid: req.authUser!.uid,
        actorEmail: req.authUser!.email,
        action: 'USER_PROFILE_UPDATED',
        targetUid: updated.uid,
        targetEmail: updated.email,
        details: `Updated permitted profile attributes for ${updated.email}.`,
        outcome: 'allowed',
      });

      res.json({ user: updated });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Profile update failed.' });
    }
  });

  // Super Admin lists all simulated funding requests
  app.get('/api/admin/funding-requests', requireAuth, requireSuperAdmin, async (_req: AuthenticatedRequest, res) => {
    try {
      const fundingRequests = await store.listFundingRequests();
      res.json({ fundingRequests });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to load funding requests.' });
    }
  });

  // Super Admin approves or rejects a pending simulated funding request with optional message
  app.post('/api/admin/funding-requests/:id/decision', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    const requestId = req.params.id;
    const decision = req.body?.decision;
    const adminMessage = typeof req.body?.adminMessage === 'string' ? req.body.adminMessage.trim().slice(0, 500) : '';

    if (decision !== 'approved' && decision !== 'rejected') {
      res.status(400).json({ error: 'Decision must be "approved" or "rejected".' });
      return;
    }

    try {
      const result = await store.processFundingRequestDecision(requestId, decision, adminMessage, req.authUser!);

      await store.recordAuditLog({
        actorUid: req.authUser!.uid,
        actorEmail: req.authUser!.email,
        action: 'FUNDING_REQUEST_DECISION',
        targetUid: result.userId,
        targetEmail: result.userEmail,
        details: `Simulated funding request ${requestId} ($${Number(result.amountUsd).toLocaleString()} SIM) ${decision}. Note: ${result.adminMessage}`,
        outcome: 'allowed',
      });

      res.json({ fundingRequest: result });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Funding request decision failed.' });
    }
  });

  // Explicitly block direct arbitrary balance editing per security policy
  app.all('/api/admin/users/:uid/balance', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    await store
      .recordAuditLog({
        actorUid: req.authUser!.uid,
        actorEmail: req.authUser!.email,
        action: 'ARBITRARY_BALANCE_EDIT_BLOCKED',
        targetUid: req.params.uid,
        details: 'Blocked attempt to directly overwrite user balance.',
        outcome: 'denied',
      })
      .catch(() => {});

    res.status(403).json({
      error:
        'Forbidden: Direct arbitrary balance editing is disabled. Balances change only through auditable simulated funding request approvals.',
    });
  });

  // Securely grant super_admin custom claim to another existing user (Super Admin only)
  app.post('/api/admin/admins/grant', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) {
      res.status(400).json({ error: 'Target user email is required.' });
      return;
    }

    try {
      const targetUser = await store.findUserByEmail(email);
      if (!targetUser) {
        res.status(404).json({ error: 'User must register or sign in before being granted Super Admin privileges.' });
        return;
      }

      await store.setCustomUserRole(targetUser.uid, 'super_admin');
      await store.recordAuditLog({
        actorUid: req.authUser!.uid,
        actorEmail: req.authUser!.email,
        action: 'SUPER_ADMIN_GRANTED',
        targetUid: targetUser.uid,
        targetEmail: targetUser.email,
        details: `Super Admin ${req.authUser!.email} granted super_admin custom claim to ${targetUser.email}.`,
        outcome: 'allowed',
      });

      res.json({
        message: `Granted super_admin role to ${targetUser.email}. Target user must refresh their auth token.`,
        uid: targetUser.uid,
        email: targetUser.email,
        role: 'super_admin',
      });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to grant admin role.' });
    }
  });

  // Revoke super_admin custom claim back to 'user' (Super Admin only, prevents self-revoke)
  app.post('/api/admin/admins/revoke', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    const uid = String(req.body?.uid || '').trim();
    if (!uid) {
      res.status(400).json({ error: 'Target uid is required.' });
      return;
    }
    if (uid === req.authUser!.uid) {
      res.status(400).json({ error: 'Cannot revoke your own Super Admin role.' });
      return;
    }

    try {
      const targetUser = await store.getUser(uid);
      if (!targetUser) {
        res.status(404).json({ error: 'Target user not found.' });
        return;
      }
      await store.setCustomUserRole(uid, 'user');
      await store.recordAuditLog({
        actorUid: req.authUser!.uid,
        actorEmail: req.authUser!.email,
        action: 'SUPER_ADMIN_REVOKED',
        targetUid: targetUser.uid,
        targetEmail: targetUser.email,
        details: `Revoked super_admin claim from ${targetUser.email}; restored role=user.`,
        outcome: 'allowed',
      });

      res.json({ uid, email: targetUser.email, role: 'user' });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to revoke admin role.' });
    }
  });

  app.get('/api/admin/audit-logs', requireAuth, requireSuperAdmin, async (_req: AuthenticatedRequest, res) => {
    try {
      const logs = await store.listAuditLogs();
      res.json({ logs });
    } catch (err: any) {
      res.status(err?.statusCode || 500).json({ error: err?.message || 'Failed to load audit logs.' });
    }
  });

  return app;
}
