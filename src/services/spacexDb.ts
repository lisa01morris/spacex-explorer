import {
  SpaceXUser,
  AccountPreferences,
  Mission,
  Testimonial,
  SpaceNews,
  GalleryItem,
  ActivityLog,
  NewsletterSubscriber,
  RocketSpec,
  FundingRecord,
  SimulatedFundingRequest,
  UserRole,
} from '../types/spacex';

import {
  auth,
  loginUser,
  registerUser,
  loginWithGoogle,
  logoutUser,
  resetPassword,
  getCurrentFirebaseToken,
  buildProfileFromFirebaseUser,
  isFirebaseConfigured,
  type UserProfile,
} from '../firebase';

// Public non-sensitive catalog / UI settings keys ONLY
const MISSIONS_KEY = 'spacex_portal_missions';
const TESTIMONIALS_KEY = 'spacex_portal_testimonials';
const NEWS_KEY = 'spacex_portal_news';
const GALLERY_KEY = 'spacex_portal_gallery';
const SUBSCRIBERS_KEY = 'spacex_portal_subscribers';
const SOCIAL_SETTINGS_KEY = 'spacex_portal_social_settings';

// Legacy sensitive keys that must be purged and NEVER used for account/financial persistence
const LEGACY_SENSITIVE_KEYS = [
  'spacex_portal_users',
  'spacex_portal_current_user',
  'spacex_portal_logs',
  'spacex_portal_audit_logs',
  'spacex_portal_funding_records',
  'spacex_portal_funding_requests',
  'spacex_portal_withdrawals',
];

export function purgeLegacySensitiveLocalStorage() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  for (const key of LEGACY_SENSITIVE_KEYS) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  }
}

// --- PUBLIC CATALOG SEED DATA (Non-user public display content) ---

const SEED_ROCKETS: RocketSpec[] = [
  {
    id: 'starship',
    name: 'Starship',
    height: '121 m / 397 ft',
    diameter: '9 m / 29.5 ft',
    mass: '5,000,000 kg / 11,000,000 lbs',
    thrust: '74,000 kN / 16,600,000 lbf',
    stages: 2,
    payloadToLeo: '150 - 250 t (fully reusable)',
    costPerLaunch: '$10,000,000 (Targeted)',
    description:
      'SpaceX’s Starship spacecraft and Super Heavy rocket represent a fully reusable transportation system designed to carry both crew and cargo to Earth orbit, the Moon, Mars, and beyond. It is the most powerful launch vehicle ever developed.',
    image: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'falcon9',
    name: 'Falcon 9',
    height: '70 m / 229.6 ft',
    diameter: '3.7 m / 12 ft',
    mass: '549,054 kg / 1,207,920 lbs',
    thrust: '7,607 kN / 1,710,000 lbf',
    stages: 2,
    payloadToLeo: '22,800 kg / 50,265 lbs',
    costPerLaunch: '$67,000,000',
    description:
      'Falcon 9 is a reusable, two-stage rocket designed and manufactured by SpaceX for the reliable and safe transport of people and payloads into Earth orbit and beyond. It is the world’s first orbital class reusable rocket.',
    image: 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'falconheavy',
    name: 'Falcon Heavy',
    height: '70 m / 229.6 ft',
    diameter: '12.2 m / 39.9 ft',
    mass: '1,420,788 kg / 3,125,735 lbs',
    thrust: '22,819 kN / 5,130,000 lbf',
    stages: 2,
    payloadToLeo: '63,800 kg / 140,660 lbs',
    costPerLaunch: '$97,000,000',
    description:
      'Falcon Heavy is composed of three Falcon 9 nine-engine cores whose 27 Merlin engines together generate more than 5 million pounds of thrust at liftoff, equal to approximately eighteen 747 aircraft. It is one of the most capable rockets in operation.',
    image: 'https://images.unsplash.com/photo-1628126235206-5260b9ea6441?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'dragon',
    name: 'Dragon',
    height: '8.1 m / 26.6 ft',
    diameter: '4 m / 13 ft',
    mass: '6,000 kg / 13,228 lbs (empty)',
    thrust: '54 kN / 12,140 lbf (16 Draco engines)',
    stages: 1,
    payloadToLeo: '6,000 kg / 13,228 lbs',
    costPerLaunch: 'Contract-based transport',
    description:
      'The Dragon spacecraft is capable of carrying up to 7 passengers to and from Earth orbit, and beyond. It is the only spacecraft currently flying that is capable of returning significant amounts of cargo to Earth, and the first private spacecraft to take humans to the ISS.',
    image: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80',
  },
];

