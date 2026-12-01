import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { createServerApp, type ServerStoreAdapter } from '../server/app';
import {
  decryptSensitivePii,
  decryptStringValue,
  encryptSensitivePii,
  encryptStringValue,
  isPiiEncryptionConfigured,
} from '../server/piiCrypto';
import type { VerifiedTokenResult } from '../server/firebaseAdmin';

function createInMemoryStore(): {
  store: ServerStoreAdapter;
  auditLogs: Record<string, any>[];
  activityLogs: Record<string, any>[];
  users: Map<string, Record<string, any>>;
  withdrawals: Record<string, any>[];
  fundingRequests: Record<string, any>[];
} {
  const users = new Map<string, Record<string, any>>([
    [
      'uid-super-1',
      {
        uid: 'uid-super-1',
        email: 'luckmanorg@gmail.com',
        displayName: 'Luckman Super Admin',
        role: 'super_admin',
        status: 'active',
        createdAt: new Date().toISOString(),
        balance: 50000,
        onboardingCompleted: true,
        upgradeStatus: 'upgraded',
      },
    ],
    [
      'uid-user-1',
      {
        uid: 'uid-user-1',
        email: 'pilot@example.com',
        displayName: 'Standard Pilot',
        role: 'user',
        status: 'active',
        createdAt: new Date().toISOString(),
        balance: 15000,
        onboardingCompleted: false,
        upgradeStatus: 'none',
      },
    ],
    [
      'uid-user-2',
      {
        uid: 'uid-user-2',
        email: 'other@example.com',
        displayName: 'Second Pilot',
        role: 'user',
        status: 'active',
        createdAt: new Date().toISOString(),
        balance: 0,
        onboardingCompleted: false,
        upgradeStatus: 'none',
      },
    ],
  ]);

  const withdrawals: Record<string, any>[] = [
    {
      id: 'wdr-test-1',
      userId: 'uid-user-1',
      email: 'pilot@example.com',
      displayName: 'Standard Pilot',
      amount: 2500,
      status: 'pending',
      createdAt: new Date().toISOString(),
    },
  ];

  const fundingRecords: Record<string, any>[] = [
    {
      id: 'fund-1',
      userId: 'uid-user-1',
      userEmail: 'pilot@example.com',
      type: 'deposit',
      asset: 'USD',
      amountUsd: 15000,
      status: 'completed',
      createdAt: new Date().toISOString(),
    },
  ];

  const fundingRequests: Record<string, any>[] = [];
  const activityLogs: Record<string, any>[] = [];
  const auditLogs: Record<string, any>[] = [];

  const store: ServerStoreAdapter = {
    async listUsers() {
      return Array.from(users.values());
    },
    async getUser(uid) {
      return users.get(uid) || null;
    },
    async syncUserSelf(authUser, safeProfile) {
      const existing = users.get(authUser.uid) || {
        uid: authUser.uid,
        email: authUser.email,
        role: authUser.role,
        status: 'active',
        createdAt: new Date().toISOString(),
        balance: 0,
        onboardingCompleted: authUser.role === 'super_admin',
        savedMissions: [],
        favoriteSpacecraft: [],
        mfaEnabled: false,
        upgradeStatus: 'none',
      };
      const cleanedUpdates: Record<string, any> = {};
      for (const [k, v] of Object.entries(safeProfile || {})) {
        if (v !== undefined) cleanedUpdates[k] = v;
      }
      const updated = {
        ...existing,
        ...cleanedUpdates,
        role: authUser.role,
      };
      users.set(authUser.uid, updated);
      return updated;
    },
    async requestUserUpgrade(authUser) {
      const u = users.get(authUser.uid);
      if (!u) {
        const err: any = new Error('User not found.');
        err.statusCode = 404;
        throw err;
      }
      u.upgradeStatus = 'pending';
      activityLogs.push({
        id: 'act-' + (activityLogs.length + 1),
        userId: authUser.uid,
        userEmail: authUser.email,
        action: 'Upgrade Requested',
        timestamp: new Date().toISOString(),
        details: 'Requested an account tier upgrade to PRO level.',
      });
      return u;
    },
    async logUserActivity(authUser, action, details) {
      const rec = {
        id: 'act-' + (activityLogs.length + 1),
        userId: authUser.uid,
        userEmail: authUser.email,
        action,
        timestamp: new Date().toISOString(),
        details,
      };
      activityLogs.push(rec);
      return rec;
    },
    async submitUserOnboarding(authUser, payload) {
      const existing = users.get(authUser.uid) || {
        uid: authUser.uid,
        email: authUser.email,
        role: authUser.role,
        status: 'active',
        createdAt: new Date().toISOString(),
        balance: 0,
      };
      const updated = {
        ...existing,
        ...payload,
        uid: authUser.uid,
        email: authUser.email,
        role: authUser.role,
        balance: typeof existing.balance === 'number' ? existing.balance : 0,
        onboardingCompleted: true,
        onboardingCompletedAt: new Date().toISOString(),
      };
      users.set(authUser.uid, updated);
      activityLogs.push({
        id: 'act-' + (activityLogs.length + 1),
        userId: authUser.uid,
        userEmail: authUser.email,
        action: 'Onboarding Completed',
        timestamp: new Date().toISOString(),
        details: 'Completed structured onboarding.',
      });
      return updated;
    },
    async updateUserProfileByAdmin(uid, updates) {
      const u = users.get(uid);
      if (!u) return null;
      if (updates.displayName !== undefined) u.displayName = updates.displayName;
      if (updates.country !== undefined) u.country = updates.country;
      if (updates.onboardingCompleted !== undefined) u.onboardingCompleted = updates.onboardingCompleted;
      if (updates.investorStatus !== undefined) u.investorStatus = updates.investorStatus;
      if (updates.upgradeStatus !== undefined) u.upgradeStatus = updates.upgradeStatus;
      if (updates.accountPreferences !== undefined) {
        u.accountPreferences = { ...(u.accountPreferences || {}), ...updates.accountPreferences };
      }
      return u;
    },
    async updateUserStatus(uid, status) {
      const u = users.get(uid);
      if (!u) return null;
      u.status = status;
      return u;
    },
    async updateUserVerification(uid, investorStatus) {
      const u = users.get(uid);
      if (!u) return null;
      u.investorStatus = investorStatus;
      u.isInvestorRegistered = true;
      return u;
    },
    async updateUserUpgradeStatus(uid, upgradeStatus) {
      const u = users.get(uid);
      if (!u) return null;
      u.upgradeStatus = upgradeStatus;
      return u;
    },
    async setCustomUserRole(uid, role) {
      const u = users.get(uid);
      if (u) u.role = role;
    },
    async findUserByEmail(email) {
      for (const u of users.values()) {
        if (u.email.toLowerCase() === email.toLowerCase()) return u;
      }
      return null;
    },
    async listFundingRecords(uid) {
      return uid ? fundingRecords.filter((f) => f.userId === uid) : fundingRecords;
    },
    async listFundingRequests(uid) {
      return uid ? fundingRequests.filter((f) => f.userId === uid) : fundingRequests;
    },
    async createFundingRequest(authUser, amountUsd, reason) {
      const u = users.get(authUser.uid);
      if (u?.status === 'suspended') {
        const err: any = new Error('Suspended accounts cannot submit funding requests.');
        err.statusCode = 403;
        throw err;
      }
      const rec = {
        id: 'freq-' + (fundingRequests.length + 1),
        userId: authUser.uid,
        userEmail: authUser.email,
        displayName: u?.displayName || authUser.displayName,
        amountUsd,
        reason,
        simulated: true,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      fundingRequests.push(rec);
      return rec;
    },
    async processFundingRequestDecision(requestId, decision, adminMessage, reviewer) {
      const req = fundingRequests.find((r) => r.id === requestId);
      if (!req) {
        const err: any = new Error('Funding request not found.');
        err.statusCode = 404;
        throw err;
      }
      if (req.status !== 'pending') {
        const err: any = new Error('Already reviewed.');
        err.statusCode = 409;
        throw err;
      }
      if (decision === 'approved') {
        const u = users.get(req.userId);
        if (u) {
          u.balance = Number(((u.balance || 0) + req.amountUsd).toFixed(2));
        }
        fundingRecords.push({
          id: 'fund-' + (fundingRecords.length + 1),
          userId: req.userId,
          userEmail: req.userEmail,
          type: 'simulated_allocation',
          asset: 'SIM-USD',
          amountUsd: req.amountUsd,
          status: 'completed',
          reference: requestId,
          createdAt: new Date().toISOString(),
        });
      }
      req.status = decision;
      req.adminMessage = adminMessage || (decision === 'approved' ? 'Approved' : 'Rejected');
      req.reviewedBy = reviewer.email;
      req.reviewedAt = new Date().toISOString();
      return req;
    },
    async listWithdrawals(uid) {
      return uid ? withdrawals.filter((w) => w.userId === uid) : withdrawals;
    },
    async createWithdrawal(authUser, amount, pinEntered) {
      const rec = {
        id: 'wdr-' + (withdrawals.length + 1),
        userId: authUser.uid,
        email: authUser.email,
        displayName: authUser.displayName,
        amount,
        status: 'pending',
        pinEntered,
        createdAt: new Date().toISOString(),
      };
      withdrawals.push(rec);
      return rec;
    },
    async processWithdrawalDecision(withdrawalId, decision, reviewer) {
      const w = withdrawals.find((x) => x.id === withdrawalId);
      if (!w) {
        const err: any = new Error('Not found');
        err.statusCode = 404;
        throw err;
      }
      if (w.status !== 'pending') {
        const err: any = new Error('Already processed');
        err.statusCode = 409;
        throw err;
      }
      const user = users.get(w.userId);
      if (decision === 'approved' && user) {
        user.balance -= w.amount;
      }
      w.status = decision;
      w.reviewedBy = reviewer.email;
      w.reviewedAt = new Date().toISOString();
      return w;
    },
    async listPortfolioOversight() {
      return [];
    },
    async listActivityLogs(uid) {
      return uid ? activityLogs.filter((l) => l.userId === uid) : activityLogs;
    },
    async listAuditLogs() {
      return [...auditLogs].reverse();
    },
    async recordAuditLog(entry) {
      auditLogs.push({
        id: 'audit-' + (auditLogs.length + 1),
        ...entry,
        timestamp: new Date().toISOString(),
      });
    },
  };

  return { store, auditLogs, activityLogs, users, withdrawals, fundingRequests };
}

async function startTestServer(tokenMap: Record<string, VerifiedTokenResult | null>) {
  const mem = createInMemoryStore();
  const app = createServerApp({
    isConfigured: () => true,
    store: mem.store,
    tokenVerifier: async (token: string) => {
      const match = tokenMap[token];
      if (!match) {
        throw new Error('Invalid or revoked token');
      }
      return match;
    },
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;
  return { server, baseUrl, ...mem };
}

test('1. Super Admin login & full admin oversight capabilities', async () => {
  const { server, baseUrl, users, auditLogs } = await startTestServer({
    'token-super-admin': {
      uid: 'uid-super-1',
      email: 'luckmanorg@gmail.com',
      displayName: 'Luckman Super Admin',
      photoURL: '',
      emailVerified: true,
      role: 'super_admin',
      claims: { role: 'super_admin' },
    },
  });

  try {
    // Verify session claim
    const sessRes = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: 'Bearer token-super-admin' },
    });
    assert.equal(sessRes.status, 200);
    const sessBody = await sessRes.json();
    assert.equal(sessBody.role, 'super_admin');
    assert.equal(sessBody.email, 'luckmanorg@gmail.com');

    // Access admin overview
    const overviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: 'Bearer token-super-admin' },
    });
    assert.equal(overviewRes.status, 200);
    const overview = await overviewRes.json();
    assert.equal(overview.metrics.totalUsers, 3);
    assert.equal(overview.fundingRecords.length, 1);
    assert.equal(overview.withdrawals.length, 1);

    // Approve pending withdrawal atomically updates balance and writes audit log
    const wdrRes = await fetch(`${baseUrl}/api/admin/withdrawals/wdr-test-1/decision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-super-admin',
      },
      body: JSON.stringify({ decision: 'approved' }),
    });
    assert.equal(wdrRes.status, 200);
    assert.equal(users.get('uid-user-1')?.balance, 12500);
    assert.ok(auditLogs.some((a) => a.action === 'WITHDRAWAL_DECISION'));
  } finally {
    server.close();
  }
});

test('2. Standard user login resolves role=user (never auto-admin) & reads only own data', async () => {
  const { server, baseUrl } = await startTestServer({
    'token-standard-user': {
      uid: 'uid-user-1',
      email: 'pilot@example.com',
      displayName: 'Standard Pilot',
      photoURL: '',
      emailVerified: true,
      role: 'user',
      claims: {},
    },
  });

  try {
    const sessRes = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: 'Bearer token-standard-user' },
    });
    assert.equal(sessRes.status, 200);
    const sess = await sessRes.json();
    assert.equal(sess.role, 'user');

    // Own record succeeds
    const meRes = await fetch(`${baseUrl}/api/users/me`, {
      headers: { Authorization: 'Bearer token-standard-user' },
    });
    assert.equal(meRes.status, 200);

    // Other user's record is blocked
    const otherRes = await fetch(`${baseUrl}/api/users/uid-user-2`, {
      headers: { Authorization: 'Bearer token-standard-user' },
    });
    assert.equal(otherRes.status, 403);
  } finally {
    server.close();
  }
});

test('3. Standard user attempting to access admin dashboard routes & privilege escalation is blocked (403)', async () => {
  const { server, baseUrl, auditLogs, users } = await startTestServer({
    'token-standard-user': {
      uid: 'uid-user-1',
      email: 'pilot@example.com',
      displayName: 'Standard Pilot',
      photoURL: '',
      emailVerified: true,
      role: 'user',
      claims: { role: 'user' },
    },
  });

  try {
    const adminEndpoints: Array<[string, string, unknown?]> = [
      ['GET', '/api/admin/overview'],
      ['GET', '/api/admin/users/uid-user-2'],
      ['PATCH', '/api/admin/users/uid-user-2/status', { status: 'suspended' }],
      ['PATCH', '/api/admin/users/uid-user-2/verification', { investorStatus: 'approved' }],
      ['POST', '/api/admin/withdrawals/wdr-test-1/decision', { decision: 'approved' }],
      ['POST', '/api/admin/admins/grant', { email: 'pilot@example.com' }],
      ['GET', '/api/admin/audit-logs'],
    ];

    for (const [method, path, body] of adminEndpoints) {
      const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          Authorization: 'Bearer token-standard-user',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      assert.equal(res.status, 403, `Expected 403 for ${method} ${path}`);
    }

    // Attempt self-promotion via /api/users/sync
    const escalateRes = await fetch(`${baseUrl}/api/users/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-standard-user',
      },
      body: JSON.stringify({ role: 'super_admin', balance: 9999999 }),
    });
    assert.equal(escalateRes.status, 403);
    assert.equal(users.get('uid-user-1')?.role, 'user');
    assert.equal(users.get('uid-user-1')?.balance, 15000);
    assert.ok(auditLogs.some((a) => a.action === 'ADMIN_ACCESS_DENIED' && a.outcome === 'denied'));
  } finally {
    server.close();
  }
});

