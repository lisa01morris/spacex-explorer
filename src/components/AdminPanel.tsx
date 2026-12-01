import React, { useEffect, useMemo, useState } from 'react';
import {
  getMissions,
  saveMissions,
  getTestimonials,
  saveTestimonials,
  getNews,
  saveNews,
  getGallery,
  saveGallery,
  getSubscribers,
  getSocialSettingsDb,
  saveSocialSettingsDb,
  processSimulatedFundingRequestDb,
  updatePermittedUserProfileDb,
  recordActivityDb
} from '../services/spacexDb';
import {
  Mission,
  Testimonial,
  SpaceNews,
  GalleryItem,
  SpaceXUser,
  AccountPreferences,
  WithdrawalRequest,
  FundingRecord,
  SimulatedFundingRequest,
  AdminAuditLog,
  ActivityLog
} from '../types/spacex';
import {
  Users,
  FolderGit,
  Mail,
  FileText,
  Plus,
  Trash2,
  Edit,
  Check,
  X,
  Send,
  AlertTriangle,
  FileSpreadsheet,
  Terminal,
  Activity,
  Coins,
  Share2,
  Search,
  Eye,
  ShieldCheck,
  RefreshCw,
  UserPlus,
  ShieldAlert,
  Percent
} from 'lucide-react';
import {
  getCryptoSettings,
  saveCryptoSettings,
  SUPPORTED_COINS
} from '../services/cryptoTrading';
import { CryptoSystemSettings } from '../types/crypto';
import { getCurrentFirebaseToken } from '../firebase';

interface VerificationRowProps {
  key?: string;
  user: SpaceXUser;
  onInspect: (user: SpaceXUser) => void;
  onUpdateStatus: (uid: string, email: string, status: 'approved' | 'rejected') => void;
}