const SEED_MISSIONS: Mission[] = [
  {
    id: 'ms-01',
    name: 'Artemis III Crewed Moon Transit',
    date: '2026-11-20T14:30:00Z',
    rocket: 'Starship HLS',
    payload: 'Orion Crew Module & Lunar Habitat',
    orbit: 'Lunar Orbit & Surface Touchdown',
    customer: 'NASA Explorers Program',
    status: 'upcoming',
    launchSite: 'Starbase Pad A, Boca Chica, Texas',
    details:
      'The historic Artemis III mission will land the first humans near the Lunar South Pole using SpaceX’s Starship Human Landing System (HLS). Telemetry streams and communications arrays are operating in premium standby.',
    image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=800&q=80',
    latitude: 25.9912,
    longitude: -97.1555,
  },
  {
    id: 'ms-02',
    name: 'Starlink Flight Group 12-4',
    date: '2026-07-04T08:15:00Z',
    rocket: 'Falcon 9 Block 5',
    payload: '23 Starlink v2 Mini Satellites',
    orbit: 'Low Earth Orbit (LEO)',
    customer: 'SpaceX Starlink Internet Corp',
    status: 'upcoming',
    launchSite: 'SLC-40, Cape Canaveral, Florida',
    details:
      'Deployment of another key cluster of Starlink v2 Mini satellites, increasing direct-to-cell capabilities and low-latency broadband coverage across maritime and remote arctic sectors.',
    image: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80',
    latitude: 28.5619,
    longitude: -80.5774,
  },
  {
    id: 'ms-03',
    name: 'Polaris Dawn II Orbital Apex',
    date: '2026-09-12T19:00:00Z',
    rocket: 'Falcon 9 / Crew Dragon',
    payload: 'Commercial Research Astronauts',
    orbit: 'High Altitude Elliptical Orbit',
    customer: 'Polaris Program',
    status: 'upcoming',
    launchSite: 'LC-39A, Kennedy Space Center, Florida',
    details:
      'This mission seeks to reach the highest Earth orbit flown since the Apollo program, testing modular extravehicular suits and validating laser-based space communications via the Starlink constellation.',
    image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
    latitude: 28.6082,
    longitude: -80.6041,
  },
  {
    id: 'ms-04',
    name: 'Psyche Deep Space Asteroid Intercept',
    date: '2023-10-13T14:19:00Z',
    rocket: 'Falcon Heavy',
    payload: 'NASA Psyche Multispectral Imager',
    orbit: 'Heliocentric Mars-Crossing Orbit',
    customer: 'NASA Jet Propulsion Laboratory',
    status: 'completed',
    launchSite: 'LC-39A, Kennedy Space Center, Florida',
    videoUrl: 'https://www.youtube.com/watch?v=Xh0mE7S4v_8',
    details:
      'A beautiful and successful launch sending the NASA Psyche probe on its long journey to the metal-rich asteroid Psyche orbiting the Sun between Mars and Jupiter. Both side boosters returned to landing zones 1 & 2 in perfect synchrony.',
    image: 'https://images.unsplash.com/photo-1517976487492-5750f3195933?auto=format&fit=crop&w=800&q=80',
    latitude: 28.6082,
    longitude: -80.6041,
  },
  {
    id: 'ms-05',
    name: 'Crew-8 International Space Station Docking',
    date: '2024-03-03T03:53:00Z',
    rocket: 'Falcon 9 & Crew Dragon Endeavour',
    payload: 'ISS Expedition 71 Science Crew',
    orbit: 'LEO / ISS Rendezvous',
    customer: 'NASA Commercial Crew Program',
    status: 'completed',
    launchSite: 'LC-39A, Kennedy Space Center, Florida',
    videoUrl: 'https://www.youtube.com/watch?v=UscfD_1fE4s',
    details:
      'Crew Dragon safely delivered four astronauts to the International Space Station. The booster successfully performed its landing burn on the drone ship "Just Read the Instructions" in the Atlantic Ocean.',
    image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=800&q=80',
    latitude: 28.6082,
    longitude: -80.6041,
  },
];

