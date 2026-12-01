import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Globe, 
  Settings, 
  ChevronRight,
  Loader2,
  LockKeyhole,
  Compass,
  Rocket,
  TrendingUp,
  MessageSquare,
  Image,
  Phone,
  User,
  LogOut,
  Calendar,
  Layers,
  Heart,
  Bookmark,
  Activity,
  Plus,
  Coins,
  ArrowRight,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  HelpCircle,
  Info,
  Mail,
  Sliders,
  DollarSign,
  AlertTriangle,
  Play,
  Lock,
  ShieldCheck,
  Menu,
  X
} from 'lucide-react';

// Custom SpaceX Components
import SpaceCanvas from './components/SpaceCanvas';
import RocketConfigurator from './components/RocketConfigurator';
import MissionsMap from './components/MissionsMap';
import AdminPanel from './components/AdminPanel';
import AuthModal from './components/AuthModal';
import Toast, { type ToastType } from './components/Toast';
import CryptoDashboard from './components/CryptoDashboard';
import OnboardingFlow from './components/OnboardingFlow';

// DB & Services
import { subscribeToFirebaseAuth } from './firebase';
import { 
  logoutUserDb, 
  updateUserProfileSelfDb, 
  getRocketSpecs, 
  getMissions, 
  getNews, 
  getTestimonials, 
  getGallery, 
  subscribeToNewsletter, 
  toggleFavoriteSpacecraftDb,
  authenticateWithGoogleDb,
  submitUpgradeRequestDb,
  getSocialSettingsDb,
  refreshAuthSessionClaims,
  syncUserWithBackendDb,
  hydrateUserFromBackendDb,
  submitSimulatedFundingRequestDb
} from './services/spacexDb';

import {
  SpaceXUser,
  Mission,
  SpaceNews,
  Testimonial,
  GalleryItem,
  SimulatedFundingRequest,
  FundingRecord,
  ActivityLog
} from './types/spacex';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

