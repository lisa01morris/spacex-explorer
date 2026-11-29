import React, { useState } from 'react';
import { 
  getMissions, 
  saveMissions, 
  getTestimonials, 
  saveTestimonials, 
  getNews, 
  saveNews, 
  getGallery, 
  saveGallery, 
  getDbUsers, 
  saveDbUsers, 
  getSubscribers, 
  getLogs, 
  logActivity,
  updateInvestorStatusDb,
  getSocialSettingsDb,
  saveSocialSettingsDb,
  getWithdrawalsDb,
  updateUserBalanceDb,
  updateUserUpgradeStatusDb,
  processWithdrawalDb
} from '../services/spacexDb';
import { 
  Mission, 
  Testimonial, 
  SpaceNews, 
  GalleryItem, 
  SpaceXUser 
} from '../types/spacex';
import { 
  Users, 
  FolderGit, 
  Sparkles, 
  Mail, 
  FileText, 
  Plus, 
  Trash2, 
  Edit, 
  UserX, 
  Check, 
  X, 
  Send, 
  AlertTriangle,
  FileSpreadsheet,
  Terminal,
  Activity,
  Coins,
  Share2
} from 'lucide-react';
import {
  getCryptoSettings,
  saveCryptoSettings,
  getAllTransactions,
  getPortfolioHoldings,
  savePortfolioHoldings,
  SUPPORTED_COINS
} from '../services/cryptoTrading';
import { CryptoSystemSettings, CryptoTransaction } from '../types/crypto';
import { Lock, Unlock, ShieldAlert, Percent } from 'lucide-react';
import { checkTransactionStatus } from '../services/alchemy';