const SEED_TESTIMONIALS: Testimonial[] = [
  {
    id: 't-01',
    client: 'NASA Johnson Space Center',
    logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=nasa',
    author: 'Dr. Pamela Melroy',
    role: 'Deputy Administrator',
    quote:
      'SpaceX’s rapid iteration has revolutionized outer-space travel. Their Starship Human Landing System is critical for the sustainable return of Artemis explorers to the moon.',
    category: 'scientific',
  },
  {
    id: 't-02',
    client: 'T-Mobile US',
    logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=tmobile',
    author: 'Mike Sievert',
    role: 'Chief Executive Officer',
    quote:
      'Integrating SpaceX’s Starlink direct-to-cell satellites allows us to eliminate dead zones forever. Truly an extraordinary leap in communication technology.',
    category: 'starlink',
  },
  {
    id: 't-03',
    client: 'SES Satellites Corp',
    logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=ses',
    author: 'Ruy Pinto',
    role: 'Chief Technology Officer',
    quote:
      'For over a decade, SpaceX has been our trusted partner. Their launch cadence and reusable booster technology have significantly reduced our capital expenditure in geostationary deployments.',
    category: 'commercial',
  },
];

const SEED_NEWS: SpaceNews[] = [
  {
    id: 'n-01',
    title: 'Starship Integrated Flight Test 5 Achieves Perfect Catch',
    date: '2026-05-15',
    summary:
      'SpaceX successfully returned the Super Heavy first stage booster to the launch site, where it was caught by the mechanical "chopsticks" tower arms in a major milestone for full reusability.',
    category: 'starship',
    imageUrl: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'n-02',
    title: 'Starlink Surpasses 6 Million Global Subscribers',
    date: '2026-06-20',
    summary:
      'Connecting schools, maritime fleets, aviation hubs, and remote families, the satellite constellation is now serving millions worldwide with gigabit laser links.',
    category: 'starlink',
    imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'n-03',
    title: 'Raptor 3 Engine Enters Mass Production in Texas',
    date: '2026-06-01',
    summary:
      'The simplified design, high-density metal 3D printing, and integrated cooling channels generate 280 tons of thrust with higher fuel efficiency.',
    category: 'starship',
    imageUrl: 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?auto=format&fit=crop&w=800&q=80',
  },
];

const SEED_GALLERY: GalleryItem[] = [
  {
    id: 'g-01',
    title: 'Starship Lift-off at Starbase Texas',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80',
    category: 'launches',
  },
  {
    id: 'g-02',
    title: 'Falcon Heavy Triple Booster Return',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?auto=format&fit=crop&w=800&q=80',
    category: 'launches',
  },
  {
    id: 'g-03',
    title: 'Dragon Cargo Capsule in ISS Proximity',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=800&q=80',
    category: 'spacecraft',
  },
  {
    id: 'g-04',
    title: 'Starlink Orbital Constellation Ring',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
    category: 'starlink',
  },
  {
    id: 'g-05',
    title: 'Humanity Mars Horizon Settlement Concept',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80',
    category: 'mars',
  },
];

export const initializeSpaceXDb = () => {
  purgeLegacySensitiveLocalStorage();

  if (typeof window === 'undefined' || !window.localStorage) return;

  if (!localStorage.getItem(MISSIONS_KEY)) {
    localStorage.setItem(MISSIONS_KEY, JSON.stringify(SEED_MISSIONS));
  }
  if (!localStorage.getItem(TESTIMONIALS_KEY)) {
    localStorage.setItem(TESTIMONIALS_KEY, JSON.stringify(SEED_TESTIMONIALS));
  }
  if (!localStorage.getItem(NEWS_KEY)) {
    localStorage.setItem(NEWS_KEY, JSON.stringify(SEED_NEWS));
  }
  if (!localStorage.getItem(GALLERY_KEY)) {
    localStorage.setItem(GALLERY_KEY, JSON.stringify(SEED_GALLERY));
  }
  if (!localStorage.getItem(SUBSCRIBERS_KEY)) {
    localStorage.setItem(SUBSCRIBERS_KEY, JSON.stringify([]));
  }
};