export default function App() {
  // Navigation & Screens
  const [activeTab, setActiveTab] = useState<'home' | 'about' | 'missions' | 'technology' | 'investment' | 'testimonials' | 'gallery' | 'contact' | 'crypto'>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<SpaceXUser | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authInitialScreen, setAuthInitialScreen] = useState<'login' | 'register'>('login');
  const [showUserDashboard, setShowUserDashboard] = useState(false);
  const [flightDeckTab, setFlightDeckTab] = useState<'overview' | 'portfolio' | 'funding' | 'intelligence' | 'crypto' | 'missions' | 'configurator' | 'analytics' | 'history' | 'settings' | 'admin'>('overview');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [sessionChecking, setSessionChecking] = useState(true);

  // Home Stats / Database
  const [missions, setMissions] = useState<Mission[]>([]);
  const [news, setNews] = useState<SpaceNews[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  
  // Custom states for contact/testimonials/investment
  const [contactSubject, setContactSubject] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [investmentPrincipal, setInvestmentPrincipal] = useState<number>(10000); // ROI calculator
  const [investmentYears, setInvestmentYears] = useState<number>(5);
  
  // Self-service profile editor states (saved centrally via backend API)
  const [profileDisplayName, setProfileDisplayName] = useState('');
  const [profileCountry, setProfileCountry] = useState('');
  const [profileFocusArea, setProfileFocusArea] = useState<'missions' | 'research' | 'portfolio' | 'telemetry'>('missions');
  const [profileExperienceLevel, setProfileExperienceLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [profileEmailAlerts, setProfileEmailAlerts] = useState(true);
  const [savingSelfProfile, setSavingSelfProfile] = useState(false);

  // Financial & simulated funding request states (centrally hydrated from Firestore)
  const [socials, setSocials] = useState({ telegram: '', whatsapp: '' });
  const [fundingRequests, setFundingRequests] = useState<SimulatedFundingRequest[]>([]);
  const [fundingRecords, setFundingRecords] = useState<FundingRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [backendSyncError, setBackendSyncError] = useState<string | null>(null);
  const [fundingAmountInput, setFundingAmountInput] = useState('');
  const [fundingReasonInput, setFundingReasonInput] = useState('');
  const [submittingFunding, setSubmittingFunding] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setProfileDisplayName(currentUser.displayName || '');
      setProfileCountry(currentUser.country || '');
      setProfileFocusArea(currentUser.accountPreferences?.focusArea || 'missions');
      setProfileExperienceLevel(currentUser.accountPreferences?.experienceLevel || 'beginner');
      setProfileEmailAlerts(currentUser.accountPreferences?.emailAlerts ?? true);
    } else {
      setProfileDisplayName('');
      setProfileCountry('');
      setProfileFocusArea('missions');
      setProfileExperienceLevel('beginner');
      setProfileEmailAlerts(true);
    }
  }, [currentUser]);

  // Smart Navigation Auto Scroll & mobile reset
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setMobileMenuOpen(false);
  }, [activeTab, showUserDashboard]);

  const [testimonialCategory, setTestimonialCategory] = useState<'all' | 'starlink' | 'commercial' | 'scientific'>('all');

  // Slider state for About timeline
  const [aboutActiveMilestone, setAboutActiveMilestone] = useState(0);

  // Dynamic countdown coordinates (Target: next upcoming mission)
  const [countdownText, setCountdownText] = useState({ days: '00', hours: '00', minutes: '00', seconds: '00' });

  // Toast dispatchers
  const addToast = (message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const refreshCentralSession = async () => {
    const hydrated = await hydrateUserFromBackendDb();
    if (hydrated.backendError) {
      setBackendSyncError(hydrated.backendError);
    } else {
      setBackendSyncError(null);
    }
    if (hydrated.user) {
      setCurrentUser(hydrated.user);
      setFundingRequests(hydrated.fundingRequests);
      setFundingRecords(hydrated.fundingRecords);
      setActivityLogs(hydrated.activityLogs);
      if (hydrated.user.role !== 'super_admin') {
        setFlightDeckTab((prev) => (prev === 'admin' ? 'overview' : prev));
      }
    }
    return hydrated;
  };

  // Subscribe to Firebase Auth & hydrate centralized Firestore user/funding/activity records
  useEffect(() => {
    setSessionChecking(true);
    setMissions(getMissions());
    setNews(getNews());
    setGallery(getGallery());
    setTestimonials(getTestimonials());
    setSocials(getSocialSettingsDb());

    const unsubscribe = subscribeToFirebaseAuth(async (fbProfile) => {
      if (fbProfile) {
        try {
          await syncUserWithBackendDb(fbProfile);
          const hydrated = await hydrateUserFromBackendDb(fbProfile);
          if (hydrated.backendError) {
            setBackendSyncError(hydrated.backendError);
            addToast(hydrated.backendError, 'error');
            setCurrentUser(null);
            setFundingRequests([]);
            setFundingRecords([]);
            setActivityLogs([]);
          } else if (hydrated.user) {
            setBackendSyncError(null);
            setCurrentUser(hydrated.user);
            setFundingRequests(hydrated.fundingRequests);
            setFundingRecords(hydrated.fundingRecords);
            setActivityLogs(hydrated.activityLogs);
            if (hydrated.user.role !== 'super_admin') {
              setFlightDeckTab((prev) => (prev === 'admin' ? 'overview' : prev));
            }
          }
        } catch (err: any) {
          const msg = err?.message || 'Unable to synchronize centralized account session.';
          setBackendSyncError(msg);
          addToast(msg, 'error');
          setCurrentUser(null);
          setFundingRequests([]);
          setFundingRecords([]);
          setActivityLogs([]);
          setShowUserDashboard(false);
        }
      } else {
        setCurrentUser(null);
        setFundingRequests([]);
        setFundingRecords([]);
        setActivityLogs([]);
        setBackendSyncError(null);
        setShowUserDashboard(false);
      }
      setSessionChecking(false);
    });

    return () => unsubscribe();
  }, []);

  // Update lists when admin panel modifies them
  const refreshDatabases = () => {
    setMissions(getMissions());
    setNews(getNews());
    setGallery(getGallery());
    setTestimonials(getTestimonials());
  };

  const handleGoogleInvestorSignIn = async () => {
    try {
      const user = await authenticateWithGoogleDb();
      await handleAuthSuccess(user);
    } catch (err: any) {
      addToast(err.message || 'Authentication failed.', 'error');
    }
  };

  // --- SIMULATED DEMO FUNDING OPERATIONS (NO REAL-MONEY TRANSFERS) ---
  const handleSubmitSimulatedFunding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!currentUser.onboardingCompleted && currentUser.role !== 'super_admin') {
      addToast('Please complete structured onboarding before submitting a funding request.', 'error');
      return;
    }

    const amount = Number(fundingAmountInput);
    if (!Number.isFinite(amount) || amount < 1 || amount > 1_000_000) {
      addToast('Simulated funding request must be between $1 and $1,000,000.', 'error');
      return;
    }
    if (fundingReasonInput.trim().length < 3) {
      addToast('Please describe the educational/simulation purpose for this funding request.', 'error');
      return;
    }

    setSubmittingFunding(true);
    try {
      const created = await submitSimulatedFundingRequestDb(
        currentUser.uid,
        amount,
        fundingReasonInput.trim()
      );
      setFundingRequests((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
      setFundingAmountInput('');
      setFundingReasonInput('');
      await refreshCentralSession();
      addToast(
        `Simulated funding request ($${created.amountUsd.toLocaleString()}) submitted for Super Admin review.`,
        'success'
      );
    } catch (err: any) {
      addToast(err?.message || 'Failed to submit simulated funding request.', 'error');
    } finally {
      setSubmittingFunding(false);
    }
  };

  const handleRequestUpgrade = async () => {
    if (!currentUser) return;
    try {
      const updated = await submitUpgradeRequestDb();
      setCurrentUser(updated);
      await refreshCentralSession();
      addToast('Account level upgrade request submitted! Status: PENDING DIRECTORS REVIEW', 'success');
    } catch (err: any) {
      addToast(err?.message || 'Upgrade request failed.', 'error');
    }
  };

  const handleSaveSelfProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setSavingSelfProfile(true);
    try {
      const updated = await updateUserProfileSelfDb({
        displayName: profileDisplayName.trim(),
        country: profileCountry.trim(),
        accountPreferences: {
          focusArea: profileFocusArea,
          experienceLevel: profileExperienceLevel,
          emailAlerts: profileEmailAlerts,
        },
      });
      setCurrentUser(updated);
      await refreshCentralSession();
      addToast('Profile and preferences saved centrally to your account.', 'success');
    } catch (err: any) {
      addToast(err?.message || 'Failed to save profile changes.', 'error');
    } finally {
      setSavingSelfProfile(false);
    }
  };

  // Launch countdown calculator
  useEffect(() => {
    const upcoming = missions.find(m => m.status === 'upcoming');
    const targetDate = upcoming ? new Date(upcoming.date).getTime() : new Date('2026-11-20T14:30:00Z').getTime();

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const difference = targetDate - now;

      if (difference <= 0) {
        clearInterval(interval);
        setCountdownText({ days: '00', hours: '00', minutes: '00', seconds: '00' });
      } else {
        const d = Math.floor(difference / (1000 * 60 * 60 * 24));
        const h = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const m = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((difference % (1000 * 60)) / 1000);

        setCountdownText({
          days: d.toString().padStart(2, '0'),
          hours: h.toString().padStart(2, '0'),
          minutes: m.toString().padStart(2, '0'),
          seconds: s.toString().padStart(2, '0')
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [missions]);

  // Auth Action Handlers
  const handleAuthSuccess = async (user: SpaceXUser) => {
    setCurrentUser(user);
    setShowUserDashboard(true);
    setFlightDeckTab('overview');
    refreshDatabases();
    if (!user.onboardingCompleted && user.role !== 'super_admin') {
      addToast('Account authenticated. Please complete your structured onboarding profile.', 'info');
    } else {
      addToast(`Welcome to Flight Deck, ${user.displayName || 'Commander'}!`, 'success');
    }
    await refreshCentralSession();
  };

  const handleLogout = async () => {
    await logoutUserDb();
    setCurrentUser(null);
    setFundingRequests([]);
    setFundingRecords([]);
    setActivityLogs([]);
    setFlightDeckTab('overview');
    setShowUserDashboard(false);
    addToast('Logged out of Flight Systems.', 'info');
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    const success = subscribeToNewsletter(newsletterEmail);
    if (success) {
      addToast('Broadcasting subscription recorded. Standby for orbital updates.', 'success');
      setNewsletterEmail('');
    } else {
      addToast('Email is already registered for standard transmissions.', 'info');
    }
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail || !contactMessage) {
      addToast('Please enter both email and message parameters.', 'error');
      return;
    }
    addToast('SMTP contact form transmitted successfully to Flight Command.', 'success');
    setContactEmail('');
    setContactSubject('');
    setContactMessage('');
  };

  const handleFavoriteCraftToggle = async (craftId: string) => {
    if (!currentUser) {
      addToast('Please sign in to favorite SpaceX technology craft.', 'info');
      return;
    }
    try {
      const updated = await toggleFavoriteSpacecraftDb(currentUser.favoriteSpacecraft || [], craftId);
      setCurrentUser(updated);
      addToast('Technology catalog favorites updated centrally.', 'success');
    } catch (err: any) {
      addToast(err?.message || 'Unable to update favorite spacecraft.', 'error');
    }
  };

  // Milestone list for About Page Timeline
  const companyMilestones = [
    { year: '2002', title: 'SpaceX Founded', text: 'Elon Musk establishes Space Exploration Technologies to make humanity multiplanetary.' },
    { year: '2008', title: 'Falcon 1 Orbit', text: 'First privately developed liquid-fuel rocket to reach orbit around Earth.' },
    { year: '2012', title: 'Dragon Docks ISS', text: 'First private commercial spacecraft to rendezvous and dock with the space station.' },
    { year: '2015', title: 'Booster Landing', text: 'Falcon 9 lands vertically back at Cape Canaveral, opening the era of reusability.' },
    { year: '2018', title: 'Falcon Heavy Maiden', text: 'Lifts Elon’s Tesla Roadster into heliocentric orbit, synchronous dual booster landings.' },
    { year: '2020', title: 'Crew Dragon Demo-2', text: 'Returns human astronaut launching capabilities to American soil.' },
    { year: '2024', title: 'Starship Mech Catch', text: 'Super Heavy booster caught by the Mechazilla mechanical launchpad arms.' }
  ];

  // Investment dynamic ROI calculation
  const getIndirectValuation = () => {
    // Basic compounding indirect returns mapping
    const base = investmentPrincipal;
    const rate = 0.18; // Expected SpaceX internal compounded growth
    const total = base * Math.pow(1 + rate, investmentYears);
    return total.toLocaleString(undefined, { maximumFractionDigits: 2 });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-orange-500/30 selection:text-orange-200 relative overflow-x-hidden">
      
      {/* Dynamic Cosmic Background glow rings */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-orange-500/[0.03] rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-blue-500/[0.03] rounded-full blur-[160px] pointer-events-none"></div>

      {/* Header bar Navigation */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          
          {/* Logo brand */}
          <div className="flex items-center gap-3 select-none cursor-pointer" onClick={() => setActiveTab('home')}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-500 to-red-500 flex items-center justify-center shadow-lg shadow-orange-500/15">
              <Rocket className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-black tracking-widest text-slate-100 flex items-center gap-1.5 font-mono">
                AETHERIS <span className="text-[10px] bg-orange-500/10 text-orange-400 px-1.5 py-0.5 rounded font-mono border border-orange-500/10 font-bold uppercase tracking-widest">SpaceX</span>
              </h1>
              <p className="text-[9px] text-slate-500 font-mono font-bold tracking-wide">
                ORBITAL DEPLOYMENT PORTAL
              </p>
            </div>
          </div>

          {/* Nav Links Desktop */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-950/40 p-1 rounded-xl border border-slate-900 text-xs">
            {([
              { id: 'home', label: 'Home' },
              { id: 'about', label: 'Timeline & Vision' },
              { id: 'missions', label: 'Missions Base' },
              { id: 'technology', label: 'Spacecraft Tech' },
              { id: 'investment', label: 'IPO Investment' },
              { id: 'crypto', label: 'Crypto Terminal' },
              { id: 'testimonials', label: 'Enterprise Case Studies' },
              { id: 'gallery', label: 'Space Gallery' },
              { id: 'contact', label: 'Flight Support' }
            ] as const).map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setShowUserDashboard(false);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  activeTab === tab.id && !showUserDashboard
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/10'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* User Session status */}
          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-2">
                {currentUser.role === 'super_admin' && (
                  <button
                    onClick={() => {
                      setActiveTab('home');
                      setShowUserDashboard(true);
                      setFlightDeckTab('admin');
                    }}
                    className="hidden sm:flex items-center gap-1 text-[10px] bg-red-500/15 text-red-400 font-mono font-bold border border-red-500/20 px-2 py-1 rounded hover:bg-red-500/25 transition-colors"
                  >
                    Director Console
                  </button>
                )}

                <button
                  onClick={() => setShowUserDashboard(!showUserDashboard)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border transition-all ${
                    showUserDashboard 
                      ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300' 
                      : 'bg-orange-500 hover:bg-orange-600 text-white shadow-md shadow-orange-500/20 border-orange-500'
                  }`}
                >
                  <img src={currentUser.photoURL || ''} alt="" className="w-5 h-5 rounded-full bg-slate-950" />
                  <span className="text-xs font-bold font-mono">
                    {showUserDashboard ? 'Public Portal' : 'Flight Deck'}
                  </span>
                </button>

                <button
                  onClick={handleLogout}
                  className="p-2 bg-slate-900 hover:bg-red-500/10 text-slate-400 hover:text-red-400 border border-slate-800 hover:border-red-500/20 rounded-xl transition-all"
                  title="Logout flight authorization"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setAuthInitialScreen('login');
                  setShowAuthModal(true);
                }}
                className="flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-orange-500/20 transition-all hover:scale-105 shrink-0"
              >
                <LockKeyhole className="w-3.5 h-3.5" />
                <span>Connect Flight Deck</span>
              </button>
            )}

            {/* Mobile menu toggle button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-800 transition-all focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile navigation menu drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="lg:hidden border-b border-slate-900 bg-slate-950/95 backdrop-blur-lg z-30 overflow-hidden"
          >
            <div className="px-6 py-4 flex flex-col gap-2">
              {([
                { id: 'home', label: 'Home', icon: Compass },
                { id: 'about', label: 'Timeline & Vision', icon: Calendar },
                { id: 'missions', label: 'Missions Base', icon: Globe },
                { id: 'technology', label: 'Spacecraft Tech', icon: Rocket },
                { id: 'investment', label: 'IPO Investment', icon: TrendingUp },
                { id: 'crypto', label: 'Crypto Terminal', icon: Coins },
                { id: 'testimonials', label: 'Enterprise Case Studies', icon: MessageSquare },
                { id: 'gallery', label: 'Space Gallery', icon: Image },
                { id: 'contact', label: 'Flight Support', icon: Phone }
              ] as const).map((tab) => {
                const IconComponent = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setShowUserDashboard(false);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl font-semibold transition-all text-xs ${
                      activeTab === tab.id && !showUserDashboard
                        ? 'bg-orange-500 text-white shadow-md shadow-orange-500/10'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900/50'
                    }`}
                  >
                    <IconComponent className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
              {!currentUser && (
                <button
                  onClick={() => {
                    setAuthInitialScreen('register');
                    setShowAuthModal(true);
                    setMobileMenuOpen(false);
                  }}
                  className="mt-2 flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-lg shadow-orange-500/20"
                >
                  <span>GET STARTED</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Sections */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full z-10 flex flex-col gap-10">
        
        {backendSyncError && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 text-xs text-red-200 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{backendSyncError}</span>
          </div>
        )}

        {/* Flight Deck Dashboard (Gated behind structured onboarding for standard users) */}
        {currentUser && showUserDashboard ? (
          !currentUser.onboardingCompleted && currentUser.role !== 'super_admin' ? (
            <OnboardingFlow
              currentUser={currentUser}
              onOnboardingComplete={async (updated) => {
                setCurrentUser(updated);
                setFlightDeckTab('overview');
                await refreshCentralSession();
              }}
              onLogout={handleLogout}
              onShowToast={addToast}
            />
          ) : (
          <div className="flex flex-col gap-8" id="user-dashboard-viewport">
            
            {/* Flight Deck Welcome Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/20 rounded-2xl p-6 backdrop-blur-md relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6 shadow-xl">
              <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
              <div className="flex items-center gap-4 relative z-10">
                <img src={currentUser.photoURL || ''} alt="" className="w-16 h-16 rounded-full border-2 border-orange-500 bg-slate-950 shadow-lg" />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-bold text-white">Welcome back, {currentUser.displayName || 'Commander'}!</h2>
                    <span className="text-[9px] font-mono uppercase bg-orange-500/20 text-orange-300 px-2 py-0.5 rounded border border-orange-500/30 font-bold">
                      {currentUser.role}
                    </span>
                    <span className="text-[9px] font-mono uppercase bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700 font-bold">
                      SIMULATED / DEMO DATA
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">Flight Command Console active. Available balance: ${(currentUser.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5 font-mono">Authenticated via {currentUser.providerId === 'google.com' ? 'Google SSO' : 'Email/Password'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 relative z-10">
                <button
                  onClick={() => setShowUserDashboard(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-700 transition-all flex items-center gap-2"
                >
                  <Compass className="w-4 h-4 text-orange-400" />
                  <span>Return to Public Homepage</span>
                </button>
              </div>
            </div>

            {/* Flight Deck Navigation Tabs */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-2.5 backdrop-blur-md overflow-x-auto">
              <div className="flex items-center gap-1.5 min-w-max">
                {([
                  { id: 'overview', label: 'Overview', icon: Compass },
                  { id: 'portfolio', label: 'My Portfolio', icon: DollarSign },
                  { id: 'funding', label: 'Funding Requests', icon: Plus },
                  { id: 'intelligence', label: 'Investment Intelligence', icon: TrendingUp },
                  { id: 'crypto', label: 'Crypto Terminal', icon: Coins },
                  { id: 'missions', label: 'Space Missions', icon: Globe },
                  { id: 'configurator', label: 'Spacecraft Configurator', icon: Rocket },
                  { id: 'analytics', label: 'Analytics', icon: Activity },
                  { id: 'history', label: 'Activity History', icon: Calendar },
                  { id: 'settings', label: 'Account Settings', icon: Settings },
                  ...(currentUser.role === 'super_admin' ? [{ id: 'admin', label: 'Director Console', icon: LockKeyhole }] : [])
                ] as const).map((tab) => {
                  const IconComp = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setFlightDeckTab(tab.id as any)}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        flightDeckTab === tab.id
                          ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                      }`}
                    >
                      <IconComp className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TAB 1: OVERVIEW */}
            {flightDeckTab === 'overview' && (
              <div className="flex flex-col gap-8">
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      <strong>[DEMO DATA — SIMULATED ACCOUNT]</strong> All new accounts start strictly at <strong>Available balance: $0.00</strong>. Real-money deposits, withdrawals, and live trading are disabled.
                    </span>
                  </div>
                  <button
                    onClick={() => setFlightDeckTab('funding')}
                    className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-bold text-[11px] shrink-0 transition-colors"
                  >
                    Request Simulated Funding
                  </button>
                </div>

                {/* Summary Quick Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Simulated Portfolio (DEMO)</span>
                      <h3 className="text-2xl font-black text-white font-mono mt-1">
                        ${(currentUser.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </h3>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono mt-3 font-bold flex items-center gap-1">
                      <span>+$0.00 (0.00%) simulated gain</span>
                    </span>
                  </div>

                  <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Available balance</span>
                      <h3 className="text-2xl font-black text-white font-mono mt-1">
                        ${(currentUser.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </h3>
                    </div>
                    <span className="text-[10px] text-orange-400 font-mono mt-3 font-bold">
                      {fundingRequests.filter(r => r.status === 'pending').length} Pending Funding Requests
                    </span>
                  </div>

                  <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Bookmarked Missions</span>
                      <h3 className="text-2xl font-black text-white font-mono mt-1">{currentUser.savedMissions.length} Active</h3>
                    </div>
                    <span className="text-[10px] text-sky-400 font-mono mt-3 font-bold">Telemetry Tracked</span>
                  </div>

                  <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Profile & Security</span>
                      <h3 className="text-lg font-bold text-emerald-400 font-mono mt-1">
                        {currentUser.role === 'super_admin' ? 'Super Admin' : currentUser.onboardingCompleted ? 'Onboarded Commander' : 'Pending Onboarding'}
                      </h3>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono mt-3 font-bold">
                      {currentUser.country || 'Verified Session'} • {currentUser.mfaEnabled ? 'MFA Armed' : 'Standard Auth'}
                    </span>
                  </div>
                </div>

                {/* Quick Action Jump Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div onClick={() => setFlightDeckTab('portfolio')} className="bg-slate-900/50 hover:bg-slate-900 border border-slate-800 hover:border-orange-500/50 rounded-2xl p-6 cursor-pointer transition-all group">
                    <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-400 mb-4 group-hover:scale-110 transition-transform">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-white">My Portfolio</h4>
                    <p className="text-xs text-slate-400 mt-1">Inspect your simulated account balance and allocation tracker.</p>
                  </div>

                  <div onClick={() => setFlightDeckTab('funding')} className="bg-slate-900/50 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-6 cursor-pointer transition-all group">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
                      <Plus className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-white">Funding Requests</h4>
                    <p className="text-xs text-slate-400 mt-1">Submit educational demo funding requests and read admin decisions.</p>
                  </div>

                  <div onClick={() => setFlightDeckTab('missions')} className="bg-slate-900/50 hover:bg-slate-900 border border-slate-800 hover:border-sky-500/50 rounded-2xl p-6 cursor-pointer transition-all group">
                    <div className="w-10 h-10 rounded-xl bg-sky-500/10 flex items-center justify-center text-sky-400 mb-4 group-hover:scale-110 transition-transform">
                      <Globe className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-white">Space Missions</h4>
                    <p className="text-xs text-slate-400 mt-1">Track live orbital trajectories and launch countdowns.</p>
                  </div>

                  <div onClick={() => setFlightDeckTab('configurator')} className="bg-slate-900/50 hover:bg-slate-900 border border-slate-800 hover:border-violet-500/50 rounded-2xl p-6 cursor-pointer transition-all group">
                    <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-400 mb-4 group-hover:scale-110 transition-transform">
                      <Rocket className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-white">Spacecraft Configurator</h4>
                    <p className="text-xs text-slate-400 mt-1">Customize booster stages, grid-fins, and heat shield ratios.</p>
                  </div>
                </div>

                {/* Bookmarks & Favorites Preview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-slate-900/30 border border-slate-850 p-5 rounded-2xl">
                    <h3 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider mb-4 flex items-center gap-1.5">
                      <Bookmark className="w-4 h-4 text-orange-500" />
                      Bookmarked Flight Missions
                    </h3>
                    {currentUser.savedMissions.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-8">No missions bookmarked yet. Explore Missions to bookmark.</p>
                    ) : (
                      <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto">
                        {missions.filter(m => currentUser.savedMissions.includes(m.id)).map(m => (
                          <div key={m.id} className="flex justify-between items-center text-xs p-2.5 bg-slate-950/60 border border-slate-900 rounded-lg">
                            <span className="font-semibold text-slate-200">{m.name}</span>
                            <span className="text-[9px] font-mono text-slate-500">{m.rocket}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-slate-900/30 border border-slate-850 p-5 rounded-2xl">
                    <h3 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider mb-4 flex items-center gap-1.5">
                      <Heart className="w-4 h-4 text-rose-500" />
                      Favorite Spacecraft & Tech
                    </h3>
                    {currentUser.favoriteSpacecraft.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-8">No favorited spacecraft. Use the Configurator to favorite items.</p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {currentUser.favoriteSpacecraft.map(id => (
                          <div key={id} className="flex justify-between items-center text-xs p-2.5 bg-slate-950/60 border border-slate-900 rounded-lg">
                            <span className="font-semibold text-slate-200 capitalize">{id} Spacecraft</span>
                            <span className="text-[9px] font-mono text-rose-400 font-bold uppercase">Fav</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: MY PORTFOLIO */}
            {flightDeckTab === 'portfolio' && (
              <div className="flex flex-col gap-8">
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-300">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span><strong>[DEMO DATA — SIMULATED PORTFOLIO]</strong>: All balances and simulated figures shown below are educational demo data only. Real-money deposits, withdrawals, and live trading are disabled.</span>
                  </div>
                  <button
                    onClick={() => setFlightDeckTab('funding')}
                    className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-bold text-[11px] shrink-0 transition-colors"
                  >
                    Open Funding Requests
                  </button>
                </div>

                {/* Portfolio Summary cards (Strictly derived from user's real/zero balance) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
                    <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Available Simulated Balance</span>
                    <h3 className="text-3xl font-black text-white font-mono mt-2">
                      ${(currentUser.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </h3>
                    <p className="text-xs text-slate-400 font-mono mt-1">
                      +$0.00 (0.00%) Synthetic Return — No fake profits generated
                    </p>
                  </div>
                  <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
                    <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Daily Performance (DEMO)</span>
                    <h3 className="text-3xl font-black text-slate-200 font-mono mt-2">0.00%</h3>
                    <p className="text-xs text-slate-400 font-mono mt-1">$0.00 past 24 hours</p>
                  </div>
                  <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
                    <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Demo Account Status</span>
                    <h3 className="text-2xl font-black text-orange-400 font-mono mt-2">
                      {(currentUser.balance || 0) > 0 ? 'Simulated Active' : 'Unfunded ($0.00)'}
                    </h3>
                    <p className="text-xs text-slate-400 font-mono mt-1">
                      {fundingRequests.filter(r => r.status === 'pending').length} request(s) pending Super Admin review
                    </p>
                  </div>
                </div>

                {/* Asset Allocation */}
                <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
                  <h3 className="text-sm font-bold text-white mb-4">Simulated Asset Allocation Breakdown (DEMO DATA)</h3>
                  {(currentUser.balance || 0) <= 0 ? (
                    <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-850 text-center flex flex-col items-center gap-3">
                      <p className="text-xs text-slate-300 font-semibold">
                        Available balance: $0.00 — No simulated allocations have been approved yet.
                      </p>
                      <p className="text-[11px] text-slate-500 max-w-md">
                        New accounts start strictly at $0.00. Submit a simulated funding request for Super Admin review if you need demo credits for educational portfolio exploration.
                      </p>
                      <button
                        onClick={() => setFlightDeckTab('funding')}
                        className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-colors"
                      >
                        Request Simulated Funding
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      <div>
                        <div className="flex justify-between text-xs font-mono mb-1">
                          <span className="text-slate-300">Approved Simulated Reserve (SIM-USD)</span>
                          <span className="text-orange-400 font-bold">
                            100% (${(currentUser.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                          </span>
                        </div>
                        <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                          <div className="bg-orange-500 h-full rounded-full" style={{ width: '100%' }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Simulated Portfolio Activity table (from real funding approvals only) */}
                <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
                  <h3 className="text-sm font-bold text-white mb-4">Simulated Allocation & Request Activity</h3>
                  {fundingRequests.length === 0 ? (
                    <p className="text-xs text-slate-500 font-mono py-4 text-center">
                      No funding requests or simulated credits recorded yet.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {fundingRequests.map((req) => (
                        <div key={req.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-950/60 border border-slate-850 rounded-xl text-xs">
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase ${
                              req.status === 'approved'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                                : req.status === 'rejected'
                                ? 'bg-red-500/15 text-red-400 border border-red-500/20'
                                : 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                            }`}>
                              {req.status}
                            </span>
                            <div>
                              <span className="font-semibold text-slate-200 block">{req.reason}</span>
                              {req.adminMessage && (
                                <span className="text-[10px] text-slate-400">Director note: {req.adminMessage}</span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="font-mono font-bold text-white">
                              ${req.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} SIM
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">
                              {new Date(req.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2B: FUNDING REQUESTS WORKFLOW */}
            {flightDeckTab === 'funding' && (
              <div className="flex flex-col gap-6">
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-mono font-bold uppercase text-amber-300">Educational / Demo Simulated Funding Only</p>
                    <p className="text-[11px] text-amber-100/80 mt-1 leading-relaxed">
                      Submitting a funding request does <strong>not</strong> transfer, deposit, or credit real money. All new accounts start with <strong>$0.00</strong>. Pending requests are reviewed by an authorized Super Admin inside the Director Console, who may approve or reject the simulated demo allocation with a message.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left: Balance & Submission Form */}
                  <div className="lg:col-span-5 flex flex-col gap-5">
                    <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6">
                      <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Available balance (SIMULATED / DEMO DATA)</span>
                      <h3 className="text-3xl font-black font-mono text-white mt-2">
                        ${(currentUser.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1 font-mono">
                        Read-only ledger • Editable only via Super Admin review
                      </p>
                    </div>

                    <form onSubmit={handleSubmitSimulatedFunding} className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 flex flex-col gap-4">
                      <div>
                        <h3 className="text-sm font-bold text-white">Submit Simulated Funding Request</h3>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Specify how much simulated USD demo credit you need for educational portfolio scenarios.
                        </p>
                      </div>

                      <div className="flex flex-col gap-1.5 text-xs">
                        <label className="font-semibold text-slate-300">Requested Simulated Amount ($ USD) *</label>
                        <input
                          type="number"
                          required
                          min={1}
                          max={1000000}
                          step="0.01"
                          placeholder="e.g. 5000"
                          value={fundingAmountInput}
                          onChange={(e) => setFundingAmountInput(e.target.value)}
                          className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-orange-500"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5 text-xs">
                        <label className="font-semibold text-slate-300">Educational Purpose / Justification *</label>
                        <textarea
                          required
                          rows={3}
                          maxLength={300}
                          placeholder="e.g. Practice aerospace portfolio allocation and Starlink simulator scenarios"
                          value={fundingReasonInput}
                          onChange={(e) => setFundingReasonInput(e.target.value)}
                          className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-orange-500"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submittingFunding}
                        className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-orange-500/20 transition-all disabled:opacity-50"
                      >
                        {submittingFunding ? 'Submitting Request...' : 'Submit Pending Request'}
                      </button>
                    </form>
                  </div>

                  {/* Right: Funding Request History & Admin Decisions */}
                  <div className="lg:col-span-7 bg-slate-900/40 border border-slate-800 rounded-2xl p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <h3 className="text-sm font-bold text-white">Funding Request History & Decisions</h3>
                        <p className="text-[11px] text-slate-400">Track status updates and messages from Flight Directors.</p>
                      </div>
                      <span className="text-[10px] font-mono bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-lg text-slate-400">
                        {fundingRequests.length} Total
                      </span>
                    </div>

                    {fundingRequests.length === 0 ? (
                      <div className="py-12 text-center text-xs text-slate-500 font-mono">
                        No simulated funding requests submitted yet. Submit a request on the left to queue it for Super Admin review.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3 max-h-[500px] overflow-y-auto pr-1">
                        {fundingRequests.map((req) => (
                          <div key={req.id} className="p-4 bg-slate-950/70 border border-slate-850 rounded-xl flex flex-col gap-2.5">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-black font-mono text-white">
                                    ${req.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} SIM
                                  </span>
                                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                                    DEMO DATA
                                  </span>
                                </div>
                                <p className="text-xs text-slate-300 mt-1">{req.reason}</p>
                              </div>
                              <span className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase border shrink-0 ${
                                req.status === 'approved'
                                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25'
                                  : req.status === 'rejected'
                                  ? 'bg-red-500/15 text-red-400 border-red-500/25'
                                  : 'bg-amber-500/15 text-amber-400 border-amber-500/25'
                              }`}>
                                {req.status}
                              </span>
                            </div>

                            {req.adminMessage && (
                              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px] text-slate-200">
                                <span className="text-[10px] font-mono uppercase text-orange-400 font-bold block mb-0.5">
                                  Administrator Decision Message {req.reviewedBy ? `(${req.reviewedBy})` : ''}:
                                </span>
                                {req.adminMessage}
                              </div>
                            )}

                            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-900">
                              <span>ID: {req.id}</span>
                              <span>
                                Submitted: {new Date(req.createdAt).toLocaleString()}
                                {req.reviewedAt ? ` • Reviewed: ${new Date(req.reviewedAt).toLocaleString()}` : ''}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: INVESTMENT INTELLIGENCE */}
            {flightDeckTab === 'intelligence' && (
              <div className="flex flex-col gap-8">
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 flex items-center justify-between text-xs text-blue-300">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-blue-400 shrink-0" />
                    <span><strong>[EDUCATIONAL MARKET RESEARCH & SIMULATION]</strong>: Educational market intelligence, asset comparisons, and risk glossary. Not real-money trading.</span>
                  </div>
                </div>

                {/* Watchlist */}
                <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h3 className="text-sm font-bold text-white">Crypto & Aerospace Market Watchlist</h3>
                    <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 font-bold">
                      SIMULATED BENCHMARK / DEMO DATA
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {[
                      { symbol: 'BTC', name: 'Bitcoin (Ref Sim)', price: '$94,210.50', change: '+3.42%' },
                      { symbol: 'ETH', name: 'Ethereum (Ref Sim)', price: '$3,450.80', change: '+2.15%' },
                      { symbol: 'SOL', name: 'Solana (Ref Sim)', price: '$198.40', change: '-0.74%' },
                      { symbol: 'SPX-SIM', name: 'SpaceX Equity Sim', price: '$420.00', change: '+5.60%' }
                    ].map((w, idx) => (
                      <div key={idx} className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl flex flex-col justify-between">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-xs font-bold text-white font-mono">{w.symbol}</span>
                            <p className="text-[10px] text-slate-400">{w.name}</p>
                          </div>
                          <span className={`text-[10px] font-mono font-bold ${w.change.startsWith('+') ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {w.change}
                          </span>
                        </div>
                        <h4 className="text-lg font-black text-white font-mono mt-4">{w.price}</h4>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Market news & educational explanations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-orange-400 uppercase font-bold">Research Brief</span>
                      <h4 className="text-base font-bold text-white mt-1">Pre-IPO Valuation Models & Reusable Boosters</h4>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                        SpaceX’s rapid launch cadence with Falcon 9 and Starship dramatically reduces cost-per-kilogram to orbit. Understanding payload demand elasticity is crucial for aerospace market analysis.
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono mt-4 block">Published by Flight Command Research</span>
                  </div>

                  <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-blue-400 uppercase font-bold">Risk Education</span>
                      <h4 className="text-base font-bold text-white mt-1">Volatility, Alpha, and Liquidity Terminology</h4>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                        Privately held space infrastructure investments carry unique liquidity timelines compared to public equities. Diversification across satellite broadband and heavy-lift logistics mitigates sector concentration risk.
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono mt-4 block">Educational Risk Glossary</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: CRYPTO TERMINAL */}
            {flightDeckTab === 'crypto' && (
              <CryptoDashboard currentUser={currentUser} onShowToast={addToast} onRefreshUser={refreshCentralSession} />
            )}

            {/* TAB 5: SPACE MISSIONS */}
            {flightDeckTab === 'missions' && (
              <MissionsMap 
                currentUser={currentUser} 
                onUpdateUserSession={setCurrentUser} 
                onShowToast={addToast} 
              />
            )}

            {/* TAB 6: SPACECRAFT CONFIGURATOR */}
            {flightDeckTab === 'configurator' && (
              <RocketConfigurator 
                onFavoriteToggle={handleFavoriteCraftToggle} 
                favorites={currentUser?.favoriteSpacecraft || []} 
              />
            )}

            {/* TAB 7: ANALYTICS */}
            {flightDeckTab === 'analytics' && (
              <div className="flex flex-col gap-8">
                <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] bg-sky-500/15 text-sky-400 px-2 py-0.5 rounded font-mono border border-sky-500/10 uppercase tracking-wider font-bold">
                      Orbital Telemetry Analytics
                    </span>
                    <span className="text-[10px] bg-amber-500/10 text-amber-300 px-2 py-0.5 rounded font-mono border border-amber-500/20 uppercase tracking-wider font-bold">
                      SIMULATED / DEMO TELEMETRY
                    </span>
                  </div>
                  <h2 className="text-xl font-bold tracking-tight text-white mt-2">Flight Operations Analytics</h2>
                  <p className="text-xs text-slate-400 mt-1">Simulated aerospace telemetry benchmarks and modeled mission statistics for educational exploration.</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
                    <div className="bg-slate-950/60 p-5 rounded-xl border border-slate-850">
                      <span className="text-[10px] text-slate-400 font-mono uppercase">Launch Success Rate (Sim)</span>
                      <h3 className="text-2xl font-black text-emerald-400 font-mono mt-1">98.4%</h3>
                      <p className="text-[10px] text-slate-500 mt-1">Modeled Orbit Cadence Benchmark</p>
                    </div>
                    <div className="bg-slate-950/60 p-5 rounded-xl border border-slate-850">
                      <span className="text-[10px] text-slate-400 font-mono uppercase">Booster Landing Streak (Sim)</span>
                      <h3 className="text-2xl font-black text-orange-400 font-mono mt-1">34 Landings</h3>
                      <p className="text-[10px] text-slate-500 mt-1">Simulated Drone Ship Recoveries</p>
                    </div>
                    <div className="bg-slate-950/60 p-5 rounded-xl border border-slate-850">
                      <span className="text-[10px] text-slate-400 font-mono uppercase">Starlink Constellation (Ref)</span>
                      <h3 className="text-2xl font-black text-blue-400 font-mono mt-1">4.8 Million</h3>
                      <p className="text-[10px] text-slate-500 mt-1">Reference Educational Dataset</p>
                    </div>
                    <div className="bg-slate-950/60 p-5 rounded-xl border border-slate-850">
                      <span className="text-[10px] text-slate-400 font-mono uppercase">Payload Tonnage (Sim)</span>
                      <h3 className="text-2xl font-black text-white font-mono mt-1">1,240 Tons</h3>
                      <p className="text-[10px] text-slate-500 mt-1">Simulated Mass Delivered</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 8: ACTIVITY HISTORY */}
            {flightDeckTab === 'history' && (
              <div className="flex flex-col gap-8">
                <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <h3 className="text-sm font-bold text-white">Account & Flight Deck Activity Audit Log</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">Centralized Firestore activity history synced across all your authenticated devices.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => refreshCentralSession()}
                      className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-orange-500/40 text-[11px] font-mono font-bold text-slate-300 hover:text-white transition-colors"
                    >
                      Refresh Central Logs
                    </button>
                  </div>
                  <div className="flex flex-col gap-2">
                    {activityLogs.length === 0 ? (
                      <div className="p-4 bg-slate-950/60 border border-slate-850 rounded-xl flex items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-bold text-white font-mono">ACCOUNT SESSION VERIFIED</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Authenticated centrally as {currentUser.email} • Available balance: ${(currentUser.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 shrink-0">{new Date(currentUser.createdAt).toLocaleString()}</span>
                      </div>
                    ) : (
                      activityLogs.map((log) => (
                        <div key={log.id} className="p-3.5 bg-slate-950/60 border border-slate-850 rounded-xl flex items-center justify-between gap-3 text-xs">
                          <div>
                            <p className="font-bold text-white font-mono">{log.action}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{log.details}</p>
                          </div>
                          <span className="text-[10px] font-mono text-slate-500 shrink-0">{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 9: ACCOUNT SETTINGS */}
            {flightDeckTab === 'settings' && (
              <div className="flex flex-col gap-8">
                {/* User Details & MFA */}
                <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row justify-between gap-6">
                  <div className="flex gap-4 items-center">
                    <img src={currentUser.photoURL || ''} alt="" className="w-16 h-16 rounded-full border border-slate-700 bg-slate-950" />
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-white">{currentUser.displayName}</h2>
                        <span className="text-[9px] font-mono uppercase bg-orange-500/15 text-orange-400 px-1.5 py-0.5 rounded border border-orange-500/10">
                          {currentUser.role}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 font-mono">{currentUser.email}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">Account Registered: {new Date(currentUser.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <div className="flex flex-col justify-center gap-3 border-t md:border-t-0 md:border-l border-slate-800/60 pt-4 md:pt-0 md:pl-6">
                    <div className="flex items-center justify-between gap-8">
                      <div>
                        <h4 className="text-xs font-bold text-slate-200">Optional MFA Auth Shield</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">Secures spaceflight coordinate grids.</p>
                      </div>
                      <button
                        onClick={async () => {
                          try {
                            const updated = await updateUserProfileSelfDb({ mfaEnabled: !currentUser.mfaEnabled });
                            setCurrentUser(updated);
                            await refreshCentralSession();
                            addToast(updated.mfaEnabled ? 'Multi-Factor Shield activated centrally.' : 'MFA disabled.', 'success');
                          } catch (err: any) {
                            addToast(err?.message || 'Failed to update MFA status.', 'error');
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                          currentUser.mfaEnabled
                            ? 'bg-emerald-500/15 border-emerald-500/20 text-emerald-400'
                            : 'bg-slate-950 border-slate-850 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {currentUser.mfaEnabled ? 'MFA: ARMED' : 'ARM MFA SHIELD'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-8 pt-2 border-t border-slate-800/50">
                      <div>
                        <h4 className="text-xs font-bold text-slate-200">Auth Token & Claims</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5">Force-refresh Firebase ID token permissions.</p>
                      </div>
                      <button
                        onClick={async () => {
                          try {
                            const refreshed = await refreshAuthSessionClaims();
                            if (refreshed) {
                              setCurrentUser(refreshed);
                              addToast(`Token refreshed. Verified role: ${refreshed.role}`, 'success');
                            } else {
                              addToast('No active Firebase session found.', 'info');
                            }
                          } catch (err: any) {
                            addToast(err?.message || 'Failed to refresh token.', 'error');
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-950 border border-slate-800 text-slate-300 hover:text-white hover:border-orange-500/40 transition-all"
                      >
                        Refresh Claims
                      </button>
                    </div>
                  </div>
                </div>

                {/* Onboarding Profile Summary, Account Level & Simulated Balance Policy */}
                <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Simulated Balance Card */}
                  <div className="lg:col-span-4 bg-slate-950/60 p-5 rounded-2xl border border-slate-850 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] text-slate-500 font-mono font-bold uppercase block tracking-wider">Available balance (DEMO)</span>
                          <h3 className="text-3xl font-black text-white font-mono mt-1.5 leading-none">
                            ${(currentUser.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </h3>
                        </div>
                        <div className="p-2.5 bg-orange-500/10 border border-orange-500/20 rounded-xl text-orange-400">
                          <DollarSign className="w-5 h-5" />
                        </div>
                      </div>

                      <div className="mt-6 border-t border-slate-900 pt-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400 font-medium">Account Security Level</span>
                          {currentUser.upgradeStatus === 'upgraded' ? (
                            <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-500/25 text-amber-400 border border-amber-500/30 uppercase">
                              ★ UPGRADED PRO
                            </span>
                          ) : currentUser.upgradeStatus === 'pending' ? (
                            <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-orange-500/15 text-orange-400 border border-orange-500/20 uppercase">
                              Upgrade Pending
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700 uppercase">
                              Standard Level
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          Real-money deposits, withdrawals, and live trading are disabled. Use the Funding Requests console to apply for simulated credits.
                        </p>
                      </div>
                    </div>

                    {currentUser.upgradeStatus === 'none' && (
                      <button
                        onClick={handleRequestUpgrade}
                        className="w-full mt-6 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-orange-500/15 transition-all text-center uppercase tracking-wider"
                      >
                        Request Account Upgrade
                      </button>
                    )}
                    {currentUser.upgradeStatus === 'pending' && (
                      <div className="w-full mt-6 py-2 bg-slate-900 text-slate-400 rounded-xl text-xs font-mono font-bold border border-slate-850 text-center uppercase tracking-wider">
                        Upgrade Request Pending Review
                      </div>
                    )}
                    {currentUser.upgradeStatus === 'upgraded' && (
                      <div className="w-full mt-6 py-2 bg-amber-500/10 text-amber-400 rounded-xl text-xs font-bold border border-amber-500/20 text-center uppercase tracking-wider flex items-center justify-center gap-1">
                        ★ Premium Tier Activated
                      </div>
                    )}
                  </div>

                  {/* Verified Onboarding & Profile Summary */}
                  <div className="lg:col-span-4 bg-slate-950/30 p-5 rounded-2xl border border-slate-850 flex flex-col justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-mono font-bold uppercase text-orange-400 tracking-wider border-b border-slate-850 pb-2 mb-3">
                        Onboarded Identity & Preferences
                      </h4>
                      <div className="flex flex-col gap-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Legal Name:</span>
                          <span className="text-white font-semibold">{currentUser.legalName || currentUser.displayName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Country:</span>
                          <span className="text-white font-semibold">{currentUser.country || 'Not provided'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">18+ Eligibility:</span>
                          <span className="text-emerald-400 font-mono font-bold">
                            {(currentUser.ageVerified18Plus || currentUser.dob) ? 'Verified' : 'N/A'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Focus Track:</span>
                          <span className="text-slate-200 capitalize">{currentUser.accountPreferences?.focusArea || 'missions'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Experience Level:</span>
                          <span className="text-slate-200 capitalize">{currentUser.accountPreferences?.experienceLevel || 'explorer'}</span>
                        </div>
                      </div>
                    </div>
                    {currentUser.privacyAcceptedAt && (
                      <div className="text-[10px] font-mono text-slate-500 bg-slate-950/60 p-2.5 rounded-lg border border-slate-900">
                        Privacy Notice Accepted: {new Date(currentUser.privacyAcceptedAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  {/* Simulated Funding Summary & Support */}
                  <div className="lg:col-span-4 bg-slate-950/30 p-5 rounded-2xl border border-slate-850 flex flex-col justify-between gap-4">
                    <div>
                      <h4 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider border-b border-slate-850 pb-2 mb-3">
                        Simulated Funding Summary
                      </h4>
                      <div className="flex flex-col gap-2 text-xs font-mono">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Pending Requests:</span>
                          <span className="text-amber-400 font-bold">{fundingRequests.filter(r => r.status === 'pending').length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Approved Demo Credits:</span>
                          <span className="text-emerald-400 font-bold">{fundingRequests.filter(r => r.status === 'approved').length}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFlightDeckTab('funding')}
                        className="w-full mt-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-colors"
                      >
                        Manage Funding Requests
                      </button>
                    </div>

                    <div className="text-[10px] text-slate-500 font-mono leading-relaxed bg-slate-950/40 p-2.5 rounded-lg border border-slate-900">
                      Support channels: {socials.whatsapp || 'Official Support'}
                    </div>
                  </div>
                </div>

                {/* Centralized Self-Service Profile & Preferences Editor */}
                <form
                  onSubmit={handleSaveSelfProfile}
                  className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 flex flex-col gap-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">Edit Profile & Account Preferences</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Updates are persisted centrally in Firestore and remain synced when signing in across devices.
                      </p>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold">
                      Centralized Cloud Sync
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-slate-400">Display Name</label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={profileDisplayName}
                        onChange={(e) => setProfileDisplayName(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-orange-500"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-slate-400">Country</label>
                      <input
                        type="text"
                        maxLength={80}
                        placeholder="e.g. United States"
                        value={profileCountry}
                        onChange={(e) => setProfileCountry(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-orange-500"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-slate-400">Focus Track</label>
                      <select
                        value={profileFocusArea}
                        onChange={(e) => setProfileFocusArea(e.target.value as any)}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-orange-500"
                      >
                        <option value="missions">Space Missions & Launches</option>
                        <option value="research">Crypto & Market Research</option>
                        <option value="portfolio">Simulated Portfolio Lab</option>
                        <option value="telemetry">Telemetry & Fleet Analytics</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="font-semibold text-slate-400">Experience Level</label>
                      <select
                        value={profileExperienceLevel}
                        onChange={(e) => setProfileExperienceLevel(e.target.value as any)}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-orange-500"
                      >
                        <option value="beginner">Beginner Explorer</option>
                        <option value="intermediate">Intermediate Analyst</option>
                        <option value="advanced">Advanced Commander</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={profileEmailAlerts}
                        onChange={(e) => setProfileEmailAlerts(e.target.checked)}
                        className="rounded border-slate-700 bg-slate-950 text-orange-500"
                      />
                      <span>Receive launch telemetry & funding decision email alerts</span>
                    </label>
                    <button
                      type="submit"
                      disabled={savingSelfProfile}
                      className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-orange-500/15 transition-all disabled:opacity-50"
                    >
                      {savingSelfProfile ? 'Saving Centrally...' : 'Save Profile Changes'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 10: DIRECTOR ADMIN CONSOLE (Super Admin only) */}
            {flightDeckTab === 'admin' && currentUser.role === 'super_admin' && (
              <AdminPanel 
                currentUser={currentUser} 
                onShowToast={addToast} 
              />
            )}
          </div>
          )
        ) : (
          <AnimatePresence mode="wait">
            
            {/* Tab 1: HOME PAGE */}
            {activeTab === 'home' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-16"
              >
                {/* Immersive cinematic hero panel */}
                <div className="relative rounded-3xl overflow-hidden border border-slate-900/80 aspect-[4/3] sm:aspect-[16/9] md:aspect-[21/9] min-h-[380px] sm:min-h-[350px] flex items-center justify-center">
                  
                  {/* Space Canvas rotating orbit backdrop */}
                  <div className="absolute inset-0 z-0 overflow-hidden">
                    <SpaceCanvas mode="earth" />
                  </div>

                  {/* High contrast overlay content */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent z-10"></div>
                  
                  <div className="relative z-20 text-center pl-2 pr-6 sm:px-6 max-w-2xl flex flex-col items-center select-none w-full">
                    <span className="text-[8px] sm:text-[9px] bg-orange-500/10 text-orange-400 px-3 py-1 rounded-full font-mono border border-orange-500/20 uppercase tracking-widest font-extrabold mb-3 sm:mb-4 animate-pulse">
                      Global Mission Countdown Active
                    </span>
                    <h1 className="text-2xl sm:text-3xl md:text-5xl font-extrabold tracking-tight text-white leading-tight px-2">
                      MAKING HUMANITY <br />
                      <span className="bg-gradient-to-r from-orange-400 via-red-500 to-amber-500 bg-clip-text text-transparent">
                        MULTIPLANETARY
                      </span>
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-300 mt-3 sm:mt-4 leading-relaxed max-w-md px-2">
                      Join the space flight commanders of tomorrow. Explore dynamic booster configurations, live telemetry maps, and indirect private company investment metrics.
                    </p>

                    {/* Quick call to actions */}
                    <div className="flex flex-col sm:flex-row gap-3 mt-6 sm:mt-8 w-full max-w-xs sm:max-w-none justify-center px-4 sm:px-0">
                      {!currentUser && (
                        <button
                          onClick={() => {
                            setAuthInitialScreen('register');
                            setShowAuthModal(true);
                          }}
                          className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white rounded-xl text-xs font-extrabold shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-1"
                        >
                          <span>GET STARTED</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => setActiveTab('technology')}
                        className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1 ${
                          !currentUser
                            ? 'bg-slate-950/70 hover:bg-slate-900 text-slate-200 border border-slate-700'
                            : 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/20'
                        }`}
                      >
                        <span>Interactive Configurator</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setActiveTab('missions')}
                        className="w-full sm:w-auto px-5 py-2.5 bg-slate-950/60 hover:bg-slate-900 text-slate-300 rounded-xl text-xs font-semibold border border-slate-800 transition-all flex items-center justify-center"
                      >
                        Telemetry Map Tracker
                      </button>
                    </div>
                  </div>
                </div>

                {/* Real-time Ticker Countdown timer section */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center bg-slate-900/30 border border-slate-900 p-6 rounded-3xl backdrop-blur-md relative overflow-hidden">
                  <div className="md:col-span-4">
                    <span className="text-[9px] text-orange-400 font-mono uppercase font-bold tracking-wider">Next Orbital Departure</span>
                    <h2 className="text-lg font-bold text-white mt-1">Artemis III Crew Transit</h2>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Counting down to lunar touchdown payload deployments using the Super Heavy launch tower mechanical chopsticks.
                    </p>
                  </div>

                  {/* Timer grid digits */}
                  <div className="md:col-span-8 grid grid-cols-4 gap-2 sm:gap-4 justify-center">
                    <div className="flex flex-col items-center">
                      <div className="w-full sm:w-16 h-14 sm:h-16 rounded-2xl bg-slate-950 border border-slate-850 flex items-center justify-center font-mono text-xl sm:text-3xl font-black text-white">
                        {countdownText.days}
                      </div>
                      <span className="text-[9px] sm:text-[10px] text-slate-500 font-mono mt-1 font-bold uppercase">DAYS</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-full sm:w-16 h-14 sm:h-16 rounded-2xl bg-slate-950 border border-slate-850 flex items-center justify-center font-mono text-xl sm:text-3xl font-black text-white">
                        {countdownText.hours}
                      </div>
                      <span className="text-[9px] sm:text-[10px] text-slate-500 font-mono mt-1 font-bold uppercase">HOURS</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-full sm:w-16 h-14 sm:h-16 rounded-2xl bg-slate-950 border border-slate-850 flex items-center justify-center font-mono text-xl sm:text-3xl font-black text-white">
                        {countdownText.minutes}
                      </div>
                      <span className="text-[9px] sm:text-[10px] text-slate-500 font-mono mt-1 font-bold uppercase">MINUTES</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-full sm:w-16 h-14 sm:h-16 rounded-2xl bg-slate-950 border border-slate-850 flex items-center justify-center font-mono text-xl sm:text-3xl font-black text-orange-400 animate-pulse">
                        {countdownText.seconds}
                      </div>
                      <span className="text-[9px] sm:text-[10px] text-slate-500 font-mono mt-1 font-bold uppercase">SECONDS</span>
                    </div>
                  </div>
                </div>

                {/* Newswire and Bulletins feeds */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {news.slice(0, 3).map((n) => (
                    <div key={n.id} className="bg-slate-900/20 border border-slate-900 rounded-2xl p-5 hover:border-slate-800 transition-all flex flex-col justify-between">
                      <div>
                        <div className="aspect-[16/10] w-full bg-slate-950 rounded-xl overflow-hidden border border-slate-850 mb-4">
                          <img src={n.imageUrl} alt="" className="w-full h-full object-cover opacity-80" />
                        </div>
                        <span className="text-[9px] font-mono text-orange-400 font-bold uppercase border border-orange-500/10 px-1.5 py-0.5 rounded bg-orange-500/5">
                          {n.category} Wire
                        </span>
                        <h3 className="text-sm font-bold text-slate-100 mt-2.5 leading-snug">{n.title}</h3>
                        <p className="text-xs text-slate-400 mt-2 leading-relaxed">{n.summary}</p>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500 mt-4 block">{new Date(n.date).toLocaleDateString()} — Newswire</span>
                    </div>
                  ))}
                </div>

                {/* Newsletter Subscription input panel */}
                <div className="bg-gradient-to-tr from-slate-900 to-slate-950 border border-slate-850 p-8 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6">
                  <div>
                    <h3 className="text-lg font-bold text-white">Subscribe to SpaceX Newswire Bulletin</h3>
                    <p className="text-xs text-slate-400 mt-1">Get real-time orbital dispatch alerts and Superheavy telemetry logs sent directly to your screen.</p>
                  </div>
                  <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                    <input
                      type="email"
                      required
                      placeholder="Insert email coordinate..."
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500 w-full sm:w-auto"
                    />
                    <button type="submit" className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-xl text-xs shrink-0 transition-colors w-full sm:w-auto">
                      Subscribe Channel
                    </button>
                  </form>
                </div>
              </motion.div>
            )}

            {/* Tab 2: ABOUT / TIMELINE PAGE */}
            {activeTab === 'about' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-16"
              >
                {/* Company Vision overview and leadership */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-5">
                    <span className="text-[10px] bg-orange-500/15 text-orange-400 px-2 py-0.5 rounded font-mono border border-orange-500/10 uppercase tracking-wider font-bold">
                      Visionary Horizon
                    </span>
                    <h2 className="text-2xl font-bold tracking-tight text-white mt-1">Establishing Life On Mars</h2>
                    <p className="text-xs text-slate-400 mt-4 leading-relaxed">
                      SpaceX is actively developing the spacecraft technology needed to ferry human crews, oxygen-extraction systems, solar arrays, and high-cadence communication relays to Mars.
                    </p>
                    <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                      Through reusable booster technology pioneered on the Falcon 9 and Starship configurations, launching orbital payloads has become highly economical, laying down the groundwork for humanity to survive as a multiplanetary species.
                    </p>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="aspect-video bg-slate-950 rounded-2xl overflow-hidden border border-slate-850 relative">
                      <SpaceCanvas mode="mars" />
                      <div className="absolute top-3 right-3 text-[9px] text-slate-400 font-mono bg-slate-950/80 px-2 py-1 rounded">
                        Simulated Mars Trajectory Model
                      </div>
                    </div>
                  </div>
                </div>

                {/* Milestone timeline slider */}
                <div className="bg-slate-900/20 border border-slate-900 rounded-3xl p-6">
                  <h3 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider mb-6 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-orange-500" />
                    Key Milestones Timeline
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
                    {/* Years Selector Column */}
                    <div className="md:col-span-4 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0 border-r-0 md:border-r border-slate-850/60 md:pr-4">
                      {companyMilestones.map((m, index) => (
                        <button
                          key={m.year}
                          onClick={() => setAboutActiveMilestone(index)}
                          className={`px-3 py-2 rounded-xl text-left font-mono font-bold text-xs transition-all flex items-center justify-between ${
                            aboutActiveMilestone === index
                              ? 'bg-orange-500/20 text-orange-400 border border-orange-500/20'
                              : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <span>{m.year} Milestone</span>
                          <span className="text-[10px] font-medium opacity-60">Epoch {index + 1}</span>
                        </button>
                      ))}
                    </div>

                    {/* Detailed Milestone Content */}
                    <div className="md:col-span-8 flex flex-col justify-center p-4">
                      <h4 className="text-sm font-black text-orange-400 font-mono uppercase tracking-wide">
                        Year Coordinates: {companyMilestones[aboutActiveMilestone].year}
                      </h4>
                      <h3 className="text-base font-bold text-white mt-1">
                        {companyMilestones[aboutActiveMilestone].title}
                      </h3>
                      <p className="text-xs text-slate-400 mt-3 leading-relaxed max-w-xl">
                        {companyMilestones[aboutActiveMilestone].text}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Reusable rocket visual stages */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="p-5 bg-slate-950/40 border border-slate-850 rounded-2xl">
                    <span className="text-xs font-bold text-orange-400 font-mono">Stage 01</span>
                    <h4 className="text-sm font-bold text-white mt-1.5">Boostback Burn</h4>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Following payload deployment separation, the booster executes a retro-burn flip to align trajectories back to landing zones.
                    </p>
                  </div>
                  <div className="p-5 bg-slate-950/40 border border-slate-850 rounded-2xl">
                    <span className="text-xs font-bold text-orange-400 font-mono">Stage 02</span>
                    <h4 className="text-sm font-bold text-white mt-1.5">Atmospheric Entry Guidance</h4>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Titanium grid fins articulate at high Mach speeds, guiding the massive fuselage safely through friction thermals.
                    </p>
                  </div>
                  <div className="p-5 bg-slate-950/40 border border-slate-850 rounded-2xl">
                    <span className="text-xs font-bold text-orange-400 font-mono">Stage 03</span>
                    <h4 className="text-sm font-bold text-white mt-1.5">Launchpad Catch Capture</h4>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Raptor engine clusters ignite retro landing thrust as mechanical chopsticks close around the booster to capture it securely.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Tab 3: MISSIONS MAP & REGISTRY TRACKER */}
            {activeTab === 'missions' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col gap-6"
              >
                <div className="border-b border-slate-900 pb-4">
                  <span className="text-[10px] bg-sky-500/15 text-sky-400 px-2 py-0.5 rounded font-mono border border-sky-500/10 uppercase tracking-wider font-bold">
                    Tactical Network
                  </span>
                  <h2 className="text-xl font-bold tracking-tight text-white mt-1">Missions Telemetry & Video Archives</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Explore active flight trajectories on the tactical radar map, and play archived liftoff recordings.</p>
                </div>

                <MissionsMap 
                  currentUser={currentUser} 
                  onUpdateUserSession={setCurrentUser} 
                  onShowToast={addToast} 
                />
              </motion.div>
            )}

            {/* Tab 4: TECHNOLOGY CONFIGURATOR */}
            {activeTab === 'technology' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col gap-6"
              >
                <div className="border-b border-slate-900 pb-4">
                  <span className="text-[10px] bg-orange-500/15 text-orange-400 px-2 py-0.5 rounded font-mono border border-orange-500/10 uppercase tracking-wider font-bold">
                    Aerospace CAD
                  </span>
                  <h2 className="text-xl font-bold tracking-tight text-white mt-1">Spacecraft Tech & Configurator</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Inspect physical and thermal specifications of operational vehicles. Toggle custom grid-fins, engine counts, and carbon hex shield panels.</p>
                </div>

                <RocketConfigurator 
                  onFavoriteToggle={handleFavoriteCraftToggle} 
                  favorites={currentUser?.favoriteSpacecraft || []} 
                />
              </motion.div>
            )}

            {/* Tab 5: INVESTMENT IPO GUIDE & COMPENSATOR */}
            {activeTab === 'investment' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-10"
              >
                <div className="border-b border-slate-900 pb-4">
                  <span className="text-[10px] bg-orange-500/15 text-orange-400 px-2 py-0.5 rounded font-mono border border-orange-500/10 uppercase tracking-wider font-bold">
                    IPO Guide Coordinates
                  </span>
                  <h2 className="text-xl font-bold tracking-tight text-white mt-1">SpaceX Investment & Valuations</h2>
                  <p className="text-xs text-slate-400 mt-0.5">SpaceX is currently a privately held corporation. Learn about indirect options and calculate simulated growth curves.</p>
                </div>

                {/* ROI valuation compounding calculator */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                  <div className="lg:col-span-5 bg-slate-900/40 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
                    <div className="flex flex-col gap-4">
                      <h3 className="text-xs font-bold text-slate-300 font-mono uppercase tracking-wider border-b border-slate-800/80 pb-2 flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-orange-500" />
                        Indirect Returns Simulator
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Compounding growth estimator assuming a theoretical 18% annual capital appreciation rate across SpaceX’s pre-IPO operations.
                      </p>

                      <div className="flex flex-col gap-2 mt-4 text-xs">
                        <div className="flex justify-between items-center">
                          <label className="font-semibold text-slate-400">Principal Investment ($)</label>
                          <span className="font-bold font-mono text-orange-400">${investmentPrincipal.toLocaleString()}</span>
                        </div>
                        <input
                          type="range"
                          min="1000"
                          max="100000"
                          step="1000"
                          value={investmentPrincipal}
                          onChange={(e) => setInvestmentPrincipal(Number(e.target.value))}
                          className="w-full accent-orange-500"
                        />
                      </div>

                      <div className="flex flex-col gap-2 mt-2 text-xs">
                        <div className="flex justify-between items-center">
                          <label className="font-semibold text-slate-400">Years Coordinate Period</label>
                          <span className="font-bold font-mono text-orange-400">{investmentYears} Years</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="15"
                          value={investmentYears}
                          onChange={(e) => setInvestmentYears(Number(e.target.value))}
                          className="w-full accent-orange-500"
                        />
                      </div>
                    </div>

                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 mt-6 text-center">
                      <span className="text-[9px] text-slate-500 font-mono font-bold uppercase">ESTIMATED COMPOUNDED VALUE</span>
                      <p className="text-xl font-extrabold text-emerald-400 font-mono mt-1">${getIndirectValuation()}</p>
                    </div>
                  </div>

                  {/* Private vs Public educational details */}
                  <div className="lg:col-span-7 flex flex-col gap-6">
                    <div className="bg-slate-950/40 border border-slate-850 rounded-2xl p-5">
                      <h4 className="text-sm font-bold text-slate-200">How to Invest in SpaceX Indirectly?</h4>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                        Because SpaceX is private, ordinary retail investors cannot buy shares directly on public stock exchanges like Nasdaq. However, accredited investors can access shares through private placement platforms.
                      </p>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                        Alternatively, retail investors can purchase stakes in publicly traded companies that own significant private equity inside SpaceX (e.g., Alphabet Inc. / Google owns ~10% of SpaceX shares).
                      </p>
                    </div>

                    <div className="bg-amber-500/5 border border-amber-500/20 p-5 rounded-2xl flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-amber-400">Accredited Disclaimer</h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
                          Aerospace pre-IPO investments carry exceptional liquidity risk and high capital requirements. This information represents educational insights and does not constitute official financial advisory coordinates.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CENTRALIZED ELIGIBILITY & ONBOARDING GATE */}
                <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-6">
                  <div className="flex items-center gap-2 pb-4 border-b border-slate-800">
                    <ShieldCheck className="w-5 h-5 text-red-500" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-200">Account Verification &amp; Eligibility Status</h3>
                      <p className="text-xs text-slate-400 font-sans">Centralized eligibility verification and simulated educational balance access.</p>
                    </div>
                  </div>

                  {!currentUser ? (
                    <div className="py-8 flex flex-col items-center text-center max-w-md mx-auto">
                      <Lock className="w-8 h-8 text-slate-600 mb-3" />
                      <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-wider">Access Eligibility &amp; Onboarding Gate</h4>
                      <p className="text-xs text-slate-500 mt-2 leading-relaxed font-sans">
                        Create your account or sign in to complete privacy-protected age and eligibility verification inside your Flight Deck.
                      </p>

                      <button
                        type="button"
                        onClick={handleGoogleInvestorSignIn}
                        className="mt-6 w-full py-2.5 px-4 bg-white hover:bg-slate-100 text-slate-900 rounded-lg text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2 hover:shadow-lg focus:outline-none cursor-pointer"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24">
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                          />
                        </svg>
                        Continue with Google SSO
                      </button>

                      <p className="text-[10px] text-slate-500 mt-3 font-mono">
                        Or{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setAuthInitialScreen('register');
                            setShowAuthModal(true);
                          }}
                          className="text-red-400 hover:underline"
                        >
                          register or sign in with email &amp; password
                        </button>
                      </p>
                    </div>
                  ) : (
                    <div className="py-6">
                      <div className={`p-4 rounded-xl mb-6 border font-sans ${
                        currentUser.investorStatus === 'approved'
                          ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400'
                          : currentUser.investorStatus === 'rejected'
                          ? 'bg-red-500/5 border-red-500/20 text-red-400'
                          : 'bg-amber-500/5 border-amber-500/20 text-amber-400'
                      }`}>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold uppercase">
                          <span>Onboarding Status:</span>
                          <span>{currentUser.onboardingCompleted ? 'COMPLETED' : 'PENDING ONBOARDING'}</span>
                          <span>•</span>
                          <span>Verification:</span>
                          <span className="underline">{currentUser.investorStatus || 'STANDARD ELIGIBILITY'}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                          Sensitive personal details collected during onboarding are minimized and encrypted at rest on the backend server. Real-money deposits, withdrawals, and live share purchases are disabled.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-950/40 p-5 rounded-xl border border-slate-850 text-xs font-mono">
                        <div className="flex flex-col gap-1.5 text-slate-300">
                          <p className="text-[9px] text-slate-500 font-bold uppercase mb-1">Centralized Account Summary</p>
                          <p>Account Holder: <span className="text-white font-sans font-semibold">{currentUser.legalName || currentUser.displayName}</span></p>
                          <p>Country: <span className="text-white">{currentUser.country || 'Not provided'}</span></p>
                          <p>18+ Age Verification: <span className="text-emerald-400">{(currentUser.ageVerified18Plus || currentUser.dob) ? 'Verified' : 'Pending Onboarding'}</span></p>
                        </div>

                        <div className="flex flex-col gap-1.5 text-slate-300">
                          <p className="text-[9px] text-slate-500 font-bold uppercase mb-1">Simulated Balance &amp; Compliance</p>
                          <p>Available Balance (DEMO): <span className="text-emerald-400 font-bold">${(currentUser.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></p>
                          <p>Compliance Address: <span className="text-white">{currentUser.hasComplianceAddress || currentUser.residentialAddress ? 'Encrypted & On File' : 'Not Required'}</span></p>
                          <p>Financial Eligibility: <span className="text-white">{currentUser.hasFinancialEligibility || currentUser.annualIncome ? 'Encrypted & On File' : 'Not Required'}</span></p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3 mt-6">
                        <button
                          type="button"
                          onClick={() => {
                            setShowUserDashboard(true);
                            setFlightDeckTab(currentUser.onboardingCompleted ? 'settings' : 'overview');
                          }}
                          className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold font-mono transition-all cursor-pointer"
                        >
                          {currentUser.onboardingCompleted ? 'Open Flight Deck Settings' : 'Complete Structured Onboarding'}
                        </button>
                        {currentUser.onboardingCompleted && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowUserDashboard(true);
                              setFlightDeckTab('funding');
                            }}
                            className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-white border border-slate-800 rounded-lg text-xs font-bold font-mono transition-all cursor-pointer"
                          >
                            Request Simulated Funding
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Tab 6: ENTERPRISE TESTIMONIALS */}
            {activeTab === 'testimonials' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-10"
              >
                <div className="border-b border-slate-900 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] bg-orange-500/15 text-orange-400 px-2 py-0.5 rounded font-mono border border-orange-500/10 uppercase tracking-wider font-bold">
                      Case Studies
                    </span>
                    <h2 className="text-xl font-bold tracking-tight text-white mt-1">Client Stories & Starlink Studies</h2>
                    <p className="text-xs text-slate-400 mt-0.5">Learn how NASA, SES, and T-Mobile leverage high-cadence SpaceX telemetry systems.</p>
                  </div>

                  {/* Filter tabs */}
                  <div className="flex gap-1 bg-slate-950 p-1 rounded-xl border border-slate-850">
                    {(['all', 'starlink', 'commercial', 'scientific'] as const).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setTestimonialCategory(cat)}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold capitalize transition-all ${
                          testimonialCategory === cat ? 'bg-orange-500 text-white' : 'text-slate-400'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {testimonials.filter(t => testimonialCategory === 'all' || t.category === testimonialCategory).map((t) => (
                    <div key={t.id} className="bg-slate-900/20 border border-slate-900 rounded-2xl p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-4">
                          <img src={t.logo} alt="" className="w-8 h-8 rounded bg-slate-950 border border-slate-800" />
                          <div>
                            <h4 className="text-xs font-bold text-white">{t.client}</h4>
                            <span className="text-[9px] font-mono text-slate-500 uppercase">{t.category} Partner</span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-400 italic leading-relaxed">
                          "{t.quote}"
                        </p>
                      </div>

                      <div className="border-t border-slate-800/40 pt-3 mt-4 text-xs">
                        <p className="font-bold text-slate-200">{t.author}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{t.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Tab 7: PHOTO & VIDEO GALLERY */}
            {activeTab === 'gallery' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-10"
              >
                <div className="border-b border-slate-900 pb-4">
                  <span className="text-[10px] bg-orange-500/15 text-orange-400 px-2 py-0.5 rounded font-mono border border-orange-500/10 uppercase tracking-wider font-bold">
                    Visual Archive
                  </span>
                  <h2 className="text-xl font-bold tracking-tight text-white mt-1">Multi-angle Space Launch Gallery</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Archived high-resolution images mapping actual booster re-entries and Falcon Heavy liftoff bursts.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {gallery.map((g) => (
                    <div key={g.id} className="group relative bg-slate-900/30 border border-slate-900 rounded-2xl overflow-hidden aspect-video">
                      <img 
                        src={g.url} 
                        alt={g.title} 
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-80" 
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent flex items-end p-4">
                        <div>
                          <span className="text-[9px] font-mono text-orange-400 uppercase tracking-widest">{g.category}</span>
                          <h4 className="text-xs font-bold text-white mt-0.5">{g.title}</h4>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Tab 8: CONTACT / OFFICES PAGE */}
            {activeTab === 'contact' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-10"
              >
                <div className="border-b border-slate-900 pb-4">
                  <span className="text-[10px] bg-orange-500/15 text-orange-400 px-2 py-0.5 rounded font-mono border border-orange-500/10 uppercase tracking-wider font-bold">
                    Communication channels
                  </span>
                  <h2 className="text-xl font-bold tracking-tight text-white mt-1">Contact Flight Command & Offices</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Transmit an official corporate support request directly to our secure ground-station queues.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                  {/* Contact form left */}
                  <form onSubmit={handleContactSubmit} className="lg:col-span-5 bg-slate-900/30 border border-slate-850 p-6 rounded-2xl flex flex-col gap-4">
                    <h3 className="text-xs font-bold text-slate-300 font-mono uppercase tracking-wider border-b border-slate-800/80 pb-2">
                      Submit Telemetry Query Form
                    </h3>

                    <div className="flex flex-col gap-1.5 text-xs">
                      <label className="font-semibold text-slate-400">Communication Subject</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Starlink enterprise broadband inquiry"
                        value={contactSubject}
                        onChange={(e) => setContactSubject(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 text-xs">
                      <label className="font-semibold text-slate-400">Return Email Coordinate</label>
                      <input
                        type="email"
                        required
                        placeholder="coordinators@yourfirm.com"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 text-xs">
                      <label className="font-semibold text-slate-400">Inquiry Message Context</label>
                      <textarea
                        required
                        rows={4}
                        placeholder="Type parameters of inquiry..."
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500"
                      />
                    </div>

                    <button type="submit" className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-orange-500/15 transition-colors">
                      Transmit ground-station message
                    </button>
                  </form>

                  {/* Office coordinates right */}
                  <div className="lg:col-span-7 flex flex-col gap-6">
                    {/* Live Support Gateways */}
                    <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 shadow-lg shadow-orange-500/[0.02]">
                      <h4 className="text-xs font-mono font-bold uppercase text-red-400 tracking-wider">Official Live Support Gateways</h4>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        Connect with flight command specialists via live, secure broadcast links. Updated instantly by SpaceX Command.
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                        <a 
                          href={socials.telegram || "https://t.me/SpaceX_Official"} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="p-3.5 bg-sky-500/10 border border-sky-500/20 hover:bg-sky-500/20 rounded-xl flex flex-col justify-between transition-all cursor-pointer group"
                        >
                          <span className="text-[10px] font-bold font-mono text-sky-400 uppercase tracking-widest block">TELEGRAM BROADCAST</span>
                          <span className="text-xs font-bold text-white mt-1 group-hover:underline block">Official Channel →</span>
                        </a>

                        <a 
                          href={socials.whatsapp || "https://wa.me/18149898958"} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 rounded-xl flex flex-col justify-between transition-all cursor-pointer group"
                        >
                          <span className="text-[10px] font-bold font-mono text-emerald-400 uppercase tracking-widest block">WHATSAPP SUPPORT</span>
                          <span className="text-xs font-bold text-white mt-1 group-hover:underline block">Direct Secure Chat →</span>
                        </a>

                        <a 
                          href="tel:+18149898958" 
                          className="p-3.5 bg-orange-500/10 border border-orange-500/20 hover:bg-orange-500/20 rounded-xl flex flex-col justify-between transition-all cursor-pointer group"
                        >
                          <span className="text-[10px] font-bold font-mono text-orange-400 uppercase tracking-widest block">VOICE HOTLINE</span>
                          <span className="text-xs font-bold text-white mt-1 group-hover:underline block">+1 (814) 989-8958 →</span>
                        </a>
                      </div>
                    </div>

                    <div className="bg-slate-950/40 border border-slate-850 rounded-2xl p-5">
                      <h4 className="text-xs font-mono font-bold uppercase text-orange-400 tracking-wider">SpaceX Headquarters</h4>
                      <p className="text-sm font-bold text-white mt-1">Hawthorne, California</p>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                        1 Rocket Road, Hawthorne, CA 90250. This state-of-the-art facility compiles both the tooling arrays and composite fuel cell components of active Falcon 9 rockets.
                      </p>
                    </div>

                    <div className="bg-slate-950/40 border border-slate-850 rounded-2xl p-5">
                      <h4 className="text-xs font-mono font-bold uppercase text-orange-400 tracking-wider">Launch Operations Facility</h4>
                      <p className="text-sm font-bold text-white mt-1">Boca Chica, Texas (Starbase)</p>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                        SpaceX’s primary Starship assembly and research complex located on the Gulf Coast. Super Heavy orbital launch mounts are located on site.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Tab 9: CRYPTOCURRENCY TRADING TERMINAL */}
            {activeTab === 'crypto' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="w-full"
              >
                <CryptoDashboard 
                  currentUser={currentUser} 
                  onShowToast={addToast} 
                  onRefreshUser={refreshCentralSession} 
                />
              </motion.div>
            )}

          </AnimatePresence>
        )}

      </main>

      {/* Footer system status bar */}
      <footer className="border-t border-slate-900/60 bg-slate-950 py-6 text-center text-[11px] text-slate-500 z-10 flex flex-col md:flex-row items-center justify-between px-10 gap-3">
        <p className="font-mono">
          Aetheris SpaceX Portal © {new Date().getFullYear()} — Built on high-performance Client APIs
        </p>
        <div className="flex gap-4 text-xs font-mono">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            GROUND_STATION_CONNECT: TRUE
          </span>
          <span className="text-slate-600">|</span>
          <span>LAT_TX: 25.9912° N</span>
        </div>
      </footer>

      {/* Auth modal overlay */}
      <AnimatePresence>
        {showAuthModal && (
          <AuthModal 
            isOpen={showAuthModal} 
            initialScreen={authInitialScreen}
            onClose={() => setShowAuthModal(false)} 
            onAuthSuccess={handleAuthSuccess} 
            onShowToast={addToast} 
          />
        )}
      </AnimatePresence>

      {/* Toasts alerting container */}
      <div id="toasts-container" className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 w-full max-w-sm pointer-events-none select-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <div key={toast.id} className="pointer-events-auto">
              <Toast
                id={toast.id}
                message={toast.message}
                type={toast.type}
                onClose={removeToast}
              />
            </div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
}