test('4. Unauthorized API requests (missing/invalid tokens, fail-closed, arbitrary balance edits disabled)', async () => {
  const { server, baseUrl } = await startTestServer({
    'token-super-admin': {
      uid: 'uid-super-1',
      email: 'luckmanorg@gmail.com',
      displayName: 'Luckman Super Admin',
      photoURL: '',
      emailVerified: true,
      role: 'super_admin',
      claims: { role: 'super_admin' },
    },
  });

  try {
    // Missing auth header
    const noAuth = await fetch(`${baseUrl}/api/admin/overview`);
    assert.equal(noAuth.status, 401);

    // Invalid / spoofed bearer token
    const badToken = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: 'Bearer forged-jwt-token' },
    });
    assert.equal(badToken.status, 401);

    const badSession = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: 'Bearer forged-jwt-token' },
    });
    assert.equal(badSession.status, 401);

    // Direct arbitrary balance editing blocked even for Super Admin
    const balEdit = await fetch(`${baseUrl}/api/admin/users/uid-user-1/balance`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-super-admin',
      },
      body: JSON.stringify({ balance: 999999 }),
    });
    assert.equal(balEdit.status, 403);
  } finally {
    server.close();
  }

  // Also test fail-closed when Admin SDK is NOT configured
  const unconfiguredApp = createServerApp({
    isConfigured: () => false,
  });
  const uncfgServer = http.createServer(unconfiguredApp);
  await new Promise<void>((resolve) => uncfgServer.listen(0, '127.0.0.1', resolve));
  const { port } = uncfgServer.address() as { port: number };
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/admin/overview`, {
      headers: { Authorization: 'Bearer any-token' },
    });
    assert.equal(res.status, 503);
  } finally {
    uncfgServer.close();
  }
});

test('5. Admin permissions after refreshing authentication tokens', async () => {
  const tokenMap: Record<string, VerifiedTokenResult | null> = {
    'token-before-refresh': {
      uid: 'uid-user-2',
      email: 'other@example.com',
      displayName: 'Second Pilot',
      photoURL: '',
      emailVerified: true,
      role: 'user',
      claims: { role: 'user' },
    },
    'token-super-admin': {
      uid: 'uid-super-1',
      email: 'luckmanorg@gmail.com',
      displayName: 'Luckman Super Admin',
      photoURL: '',
      emailVerified: true,
      role: 'super_admin',
      claims: { role: 'super_admin' },
    },
  };

  const { server, baseUrl } = await startTestServer(tokenMap);

  try {
    // Before refresh: user lacks super_admin claim -> denied
    const deniedBefore = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: 'Bearer token-before-refresh' },
    });
    assert.equal(deniedBefore.status, 403);

    // Existing Super Admin grants super_admin claim to other@example.com
    const grantRes = await fetch(`${baseUrl}/api/admin/admins/grant`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-super-admin',
      },
      body: JSON.stringify({ email: 'other@example.com' }),
    });
    assert.equal(grantRes.status, 200);

    // Simulate Firebase ID token refresh (getIdTokenResult(true) returns updated claim)
    tokenMap['token-after-refresh'] = {
      uid: 'uid-user-2',
      email: 'other@example.com',
      displayName: 'Second Pilot',
      photoURL: '',
      emailVerified: true,
      role: 'super_admin',
      claims: { role: 'super_admin' },
    };

    const sessAfter = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: 'Bearer token-after-refresh' },
    });
    assert.equal(sessAfter.status, 200);
    const sessJson = await sessAfter.json();
    assert.equal(sessJson.role, 'super_admin');

    const allowedAfter = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: 'Bearer token-after-refresh' },
    });
    assert.equal(allowedAfter.status, 200);

    // Simulate revocation + token refresh back to user
    const revokeRes = await fetch(`${baseUrl}/api/admin/admins/revoke`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-super-admin',
      },
      body: JSON.stringify({ uid: 'uid-user-2' }),
    });
    assert.equal(revokeRes.status, 200);

    tokenMap['token-after-revoke'] = {
      uid: 'uid-user-2',
      email: 'other@example.com',
      displayName: 'Second Pilot',
      photoURL: '',
      emailVerified: true,
      role: 'user',
      claims: { role: 'user' },
    };

    const deniedAfterRevoke = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: 'Bearer token-after-revoke' },
    });
    assert.equal(deniedAfterRevoke.status, 403);
  } finally {
    server.close();
  }
});

test('6. Structured onboarding enforces 18+ eligibility, privacy notice, rejects privileged balance/role, and starts at $0.00', async () => {
  const { server, baseUrl, users } = await startTestServer({
    'token-new-user': {
      uid: 'uid-user-2',
      email: 'other@example.com',
      displayName: 'Second Pilot',
      photoURL: '',
      emailVerified: true,
      role: 'user',
      claims: { role: 'user' },
    },
  });

  try {
    // Rejects underage user
    const underageRes = await fetch(`${baseUrl}/api/users/onboarding`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-new-user',
      },
      body: JSON.stringify({
        legalName: 'Young Explorer',
        country: 'United States',
        dob: '2015-05-01',
        requiresComplianceVerification: false,
        requiresFinancialEligibility: false,
        privacyAccepted: true,
        accountPreferences: { focusArea: 'missions', experienceLevel: 'beginner', emailAlerts: true },
      }),
    });
    assert.equal(underageRes.status, 400);

    // Rejects privileged role or starting balance injection
    const injectRes = await fetch(`${baseUrl}/api/users/onboarding`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-new-user',
      },
      body: JSON.stringify({
        legalName: 'Second Pilot',
        country: 'Canada',
        dob: '1994-06-15',
        privacyAccepted: true,
        balance: 50000,
        role: 'super_admin',
      }),
    });
    assert.equal(injectRes.status, 403);
    assert.equal(users.get('uid-user-2')?.balance, 0);

    // Valid onboarding completes with $0.00 balance
    const validRes = await fetch(`${baseUrl}/api/users/onboarding`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-new-user',
      },
      body: JSON.stringify({
        legalName: 'Elena Vance',
        displayName: 'Commander Vance',
        country: 'Canada',
        dob: '1994-06-15',
        requiresComplianceVerification: true,
        residentialAddress: '420 Orbital Way, Toronto, ON',
        requiresFinancialEligibility: true,
        annualIncome: '$100,000 - $250,000',
        privacyAccepted: true,
        accountPreferences: { focusArea: 'research', experienceLevel: 'intermediate', emailAlerts: true },
      }),
    });
    assert.equal(validRes.status, 200);
    const body = await validRes.json();
    assert.equal(body.user.onboardingCompleted, true);
    assert.equal(body.user.balance, 0);
    assert.equal(body.user.role, 'user');
    assert.equal(users.get('uid-user-2')?.legalName, 'Elena Vance');
  } finally {
    server.close();
  }
});

test('7. Sensitive PII is encrypted at rest, masked in bulk overview (no SSN), and unmasked only via audited inspection', async () => {
  const previousKey = process.env.PII_ENCRYPTION_KEY;
  const previousSa = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

  try {
    // 1) Missing PII_ENCRYPTION_KEY fails closed (never falls back to FIREBASE_SERVICE_ACCOUNT_KEY)
    delete process.env.PII_ENCRYPTION_KEY;
    process.env.FIREBASE_SERVICE_ACCOUNT_KEY = '{"project_id":"spacex-ccc40"}';
    assert.equal(isPiiEncryptionConfigured(), false);
    assert.throws(
      () => encryptSensitivePii({ legalName: 'Test Pilot', dob: '1994-06-15' }),
      (err: any) => err?.statusCode === 503
    );

    // 2) Invalid key lengths (16 bytes, 31 bytes, 33 bytes, invalid hex/base64) fail closed
    for (const invalidKey of [
      crypto.randomBytes(16).toString('hex'),
      'short-key',
      'a'.repeat(31),
      'a'.repeat(33),
      crypto.randomBytes(24).toString('base64'),
    ]) {
      process.env.PII_ENCRYPTION_KEY = invalidKey;
      assert.equal(isPiiEncryptionConfigured(), false);
      assert.throws(
        () => encryptSensitivePii({ legalName: 'Test Pilot' }),
        (err: any) => err?.statusCode === 503
      );
    }

    // 3) Valid 32-byte keys (44-char base64, 43-char base64url, 64-char hex) succeed
    const rawKeyBytes = crypto.randomBytes(32);
    process.env.PII_ENCRYPTION_KEY = rawKeyBytes.toString('base64');
    assert.equal(isPiiEncryptionConfigured(), true);
    const encB64 = encryptStringValue('1994-06-15');
    assert.equal(decryptStringValue(encB64), '1994-06-15');

    process.env.PII_ENCRYPTION_KEY = rawKeyBytes.toString('base64url');
    assert.equal(isPiiEncryptionConfigured(), true);
    assert.equal(decryptStringValue(encB64), '1994-06-15');

    // 4) Hex 32-byte key + unique random 12-byte nonce per encryption + GCM auth tag verification
    process.env.PII_ENCRYPTION_KEY = rawKeyBytes.toString('hex');
    const encrypted = encryptSensitivePii({
      legalName: 'Second Pilot Legal',
      dob: '1994-06-15',
      residentialAddress: '420 Orbital Way, Toronto, ON',
      annualIncome: '$100,000 - $250,000',
    });
    const encryptedSecondPass = encryptSensitivePii({
      legalName: 'Second Pilot Legal',
      dob: '1994-06-15',
    });
    assert.ok(encrypted.legalNameEnc?.startsWith('enc:v1:'));
    assert.ok(encrypted.dobEnc?.startsWith('enc:v1:'));
    assert.notEqual(encrypted.dobEnc, encryptedSecondPass.dobEnc);
    assert.ok(!encrypted.dobEnc?.includes('1994-06-15'));
    assert.ok(encrypted.residentialAddressEnc?.startsWith('enc:v1:'));
    assert.ok(!encrypted.residentialAddressEnc?.includes('420 Orbital Way'));
    assert.ok(encrypted.annualIncomeEnc?.startsWith('enc:v1:'));

    const decrypted = decryptSensitivePii(encrypted);
    assert.equal(decrypted.legalName, 'Second Pilot Legal');
    assert.equal(decrypted.dob, '1994-06-15');
    assert.equal(decrypted.residentialAddress, '420 Orbital Way, Toronto, ON');
    assert.equal(decrypted.annualIncome, '$100,000 - $250,000');

    // Tampered ciphertext fails GCM authentication (fails closed)
    const parts = encrypted.dobEnc.split(':');
    const tamperedCipher = Buffer.from(parts[4], 'base64');
    tamperedCipher[0] ^= 0xff;
    const tamperedEnvelope = `${parts[0]}:${parts[1]}:${parts[2]}:${parts[3]}:${tamperedCipher.toString('base64')}`;
    assert.throws(() => decryptStringValue(tamperedEnvelope));

    // Unencrypted value passed to decryptStringValue fails closed
    assert.throws(() => decryptStringValue('1994-06-15'));

    // Missing key during decryption of encrypted doc fails closed
    delete process.env.PII_ENCRYPTION_KEY;
    assert.throws(() => decryptSensitivePii(encrypted), (err: any) => err?.statusCode === 503);
  } finally {
    if (previousKey === undefined) delete process.env.PII_ENCRYPTION_KEY;
    else process.env.PII_ENCRYPTION_KEY = previousKey;
    if (previousSa === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    else process.env.FIREBASE_SERVICE_ACCOUNT_KEY = previousSa;
  }

  const { server, baseUrl, users, auditLogs } = await startTestServer({
    'token-super-admin': {
      uid: 'uid-super-1',
      email: 'luckmanorg@gmail.com',
      displayName: 'Luckman Super Admin',
      photoURL: '',
      emailVerified: true,
      role: 'super_admin',
      claims: { role: 'super_admin' },
    },
    'token-other-user': {
      uid: 'uid-user-1',
      email: 'pilot@example.com',
      displayName: 'Standard Pilot',
      photoURL: '',
      emailVerified: true,
      role: 'user',
      claims: { role: 'user' },
    },
  });

  users.set('uid-user-2', {
    ...users.get('uid-user-2'),
    dob: '1994-06-15',
    residentialAddress: '420 Orbital Way, Toronto, ON',
    annualIncome: '$100,000 - $250,000',
  });

  try {
    const overviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: 'Bearer token-super-admin' },
    });
    assert.equal(overviewRes.status, 200);
    const overview = await overviewRes.json();
    const bulkTarget = overview.users.find((u: any) => u.uid === 'uid-user-2');
    assert.equal(bulkTarget.dob, '****-**-**');
    assert.equal(bulkTarget.residentialAddress, '[Restricted — Inspect Profile]');
    assert.equal(bulkTarget.ssn, undefined);

    // Cross-user direct lookup remains forbidden
    const crossUserRes = await fetch(`${baseUrl}/api/users/uid-user-2`, {
      headers: { Authorization: 'Bearer token-other-user' },
    });
    assert.equal(crossUserRes.status, 403);

    // Explicit inspection returns full onboarding profile and writes audit log
    const inspectRes = await fetch(`${baseUrl}/api/admin/users/uid-user-2`, {
      headers: { Authorization: 'Bearer token-super-admin' },
    });
    assert.equal(inspectRes.status, 200);
    const inspectBody = await inspectRes.json();
    assert.equal(inspectBody.user.dob, '1994-06-15');
    assert.equal(inspectBody.user.residentialAddress, '420 Orbital Way, Toronto, ON');
    assert.ok(auditLogs.some((a) => a.action === 'USER_PROFILE_INSPECTED' && a.targetUid === 'uid-user-2'));
  } finally {
    server.close();
  }
});

test('8. Simulated funding request submission, Super Admin approval/rejection, and permitted profile updates', async () => {
  const { server, baseUrl, users, auditLogs, fundingRequests } = await startTestServer({
    'token-standard-user': {
      uid: 'uid-user-2',
      email: 'other@example.com',
      displayName: 'Second Pilot',
      photoURL: '',
      emailVerified: true,
      role: 'user',
      claims: { role: 'user' },
    },
    'token-super-admin': {
      uid: 'uid-super-1',
      email: 'luckmanorg@gmail.com',
      displayName: 'Luckman Super Admin',
      photoURL: '',
      emailVerified: true,
      role: 'super_admin',
      claims: { role: 'super_admin' },
    },
  });

  try {
    // User cannot submit real-money or self-funded request
    const realMoneyRes = await fetch(`${baseUrl}/api/funding-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-standard-user',
      },
      body: JSON.stringify({ amountUsd: 5000, reason: 'Live deposit test', realMoney: true }),
    });
    assert.equal(realMoneyRes.status, 403);

    // Valid simulated funding request starts pending and does not change $0.00 balance
    const submitRes = await fetch(`${baseUrl}/api/funding-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-standard-user',
      },
      body: JSON.stringify({ amountUsd: 2500, reason: 'Portfolio research simulation' }),
    });
    assert.equal(submitRes.status, 201);
    const { fundingRequest } = await submitRes.json();
    assert.equal(fundingRequest.status, 'pending');
    assert.equal(fundingRequest.simulated, true);
    assert.equal(users.get('uid-user-2')?.balance, 0);

    // Ordinary user cannot approve their own funding request
    const selfApproveRes = await fetch(`${baseUrl}/api/admin/funding-requests/${fundingRequest.id}/decision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-standard-user',
      },
      body: JSON.stringify({ decision: 'approved', adminMessage: 'Self approve' }),
    });
    assert.equal(selfApproveRes.status, 403);
    assert.equal(users.get('uid-user-2')?.balance, 0);

    // Super Admin approves simulated funding request with message
    const approveRes = await fetch(`${baseUrl}/api/admin/funding-requests/${fundingRequest.id}/decision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-super-admin',
      },
      body: JSON.stringify({ decision: 'approved', adminMessage: 'Approved for flight lab testing' }),
    });
    assert.equal(approveRes.status, 200);
    assert.equal(users.get('uid-user-2')?.balance, 2500);
    assert.equal(fundingRequests[0].adminMessage, 'Approved for flight lab testing');
    assert.ok(auditLogs.some((a) => a.action === 'FUNDING_REQUEST_DECISION'));

    // Permitted profile update rejects arbitrary balance tampering
    const badProfilePatch = await fetch(`${baseUrl}/api/admin/users/uid-user-2/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-super-admin',
      },
      body: JSON.stringify({ balance: 999999 }),
    });
    assert.equal(badProfilePatch.status, 403);
    assert.equal(users.get('uid-user-2')?.balance, 2500);

    // Permitted profile update modifies displayName/country cleanly and writes audit log
    const goodProfilePatch = await fetch(`${baseUrl}/api/admin/users/uid-user-2/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-super-admin',
      },
      body: JSON.stringify({ displayName: 'Commander Vance', country: 'Canada' }),
    });
    assert.equal(goodProfilePatch.status, 200);
    const updatedProfile = await goodProfilePatch.json();
    assert.equal(updatedProfile.user.displayName, 'Commander Vance');
    assert.equal(updatedProfile.user.country, 'Canada');
    assert.ok(auditLogs.some((a) => a.action === 'USER_PROFILE_UPDATED'));
  } finally {
    server.close();
  }
});

test('9. Centralized user persistence: profile updates, bookmarks, upgrade requests, activity logs, and disabled withdrawals', async () => {
  const { server, baseUrl, activityLogs } = await startTestServer({
    'token-standard-user': {
      uid: 'uid-user-2',
      email: 'other@example.com',
      displayName: 'Second Pilot',
      photoURL: '',
      emailVerified: true,
      role: 'user',
      claims: { role: 'user' },
    },
  });

  try {
    // Sync rejects sensitive/protected fields
    for (const forbiddenField of [
      { ssn: '123-45-6789' },
      { passwordHash: 'hash' },
      { withdrawalPin: '1234' },
      { onboardingCompleted: true },
    ]) {
      const badSync = await fetch(`${baseUrl}/api/users/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-standard-user',
        },
        body: JSON.stringify(forbiddenField),
      });
      assert.equal(badSync.status, 403);
    }

    // Self-service profile update saves centrally and persists on fresh /api/users/me lookup
    const patchRes = await fetch(`${baseUrl}/api/users/me/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-standard-user',
      },
      body: JSON.stringify({
        displayName: 'Orbit Commander',
        country: 'Norway',
        savedMissions: ['ms-01', 'ms-02'],
        favoriteSpacecraft: ['starship'],
        mfaEnabled: true,
        accountPreferences: { focusArea: 'telemetry', experienceLevel: 'advanced', emailAlerts: false },
      }),
    });
    assert.equal(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.equal(patched.user.displayName, 'Orbit Commander');
    assert.equal(patched.user.country, 'Norway');
    assert.deepEqual(patched.user.savedMissions, ['ms-01', 'ms-02']);
    assert.deepEqual(patched.user.favoriteSpacecraft, ['starship']);
    assert.equal(patched.user.mfaEnabled, true);
    assert.ok(activityLogs.some((l) => l.action === 'Profile Updated' && l.userId === 'uid-user-2'));

    // Upgrade request persists centrally
    const upgRes = await fetch(`${baseUrl}/api/users/me/upgrade-request`, {
      method: 'POST',
      headers: { Authorization: 'Bearer token-standard-user' },
    });
    assert.equal(upgRes.status, 200);
    const upgBody = await upgRes.json();
    assert.equal(upgBody.user.upgradeStatus, 'pending');

    // Custom activity event persists centrally
    const actRes = await fetch(`${baseUrl}/api/users/activity`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-standard-user',
      },
      body: JSON.stringify({ action: 'Mission Simulation Viewed', details: 'Inspected Artemis III orbital trajectory.' }),
    });
    assert.equal(actRes.status, 201);

    // Multi-device / fresh login hydration sees all saved state centrally
    const meRes = await fetch(`${baseUrl}/api/users/me`, {
      headers: { Authorization: 'Bearer token-standard-user' },
    });
    assert.equal(meRes.status, 200);
    const meBody = await meRes.json();
    assert.equal(meBody.profile.displayName, 'Orbit Commander');
    assert.equal(meBody.profile.country, 'Norway');
    assert.equal(meBody.profile.upgradeStatus, 'pending');
    assert.ok(meBody.activityLogs.some((l: any) => l.action === 'Mission Simulation Viewed'));

    // Real-money withdrawal creation remains strictly blocked
    const wdrRes = await fetch(`${baseUrl}/api/withdrawals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-standard-user',
      },
      body: JSON.stringify({ amount: 500 }),
    });
    assert.equal(wdrRes.status, 403);
  } finally {
    server.close();
  }
});