initializeSpaceXDb();

// --- PUBLIC CATALOG ACCESSORS ---

export const getRocketSpecs = (): RocketSpec[] => SEED_ROCKETS;

export const getMissions = (): Mission[] => {
  const data = localStorage.getItem(MISSIONS_KEY);
  return data ? JSON.parse(data) : SEED_MISSIONS;
};

export const saveMissions = (missions: Mission[]) => {
  localStorage.setItem(MISSIONS_KEY, JSON.stringify(missions));
};

export const getTestimonials = (): Testimonial[] => {
  const data = localStorage.getItem(TESTIMONIALS_KEY);
  return data ? JSON.parse(data) : SEED_TESTIMONIALS;
};

export const saveTestimonials = (testimonials: Testimonial[]) => {
  localStorage.setItem(TESTIMONIALS_KEY, JSON.stringify(testimonials));
};

export const getNews = (): SpaceNews[] => {
  const data = localStorage.getItem(NEWS_KEY);
  return data ? JSON.parse(data) : SEED_NEWS;
};

export const saveNews = (news: SpaceNews[]) => {
  localStorage.setItem(NEWS_KEY, JSON.stringify(news));
};

export const getGallery = (): GalleryItem[] => {
  const data = localStorage.getItem(GALLERY_KEY);
  return data ? JSON.parse(data) : SEED_GALLERY;
};

export const saveGallery = (gallery: GalleryItem[]) => {
  localStorage.setItem(GALLERY_KEY, JSON.stringify(gallery));
};

export const getSubscribers = (): NewsletterSubscriber[] => {
  const data = localStorage.getItem(SUBSCRIBERS_KEY);
  return data ? JSON.parse(data) : [];
};

export const subscribeToNewsletter = (email: string): boolean => {
  const list = getSubscribers();
  if (list.some((s) => s.email.toLowerCase() === email.toLowerCase())) {
    return false;
  }
  list.push({ email, subscribedAt: new Date().toISOString() });
  localStorage.setItem(SUBSCRIBERS_KEY, JSON.stringify(list));
  return true;
};

export interface SocialSettings {
  telegram: string;
  whatsapp: string;
}

const DEFAULT_SOCIALS: SocialSettings = {
  telegram: 'https://t.me/SpaceX_Official',
  whatsapp: 'https://wa.me/18149898958',
};

export const getSocialSettingsDb = (): SocialSettings => {
  const data = localStorage.getItem(SOCIAL_SETTINGS_KEY);
  if (!data) {
    localStorage.setItem(SOCIAL_SETTINGS_KEY, JSON.stringify(DEFAULT_SOCIALS));
    return DEFAULT_SOCIALS;
  }
  try {
    return JSON.parse(data);
  } catch {
    return DEFAULT_SOCIALS;
  }
};

export const saveSocialSettingsDb = (settings: SocialSettings) => {
  localStorage.setItem(SOCIAL_SETTINGS_KEY, JSON.stringify(settings));
};

// --- CENTRALIZED AUTHENTICATED BACKEND API CLIENT ---

async function authorizedApiFetch<T = any>(
  path: string,
  init: RequestInit = {},
  forceRefresh = false
): Promise<T> {
  const token = await getCurrentFirebaseToken(forceRefresh);
  if (!token) {
    throw new Error('Authentication required: No active verified Firebase ID token.');
  }

  const res = await fetch(path, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Centralized backend API unavailable. Ensure the Express API server and Firebase Admin SDK are running.'
    );
  }

  const data = await res.json();
  if (!res.ok) {
    const err: any = new Error(data?.error || `Request failed with status ${res.status}.`);
    err.statusCode = res.status;
    throw err;
  }

  return data as T;
}