function VerificationRow({ user, onInspect, onUpdateStatus }: VerificationRowProps) {
  return (
    <div className="bg-slate-950/40 border border-slate-850 p-5 rounded-xl flex flex-col lg:flex-row justify-between gap-6 items-start lg:items-center">
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-4 items-start w-full">
        {/* User Column */}
        <div className="md:col-span-4 flex items-start gap-3">
          <img
            src={user.photoURL || ''}
            alt=""
            className="w-8 h-8 rounded-full bg-slate-950 border border-slate-800 mt-0.5 shrink-0"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0">
            <p className="font-bold text-slate-200 text-xs truncate">{user.displayName}</p>
            <p className="text-[10px] text-slate-500 font-mono truncate">{user.email}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <span
                className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                  user.investorStatus === 'approved'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : user.investorStatus === 'rejected'
                    ? 'bg-red-500/10 text-red-400 border-red-500/20'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                }`}
              >
                {user.investorStatus || 'pending review'}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                  user.onboardingCompleted
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {user.onboardingCompleted ? 'Onboarded' : 'Incomplete'}
              </span>
            </div>
          </div>
        </div>

        {/* Eligibility Column */}
        <div className="md:col-span-4 text-xs font-mono">
          <span className="text-[9px] text-slate-500 font-bold uppercase block mb-1 font-mono">
            ELIGIBILITY &amp; ONBOARDING
          </span>
          <p className="text-slate-300 font-semibold font-sans">
            Country: <span className="text-white">{user.country || 'Not provided'}</span>
          </p>
          <p className="text-[10px] text-slate-400 mt-1">
            18+ Age Verified:{' '}
            <span className={user.ageVerified18Plus ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
              {user.ageVerified18Plus ? 'Yes (Encrypted DOB)' : 'Pending'}
            </span>
          </p>
          <p className="text-[10px] text-slate-400 mt-1">
            Privacy Consent:{' '}
            <span className="text-slate-200">
              {user.privacyAcceptedAt ? new Date(user.privacyAcceptedAt).toLocaleDateString() : 'Pending'}
            </span>
          </p>
        </div>

        {/* Restricted Compliance Indicators Column */}
        <div className="md:col-span-4 text-xs font-mono">
          <span className="text-[9px] text-slate-500 font-bold uppercase block mb-1 font-mono">
            ENCRYPTED PII INDICATORS
          </span>
          <p className="text-[10px] text-slate-300">
            Compliance Address:{' '}
            <span className="text-slate-200">
              {user.hasComplianceAddress || user.requiresComplianceVerification ? 'Encrypted (Inspect)' : 'Not Required'}
            </span>
          </p>
          <p className="text-[10px] text-slate-300 mt-1">
            Financial Eligibility:{' '}
            <span className="text-emerald-400">
              {user.hasFinancialEligibility || user.requiresFinancialEligibility ? 'Encrypted (Inspect)' : 'Not Required'}
            </span>
          </p>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex flex-wrap gap-2 shrink-0 self-end lg:self-center">
        <button
          type="button"
          onClick={() => onInspect(user)}
          className="px-3 py-1.5 bg-slate-950 border border-slate-800 hover:border-orange-500/40 text-slate-200 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 transition-all"
        >
          <Eye className="w-3.5 h-3.5" />
          Inspect Full Profile
        </button>
        <button
          type="button"
          onClick={() => onUpdateStatus(user.uid, user.email, 'approved')}
          className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 transition-all disabled:opacity-40"
          disabled={user.investorStatus === 'approved'}
        >
          <Check className="w-3.5 h-3.5" />
          Approve
        </button>
        <button
          type="button"
          onClick={() => onUpdateStatus(user.uid, user.email, 'rejected')}
          className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 transition-all disabled:opacity-40"
          disabled={user.investorStatus === 'rejected'}
        >
          <X className="w-3.5 h-3.5" />
          Reject
        </button>
      </div>
    </div>
  );
}

interface AdminPanelProps {
  currentUser: SpaceXUser;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export default function AdminPanel({ currentUser, onShowToast }: AdminPanelProps) {
  // Defense-in-depth authorization guard
  if (currentUser.role !== 'super_admin') {
    return (
      <div className="bg-slate-900/40 border border-red-500/30 rounded-2xl p-8 text-center">
        <ShieldAlert className="w-10 h-10 text-red-400 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-white">Access Denied — Super Admin Privileges Required</h2>
        <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
          Your authenticated session holds role <span className="font-mono text-orange-400">{currentUser.role}</span>. Only verified Firebase <span className="font-mono text-red-400">super_admin</span> claims can access the Director Console.
        </p>
      </div>
    );
  }

  // Database states
  const [activeTab, setActiveTab] = useState<'users' | 'investors' | 'missions' | 'news' | 'testimonials' | 'newsletter' | 'logs' | 'financials' | 'socials' | 'crypto'>('users');
  
  // Authoritative backend sync state
  const [backendSynced, setBackendSynced] = useState(false);
  const [backendNotice, setBackendNotice] = useState<string | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Strictly centralized persistent Firebase records (never seeded from localStorage)
  const [dbUsers, setDbUsers] = useState<Record<string, SpaceXUser>>({});
  const [missions, setMissions] = useState<Mission[]>(getMissions());
  const [news, setNews] = useState<SpaceNews[]>(getNews());
  const [testimonials] = useState<Testimonial[]>(getTestimonials());
  const [subscribers] = useState(getSubscribers());
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [fundingRecords, setFundingRecords] = useState<FundingRecord[]>([]);
  const [fundingRequests, setFundingRequests] = useState<SimulatedFundingRequest[]>([]);
  const [portfolioOversight, setPortfolioOversight] = useState<Array<Record<string, any>>>([]);
  const [fundingDecisionNotes, setFundingDecisionNotes] = useState<Record<string, string>>({});
  const [processingFundingId, setProcessingFundingId] = useState<string | null>(null);

  // User search & inspection state
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [inspectedUser, setInspectedUser] = useState<{
    user: SpaceXUser;
    fundingRecords: FundingRecord[];
    fundingRequests: SimulatedFundingRequest[];
    withdrawals: WithdrawalRequest[];
    portfolio: Record<string, any>[];
    activityLogs: ActivityLog[];
  } | null>(null);
  const [editingProfile, setEditingProfile] = useState<{
    displayName: string;
    country: string;
    investorStatus: 'pending' | 'approved' | 'rejected' | '';
    upgradeStatus: 'none' | 'pending' | 'upgraded';
    focusArea: AccountPreferences['focusArea'];
    experienceLevel: AccountPreferences['experienceLevel'];
    onboardingCompleted: boolean;
  } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [grantAdminEmail, setGrantAdminEmail] = useState('');
  const [logsFilter, setLogsFilter] = useState<'all' | 'audit' | 'activity'>('all');

  // Crypto admin states (UI preferences & announcements — no local user ledgers)
  const [cryptoSettings, setCryptoSettings] = useState<CryptoSystemSettings>(getCryptoSettings());
  const [newAnnouncementText, setNewAnnouncementText] = useState('');
  const [cryptoBuyFee, setCryptoBuyFee] = useState(getCryptoSettings().fees.buyFeePct.toString());
  const [cryptoSellFee, setCryptoSellFee] = useState(getCryptoSettings().fees.sellFeePct.toString());
  const [cryptoTransferFee, setCryptoTransferFee] = useState(getCryptoSettings().fees.transferFeePct.toString());
  const [cryptoWithdrawalFee, setCryptoWithdrawalFee] = useState(getCryptoSettings().fees.withdrawalFeePct.toString());

  // Financial and social settings states
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [socialTelegram, setSocialTelegram] = useState<string>(getSocialSettingsDb().telegram);
  const [socialWhatsapp, setSocialWhatsapp] = useState<string>(getSocialSettingsDb().whatsapp);

  // Newsletter form
  const [newsletterSubject, setNewsletterSubject] = useState('');
  const [newsletterBody, setNewsletterBody] = useState('');
  const [sendingNewsletter, setSendingNewsletter] = useState(false);

  // New Mission form modal state
  const [showMissionModal, setShowMissionModal] = useState(false);
  const [newMission, setNewMission] = useState<Partial<Mission>>({
    name: '',
    date: new Date().toISOString().slice(0, 16),
    rocket: 'Starship',
    payload: '',
    orbit: 'LEO',
    customer: '',
    status: 'upcoming',
    launchSite: '',
    details: '',
    image: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80',
    latitude: 25.9912,
    longitude: -97.1555
  });

  // Load authoritative overview strictly from verified backend endpoint
  const fetchBackendOverview = async () => {
    setLoadingOverview(true);
    try {
      const token = await getCurrentFirebaseToken(false);
      if (!token) {
        setBackendSynced(false);
        setBackendNotice('No active Firebase ID token found. Sign in again to authenticate backend admin API requests.');
        return;
      }

      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setBackendSynced(false);
        setBackendNotice(
          'Centralized backend admin API returned a non-JSON response. Ensure Express API routes (/api/*) and Firebase Admin SDK are active.'
        );
        return;
      }

      if (res.ok) {
        const data = await res.json();
        const userRecordMap: Record<string, SpaceXUser> = {};
        for (const u of data.users || []) {
          const key = (u.email || u.uid).toLowerCase();
          userRecordMap[key] = u;
        }
        setDbUsers(userRecordMap);
        setWithdrawals(Array.isArray(data.withdrawals) ? data.withdrawals : []);
        setFundingRecords(Array.isArray(data.fundingRecords) ? data.fundingRecords : []);
        setFundingRequests(Array.isArray(data.fundingRequests) ? data.fundingRequests : []);
        setPortfolioOversight(Array.isArray(data.portfolioOversight) ? data.portfolioOversight : []);
        setLogs(Array.isArray(data.activityLogs) ? data.activityLogs : []);
        setAuditLogs(Array.isArray(data.auditLogs) ? data.auditLogs : []);
        setBackendSynced(true);
        setBackendNotice(null);
      } else {
        const errData = await res.json().catch(() => ({}));
        setBackendSynced(false);
        if (res.status === 503) {
          setBackendNotice(
            'Server Firebase Admin SDK credentials are not configured (FIREBASE_SERVICE_ACCOUNT_KEY). Configure server credentials to view centralized Firestore user records.'
          );
        } else {
          setBackendNotice(errData.error || `Backend rejected administrator request (${res.status}).`);
        }
      }
    } catch {
      setBackendSynced(false);
      setBackendNotice('Centralized backend API is unreachable. No local fallback user records will be fabricated.');
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    fetchBackendOverview();
  }, [currentUser.uid]);

  // Analytics computed metrics (strictly from real Firebase backend records)
  const userList = useMemo(() => Object.values(dbUsers) as SpaceXUser[], [dbUsers]);
  const totalUsers = userList.length;
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const newRegistrations = useMemo(
    () => userList.filter((u) => {
      const t = Date.parse(u.createdAt || '');
      return !Number.isNaN(t) && t >= sevenDaysAgo;
    }),
    [userList]
  );
  const filteredUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase();
    if (!q) return userList;
    return userList.filter((u) =>
      (u.email || '').toLowerCase().includes(q) ||
      (u.displayName || '').toLowerCase().includes(q) ||
      (u.legalName || '').toLowerCase().includes(q) ||
      (u.country || '').toLowerCase().includes(q) ||
      (u.uid || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q) ||
      (u.status || '').toLowerCase().includes(q)
    );
  }, [userList, userSearchQuery]);

  const portfolioOversightByUser = useMemo(() => {
    const map: Record<string, Array<{ symbol: string; amount: number }>> = {};
    for (const row of portfolioOversight) {
      const uid = String(row.userId || '');
      if (!uid) continue;
      const symbol = String(row.symbol || row.asset || row.id || 'SIM').toUpperCase();
      const amount = Number(row.amount ?? row.quantity ?? row.balance ?? 0);
      if (!map[uid]) map[uid] = [];
      map[uid].push({ symbol, amount });
    }
    return map;
  }, [portfolioOversight]);

  const verificationQueueUsers = useMemo(
    () => userList.filter((u) => Boolean(u.isInvestorRegistered || u.onboardingCompleted)),
    [userList]
  );

  const suspendedUsers = userList.filter(u => u.status === 'suspended').length;
  const onboardedUsers = userList.filter(u => Boolean(u.onboardingCompleted)).length;
  const pendingFundingRequests = fundingRequests.filter(r => r.status === 'pending').length;
  const completedMissions = missions.filter(m => m.status === 'completed').length;
  const upcomingMissions = missions.filter(m => m.status === 'upcoming').length;

  const combinedFundingRecords: FundingRecord[] = useMemo(
    () => [...fundingRecords].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    [fundingRecords]
  );

  const initProfileEditorState = (u: SpaceXUser) => ({
    displayName: u.displayName || '',
    country: u.country || '',
    investorStatus: (u.investorStatus || '') as 'pending' | 'approved' | 'rejected' | '',
    upgradeStatus: (u.upgradeStatus || 'none') as 'none' | 'pending' | 'upgraded',
    focusArea: (u.accountPreferences?.focusArea || 'missions') as AccountPreferences['focusArea'],
    experienceLevel: (u.accountPreferences?.experienceLevel || 'beginner') as AccountPreferences['experienceLevel'],
    onboardingCompleted: Boolean(u.onboardingCompleted),
  });

  // --- INSPECT USER & ADMIN ROLE MANAGEMENT (STRICTLY CENTRALIZED) ---
  const handleInspectUser = async (target: SpaceXUser) => {
    if (!backendSynced) {
      onShowToast('Inspecting full encrypted user profiles requires a verified backend connection.', 'error');
      return;
    }

    try {
      const token = await getCurrentFirebaseToken(false);
      const res = await fetch(`/api/admin/users/${encodeURIComponent(target.uid)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onShowToast(data.error || 'Failed to inspect user profile.', 'error');
        return;
      }

      setInspectedUser({
        user: data.user,
        fundingRecords: data.fundingRecords || [],
        fundingRequests: data.fundingRequests || [],
        withdrawals: data.withdrawals || [],
        portfolio: data.portfolio || [],
        activityLogs: data.activityLogs || [],
      });
      setEditingProfile(initProfileEditorState(data.user));
    } catch (err: any) {
      onShowToast(err?.message || 'Unable to inspect user profile from backend.', 'error');
    }
  };

  const handleSavePermittedProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedUser || !editingProfile) return;
    if (!backendSynced) {
      onShowToast('Profile updates require a verified backend connection.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const updatedUser = await updatePermittedUserProfileDb(
        inspectedUser.user.uid,
        {
          displayName: editingProfile.displayName,
          country: editingProfile.country,
          onboardingCompleted: editingProfile.onboardingCompleted,
          investorStatus: editingProfile.investorStatus || undefined,
          upgradeStatus: editingProfile.upgradeStatus,
          accountPreferences: {
            focusArea: editingProfile.focusArea,
            experienceLevel: editingProfile.experienceLevel,
            emailAlerts: Boolean(inspectedUser.user.accountPreferences?.emailAlerts),
          },
        },
        currentUser
      );
      setInspectedUser({
        ...inspectedUser,
        user: updatedUser,
      });
      await fetchBackendOverview();
      onShowToast(`Permitted profile fields updated centrally for ${updatedUser.email}.`, 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleProcessFundingRequest = async (id: string, decision: 'approved' | 'rejected') => {
    if (!backendSynced) {
      onShowToast('Processing funding requests requires a verified backend connection.', 'error');
      return;
    }
    setProcessingFundingId(id);
    try {
      const note = (fundingDecisionNotes[id] || '').trim();
      await processSimulatedFundingRequestDb(id, decision, note, currentUser);
      setFundingDecisionNotes((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await fetchBackendOverview();
      onShowToast(
        decision === 'approved'
          ? 'Simulated funding request approved and credited centrally.'
          : 'Simulated funding request declined with note.',
        'success'
      );
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to review funding request.', 'error');
    } finally {
      setProcessingFundingId(null);
    }
  };

  const handleGrantSuperAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = grantAdminEmail.trim().toLowerCase();
    if (!email) return;

    if (!backendSynced) {
      onShowToast('Granting super_admin claims requires live Firebase Admin SDK server configuration.', 'error');
      return;
    }

    try {
      const token = await getCurrentFirebaseToken(false);
      const res = await fetch('/api/admin/admins/grant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowToast(data.error || 'Failed to grant Super Admin role.', 'error');
        return;
      }
      setGrantAdminEmail('');
      onShowToast(data.message || `Granted super_admin to ${email}.`, 'success');
      fetchBackendOverview();
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to grant admin privileges.', 'error');
    }
  };

  const handleRevokeSuperAdmin = async (target: SpaceXUser) => {
    if (target.uid === currentUser.uid) {
      onShowToast('You cannot revoke your own Super Admin role.', 'error');
      return;
    }
    if (!backendSynced) {
      onShowToast('Revoking super_admin claims requires live Firebase Admin SDK server configuration.', 'error');
      return;
    }
    try {
      const token = await getCurrentFirebaseToken(false);
      const res = await fetch('/api/admin/admins/revoke', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ uid: target.uid }),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowToast(data.error || 'Failed to revoke Super Admin role.', 'error');
        return;
      }
      onShowToast(`Revoked super_admin claim from ${target.email}.`, 'success');
      fetchBackendOverview();
    } catch (err: any) {
      onShowToast(err?.message || 'Revoke request failed.', 'error');
    }
  };

  // --- FINANCIAL & SOCIAL HANDLERS (STRICTLY BACKEND, NO ARBITRARY BALANCE EDITING) ---
  const handleUpdateUpgradeStatus = async (email: string, status: 'none' | 'pending' | 'upgraded') => {
    const target = dbUsers[email.toLowerCase()];
    if (!backendSynced || !target) {
      onShowToast('Updating account tier requires a verified backend connection.', 'error');
      return;
    }
    try {
      const token = await getCurrentFirebaseToken(false);
      const res = await fetch(`/api/admin/users/${encodeURIComponent(target.uid)}/upgrade-status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ upgradeStatus: status }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        onShowToast(err.error || 'Failed to update upgrade status.', 'error');
        return;
      }
      await fetchBackendOverview();
      onShowToast(`Upgrade status for ${email} updated centrally to ${status.toUpperCase()}`, 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'Update failed.', 'error');
    }
  };

  const handleProcessWithdrawal = async (id: string, status: 'approved' | 'rejected') => {
    if (!backendSynced) {
      onShowToast('Processing withdrawal decisions requires a verified backend connection.', 'error');
      return;
    }
    try {
      const token = await getCurrentFirebaseToken(false);
      const res = await fetch(`/api/admin/withdrawals/${encodeURIComponent(id)}/decision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ decision: status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onShowToast(data.error || 'Failed to process withdrawal.', 'error');
        return;
      }
      await fetchBackendOverview();
      onShowToast(`Withdrawal request ${status === 'approved' ? 'approved and settled!' : 'rejected.'}`, 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to process withdrawal.', 'error');
    }
  };

  const handleSaveSocials = (e: React.FormEvent) => {
    e.preventDefault();
    saveSocialSettingsDb({ telegram: socialTelegram, whatsapp: socialWhatsapp });
    onShowToast('Social media links and support coordinates successfully updated!', 'success');
  };

  // --- CRYPTO ADMINISTRATION OPERATIONS ---
  const handleSaveCryptoFees = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: CryptoSystemSettings = {
      ...cryptoSettings,
      fees: {
        buyFeePct: parseFloat(cryptoBuyFee) || 0,
        sellFeePct: parseFloat(cryptoSellFee) || 0,
        transferFeePct: parseFloat(cryptoTransferFee) || 0,
        withdrawalFeePct: parseFloat(cryptoWithdrawalFee) || 0,
      }
    };
    setCryptoSettings(updated);
    saveCryptoSettings(updated);
    onShowToast('Cryptocurrency brokerage reference fees updated.', 'success');
  };

  const handleToggleCoinSupport = (coinId: string) => {
    let list = [...cryptoSettings.supportedCoins];
    if (list.includes(coinId)) {
      if (list.length <= 1) {
        onShowToast('At least one cryptocurrency asset node must remain active.', 'error');
        return;
      }
      list = list.filter(id => id !== coinId);
    } else {
      list.push(coinId);
    }
    const updated = { ...cryptoSettings, supportedCoins: list };
    setCryptoSettings(updated);
    saveCryptoSettings(updated);
    onShowToast(`Supported asset registry modified for token node ID: ${coinId}`, 'success');
  };

  const handleToggleFreezeUserCrypto = async (userId: string) => {
    let list = [...cryptoSettings.frozenAccounts];
    const isFrozen = list.includes(userId);
    if (isFrozen) {
      list = list.filter(id => id !== userId);
    } else {
      list.push(userId);
    }
    const updated = { ...cryptoSettings, frozenAccounts: list };
    setCryptoSettings(updated);
    saveCryptoSettings(updated);

    const targetUser = (Object.values(dbUsers) as SpaceXUser[]).find(u => u.uid === userId);
    await recordActivityDb(
      isFrozen ? 'Crypto Access Unfrozen' : 'Crypto Access Frozen',
      `Modified terminal status for user: ${targetUser?.email || userId}`
    );
    if (backendSynced) {
      await fetchBackendOverview();
    }
    onShowToast(isFrozen ? 'User terminal access unlocked.' : 'User terminal access frozen.', 'success');
  };

  const handleSendCryptoAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnouncementText.trim()) return;
    const item = {
      id: 'ann-' + Math.random().toString(36).substring(2, 9),
      text: newAnnouncementText.trim(),
      timestamp: new Date().toISOString()
    };
    const updated = {
      ...cryptoSettings,
      announcements: [item, ...cryptoSettings.announcements].slice(0, 10)
    };
    setCryptoSettings(updated);
    saveCryptoSettings(updated);
    setNewAnnouncementText('');

    await recordActivityDb('Crypto Announcement', `Broadcasted: "${item.text}"`);
    if (backendSynced) {
      await fetchBackendOverview();
    }
    onShowToast('Global cryptocurrency channel announcement dispatched.', 'success');
  };

  // --- USER OPERATIONS (STRICTLY CENTRALIZED) ---
  const handleToggleUserStatus = async (email: string) => {
    const target = dbUsers[email.toLowerCase()] || dbUsers[email];
    if (!target) return;

    if (target.uid === currentUser.uid) {
      onShowToast('You cannot suspend your own Super Admin account.', 'error');
      return;
    }

    if (!backendSynced) {
      onShowToast('Modifying user account status requires a verified backend connection.', 'error');
      return;
    }

    const nextStatus = target.status === 'active' ? 'suspended' : 'active';
    try {
      const token = await getCurrentFirebaseToken(false);
      const res = await fetch(`/api/admin/users/${encodeURIComponent(target.uid)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onShowToast(data.error || 'Failed to update account status.', 'error');
        return;
      }
      await fetchBackendOverview();
      onShowToast(`User account status modified centrally to ${nextStatus}.`, 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'Status update failed.', 'error');
    }
  };

  const handleUpdateInvestorStatus = async (uid: string, email: string, status: 'approved' | 'rejected') => {
    if (!backendSynced) {
      onShowToast('Updating verification status requires a verified backend connection.', 'error');
      return;
    }
    try {
      const token = await getCurrentFirebaseToken(false);
      const res = await fetch(`/api/admin/users/${encodeURIComponent(uid)}/verification`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ investorStatus: status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onShowToast(data.error || 'Failed to update verification status.', 'error');
        return;
      }
      await fetchBackendOverview();
      onShowToast(`Verification status for ${email} updated centrally to: ${status.toUpperCase()}`, 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'Verification update failed.', 'error');
    }
  };

  // --- MISSION OPERATIONS ---
  const handleAddMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMission.name || !newMission.launchSite) {
      onShowToast('Please specify name and launching pad location.', 'error');
      return;
    }

    const missionItem: Mission = {
      id: 'ms-' + Math.random().toString(36).substr(2, 5),
      name: newMission.name,
      date: newMission.date || new Date().toISOString(),
      rocket: newMission.rocket || 'Starship',
      payload: newMission.payload || 'Internal Space Experiment',
      orbit: newMission.orbit || 'LEO',
      customer: newMission.customer || 'Commercial Space',
      status: newMission.status as 'upcoming' | 'completed' || 'upcoming',
      launchSite: newMission.launchSite,
      details: newMission.details || 'No telemetry specifications registered.',
      image: newMission.image || 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80',
      latitude: Number(newMission.latitude) || 25.9912,
      longitude: Number(newMission.longitude) || -97.1555
    };

    const updated = [...missions, missionItem];
    setMissions(updated);
    saveMissions(updated);

    await recordActivityDb('Mission Added', `Created custom flight coordinate: ${missionItem.name}`);
    if (backendSynced) await fetchBackendOverview();

    setShowMissionModal(false);
    onShowToast(`Mission "${missionItem.name}" compiled and activated successfully!`, 'success');
  };

  const handleDeleteMission = async (id: string) => {
    const updated = missions.filter(m => m.id !== id);
    setMissions(updated);
    saveMissions(updated);

    await recordActivityDb('Mission Deleted', `Deleted orbital mission ID: ${id}`);
    if (backendSynced) await fetchBackendOverview();
    onShowToast('Mission removed from active registries.', 'success');
  };

  // --- NEWS OPERATIONS ---
  const handleDeleteNews = (id: string) => {
    const updated = news.filter(n => n.id !== id);
    setNews(updated);
    saveNews(updated);
    onShowToast('News story purged from feeds.', 'success');
  };

  // --- NEWSLETTER BROADCAST ---
  const handleSendNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterSubject || !newsletterBody) {
      onShowToast('Subject and body coordinates must be filled.', 'error');
      return;
    }

    setSendingNewsletter(true);

    setTimeout(async () => {
      setSendingNewsletter(false);
      await recordActivityDb(
        'Newsletter Dispatched',
        `Subject: "${newsletterSubject}" broadcasted to ${subscribers.length} launch subscribers.`
      );
      if (backendSynced) await fetchBackendOverview();
      setNewsletterSubject('');
      setNewsletterBody('');
      onShowToast(`Broadcasting completed successfully to ${subscribers.length} subscribers!`, 'success');
    }, 1000);
  };

  return (
    <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-md w-full relative" id="flight-director-admin-panel">
      
      {/* Title */}
      <div className="border-b border-slate-800/80 pb-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-red-500/15 text-red-400 px-2 py-0.5 rounded font-mono border border-red-500/10 uppercase tracking-wider font-bold">
              Super Admin Authority
            </span>
            <span className={`text-[10px] px-2 py-0.5 rounded font-mono border uppercase font-bold ${
              backendSynced
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
            }`}>
              {backendSynced ? 'Firestore Centralized' : 'Backend Unavailable'}
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white mt-1.5 flex items-center gap-2">
            <Terminal className="w-5 h-5 text-red-400" />
            Mission Operations & Super Admin Console
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Inspect crew accounts, review verification status, audit funding & withdrawals, oversee portfolios, and manage orbital telemetry.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchBackendOverview}
          disabled={loadingOverview}
          className="px-3 py-2 bg-slate-950 border border-slate-800 hover:border-red-500/40 text-slate-200 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 self-start md:self-center transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
          Sync Admin API
        </button>
      </div>

      {backendNotice && (
        <div className="mb-6 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{backendNotice}</span>
        </div>
      )}

      {/* Analytics Counter Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
          <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">TOTAL REGISTERED USERS</p>
          <p className="text-xl font-extrabold text-white font-mono mt-1">{totalUsers}</p>
          <span className="text-[9px] text-slate-400 font-medium">Active: {totalUsers - suspendedUsers} • Suspended: {suspendedUsers}</span>
        </div>
        <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
          <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">NEW REGISTRATIONS (7D)</p>
          <p className="text-xl font-extrabold text-orange-400 font-mono mt-1">{newRegistrations.length}</p>
          <span className="text-[9px] text-slate-400 font-medium">Recent 7-day signups</span>
        </div>
        <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
          <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">PENDING FUNDING REQUESTS</p>
          <p className="text-xl font-extrabold text-amber-400 font-mono mt-1">{pendingFundingRequests}</p>
          <span className="text-[9px] text-slate-400 font-medium">Simulated demo credits</span>
        </div>
        <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
          <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">ONBOARDED PROFILES</p>
          <p className="text-xl font-extrabold text-emerald-400 font-mono mt-1">{onboardedUsers}</p>
          <span className="text-[9px] text-slate-400 font-medium">Pending: {Math.max(0, totalUsers - onboardedUsers)}</span>
        </div>
        <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl col-span-2 md:col-span-1">
          <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">MISSIONS & SUBSCRIBERS</p>
          <p className="text-xl font-extrabold text-sky-400 font-mono mt-1">{completedMissions + upcomingMissions}</p>
          <span className="text-[9px] text-slate-400 font-medium">{subscribers.length} subscribers</span>
        </div>
      </div>

      {/* Navigation tabs row */}
      <div className="flex gap-1 bg-slate-950 p-1 rounded-xl border border-slate-850 mb-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'users' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Crew Profiles ({totalUsers})
        </button>
        <button
          onClick={() => setActiveTab('investors')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'investors' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 'text-slate-400 hover:text-white'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          Eligibility Verification ({verificationQueueUsers.length})
        </button>
        <button
          onClick={() => setActiveTab('missions')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'missions' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 'text-slate-400 hover:text-white'
          }`}
        >
          <FolderGit className="w-3.5 h-3.5" />
          Missions Base ({missions.length})
        </button>
        <button
          onClick={() => setActiveTab('news')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'news' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 'text-slate-400 hover:text-white'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          News Wire ({news.length})
        </button>
        <button
          onClick={() => setActiveTab('newsletter')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'newsletter' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          SMTP Newsletter ({subscribers.length})
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'logs' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Security Logs ({logs.length})
        </button>
        <button
          onClick={() => setActiveTab('financials')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'financials' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Coins className="w-3.5 h-3.5" />
          Accounts & Funding{pendingFundingRequests > 0 ? ` (${pendingFundingRequests})` : ''}
        </button>
        <button
          onClick={() => setActiveTab('socials')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'socials' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Share2 className="w-3.5 h-3.5" />
          Social Channels
        </button>
        <button
          onClick={() => setActiveTab('crypto')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'crypto' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Coins className="w-3.5 h-3.5" />
          Crypto Control
        </button>
      </div>

      {/* Tabs Content */}
      <div className="min-h-[280px]">
        
        {/* Tab: Onboarding & Eligibility Verification */}
        {activeTab === 'investors' && (
          <div className="flex flex-col gap-4">
            <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-850">
              <h3 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider">
                Account Verification &amp; Eligibility Queue
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 font-mono">
                Review centralized onboarding completion and eligibility records. Sensitive PII remains encrypted at rest and is only unmasked during audited profile inspection.
              </p>
            </div>

            {verificationQueueUsers.length === 0 ? (
              <div className="text-center py-10 bg-slate-950/20 border border-slate-900 rounded-xl">
                <p className="text-xs text-slate-500 font-mono">No onboarded or verification-queued accounts found in Firestore.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {verificationQueueUsers.map((u) => (
                  <VerificationRow
                    key={u.uid}
                    user={u}
                    onInspect={handleInspectUser}
                    onUpdateStatus={handleUpdateInvestorStatus}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 1: Crew Profiles list + User Search + Inspection + Admin Role Management */}
        {activeTab === 'users' && (
          <div className="flex flex-col gap-6">
            {/* Search & Add Additional Super Admin bar */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search users by email, name, UID, role, or status..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-2.5 pl-9 pr-4 text-xs text-slate-200 focus:outline-none focus:border-red-500/40"
                />
              </div>

              <form onSubmit={handleGrantSuperAdmin} className="lg:col-span-5 flex gap-2">
                <input
                  type="email"
                  placeholder="Grant Super Admin to existing user email..."
                  value={grantAdminEmail}
                  onChange={(e) => setGrantAdminEmail(e.target.value)}
                  className="flex-1 bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-red-500/40"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/25 rounded-xl text-[11px] font-mono font-bold flex items-center gap-1.5 shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Grant Admin
                </button>
              </form>
            </div>

            {/* New Registrations Strip */}
            {newRegistrations.length > 0 && (
              <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-4">
                <p className="text-[10px] font-mono font-bold uppercase text-orange-400 mb-2">
                  Recent Registrations (Last 7 Days: {newRegistrations.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {newRegistrations.slice(0, 8).map((u) => (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => handleInspectUser(u)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-orange-500/40 text-[10px] font-mono text-slate-300 flex items-center gap-1.5"
                    >
                      <span>{u.email}</span>
                      <span className="text-slate-500">({new Date(u.createdAt).toLocaleDateString()})</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-mono">
                    <th className="py-2.5 font-bold uppercase">CREW ACCOUNT</th>
                    <th className="py-2.5 font-bold uppercase">ROLE & REGION</th>
                    <th className="py-2.5 font-bold uppercase">ONBOARDING</th>
                    <th className="py-2.5 font-bold uppercase">SIM BALANCE</th>
                    <th className="py-2.5 font-bold uppercase">STATUS</th>
                    <th className="py-2.5 font-bold uppercase text-right">CONTROLS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500 font-mono text-xs">
                        No matching user accounts found.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.uid || u.email} className="hover:bg-slate-950/20">
                        <td className="py-3">
                          <div className="flex items-center gap-3">
                            <img src={u.photoURL} alt="" className="w-7 h-7 rounded-full bg-slate-950 border border-slate-800 shrink-0" referrerPolicy="no-referrer" />
                            <div>
                              <p className="font-bold text-slate-200">{u.displayName}</p>
                              <p className="text-[10px] text-slate-500 font-mono">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                            u.role === 'super_admin' ? 'bg-red-500/15 text-red-400 border border-red-500/20' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {u.role}
                          </span>
                          {u.country && (
                            <span className="block text-[10px] text-slate-500 font-mono mt-1">{u.country}</span>
                          )}
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                            u.onboardingCompleted
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          }`}>
                            {u.onboardingCompleted ? 'Onboarded' : 'Incomplete'}
                          </span>
                        </td>
                        <td className="py-3 font-mono text-slate-200 font-bold">
                          ${Number(u.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3">
                          <span className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase ${
                            u.status === 'active' ? 'text-emerald-400' : 'text-red-400'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'active' ? 'bg-emerald-400' : 'bg-red-400 animate-pulse'}`} />
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleInspectUser(u)}
                              className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono font-bold text-slate-300 hover:text-white hover:border-orange-500/40 transition-colors flex items-center gap-1"
                              title="Inspect Full Profile"
                            >
                              <Eye className="w-3 h-3" />
                              Inspect
                            </button>
                            {u.role === 'super_admin' && u.uid !== currentUser.uid && (
                              <button
                                type="button"
                                onClick={() => handleRevokeSuperAdmin(u)}
                                className="px-2 py-1 rounded bg-red-500/10 border border-red-500/20 text-[10px] font-mono font-bold text-red-400 hover:bg-red-500/20 transition-colors"
                              >
                                Revoke Admin
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u.email)}
                              className={`px-2 py-1 rounded text-[10px] font-mono font-bold border transition-colors ${
                                u.status === 'active' 
                                  ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20' 
                                  : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                              }`}
                            >
                              {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* User Profile Inspection Drawer/Panel */}
            {inspectedUser && (
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 flex flex-col gap-5">
                <div className="flex justify-between items-start border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <img src={inspectedUser.user.photoURL} alt="" className="w-10 h-10 rounded-full border border-slate-700" referrerPolicy="no-referrer" />
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center gap-2">
                        {inspectedUser.user.displayName}
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/20 uppercase">
                          {inspectedUser.user.role}
                        </span>
                      </h4>
                      <p className="text-xs font-mono text-slate-400">{inspectedUser.user.email} • UID: {inspectedUser.user.uid}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setInspectedUser(null); setEditingProfile(null); }}
                    className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
                  <div className="bg-slate-900/50 border border-slate-850 rounded-xl p-3.5 space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Onboarding & Identity Verification</p>
                    <p className="text-slate-200">Status: <span className="text-emerald-400 uppercase">{inspectedUser.user.status}</span></p>
                    <p className="text-slate-300">Legal Name: <span className="text-white">{inspectedUser.user.legalName || 'Not provided'}</span></p>
                    <p className="text-slate-300">Country: <span className="text-white">{inspectedUser.user.country || 'Not provided'}</span></p>
                    <p className="text-slate-300">DOB: <span className="text-white">{inspectedUser.user.dob || 'Not provided'}</span></p>
                    {inspectedUser.user.requiresComplianceVerification && (
                      <p className="text-slate-300">Address: <span className="text-white font-sans">{inspectedUser.user.residentialAddress || 'Not provided'}</span></p>
                    )}
                    {inspectedUser.user.requiresFinancialEligibility && (
                      <p className="text-slate-300">Income Tier: <span className="text-emerald-400">{inspectedUser.user.annualIncome || 'Not provided'}</span></p>
                    )}
                    <p className="text-slate-400">Privacy Consent: {inspectedUser.user.privacyAcceptedAt ? new Date(inspectedUser.user.privacyAcceptedAt).toLocaleDateString() : 'Pending'}</p>
                  </div>

                  <div className="bg-slate-900/50 border border-slate-850 rounded-xl p-3.5 space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Simulated Balance & Preferences</p>
                    <p className="text-emerald-400 font-bold">
                      Simulated Balance: ${Number(inspectedUser.user.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[10px] text-amber-400">DEMO DATA — Read-only (no direct balance edits)</p>
                    <p className="text-slate-300">Focus: {inspectedUser.user.accountPreferences?.focusArea || 'missions'}</p>
                    <p className="text-slate-300">Level: {inspectedUser.user.accountPreferences?.experienceLevel || 'beginner'}</p>
                    <p className="text-slate-400">Saved Missions: {inspectedUser.user.savedMissions?.length || 0}</p>
                  </div>

                  <div className="bg-slate-900/50 border border-slate-850 rounded-xl p-3.5 space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Funding & Activity Oversight</p>
                    <p className="text-slate-200">Funding Requests: {inspectedUser.fundingRequests.length}</p>
                    <p className="text-slate-200">Funding Records: {inspectedUser.fundingRecords.length}</p>
                    <p className="text-slate-200">Activity Events: {inspectedUser.activityLogs.length}</p>
                    <p className="text-slate-400">Registered: {new Date(inspectedUser.user.createdAt).toLocaleString()}</p>
                  </div>
                </div>

                {/* Permitted Profile Editor (does NOT permit balance or role tampering) */}
                {editingProfile && (
                  <form onSubmit={handleSavePermittedProfile} className="bg-slate-900/40 border border-slate-850 rounded-xl p-4 flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <p className="text-xs font-mono font-bold uppercase text-orange-400 flex items-center gap-1.5">
                        <Edit className="w-3.5 h-3.5" />
                        Edit Permitted Profile Attributes
                      </p>
                      <span className="text-[10px] font-mono text-slate-500">
                        Balance &amp; role cannot be modified directly here
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-mono text-slate-400 uppercase">Display Name</label>
                        <input
                          type="text"
                          value={editingProfile.displayName}
                          onChange={(e) => setEditingProfile({ ...editingProfile, displayName: e.target.value })}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-mono text-slate-400 uppercase">Country</label>
                        <input
                          type="text"
                          value={editingProfile.country}
                          onChange={(e) => setEditingProfile({ ...editingProfile, country: e.target.value })}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-mono text-slate-400 uppercase">Verification Status</label>
                        <select
                          value={editingProfile.investorStatus}
                          onChange={(e) => setEditingProfile({ ...editingProfile, investorStatus: e.target.value as any })}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200"
                        >
                          <option value="">Not submitted</option>
                          <option value="pending">Pending</option>
                          <option value="approved">Approved</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-mono text-slate-400 uppercase">Account Tier</label>
                        <select
                          value={editingProfile.upgradeStatus}
                          onChange={(e) => setEditingProfile({ ...editingProfile, upgradeStatus: e.target.value as any })}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200"
                        >
                          <option value="none">Normal</option>
                          <option value="pending">Upgrade Pending</option>
                          <option value="upgraded">Upgraded Pro</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-mono text-slate-400 uppercase">Primary Focus</label>
                        <select
                          value={editingProfile.focusArea}
                          onChange={(e) => setEditingProfile({ ...editingProfile, focusArea: e.target.value as any })}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200"
                        >
                          <option value="missions">Space Missions & Launches</option>
                          <option value="research">Crypto & Market Research</option>
                          <option value="portfolio">Simulated Portfolio Lab</option>
                          <option value="telemetry">Telemetry & Fleet Analytics</option>
                        </select>
                      </div>
                      <div className="flex items-end">
                        <label className="flex items-center gap-2 text-xs text-slate-300 font-mono cursor-pointer py-1.5">
                          <input
                            type="checkbox"
                            checked={editingProfile.onboardingCompleted}
                            onChange={(e) => setEditingProfile({ ...editingProfile, onboardingCompleted: e.target.checked })}
                            className="rounded border-slate-700 bg-slate-950 text-orange-500"
                          />
                          Onboarding Completed
                        </label>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="px-4 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
                      >
                        {savingProfile ? 'Saving...' : 'Save Permitted Updates'}
                      </button>
                    </div>
                  </form>
                )}

                {inspectedUser.fundingRequests.length > 0 && (
                  <div className="bg-slate-900/30 border border-slate-850 rounded-xl p-4">
                    <p className="text-[10px] font-mono uppercase font-bold text-slate-400 mb-2">
                      User Simulated Funding Requests
                    </p>
                    <div className="space-y-2">
                      {inspectedUser.fundingRequests.map((req) => (
                        <div key={req.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono bg-slate-950/60 border border-slate-850 rounded-lg p-2.5">
                          <div>
                            <span className="text-white font-bold">${req.amountUsd.toLocaleString()} SIM</span>
                            <span className="text-slate-400 ml-2">— {req.reason}</span>
                            {req.adminMessage && (
                              <p className="text-[10px] text-orange-300 mt-0.5">Admin note: {req.adminMessage}</p>
                            )}
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase self-start sm:self-center ${
                            req.status === 'approved'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : req.status === 'rejected'
                              ? 'bg-red-500/10 text-red-400'
                              : 'bg-amber-500/10 text-amber-400'
                          }`}>
                            {req.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Missions lists / additions */}
        {activeTab === 'missions' && (
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center bg-slate-950/40 p-4 rounded-xl border border-slate-850">
              <span className="text-xs text-slate-400 font-medium font-mono">
                Compiles additional spacecraft parameters and orbital coordinates directly into telemetry mesh networks.
              </span>
              <button
                onClick={() => setShowMissionModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-red-500/20 hover:bg-red-600 transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add Flight Coordinates
              </button>
            </div>

            {/* Custom Mission Form (renders inline if modal toggled) */}
            {showMissionModal && (
              <form onSubmit={handleAddMission} className="bg-slate-950 border border-slate-850 p-5 rounded-xl flex flex-col gap-4">
                <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                  <h3 className="text-xs font-bold text-red-400 font-mono uppercase tracking-wider">Compile New Flight Target</h3>
                  <button type="button" onClick={() => setShowMissionModal(false)} className="text-slate-500 hover:text-slate-200">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="flex flex-col gap-1">
                    <label className="font-semibold text-slate-400">Mission Coordinate Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Polaris Apex I"
                      value={newMission.name}
                      onChange={(e) => setNewMission({...newMission, name: e.target.value})}
                      className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-semibold text-slate-400">Scheduled Date Coordinate</label>
                    <input
                      type="datetime-local"
                      required
                      value={newMission.date}
                      onChange={(e) => setNewMission({...newMission, date: e.target.value})}
                      className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-semibold text-slate-400">Propulsion Vehicle</label>
                    <select
                      value={newMission.rocket}
                      onChange={(e) => setNewMission({...newMission, rocket: e.target.value})}
                      className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
                    >
                      <option value="Starship">Starship v3</option>
                      <option value="Falcon 9 Block 5">Falcon 9 Block 5</option>
                      <option value="Falcon Heavy">Falcon Heavy Spacecraft</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-semibold text-slate-400">Launch site Pad</label>
                    <input
                      type="text"
                      required
                      placeholder="LC-39A Kennedy Space Center, FL"
                      value={newMission.launchSite}
                      onChange={(e) => setNewMission({...newMission, launchSite: e.target.value})}
                      className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-semibold text-slate-400">Orbit Target Altitude</label>
                    <input
                      type="text"
                      placeholder="Low Earth Orbit (LEO)"
                      value={newMission.orbit}
                      onChange={(e) => setNewMission({...newMission, orbit: e.target.value})}
                      className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-semibold text-slate-400">Launch Client</label>
                    <input
                      type="text"
                      placeholder="NASA Ames / Commercial"
                      value={newMission.customer}
                      onChange={(e) => setNewMission({...newMission, customer: e.target.value})}
                      className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1 text-xs">
                  <label className="font-semibold text-slate-400">Technical Mission Description Summary</label>
                  <textarea
                    rows={2}
                    placeholder="Provide aerospace launch parameters..."
                    value={newMission.details}
                    onChange={(e) => setNewMission({...newMission, details: e.target.value})}
                    className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
                  />
                </div>

                <div className="flex justify-end gap-2 text-xs pt-2">
                  <button type="button" onClick={() => setShowMissionModal(false)} className="px-3 py-1.5 bg-slate-900 rounded text-slate-400">Cancel</button>
                  <button type="submit" className="px-4 py-1.5 bg-red-500 text-white rounded font-bold hover:bg-red-600 transition-colors">Compile Launch</button>
                </div>
              </form>
            )}

            {/* List existing missions */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-mono">
                    <th className="py-2.5 font-bold uppercase">MISSION & VEHICLE</th>
                    <th className="py-2.5 font-bold uppercase">DATE COORDINATE</th>
                    <th className="py-2.5 font-bold uppercase">TARGET ORBIT</th>
                    <th className="py-2.5 font-bold uppercase">STATUS</th>
                    <th className="py-2.5 font-bold uppercase text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {missions.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-950/10">
                      <td className="py-3 font-semibold text-slate-200">
                        {m.name} <span className="text-[10px] font-mono font-medium text-slate-500">({m.rocket})</span>
                      </td>
                      <td className="py-3 font-mono text-slate-400">
                        {new Date(m.date).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-slate-400">{m.orbit}</td>
                      <td className="py-3">
                        <span className={`text-[10px] font-mono uppercase font-bold ${
                          m.status === 'upcoming' ? 'text-amber-400' : 'text-emerald-400'
                        }`}>
                          {m.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => handleDeleteMission(m.id)}
                          className="p-1 rounded bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
                          title="Purge Mission"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: News Feed Purge manager */}
        {activeTab === 'news' && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {news.map((n) => (
                <div key={n.id} className="bg-slate-950/40 p-4 border border-slate-850 rounded-xl flex gap-4 items-start justify-between">
                  <div className="flex gap-3">
                    <div className="w-10 h-10 rounded bg-slate-900 shrink-0 overflow-hidden border border-slate-800">
                      <img src={n.imageUrl} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <span className="text-[9px] font-mono text-orange-400 capitalize">{n.category}</span>
                      <h4 className="text-xs font-bold text-slate-200 mt-0.5 leading-snug line-clamp-1">{n.title}</h4>
                      <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">{n.summary}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteNews(n.id)}
                    className="p-1 text-slate-500 hover:text-red-400 rounded hover:bg-red-500/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: SMTP Newsletter Broadcaster */}
        {activeTab === 'newsletter' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left side: Subscribers registry list */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800/80 pb-1.5">
                Subscribed Coordinate Channels
              </h3>
              <div className="bg-slate-950/60 rounded-xl border border-slate-850 p-4 max-h-[220px] overflow-y-auto">
                {subscribers.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">No newsletter subscribers logged.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {subscribers.map((s, i) => (
                      <div key={i} className="flex justify-between items-center text-xs py-1 border-b border-slate-900 last:border-0">
                        <span className="text-slate-300 font-mono">{s.email}</span>
                        <span className="text-[9px] text-slate-500">{new Date(s.subscribedAt).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right side: Drafting broadcast newsletter */}
            <form onSubmit={handleSendNewsletter} className="lg:col-span-7 flex flex-col gap-3.5 bg-slate-950/30 border border-slate-850 p-4 rounded-xl">
              <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                <Send className="w-4 h-4 text-red-400 animate-pulse" />
                SMTP Transmission Relay
              </h3>

              <div className="flex flex-col gap-1 text-xs">
                <label className="font-semibold text-slate-400">Broadcasting Subject Header</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Starship HLS Flight Path Update"
                  value={newsletterSubject}
                  onChange={(e) => setNewsletterSubject(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-red-500/40"
                />
              </div>

              <div className="flex flex-col gap-1 text-xs">
                <label className="font-semibold text-slate-400">Newsletter HTML Content Body</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Insert transmission bulletin context here..."
                  value={newsletterBody}
                  onChange={(e) => setNewsletterBody(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-red-500/40"
                />
              </div>

              <button
                type="submit"
                disabled={sendingNewsletter}
                className="w-full py-2 bg-red-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-red-500/20 hover:bg-red-600 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {sendingNewsletter ? 'Transmitting SMTP relays...' : 'Dispatch Announcement Broadcast'}
              </button>
            </form>
          </div>
        )}

        {/* Tab 5: Security Audit Logs & User Activity History */}
        {activeTab === 'logs' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap justify-between items-center gap-3 text-xs text-slate-400 border-b border-slate-800 pb-2.5 font-mono">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-red-400" />
                <span>ADMINISTRATIVE AUDIT LOGS & USER ACTIVITY HISTORY</span>
              </div>
              <div className="flex gap-1.5">
                {(['all', 'audit', 'activity'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setLogsFilter(mode)}
                    className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase ${
                      logsFilter === mode
                        ? 'bg-red-500/20 text-red-400 border border-red-500/20'
                        : 'bg-slate-950 text-slate-400 border border-slate-800'
                    }`}
                  >
                    {mode === 'all' ? 'All Logs' : mode === 'audit' ? `Admin Audit (${auditLogs.length})` : `Activity (${logs.length})`}
                  </button>
                ))}
              </div>
            </div>

            {logsFilter !== 'activity' && (
              <div className="bg-slate-950 p-4 rounded-xl border border-red-500/20 font-mono text-[10px] text-slate-400 max-h-[260px] overflow-y-auto flex flex-col gap-2">
                <p className="text-[9px] uppercase text-red-400 font-bold tracking-wider mb-1">
                  Immutable Administrative Audit Trail
                </p>
                {auditLogs.length === 0 ? (
                  <p className="text-slate-500 py-3">No backend administrative audit events recorded yet.</p>
                ) : (
                  auditLogs.map((al) => (
                    <div key={al.id} className="flex flex-col md:flex-row md:items-start justify-between py-1.5 border-b border-slate-900 last:border-0">
                      <div className="flex gap-2 flex-wrap">
                        <span className="text-slate-500">[{new Date(al.timestamp).toLocaleString()}]</span>
                        <span className={`font-bold ${al.outcome === 'denied' ? 'text-amber-400' : 'text-red-400'}`}>{al.action}:</span>
                        <span className="text-slate-300">{al.details}</span>
                      </div>
                      <span className="text-slate-500 shrink-0 text-[9px] mt-1 md:mt-0">actor: {al.actorEmail}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {logsFilter !== 'audit' && (
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 font-mono text-[10px] text-slate-400 max-h-[260px] overflow-y-auto flex flex-col gap-2">
                <p className="text-[9px] uppercase text-orange-400 font-bold tracking-wider mb-1">
                  Crew Telemetry Activity History
                </p>
                {logs.map((log) => (
                  <div key={log.id} className="flex flex-col md:flex-row md:items-start justify-between py-1.5 border-b border-slate-900 last:border-0 hover:bg-slate-900/10">
                    <div className="flex gap-2">
                      <span className="text-slate-500">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                      <span className="text-red-400 font-bold">{log.action}:</span>
                      <span className="text-slate-300">{log.details}</span>
                    </div>
                    <span className="text-slate-500 shrink-0 text-right text-[9px] mt-1 md:mt-0">{log.userEmail}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab: Accounts & Funding (Simulated Funding Requests + Auditable Records) */}
        {activeTab === 'financials' && (
          <div className="flex flex-col gap-8">
            {/* Simulated Funding Requests Review Queue */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-orange-400" />
                  Simulated Funding Requests Review Queue
                </h3>
                <span className="text-[10px] font-mono text-amber-400">
                  Educational/demo credits only — no real money is deposited or transferred
                </span>
              </div>

              <div className="bg-slate-950/40 border border-slate-850 rounded-2xl p-4">
                {fundingRequests.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8 font-mono">
                    No simulated funding requests submitted yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {fundingRequests.map((req) => (
                      <div
                        key={req.id}
                        className="bg-slate-950/80 border border-slate-850 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-white">{req.displayName}</span>
                            <span className="text-[11px] font-mono text-slate-400">{req.userEmail}</span>
                            <span className="px-2 py-0.5 rounded bg-orange-500/15 text-orange-400 border border-orange-500/20 text-[9px] font-mono font-bold uppercase">
                              SIMULATED / DEMO
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                                req.status === 'approved'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  : req.status === 'rejected'
                                  ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              }`}
                            >
                              {req.status}
                            </span>
                          </div>
                          <p className="text-xs font-mono text-emerald-400 font-bold">
                            Requested Simulated Credit: ${Number(req.amountUsd || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                          <p className="text-xs text-slate-300">{req.reason}</p>
                          <p className="text-[10px] font-mono text-slate-500">
                            Submitted {new Date(req.createdAt).toLocaleString()}
                            {req.reviewedAt && req.reviewedBy ? ` • Reviewed by ${req.reviewedBy} on ${new Date(req.reviewedAt).toLocaleString()}` : ''}
                          </p>
                          {req.adminMessage && req.status !== 'pending' && (
                            <p className="text-[11px] text-orange-300 font-mono">Decision Note: {req.adminMessage}</p>
                          )}
                        </div>

                        {req.status === 'pending' && (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                            <input
                              type="text"
                              placeholder="Optional decision message..."
                              value={fundingDecisionNotes[req.id] || ''}
                              onChange={(e) =>
                                setFundingDecisionNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                              }
                              className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 min-w-[200px]"
                            />
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                disabled={processingFundingId === req.id}
                                onClick={() => handleProcessFundingRequest(req.id, 'approved')}
                                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-mono text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
                              >
                                <Check className="w-3 h-3" /> Approve Credit
                              </button>
                              <button
                                type="button"
                                disabled={processingFundingId === req.id}
                                onClick={() => handleProcessFundingRequest(req.id, 'rejected')}
                                className="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white font-mono text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
                              >
                                <X className="w-3 h-3" /> Reject
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Active Withdrawal Requests (Historical / Disabled in Demo) */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800 pb-1.5 flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-orange-400" />
                Withdrawal Request Archive (Real Withdrawals Disabled)
              </h3>

              <div className="bg-slate-950/40 border border-slate-850 rounded-2xl p-4">
                {withdrawals.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6 font-mono">No withdrawal records logged.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-mono">
                          <th className="py-2 font-bold uppercase">Requester</th>
                          <th className="py-2 font-bold uppercase">Amount Requested</th>
                          <th className="py-2 font-bold uppercase">Date Submitted</th>
                          <th className="py-2 font-bold uppercase">Status</th>
                          <th className="py-2 font-bold uppercase text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850/40">
                        {withdrawals.map((w) => (
                          <tr key={w.id} className="hover:bg-slate-950/20">
                            <td className="py-3">
                              <div>
                                <p className="font-bold text-slate-200">{w.displayName}</p>
                                <p className="text-[10px] text-slate-500 font-mono">{w.email}</p>
                              </div>
                            </td>
                            <td className="py-3 text-emerald-400 font-bold font-mono">
                              ${w.amount.toLocaleString()}
                            </td>
                            <td className="py-3 text-slate-400 text-[10px] font-mono">
                              {new Date(w.createdAt).toLocaleString()}
                            </td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                                w.status === 'approved'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  : w.status === 'rejected'
                                  ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse'
                              }`}>
                                {w.status}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              {w.status === 'pending' && (
                                <div className="flex justify-end gap-1.5">
                                  <button
                                    onClick={() => handleProcessWithdrawal(w.id, 'approved')}
                                    className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white font-mono text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1"
                                  >
                                    <Check className="w-3 h-3" /> Approve
                                  </button>
                                  <button
                                    onClick={() => handleProcessWithdrawal(w.id, 'rejected')}
                                    className="px-2.5 py-1 bg-red-500 hover:bg-red-600 text-white font-mono text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1"
                                  >
                                    <X className="w-3 h-3" /> Reject
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Funding Records Ledger */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800 pb-1.5 flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                Auditable Simulated Funding Records ({combinedFundingRecords.length})
              </h3>
              <div className="bg-slate-950/40 border border-slate-850 rounded-2xl p-4 overflow-x-auto">
                {combinedFundingRecords.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6 font-mono">No funding records logged yet.</p>
                ) : (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-mono">
                        <th className="py-2 font-bold uppercase">User</th>
                        <th className="py-2 font-bold uppercase">Type / Asset</th>
                        <th className="py-2 font-bold uppercase">Simulated USD</th>
                        <th className="py-2 font-bold uppercase">Status</th>
                        <th className="py-2 font-bold uppercase">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850/40">
                      {combinedFundingRecords.slice(0, 25).map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-950/20">
                          <td className="py-2.5 font-mono text-slate-200">{rec.userEmail}</td>
                          <td className="py-2.5 font-mono text-slate-400 uppercase">{rec.type} ({rec.asset})</td>
                          <td className="py-2.5 font-mono font-bold text-emerald-400">${Number(rec.amountUsd || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="py-2.5 font-mono uppercase text-[10px] text-slate-300">{rec.status}</td>
                          <td className="py-2.5 font-mono text-[10px] text-slate-500">{new Date(rec.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Crew Balances & Portfolio Oversight section (NO direct arbitrary balance editing) */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-red-400" />
                  Crew Simulated Balance &amp; Portfolio Oversight
                </h3>
                <span className="text-[10px] font-mono text-amber-400">
                  Direct balance editing disabled — balances change only via approved simulated funding requests
                </span>
              </div>

              <div className="bg-slate-950/40 border border-slate-850 rounded-2xl p-4 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-mono">
                      <th className="py-2 font-bold uppercase">Crew Member</th>
                      <th className="py-2 font-bold uppercase">Simulated Balance (Read-Only)</th>
                      <th className="py-2 font-bold uppercase">Portfolio Holdings</th>
                      <th className="py-2 font-bold uppercase">Account Level</th>
                      <th className="py-2 font-bold uppercase text-right">Tier Management</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850/40">
                    {userList.map((u) => {
                      const rows = portfolioOversightByUser[u.uid] || [];
                      const holdingSummary = rows
                        .map((r) => `${r.amount.toFixed(3)} ${r.symbol}`)
                        .join(', ') || 'No holdings ($0.00)';
                      return (
                        <tr key={u.email} className="hover:bg-slate-950/20">
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <img src={u.photoURL} alt="" className="w-6 h-6 rounded-full bg-slate-950 border border-slate-800 shrink-0" />
                              <div>
                                <p className="font-bold text-slate-200">{u.displayName}</p>
                                <p className="text-[10px] text-slate-500 font-mono">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 font-mono font-bold text-slate-300">
                            ${Number(u.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 font-mono text-[10px] text-slate-400 max-w-[200px] truncate" title={holdingSummary}>
                            {holdingSummary}
                          </td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                              u.upgradeStatus === 'upgraded'
                                ? 'bg-amber-500/15 text-amber-400 border-amber-500/20 shadow-md shadow-amber-500/5 font-semibold'
                                : u.upgradeStatus === 'pending'
                                ? 'bg-orange-500/10 text-orange-400 border-orange-500/20 animate-pulse font-semibold'
                                : 'bg-slate-900 text-slate-500 border-slate-800'
                            }`}>
                              {u.upgradeStatus || 'none'}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <select
                                value={u.upgradeStatus || 'none'}
                                onChange={(e) => handleUpdateUpgradeStatus(u.email, e.target.value as any)}
                                className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-200 text-xs focus:outline-none text-left"
                              >
                                <option value="none">Level: Normal</option>
                                <option value="pending">Level: Upgrade Request</option>
                                <option value="upgraded">Level: UPGRADED PRO</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab: Social Channels */}
        {activeTab === 'socials' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-6 flex flex-col gap-4">
              <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800 pb-1.5">
                Dynamic Social Configurations
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Update the official communication and support links live. The modified links below are updated across user dashboards and the support pages instantly.
              </p>

              <form onSubmit={handleSaveSocials} className="bg-slate-950/40 border border-slate-850 p-5 rounded-2xl flex flex-col gap-4">
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-semibold text-slate-400">Telegram Announcement Channel URL</label>
                  <input
                    type="url"
                    required
                    placeholder="https://t.me/SpaceX_Official"
                    value={socialTelegram}
                    onChange={(e) => setSocialTelegram(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-red-500/40"
                  />
                </div>

                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-semibold text-slate-400">WhatsApp Support Contact Link</label>
                  <input
                    type="url"
                    required
                    placeholder="https://wa.me/18149898958"
                    value={socialWhatsapp}
                    onChange={(e) => setSocialWhatsapp(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-red-500/40"
                  />
                </div>

                <button type="submit" className="w-full py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-red-500/10 transition-colors">
                  Apply & Broadcast Link Coordinates
                </button>
              </form>
            </div>

            <div className="md:col-span-6 bg-slate-950/60 p-5 rounded-2xl border border-slate-850/80">
              <h4 className="text-xs font-mono font-bold uppercase text-red-400 tracking-wider">Gateway Previews</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                These dynamic coordinates direct ground queries to flight directors. Keep these links secure.
              </p>
              <div className="flex flex-col gap-3 mt-4">
                <div className="p-3.5 bg-slate-900/40 border border-slate-850 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-white">Telegram Gateway</p>
                    <p className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[200px] font-mono">{socialTelegram}</p>
                  </div>
                  <a href={socialTelegram} target="_blank" rel="noopener noreferrer" className="px-3 py-1 bg-sky-500 hover:bg-sky-600 text-white rounded text-[10px] font-mono font-bold">
                    Test Link
                  </a>
                </div>
                <div className="p-3.5 bg-slate-900/40 border border-slate-850 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-white">WhatsApp Support Gateway</p>
                    <p className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[200px] font-mono">{socialWhatsapp}</p>
                  </div>
                  <a href={socialWhatsapp} target="_blank" rel="noopener noreferrer" className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded text-[10px] font-mono font-bold">
                    Test Link
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab: Crypto Control Center */}
        {activeTab === 'crypto' && (
          <div className="flex flex-col gap-8">
            {/* Global Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
                <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">CENTRALIZED FUNDING RECORDS</p>
                <p className="text-xl font-extrabold text-white font-mono mt-1">{combinedFundingRecords.length}</p>
                <span className="text-[9px] text-slate-400 font-medium">Firestore ledger entries</span>
              </div>
              <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
                <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">SIMULATED CREDITS ALLOCATED</p>
                <p className="text-xl font-extrabold text-orange-400 font-mono mt-1">
                  ${combinedFundingRecords.reduce((acc, t) => acc + Number(t.amountUsd || 0), 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
                <span className="text-[9px] text-slate-400 font-medium">Demo USD credits only</span>
              </div>
              <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
                <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">WITHDRAWAL REQUESTS</p>
                <p className="text-xl font-extrabold text-amber-400 font-mono mt-1">
                  {withdrawals.filter(w => w.status === 'pending').length}
                </p>
                <span className="text-[9px] text-slate-400 font-medium">Real payouts disabled in demo</span>
              </div>
              <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
                <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">LOCKED FLIGHT CREWS</p>
                <p className="text-xl font-extrabold text-red-400 font-mono mt-1">{cryptoSettings.frozenAccounts.length}</p>
                <span className="text-[9px] text-slate-400 font-medium">Terminal access frozen</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* LEFT MAIN PANEL */}
              <div className="lg:col-span-8 flex flex-col gap-6">
                <div className="bg-slate-950/40 p-5 rounded-2xl border border-slate-850">
                  <h3 className="text-xs font-mono font-bold uppercase text-amber-400 tracking-wider mb-2 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-amber-500" />
                    Live Crypto Transfers &amp; Payouts Disabled
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    AETHERIS runs in educational simulation mode. On-chain deposits, live trading, and real-money crypto withdrawals are disabled on both frontend and backend. Manage simulated allocations from the <strong>Accounts &amp; Funding</strong> tab.
                  </p>
                </div>

                {/* User Ledgers and Lock Toggles */}
                <div className="bg-slate-950/40 p-5 rounded-2xl border border-slate-850">
                  <h3 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider mb-4">
                    Active Crew Portfolio Oversight &amp; Freeze Toggles
                  </h3>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-900 text-[10px] font-mono text-slate-500 uppercase tracking-wider pb-2">
                          <th className="py-2">User Account</th>
                          <th className="py-2 text-right">Firestore Holdings</th>
                          <th className="py-2 text-center">Status</th>
                          <th className="py-2 text-right">Authority Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900/60 font-mono">
                        {userList.map(u => {
                          const userRows = portfolioOversightByUser[u.uid] || [];
                          const holdingSummary = userRows
                            .map((r) => `${r.amount.toFixed(3)} ${r.symbol}`)
                            .join(', ') || 'No assets held';
                          const isFrozen = cryptoSettings.frozenAccounts.includes(u.uid);

                          return (
                            <tr key={u.uid} className="hover:bg-slate-900/10">
                              <td className="py-3">
                                <p className="font-bold text-slate-200">{u.displayName}</p>
                                <p className="text-[10px] text-slate-500">{u.email}</p>
                              </td>
                              <td className="py-3 text-right text-slate-300 font-semibold truncate max-w-[200px]" title={holdingSummary}>
                                {holdingSummary}
                              </td>
                              <td className="py-3 text-center">
                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                                  isFrozen
                                    ? 'bg-red-500/15 text-red-400 border border-red-500/20'
                                    : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                                }`}>
                                  {isFrozen ? 'Frozen' : 'Unlocked'}
                                </span>
                              </td>
                              <td className="py-3 text-right">
                                <button
                                  onClick={() => handleToggleFreezeUserCrypto(u.uid)}
                                  className={`px-2.5 py-1 text-[9px] font-bold uppercase rounded-lg border transition-all ${
                                    isFrozen
                                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                      : 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
                                  }`}
                                >
                                  {isFrozen ? 'Unfreeze' : 'Freeze'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>

              {/* RIGHT SIDE PANEL: COIN REGISTRY, BROKERAGE FEES, ANNOUNCEMENTS (4 cols) */}
              <div className="lg:col-span-4 flex flex-col gap-6">
                
                {/* Brokerage Fees settings */}
                <form onSubmit={handleSaveCryptoFees} className="bg-slate-950/40 p-5 rounded-2xl border border-slate-850 flex flex-col gap-4">
                  <h3 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                    <Percent className="w-4 h-4 text-orange-500" />
                    Manage Brokerage Fees
                  </h3>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1 text-xs">
                      <label className="text-slate-400 text-[10px] uppercase font-mono">Spot Buy %</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={cryptoBuyFee}
                        onChange={(e) => setCryptoBuyFee(e.target.value)}
                        className="bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-200 font-mono font-bold text-xs"
                      />
                    </div>
                    <div className="flex flex-col gap-1 text-xs">
                      <label className="text-slate-400 text-[10px] uppercase font-mono">Spot Sell %</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={cryptoSellFee}
                        onChange={(e) => setCryptoSellFee(e.target.value)}
                        className="bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-200 font-mono font-bold text-xs"
                      />
                    </div>
                    <div className="flex flex-col gap-1 text-xs">
                      <label className="text-slate-400 text-[10px] uppercase font-mono">Transfer %</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={cryptoTransferFee}
                        onChange={(e) => setCryptoTransferFee(e.target.value)}
                        className="bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-200 font-mono font-bold text-xs"
                      />
                    </div>
                    <div className="flex flex-col gap-1 text-xs">
                      <label className="text-slate-400 text-[10px] uppercase font-mono">Bridge %</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={cryptoWithdrawalFee}
                        onChange={(e) => setCryptoWithdrawalFee(e.target.value)}
                        className="bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-200 font-mono font-bold text-xs"
                      />
                    </div>
                  </div>

                  <button type="submit" className="w-full py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-bold font-mono transition-colors uppercase">
                    Save Fees
                  </button>
                </form>

                {/* Manage Supported Coins */}
                <div className="bg-slate-950/40 p-5 rounded-2xl border border-slate-850 flex flex-col gap-4">
                  <h3 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider">
                    Token Support Registry
                  </h3>
                  
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    {SUPPORTED_COINS.map(coin => {
                      const isSupported = cryptoSettings.supportedCoins.includes(coin.id);
                      return (
                        <label 
                          key={coin.id}
                          className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                            isSupported 
                              ? 'bg-orange-500/10 border-orange-500/20 text-orange-400 font-bold' 
                              : 'bg-slate-900/40 border-slate-850 text-slate-500'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSupported}
                            onChange={() => handleToggleCoinSupport(coin.id)}
                            className="rounded text-orange-500 focus:ring-0 w-3 h-3 bg-slate-950 border-slate-800"
                          />
                          <span>{coin.symbol}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Announcements dispatch */}
                <form onSubmit={handleSendCryptoAnnouncement} className="bg-slate-950/40 p-5 rounded-2xl border border-slate-850 flex flex-col gap-3">
                  <h3 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider">
                    Announce to Crypto Channels
                  </h3>
                  <textarea
                    required
                    rows={2}
                    placeholder="Enter official announcements..."
                    value={newAnnouncementText}
                    onChange={(e) => setNewAnnouncementText(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-red-500/40 leading-relaxed"
                  />
                  <button type="submit" className="w-full py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-bold font-mono transition-colors uppercase">
                    Broadcast
                  </button>
                </form>

              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