interface InvestorRowProps {
  key?: string;
  user: SpaceXUser;
  currentUser: SpaceXUser;
  onUpdateStatus: (email: string, status: 'approved' | 'rejected') => void;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

function InvestorRow({ user, currentUser, onUpdateStatus, onShowToast }: InvestorRowProps) {
  const [ssnVisible, setSsnVisible] = useState(false);
  return (
    <div className="bg-slate-950/40 border border-slate-850 p-5 rounded-xl flex flex-col lg:flex-row justify-between gap-6 items-start lg:items-center">
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-4 items-start w-full">
        
        {/* User Column */}
        <div className="md:col-span-3 flex items-start gap-3">
          <img src={user.photoURL} alt="" className="w-8 h-8 rounded-full bg-slate-950 border border-slate-800 mt-0.5 shrink-0" referrerPolicy="no-referrer" />
          <div className="min-w-0">
            <p className="font-bold text-slate-200 text-xs truncate">{user.displayName}</p>
            <p className="text-[10px] text-slate-500 font-mono truncate">{user.email}</p>
            <div className="mt-1.5">
              <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                user.investorStatus === 'approved' 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                  : user.investorStatus === 'rejected'
                  ? 'bg-red-500/10 text-red-400 border-red-500/20'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              }`}>
                {user.investorStatus || 'pending'}
              </span>
            </div>
          </div>
        </div>

        {/* Personal Details Column */}
        <div className="md:col-span-4 text-xs font-mono">
          <span className="text-[9px] text-slate-500 font-bold uppercase block mb-1 font-mono">PERSONAL DETAILS</span>
          <p className="text-slate-300 font-semibold font-sans">{user.firstName} {user.secondName ? user.secondName + ' ' : ''}{user.lastName}</p>
          <p className="text-[10px] text-slate-400 mt-1">DOB: <span className="text-slate-200">{user.dob}</span></p>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1 flex-wrap">
            <span>SSN:</span>
            <span className="text-slate-200 tracking-wider font-bold">
              {ssnVisible ? user.ssn : '***-**-****'}
            </span>
            <button 
              type="button"
              onClick={() => setSsnVisible(!ssnVisible)} 
              className="text-[9px] text-orange-400 hover:underline hover:text-orange-300 ml-1 font-mono focus:outline-none"
            >
              [{ssnVisible ? 'Hide' : 'Reveal'}]
            </button>
          </div>
        </div>

        {/* Financials Column */}
        <div className="md:col-span-5 text-xs font-mono">
          <span className="text-[9px] text-slate-500 font-bold uppercase block mb-1 font-mono">FINANCIALS & ADDRESS</span>
          <p className="text-emerald-400 font-bold font-mono">Annual Income: <span className="text-emerald-400">${Number(user.annualIncome) ? Number(user.annualIncome).toLocaleString() : user.annualIncome}</span></p>
          <p className="text-[10px] text-slate-400 mt-1 leading-snug">Address: <span className="text-slate-200 font-sans">{user.address}</span></p>
        </div>

      </div>

      {/* Control Buttons */}
      <div className="flex gap-2 shrink-0 self-end lg:self-center">
        <button
          type="button"
          onClick={() => onUpdateStatus(user.email, 'approved')}
          className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 transition-all"
          disabled={user.investorStatus === 'approved'}
        >
          <Check className="w-3.5 h-3.5" />
          Approve
        </button>
        <button
          type="button"
          onClick={() => onUpdateStatus(user.email, 'rejected')}
          className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 transition-all"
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
  // Database states
  const [activeTab, setActiveTab] = useState<'users' | 'investors' | 'missions' | 'news' | 'testimonials' | 'newsletter' | 'logs' | 'financials' | 'socials' | 'crypto'>('users');
  
  // Dynamic fetches
  const [dbUsers, setDbUsers] = useState<Record<string, SpaceXUser>>(getDbUsers() as Record<string, SpaceXUser>);
  const [missions, setMissions] = useState<Mission[]>(getMissions());
  const [news, setNews] = useState<SpaceNews[]>(getNews());
  const [testimonials, setTestimonials] = useState<Testimonial[]>(getTestimonials());
  const [subscribers, setSubscribers] = useState(getSubscribers());
  const [logs, setLogs] = useState(getLogs());

  // Crypto admin states
  const [cryptoSettings, setCryptoSettings] = useState<CryptoSystemSettings>(getCryptoSettings());
  const [cryptoTransactions, setCryptoTransactions] = useState<CryptoTransaction[]>(getAllTransactions());
  const [newAnnouncementText, setNewAnnouncementText] = useState('');
  const [cryptoBuyFee, setCryptoBuyFee] = useState(getCryptoSettings().fees.buyFeePct.toString());
  const [cryptoSellFee, setCryptoSellFee] = useState(getCryptoSettings().fees.sellFeePct.toString());
  const [cryptoTransferFee, setCryptoTransferFee] = useState(getCryptoSettings().fees.transferFeePct.toString());
  const [cryptoWithdrawalFee, setCryptoWithdrawalFee] = useState(getCryptoSettings().fees.withdrawalFeePct.toString());

  // Financial and social settings states
  const [withdrawals, setWithdrawals] = useState(getWithdrawalsDb());
  const [socialTelegram, setSocialTelegram] = useState<string>(getSocialSettingsDb().telegram);
  const [socialWhatsapp, setSocialWhatsapp] = useState<string>(getSocialSettingsDb().whatsapp);
  const [userBalancesInput, setUserBalancesInput] = useState<Record<string, string>>({});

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

  // Analytics computed metrics
  const totalUsers = Object.keys(dbUsers).length;
  const suspendedUsers = (Object.values(dbUsers) as SpaceXUser[]).filter(u => u.status === 'suspended').length;
  const completedMissions = missions.filter(m => m.status === 'completed').length;
  const upcomingMissions = missions.filter(m => m.status === 'upcoming').length;

  // --- FINANCIAL & SOCIAL HANDLERS ---
  const handleUpdateBalance = (email: string) => {
    const val = userBalancesInput[email];
    if (val === undefined || isNaN(Number(val)) || Number(val) < 0) {
      onShowToast('Please specify a valid positive numerical balance amount.', 'error');
      return;
    }
    updateUserBalanceDb(email, Number(val));
    setDbUsers(getDbUsers() as Record<string, SpaceXUser>);
    onShowToast(`Balance for ${email} successfully updated to $${Number(val).toLocaleString()}`, 'success');
  };

  const handleUpdateUpgradeStatus = (email: string, status: 'none' | 'pending' | 'upgraded') => {
    updateUserUpgradeStatusDb(email, status);
    setDbUsers(getDbUsers() as Record<string, SpaceXUser>);
    onShowToast(`Upgrade status for ${email} updated to ${status.toUpperCase()}`, 'success');
  };

  const handleProcessWithdrawal = (id: string, status: 'approved' | 'rejected') => {
    processWithdrawalDb(id, status);
    setWithdrawals(getWithdrawalsDb());
    setDbUsers(getDbUsers() as Record<string, SpaceXUser>);
    onShowToast(`Withdrawal request ${status === 'approved' ? 'approved and processed!' : 'rejected.'}`, 'success');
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
    onShowToast('Cryptocurrency brokerage fees updated live across system networks.', 'success');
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

  const handleToggleFreezeUserCrypto = (userId: string) => {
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
    
    // Log
    const targetUser = (Object.values(dbUsers) as SpaceXUser[]).find(u => u.uid === userId);
    logActivity(
      currentUser.uid,
      currentUser.email,
      isFrozen ? 'Crypto Account Unfrozen' : 'Crypto Account Frozen',
      `Modified trading access status for user: ${targetUser?.email || userId}`
    );
    setLogs(getLogs());
    onShowToast(isFrozen ? 'User trading access unlocked.' : 'User trading access frozen.', 'success');
  };

  const handleSendCryptoAnnouncement = (e: React.FormEvent) => {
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
    
    logActivity(currentUser.uid, currentUser.email, 'Crypto Announcement', `Broadcasted: "${item.text}"`);
    setLogs(getLogs());
    onShowToast('Global cryptocurrency channel announcement dispatched.', 'success');
  };

  const handleApproveCryptoWithdrawal = async (txId: string) => {
    const txHash = prompt("Enter the real broadcasted Ethereum or Polygon Transaction Hash to verify and finalize payout:");
    if (!txHash) {
      onShowToast('Withdrawal approval cancelled. A real transaction hash is required.', 'error');
      return;
    }
    if (!txHash.startsWith('0x') || txHash.length !== 66) {
      onShowToast('Invalid transaction hash format. Must be a 66-character hex string starting with 0x.', 'error');
      return;
    }

    onShowToast('Verifying on-chain transaction status with Alchemy...', 'info');
    
    try {
      const status = await checkTransactionStatus(txHash, 'ethereum');
      if (status === 'failed') {
        onShowToast('The provided transaction has failed on-chain.', 'error');
        return;
      }
      
      const list = [...cryptoTransactions];
      const txIndex = list.findIndex(t => t.id === txId);
      if (txIndex === -1) return;

      list[txIndex] = {
        ...list[txIndex],
        status: status === 'completed' ? 'completed' : 'pending',
        hash: txHash
      };

      setCryptoTransactions(list);
      localStorage.setItem('spacex_crypto_transactions_db', JSON.stringify(list));

      logActivity(
        currentUser.uid,
        currentUser.email,
        'Crypto Withdrawal Approved',
        `Approved ${list[txIndex].amount} ${list[txIndex].symbol} for user ${list[txIndex].userEmail} (Tx: ${txHash})`
      );
      setLogs(getLogs());
      
      if (status === 'completed') {
        onShowToast('Withdrawal confirmed successfully on-chain!', 'success');
      } else {
        onShowToast('Withdrawal broadcast verified. Status is pending block confirmation.', 'success');
      }
    } catch (err: any) {
      onShowToast('Failed to connect to Alchemy to verify transaction: ' + err.message, 'error');
    }
  };

  const handleRejectCryptoWithdrawal = (txId: string) => {
    const list = [...cryptoTransactions];
    const txIndex = list.findIndex(t => t.id === txId);
    if (txIndex === -1) return;

    const tx = list[txIndex];
    tx.status = 'failed';

    // Refund holdings to user
    const holdings = getPortfolioHoldings(tx.userId);
    const grossAmount = tx.amount + (tx.feeUsd / tx.priceAtTx);
    holdings[tx.symbol] = (holdings[tx.symbol] || 0) + grossAmount;
    savePortfolioHoldings(tx.userId, holdings);

    setCryptoTransactions(list);
    localStorage.setItem('spacex_crypto_transactions_db', JSON.stringify(list));

    logActivity(
      currentUser.uid,
      currentUser.email,
      'Crypto Withdrawal Rejected',
      `Rejected ${tx.amount} ${tx.symbol} withdrawal for user ${tx.userEmail}. Capital refunded.`
    );
    setLogs(getLogs());
    onShowToast('Withdrawal rejected. Assets fully refunded to pilot profile.', 'info');
  };

  // --- USER OPERATIONS ---
  const handleToggleUserStatus = (email: string) => {
    const updatedUsers = { ...dbUsers };
    const target = updatedUsers[email];
    if (!target) return;
    
    if (target.uid === currentUser.uid) {
      onShowToast('You cannot suspend your own Flight Director account.', 'error');
      return;
    }

    target.status = target.status === 'active' ? 'suspended' : 'active';
    setDbUsers(updatedUsers);
    saveDbUsers(updatedUsers);
    logActivity(
      currentUser.uid, 
      currentUser.email, 
      'User Status Toggled', 
      `Suspension state for ${email} is now: ${target.status}`
    );
    setLogs(getLogs());
    onShowToast(`User account status modified to ${target.status}.`, 'success');
  };

  const handleToggleUserRole = (email: string) => {
    const updatedUsers = { ...dbUsers };
    const target = updatedUsers[email];
    if (!target) return;

    if (target.uid === currentUser.uid) {
      onShowToast('You cannot downgrade your own Flight Director role.', 'error');
      return;
    }

    target.role = target.role === 'admin' ? 'user' : 'admin';
    setDbUsers(updatedUsers);
    saveDbUsers(updatedUsers);
    logActivity(
      currentUser.uid, 
      currentUser.email, 
      'User Role Modified', 
      `Role for ${email} modified to: ${target.role}`
    );
    setLogs(getLogs());
    onShowToast(`User role toggled to ${target.role}.`, 'success');
  };

  const handleDeleteUser = (email: string) => {
    const updatedUsers = { ...dbUsers };
    const target = updatedUsers[email];
    if (!target) return;

    if (target.uid === currentUser.uid) {
      onShowToast('You cannot purge your own account.', 'error');
      return;
    }

    delete updatedUsers[email];
    setDbUsers(updatedUsers);
    saveDbUsers(updatedUsers);
    logActivity(
      currentUser.uid, 
      currentUser.email, 
      'User Deleted', 
      `User ${email} purged from core registry.`
    );
    setLogs(getLogs());
    onShowToast('User purged from systems successfully.', 'success');
  };

  const handleUpdateInvestorStatus = (email: string, status: 'approved' | 'rejected') => {
    updateInvestorStatusDb(email, status);
    const updatedUsers = getDbUsers() as Record<string, SpaceXUser>;
    setDbUsers(updatedUsers);
    logActivity(
      currentUser.uid,
      currentUser.email,
      'Investor Accreditation Update',
      `Accreditation status for ${email} updated to: ${status.toUpperCase()}`
    );
    setLogs(getLogs());
    onShowToast(`Accreditation status for ${email} updated to: ${status.toUpperCase()}`, 'success');
  };

  // --- MISSION OPERATIONS ---
  const handleAddMission = (e: React.FormEvent) => {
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
    
    logActivity(
      currentUser.uid, 
      currentUser.email, 
      'Mission Added', 
      `Created custom flight coordinate: ${missionItem.name}`
    );
    setLogs(getLogs());

    setShowMissionModal(false);
    onShowToast(`Mission "${missionItem.name}" compiled and activated successfully!`, 'success');
  };

  const handleDeleteMission = (id: string) => {
    const updated = missions.filter(m => m.id !== id);
    setMissions(updated);
    saveMissions(updated);
    
    logActivity(
      currentUser.uid, 
      currentUser.email, 
      'Mission Deleted', 
      `Deleted orbital mission ID: ${id}`
    );
    setLogs(getLogs());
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
    
    // Simulate high-speed SMTP broadcast
    setTimeout(() => {
      setSendingNewsletter(false);
      logActivity(
        currentUser.uid, 
        currentUser.email, 
        'Newsletter Dispatched', 
        `Subject: "${newsletterSubject}" broadcasted to ${subscribers.length} launch subscribers.`
      );
      setLogs(getLogs());
      setNewsletterSubject('');
      setNewsletterBody('');
      onShowToast(`Broadcasting broadcast completed successfully to ${subscribers.length} emails!`, 'success');
    }, 1800);
  };

  return (
    <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-md w-full relative" id="flight-director-admin-panel">
      
      {/* Title */}
      <div className="border-b border-slate-800/80 pb-4 mb-6">
        <span className="text-[10px] bg-red-500/15 text-red-400 px-2 py-0.5 rounded font-mono border border-red-500/10 uppercase tracking-wider font-bold">
          Director Authority
        </span>
        <h2 className="text-xl font-bold tracking-tight text-white mt-1 flex items-center gap-2">
          <Terminal className="w-5 h-5 text-red-400" />
          Mission Operations & Admin Console
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Authorize crew profiles, add orbital flight targets, draft news wire briefs, and dispatch global newsletters.
        </p>
      </div>

      {/* Analytics Counter Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
          <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">TOTAL USERS</p>
          <p className="text-xl font-extrabold text-white font-mono mt-1">{totalUsers}</p>
          <span className="text-[9px] text-slate-400 font-medium">Active: {totalUsers - suspendedUsers}</span>
        </div>
        <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
          <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">SUSPENDED</p>
          <p className="text-xl font-extrabold text-red-400 font-mono mt-1">{suspendedUsers}</p>
          <span className="text-[9px] text-slate-400 font-medium">Purge rating: {((suspendedUsers/totalUsers)*100 || 0).toFixed(0)}%</span>
        </div>
        <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
          <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">MISSIONS COMPLETED</p>
          <p className="text-xl font-extrabold text-emerald-400 font-mono mt-1">{completedMissions}</p>
          <span className="text-[9px] text-slate-400 font-medium">Upcoming scheduled: {upcomingMissions}</span>
        </div>
        <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
          <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">SUBSCRIBERS</p>
          <p className="text-xl font-extrabold text-sky-400 font-mono mt-1">{subscribers.length}</p>
          <span className="text-[9px] text-slate-400 font-medium">SMTP Broadcast: Standby</span>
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
          Investor Registry ({(Object.values(dbUsers) as SpaceXUser[]).filter(u => u.isInvestorRegistered).length})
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
          Financial Vault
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
        
        {/* Tab: Investors list */}
        {activeTab === 'investors' && (
          <div className="flex flex-col gap-4">
            <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-850">
              <h3 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider">
                Pre-IPO Accredited Investor Applications
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 font-mono">
                SEC Compliance & Flight Command review board for accredited pre-IPO equity reservation. Review financial claims and SSN identity credentials before approval.
              </p>
            </div>

            {((Object.values(dbUsers) as SpaceXUser[]).filter(u => u.isInvestorRegistered).length === 0) ? (
              <div className="text-center py-10 bg-slate-950/20 border border-slate-900 rounded-xl">
                <p className="text-xs text-slate-500 font-mono">No pre-IPO investor profiles registered yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {(Object.values(dbUsers) as SpaceXUser[])
                  .filter(u => u.isInvestorRegistered)
                  .map((u) => (
                    <InvestorRow 
                      key={u.email} 
                      user={u} 
                      currentUser={currentUser} 
                      onUpdateStatus={handleUpdateInvestorStatus} 
                      onShowToast={onShowToast} 
                    />
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 1: Crew Profiles list */}
        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono">
                  <th className="py-2.5 font-bold uppercase">CREW ACCOUNT</th>
                  <th className="py-2.5 font-bold uppercase">ROLE COORDINATE</th>
                  <th className="py-2.5 font-bold uppercase">STATUS</th>
                  <th className="py-2.5 font-bold uppercase text-right">AUTHORIZATION MODIFIERS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {(Object.values(dbUsers) as SpaceXUser[]).map((u) => (
                  <tr key={u.email} className="hover:bg-slate-950/20">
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
                        u.role === 'admin' ? 'bg-red-500/10 text-red-400 border border-red-500/10' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {u.role}
                      </span>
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
                          onClick={() => handleToggleUserRole(u.email)}
                          className="px-2 py-1 rounded bg-slate-950 border border-slate-850 text-[10px] font-mono font-bold hover:text-white transition-colors"
                          title="Toggle Role Admin/User"
                        >
                          Toggle Role
                        </button>
                        <button
                          onClick={() => handleToggleUserStatus(u.email)}
                          className={`px-2 py-1 rounded text-[10px] font-mono font-bold border transition-colors ${
                            u.status === 'active' 
                              ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20' 
                              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                          }`}
                        >
                          {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                        </button>
                        <button
                          onClick={() => handleDeleteUser(u.email)}
                          className="p-1 rounded bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
                          title="Purge Crew Profile"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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

        {/* Tab 5: Security Activity log readout */}
        {activeTab === 'logs' && (
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center text-xs text-slate-400 border-b border-slate-800 pb-1.5 font-mono">
              <span>FLIGHT SYSTEM AUDIT logs</span>
              <span>Coordinates live</span>
            </div>
            
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 font-mono text-[10px] text-slate-400 max-h-[300px] overflow-y-auto flex flex-col gap-2">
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
          </div>
        )}

        {/* Tab: Financial Vault */}
        {activeTab === 'financials' && (
          <div className="flex flex-col gap-8">
            {/* Top row: Pending withdrawals */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800 pb-1.5 flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-orange-400" />
                Active Withdrawal Requests
              </h3>

              <div className="bg-slate-950/40 border border-slate-850 rounded-2xl p-4">
                {withdrawals.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">No withdrawal requests filed on this gateway.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-mono">
                          <th className="py-2 font-bold uppercase">Requester</th>
                          <th className="py-2 font-bold uppercase">Amount Requested</th>
                          <th className="py-2 font-bold uppercase">PIN Entered</th>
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
                            <td className="py-3 text-slate-300 font-mono tracking-widest font-semibold">
                              {w.pinEntered || 'N/A'}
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

            {/* Crew Balances & Upgrades section */}
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800 pb-1.5 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-red-400" />
                Crew Balance Ledger & Upgrade System
              </h3>

              <div className="bg-slate-950/40 border border-slate-850 rounded-2xl p-4 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-mono">
                      <th className="py-2 font-bold uppercase">Crew Member</th>
                      <th className="py-2 font-bold uppercase">Balance Value</th>
                      <th className="py-2 font-bold uppercase">Security PIN</th>
                      <th className="py-2 font-bold uppercase">Account Level</th>
                      <th className="py-2 font-bold uppercase text-right">Adjust Coordinates</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850/40">
                    {(Object.values(dbUsers) as SpaceXUser[]).map((u) => (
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
                          ${(u.balance || 0).toLocaleString()}
                        </td>
                        <td className="py-3 font-mono text-slate-400 font-semibold tracking-wider">
                          {u.withdrawalPin || 'No PIN configured'}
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
                          <div className="flex items-center justify-end gap-3 flex-wrap">
                            {/* Update Balance form */}
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                placeholder="New Balance"
                                value={userBalancesInput[u.email] !== undefined ? userBalancesInput[u.email] : ''}
                                onChange={(e) => {
                                  setUserBalancesInput({
                                    ...userBalancesInput,
                                    [u.email]: e.target.value
                                  });
                                }}
                                className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-200 text-xs w-28 focus:outline-none focus:border-red-500/30 font-mono"
                              />
                              <button
                                onClick={() => handleUpdateBalance(u.email)}
                                className="px-2.5 py-1.5 bg-red-500 hover:bg-red-600 text-white font-mono text-[10px] font-bold rounded transition-colors"
                              >
                                Set Balance
                              </button>
                            </div>

                            {/* Dropdown level */}
                            <div className="flex items-center gap-1.5 border-l border-slate-800 pl-3">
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
                          </div>
                        </td>
                      </tr>
                    ))}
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
                <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">GLOBAL TRADING TRANSACTIONS</p>
                <p className="text-xl font-extrabold text-white font-mono mt-1">{cryptoTransactions.length}</p>
                <span className="text-[9px] text-slate-400 font-medium">Spot ledgers active</span>
              </div>
              <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
                <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">TOTAL VOLUMES ROUTED</p>
                <p className="text-xl font-extrabold text-orange-400 font-mono mt-1">
                  ${cryptoTransactions.reduce((acc, t) => acc + t.valueUsd, 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
                <span className="text-[9px] text-slate-400 font-medium">Space USD processed</span>
              </div>
              <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
                <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">PENDING WITHDRAWALS</p>
                <p className="text-xl font-extrabold text-amber-400 font-mono mt-1">
                  {cryptoTransactions.filter(t => t.type === 'withdraw' && t.status === 'pending').length}
                </p>
                <span className="text-[9px] text-slate-400 font-medium">Awaiting Director signature</span>
              </div>
              <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
                <p className="text-[9px] text-slate-500 font-mono font-bold uppercase">LOCKED FLIGHT CREWS</p>
                <p className="text-xl font-extrabold text-red-400 font-mono mt-1">{cryptoSettings.frozenAccounts.length}</p>
                <span className="text-[9px] text-slate-400 font-medium">Trading access suspended</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* LEFT MAIN PANEL: TRANSACTION & WITHDRAWAL VERIFICATIONS (8 cols) */}
              <div className="lg:col-span-8 flex flex-col gap-6">
                
                {/* Pending Crypto Withdrawals Verification Queue */}
                <div className="bg-slate-950/40 p-5 rounded-2xl border border-slate-850">
                  <h3 className="text-xs font-mono font-bold uppercase text-amber-400 tracking-wider mb-4 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-amber-500" />
                    Pending Crypto Withdrawal Queue
                  </h3>
                  
                  {cryptoTransactions.filter(t => t.type === 'withdraw' && t.status === 'pending').length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">No pending crypto withdrawals awaiting verification.</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {cryptoTransactions.filter(t => t.type === 'withdraw' && t.status === 'pending').map(tx => (
                        <div key={tx.id} className="p-4 bg-slate-950/80 border border-slate-900 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs font-mono">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-200">{tx.userEmail}</span>
                              <span className="text-[9px] bg-amber-500/10 text-amber-400 px-1 rounded uppercase font-bold">Pending Approval</span>
                            </div>
                            <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                              Request: <span className="text-white font-bold">{tx.amount} {tx.symbol}</span> (~${tx.valueUsd.toLocaleString()}) to:
                              <span className="text-blue-400 block break-all font-bold mt-0.5">{tx.toAddress}</span>
                            </p>
                          </div>
                          <div className="flex gap-2 self-end sm:self-center shrink-0">
                            <button
                              onClick={() => handleApproveCryptoWithdrawal(tx.id)}
                              className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Approve & Broadcast
                            </button>
                            <button
                              onClick={() => handleRejectCryptoWithdrawal(tx.id)}
                              className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1"
                            >
                              <X className="w-3.5 h-3.5" />
                              Reject & Refund
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* User Ledgers and Lock Toggles */}
                <div className="bg-slate-950/40 p-5 rounded-2xl border border-slate-850">
                  <h3 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider mb-4">
                    Active Crew Ledger & Freeze Access Toggles
                  </h3>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-900 text-[10px] font-mono text-slate-500 uppercase tracking-wider pb-2">
                          <th className="py-2">User Account</th>
                          <th className="py-2 text-right">Off-chain Holdings</th>
                          <th className="py-2 text-center">Status</th>
                          <th className="py-2 text-right">Authority Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900/60 font-mono">
                        {(Object.values(dbUsers) as SpaceXUser[]).map(u => {
                          const userHoldings = getPortfolioHoldings(u.uid);
                          const holdingSummary = Object.keys(userHoldings)
                            .map(sym => `${userHoldings[sym].toFixed(3)} ${sym}`)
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