function normalizeUserRecord(
  backendUser: Record<string, any>,
  fbProfile?: UserProfile
): SpaceXUser {
  const authoritativeRole: UserRole =
    fbProfile?.role === 'super_admin' || backendUser.role === 'super_admin'
      ? 'super_admin'
      : 'user';

  const uid = String(backendUser.uid || fbProfile?.uid || '');
  const email = String(backendUser.email || fbProfile?.email || '').toLowerCase();

  return {
    uid,
    email,
    displayName: String(
      backendUser.displayName || fbProfile?.displayName || email.split('@')[0] || 'Commander'
    ),
    role: authoritativeRole,
    photoURL:
      backendUser.photoURL ||
      fbProfile?.photoURL ||
      `https://api.dicebear.com/7.x/adventurer/svg?seed=${uid}`,
    providerId: backendUser.providerId || fbProfile?.providerId || 'password',
    emailVerified:
      fbProfile?.emailVerified !== undefined
        ? fbProfile.emailVerified
        : Boolean(backendUser.emailVerified),
    status: backendUser.status === 'suspended' ? 'suspended' : 'active',
    createdAt: String(backendUser.createdAt || fbProfile?.createdAt || new Date().toISOString()),
    savedMissions: Array.isArray(backendUser.savedMissions) ? backendUser.savedMissions : [],
    favoriteSpacecraft: Array.isArray(backendUser.favoriteSpacecraft)
      ? backendUser.favoriteSpacecraft
      : [],
    mfaEnabled: Boolean(backendUser.mfaEnabled),
    legalName: backendUser.legalName,
    country: backendUser.country,
    residentialAddress: backendUser.residentialAddress,
    dob: backendUser.dob,
    annualIncome: backendUser.annualIncome,
    requiresComplianceVerification: Boolean(backendUser.requiresComplianceVerification),
    requiresFinancialEligibility: Boolean(backendUser.requiresFinancialEligibility),
    ageVerified18Plus: Boolean(backendUser.ageVerified18Plus || backendUser.dob),
    hasComplianceAddress: Boolean(backendUser.hasComplianceAddress || backendUser.residentialAddress),
    hasFinancialEligibility: Boolean(backendUser.hasFinancialEligibility || backendUser.annualIncome),
    privacyAcceptedAt: backendUser.privacyAcceptedAt,
    onboardingCompleted:
      backendUser.onboardingCompleted !== undefined
        ? Boolean(backendUser.onboardingCompleted)
        : authoritativeRole === 'super_admin',
    onboardingCompletedAt: backendUser.onboardingCompletedAt,
    accountPreferences: backendUser.accountPreferences,
    profileCompletionPct:
      typeof backendUser.profileCompletionPct === 'number'
        ? backendUser.profileCompletionPct
        : authoritativeRole === 'super_admin'
        ? 100
        : 25,
    isInvestorRegistered: Boolean(backendUser.isInvestorRegistered),
    investorStatus: backendUser.investorStatus,
    balance: typeof backendUser.balance === 'number' ? backendUser.balance : 0,
    upgradeStatus: backendUser.upgradeStatus || 'none',
  };
}

export async function recordActivityDb(
  action: string,
  details: string
): Promise<ActivityLog | null> {
  try {
    const data = await authorizedApiFetch<{ log: ActivityLog }>('/api/users/activity', {
      method: 'POST',
      body: JSON.stringify({ action, details }),
    });
    return data.log || null;
  } catch {
    return null;
  }
}

export async function syncUserWithBackendDb(fbProfile: UserProfile): Promise<SpaceXUser> {
  const [syncData, sessionData] = await Promise.all([
    authorizedApiFetch<{ user: Record<string, any> }>('/api/users/sync', {
      method: 'POST',
      body: JSON.stringify({
        displayName: fbProfile.displayName,
        photoURL: fbProfile.photoURL,
      }),
    }),
    authorizedApiFetch<{ role?: string }>('/api/auth/session'),
  ]);

  const role: UserRole =
    sessionData.role === 'super_admin' || fbProfile.role === 'super_admin'
      ? 'super_admin'
      : 'user';

  return normalizeUserRecord(
    { ...syncData.user, role },
    { ...fbProfile, role }
  );
}

export async function hydrateUserFromBackendDb(fbProfile?: UserProfile): Promise<{
  user: SpaceXUser | null;
  fundingRequests: SimulatedFundingRequest[];
  fundingRecords: FundingRecord[];
  activityLogs: ActivityLog[];
  backendError?: string;
}> {
  const token = await getCurrentFirebaseToken(false);
  if (!token) {
    return {
      user: null,
      fundingRequests: [],
      fundingRecords: [],
      activityLogs: [],
    };
  }

  try {
    const data = await authorizedApiFetch<{
      profile: Record<string, any> | null;
      fundingRequests?: SimulatedFundingRequest[];
      fundingRecords?: FundingRecord[];
      activityLogs?: ActivityLog[];
    }>('/api/users/me');

    if (!data.profile) {
      return {
        user: null,
        fundingRequests: [],
        fundingRecords: [],
        activityLogs: [],
      };
    }

    const user = normalizeUserRecord(data.profile, fbProfile);
    if (user.status === 'suspended') {
      throw new Error('This user account has been suspended by flight directors.');
    }

    return {
      user,
      fundingRequests: Array.isArray(data.fundingRequests) ? data.fundingRequests : [],
      fundingRecords: Array.isArray(data.fundingRecords) ? data.fundingRecords : [],
      activityLogs: Array.isArray(data.activityLogs) ? data.activityLogs : [],
    };
  } catch (err: any) {
    return {
      user: null,
      fundingRequests: [],
      fundingRecords: [],
      activityLogs: [],
      backendError: err?.message || 'Unable to reach centralized backend user record.',
    };
  }
}

export const authenticateUser = async (email: string, pass: string): Promise<SpaceXUser> => {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase Authentication is not configured.');
  }
  const fbProfile = await loginUser(email, pass);
  const syncedUser = await syncUserWithBackendDb(fbProfile);
  await recordActivityDb('Logged In', 'Verified Firebase email/password session.');
  const hydrated = await hydrateUserFromBackendDb(fbProfile);
  return hydrated.user || syncedUser;
};

export const registerUserDb = async (
  email: string,
  pass: string,
  displayName: string
): Promise<SpaceXUser> => {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase Authentication is not configured.');
  }
  const fbProfile = await registerUser(email, pass, displayName);
  const syncedUser = await syncUserWithBackendDb(fbProfile);
  const hydrated = await hydrateUserFromBackendDb(fbProfile);
  return hydrated.user || syncedUser;
};

export const authenticateWithGoogleDb = async (): Promise<SpaceXUser> => {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase Authentication is not configured.');
  }
  const fbProfile = await loginWithGoogle();
  const syncedUser = await syncUserWithBackendDb(fbProfile);
  await recordActivityDb(
    'Logged In (Google)',
    `Google SSO authenticated with verified role: ${syncedUser.role}.`
  );
  const hydrated = await hydrateUserFromBackendDb(fbProfile);
  return hydrated.user || syncedUser;
};

export const refreshAuthSessionClaims = async (): Promise<SpaceXUser | null> => {
  if (!auth?.currentUser) return null;
  const fbProfile = await buildProfileFromFirebaseUser(auth.currentUser, true);
  const syncedUser = await syncUserWithBackendDb(fbProfile);
  const hydrated = await hydrateUserFromBackendDb(fbProfile);
  return hydrated.user || syncedUser;
};

export interface OnboardingSubmissionInput {
  legalName: string;
  displayName: string;
  country: string;
  dob: string;
  requiresComplianceVerification: boolean;
  residentialAddress?: string;
  requiresFinancialEligibility: boolean;
  annualIncome?: string;
  accountPreferences: AccountPreferences;
  privacyAccepted: boolean;
}

export const submitOnboardingDb = async (
  _uid: string,
  input: OnboardingSubmissionInput
): Promise<SpaceXUser> => {
  if (!input.privacyAccepted) {
    throw new Error('You must review and accept the Privacy Notice before continuing.');
  }

  const dobDate = new Date(`${input.dob}T00:00:00Z`);
  if (Number.isNaN(dobDate.getTime())) {
    throw new Error('Please enter a valid date of birth.');
  }
  const now = new Date();
  let age = now.getUTCFullYear() - dobDate.getUTCFullYear();
  const mDiff = now.getUTCMonth() - dobDate.getUTCMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getUTCDate() < dobDate.getUTCDate())) {
    age -= 1;
  }
  if (age < 18) {
    throw new Error('Eligibility verification requires users to be at least 18 years old.');
  }

  const data = await authorizedApiFetch<{ user: Record<string, any> }>(
    '/api/users/onboarding',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  );

  return normalizeUserRecord(data.user);
};

export const updateUserProfileSelfDb = async (updates: {
  displayName?: string;
  photoURL?: string;
  country?: string;
  savedMissions?: string[];
  favoriteSpacecraft?: string[];
  mfaEnabled?: boolean;
  accountPreferences?: Partial<AccountPreferences>;
}): Promise<SpaceXUser> => {
  const data = await authorizedApiFetch<{ user: Record<string, any> }>(
    '/api/users/me/profile',
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
  return normalizeUserRecord(data.user);
};

export const toggleSaveMissionDb = async (
  currentSavedMissions: string[],
  missionId: string
): Promise<SpaceXUser> => {
  const exists = currentSavedMissions.includes(missionId);
  const nextSaved = exists
    ? currentSavedMissions.filter((id) => id !== missionId)
    : [...currentSavedMissions, missionId];
  return updateUserProfileSelfDb({ savedMissions: nextSaved });
};

export const toggleFavoriteSpacecraftDb = async (
  currentFavorites: string[],
  craftId: string
): Promise<SpaceXUser> => {
  const exists = currentFavorites.includes(craftId);
  const nextFavs = exists
    ? currentFavorites.filter((id) => id !== craftId)
    : [...currentFavorites, craftId];
  return updateUserProfileSelfDb({ favoriteSpacecraft: nextFavs });
};

export const submitUpgradeRequestDb = async (): Promise<SpaceXUser> => {
  const data = await authorizedApiFetch<{ user: Record<string, any> }>(
    '/api/users/me/upgrade-request',
    { method: 'POST' }
  );
  return normalizeUserRecord(data.user);
};

export const submitSimulatedFundingRequestDb = async (
  _uid: string,
  amountUsd: number,
  reason: string
): Promise<SimulatedFundingRequest> => {
  if (!Number.isFinite(amountUsd) || amountUsd <= 0 || amountUsd > 1_000_000) {
    throw new Error('Simulated funding request must be between $1 and $1,000,000.');
  }
  const cleanReason = reason.trim();
  if (cleanReason.length < 3) {
    throw new Error('Please provide a brief purpose for the simulated funding request.');
  }

  const data = await authorizedApiFetch<{ fundingRequest: SimulatedFundingRequest }>(
    '/api/funding-requests',
    {
      method: 'POST',
      body: JSON.stringify({
        amountUsd: Number(amountUsd.toFixed(2)),
        reason: cleanReason,
        simulated: true,
      }),
    }
  );
  return data.fundingRequest;
};

export const processSimulatedFundingRequestDb = async (
  requestId: string,
  decision: 'approved' | 'rejected',
  adminMessage: string,
  reviewer: SpaceXUser
): Promise<SimulatedFundingRequest> => {
  if (reviewer.role !== 'super_admin') {
    throw new Error('Forbidden: Only an authorized Super Admin can review funding requests.');
  }

  const data = await authorizedApiFetch<{ fundingRequest: SimulatedFundingRequest }>(
    `/api/admin/funding-requests/${encodeURIComponent(requestId)}/decision`,
    {
      method: 'POST',
      body: JSON.stringify({ decision, adminMessage }),
    }
  );
  return data.fundingRequest;
};

export const updatePermittedUserProfileDb = async (
  targetUid: string,
  updates: {
    displayName?: string;
    country?: string;
    onboardingCompleted?: boolean;
    investorStatus?: 'pending' | 'approved' | 'rejected';
    upgradeStatus?: 'none' | 'pending' | 'upgraded';
    accountPreferences?: AccountPreferences;
  },
  actor: SpaceXUser
): Promise<SpaceXUser> => {
  if (actor.role !== 'super_admin') {
    throw new Error('Forbidden: Super Admin privileges required.');
  }

  const data = await authorizedApiFetch<{ user: Record<string, any> }>(
    `/api/admin/users/${encodeURIComponent(targetUid)}/profile`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
  return normalizeUserRecord(data.user);
};

export const resetUserPasswordDb = async (email: string): Promise<void> => {
  await resetPassword(email);
};

export const logoutUserDb = async () => {
  purgeLegacySensitiveLocalStorage();
  await recordActivityDb('Logged Out', 'Active session terminated cleanly.');
  await logoutUser().catch(() => {});
};
