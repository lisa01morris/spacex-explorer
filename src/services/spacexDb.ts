import { 
  SpaceXUser, 
  Mission, 
  Testimonial, 
  SpaceNews, 
  GalleryItem, 
  ActivityLog, 
  NewsletterSubscriber,
  RocketSpec,
  WithdrawalRequest
} from '../types/spacex';

import { loginWithGoogle, isFirebaseConfigured } from '../firebase';

// Local storage keys
const USERS_KEY = 'spacex_portal_users';
const MISSIONS_KEY = 'spacex_portal_missions';
const TESTIMONIALS_KEY = 'spacex_portal_testimonials';
const NEWS_KEY = 'spacex_portal_news';
const GALLERY_KEY = 'spacex_portal_gallery';
const SUBSCRIBERS_KEY = 'spacex_portal_subscribers';
const LOGS_KEY = 'spacex_portal_logs';
const CURRENT_USER_KEY = 'spacex_portal_current_user';

// --- INITIAL SEED DATA ---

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
    description: 'SpaceX’s Starship spacecraft and Super Heavy rocket represent a fully reusable transportation system designed to carry both crew and cargo to Earth orbit, the Moon, Mars, and beyond. It is the most powerful launch vehicle ever developed.',
    image: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80'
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
    description: 'Falcon 9 is a reusable, two-stage rocket designed and manufactured by SpaceX for the reliable and safe transport of people and payloads into Earth orbit and beyond. It is the world’s first orbital class reusable rocket.',
    image: 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?auto=format&fit=crop&w=800&q=80'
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
    description: 'Falcon Heavy is composed of three Falcon 9 nine-engine cores whose 27 Merlin engines together generate more than 5 million pounds of thrust at liftoff, equal to approximately eighteen 747 aircraft. It is one of the most capable rockets in operation.',
    image: 'https://images.unsplash.com/photo-1628126235206-5260b9ea6441?auto=format&fit=crop&w=800&q=80'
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
    description: 'The Dragon spacecraft is capable of carrying up to 7 passengers to and from Earth orbit, and beyond. It is the only spacecraft currently flying that is capable of returning significant amounts of cargo to Earth, and the first private spacecraft to take humans to the ISS.',
    image: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80'
  }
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
    details: 'The historic Artemis III mission will land the first humans near the Lunar South Pole using SpaceX’s Starship Human Landing System (HLS). Telemetry streams and communications arrays are operating in premium standby.',
    image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=800&q=80',
    latitude: 25.9912,
    longitude: -97.1555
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
    details: 'Deployment of another key cluster of Starlink v2 Mini satellites, increasing direct-to-cell capabilities and low-latency broadband coverage across maritime and remote arctic sectors.',
    image: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80',
    latitude: 28.5619,
    longitude: -80.5774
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
    details: 'This mission seeks to reach the highest Earth orbit flown since the Apollo program, testing modular extravehicular suits and validating laser-based space communications via the Starlink constellation.',
    image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
    latitude: 28.6082,
    longitude: -80.6041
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
    details: 'A beautiful and successful launch sending the NASA Psyche probe on its long journey to the metal-rich asteroid Psyche orbiting the Sun between Mars and Jupiter. Both side boosters returned to landing zones 1 & 2 in perfect synchrony.',
    image: 'https://images.unsplash.com/photo-1517976487492-5750f3195933?auto=format&fit=crop&w=800&q=80',
    latitude: 28.6082,
    longitude: -80.6041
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
    details: 'Crew Dragon safely delivered four astronauts to the International Space Station. The booster successfully performed its landing burn on the drone ship "Just Read the Instructions" in the Atlantic Ocean.',
    image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=800&q=80',
    latitude: 28.6082,
    longitude: -80.6041
  }
];

const SEED_TESTIMONIALS: Testimonial[] = [
  {
    id: 't-01',
    client: 'NASA Johnson Space Center',
    logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=nasa',
    author: 'Dr. Pamela Melroy',
    role: 'Deputy Administrator',
    quote: 'SpaceX’s rapid iteration has revolutionized outer-space travel. Their Starship Human Landing System is critical for the sustainable return of Artemis explorers to the moon.',
    category: 'scientific'
  },
  {
    id: 't-02',
    client: 'T-Mobile US',
    logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=tmobile',
    author: 'Mike Sievert',
    role: 'Chief Executive Officer',
    quote: 'Integrating SpaceX’s Starlink direct-to-cell satellites allows us to eliminate dead zones forever. Truly an extraordinary leap in communication technology.',
    category: 'starlink'
  },
  {
    id: 't-03',
    client: 'SES Satellites Corp',
    logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=ses',
    author: 'Ruy Pinto',
    role: 'Chief Technology Officer',
    quote: 'For over a decade, SpaceX has been our trusted partner. Their launch cadence and reusable booster technology have significantly reduced our capital expenditure in geostationary deployments.',
    category: 'commercial'
  }
];

const SEED_NEWS: SpaceNews[] = [
  {
    id: 'n-01',
    title: 'Starship Integrated Flight Test 5 Achieves Perfect Catch',
    date: '2026-05-15',
    summary: 'SpaceX successfully returned the Super Heavy first stage booster to the launch site, where it was caught by the mechanical "chopsticks" tower arms in a major milestone for full reusability.',
    category: 'starship',
    imageUrl: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'n-02',
    title: 'Starlink Surpasses 6 Million Global Subscribers',
    date: '2026-06-20',
    summary: 'Connecting schools, maritime fleets, aviation hubs, and remote families, the satellite constellation is now serving millions worldwide with gigabit laser links.',
    category: 'starlink',
    imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'n-03',
    title: 'Raptor 3 Engine Enters Mass Production in Texas',
    date: '2026-06-01',
    summary: 'The simplified design, high-density metal 3D printing, and integrated cooling channels generate 280 tons of thrust with higher fuel efficiency.',
    category: 'starship',
    imageUrl: 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?auto=format&fit=crop&w=800&q=80'
  }
];

const SEED_GALLERY: GalleryItem[] = [
  {
    id: 'g-01',
    title: 'Starship Lift-off at Starbase Texas',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=800&q=80',
    category: 'launches'
  },
  {
    id: 'g-02',
    title: 'Falcon Heavy Triple Booster Return',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?auto=format&fit=crop&w=800&q=80',
    category: 'launches'
  },
  {
    id: 'g-03',
    title: 'Dragon Cargo Capsule in ISS Proximity',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=800&q=80',
    category: 'spacecraft'
  },
  {
    id: 'g-04',
    title: 'Starlink Orbital Constellation Ring',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
    category: 'starlink'
  },
  {
    id: 'g-05',
    title: 'Humanity Mars Horizon Settlement Concept',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80',
    category: 'mars'
  }
];

// Seed Users (including admin)
const SEED_USERS: Record<string, SpaceXUser & { passwordHash: string }> = {
  'admin@globalpresses.com': {
    uid: 'spacex-admin-uid-001',
    email: 'admin@globalpresses.com',
    displayName: 'SpaceX Mission Director',
    role: 'admin',
    photoURL: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=admin',
    status: 'active',
    createdAt: '2026-01-01T00:00:00Z',
    savedMissions: ['ms-01', 'ms-04'],
    favoriteSpacecraft: ['starship', 'dragon'],
    mfaEnabled: true,
    passwordHash: 'admin123', // Sample fallback
    balance: 125000,
    upgradeStatus: 'upgraded',
    withdrawalPin: '1234'
  },
  'user@spacex.com': {
    uid: 'spacex-user-uid-002',
    email: 'user@spacex.com',
    displayName: 'Starship Navigator',
    role: 'user',
    photoURL: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=navigator',
    status: 'active',
    createdAt: '2026-02-15T10:00:00Z',
    savedMissions: ['ms-02'],
    favoriteSpacecraft: ['falcon9'],
    mfaEnabled: false,
    passwordHash: 'user123',
    balance: 24500,
    upgradeStatus: 'none',
    withdrawalPin: '4321'
  }
};

// Initialize localStorage databases
export const initializeSpaceXDb = () => {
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
  if (!localStorage.getItem(USERS_KEY)) {
    localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
  }
  if (!localStorage.getItem(SUBSCRIBERS_KEY)) {
    localStorage.setItem(SUBSCRIBERS_KEY, JSON.stringify([
      { email: 'colony.mars@spacex.com', subscribedAt: '2026-05-10T11:00:00Z' }
    ]));
  }
  if (!localStorage.getItem(LOGS_KEY)) {
    localStorage.setItem(LOGS_KEY, JSON.stringify([
      {
        id: 'log-01',
        userId: 'spacex-admin-uid-001',
        userEmail: 'admin@globalpresses.com',
        action: 'System Bootstrapped',
        timestamp: '2026-06-30T10:00:00Z',
        details: 'SpaceX orbital telemetry databases initialized safely.'
      }
    ]));
  }
};

// Always trigger check on import
initializeSpaceXDb();

// --- DATA ACCESS & MUTATION FUNCTIONS ---

export const getRocketSpecs = (): RocketSpec[] => SEED_ROCKETS;

export const getMissions = (): Mission[] => {
  const data = localStorage.getItem(MISSIONS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveMissions = (missions: Mission[]) => {
  localStorage.setItem(MISSIONS_KEY, JSON.stringify(missions));
};

export const getTestimonials = (): Testimonial[] => {
  const data = localStorage.getItem(TESTIMONIALS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveTestimonials = (testimonials: Testimonial[]) => {
  localStorage.setItem(TESTIMONIALS_KEY, JSON.stringify(testimonials));
};

export const getNews = (): SpaceNews[] => {
  const data = localStorage.getItem(NEWS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveNews = (news: SpaceNews[]) => {
  localStorage.setItem(NEWS_KEY, JSON.stringify(news));
};

export const getGallery = (): GalleryItem[] => {
  const data = localStorage.getItem(GALLERY_KEY);
  return data ? JSON.parse(data) : [];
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
  if (list.some(s => s.email.toLowerCase() === email.toLowerCase())) {
    return false;
  }
  list.push({ email, subscribedAt: new Date().toISOString() });
  localStorage.setItem(SUBSCRIBERS_KEY, JSON.stringify(list));
  return true;
};

export const getLogs = (): ActivityLog[] => {
  const data = localStorage.getItem(LOGS_KEY);
  return data ? JSON.parse(data) : [];
};

export const logActivity = (userId: string, email: string, action: string, details: string) => {
  const logs = getLogs();
  const newLog: ActivityLog = {
    id: 'log-' + Math.random().toString(36).substr(2, 9),
    userId,
    userEmail: email,
    action,
    timestamp: new Date().toISOString(),
    details
  };
  logs.unshift(newLog); // Put latest on top
  localStorage.setItem(LOGS_KEY, JSON.stringify(logs.slice(0, 500))); // Keep last 500
};

// --- AUTH SERVICES ---

export const getDbUsers = (): Record<string, SpaceXUser & { passwordHash: string }> => {
  const data = localStorage.getItem(USERS_KEY);
  return data ? JSON.parse(data) : {};
};

export const saveDbUsers = (users: Record<string, SpaceXUser & { passwordHash: string }>) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const authenticateUser = (email: string, pass: string): SpaceXUser => {
  const users = getDbUsers();
  const user = users[email.toLowerCase()];
  
  if (!user) {
    throw new Error('auth/user-not-found: Specified user record does not exist.');
  }
  if (user.status === 'suspended') {
    throw new Error('auth/user-suspended: This user account has been suspended by flight directors.');
  }
  if (user.passwordHash !== pass) {
    throw new Error('auth/wrong-password: Passcode verification mismatch.');
  }

  // Set active session
  const activeUser: SpaceXUser = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    photoURL: user.photoURL,
    status: user.status,
    createdAt: user.createdAt,
    savedMissions: user.savedMissions || [],
    favoriteSpacecraft: user.favoriteSpacecraft || [],
    mfaEnabled: user.mfaEnabled || false,
    balance: user.balance !== undefined ? user.balance : 0,
    upgradeStatus: user.upgradeStatus || 'none',
    withdrawalPin: user.withdrawalPin || ''
  };
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(activeUser));
  logActivity(activeUser.uid, activeUser.email, 'Logged In', 'Successful email credential authentication.');
  return activeUser;
};

export const registerUserDb = (email: string, pass: string, displayName: string): SpaceXUser => {
  const users = getDbUsers();
  const lowerEmail = email.toLowerCase();
  
  if (users[lowerEmail]) {
    throw new Error('auth/email-already-in-use: An account already exists for this email coordinate.');
  }

  const newUser = {
    uid: 'u-' + Math.random().toString(36).substr(2, 9),
    email,
    displayName,
    role: 'user' as const,
    photoURL: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${displayName}`,
    status: 'active' as const,
    createdAt: new Date().toISOString(),
    savedMissions: [],
    favoriteSpacecraft: [],
    mfaEnabled: false,
    passwordHash: pass,
    balance: 15000, // Seed with $15,000 for users to test withdrawals
    upgradeStatus: 'none' as const,
    withdrawalPin: ''
  };

  users[lowerEmail] = newUser;
  saveDbUsers(users);

  const activeUser: SpaceXUser = {
    uid: newUser.uid,
    email: newUser.email,
    displayName: newUser.displayName,
    role: newUser.role,
    photoURL: newUser.photoURL,
    status: newUser.status,
    createdAt: newUser.createdAt,
    savedMissions: newUser.savedMissions,
    favoriteSpacecraft: newUser.favoriteSpacecraft,
    mfaEnabled: newUser.mfaEnabled,
    balance: newUser.balance,
    upgradeStatus: newUser.upgradeStatus,
    withdrawalPin: newUser.withdrawalPin
  };

  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(activeUser));
  logActivity(activeUser.uid, activeUser.email, 'Account Created', `New user registered: ${displayName}`);
  return activeUser;
};

export const authenticateWithGoogleDb = async (): Promise<SpaceXUser> => {
  let email = '';
  let displayName = '';
  let photoURL = '';
  let uid = '';

  if (isFirebaseConfigured) {
    try {
      const fbProfile = await loginWithGoogle();
      uid = fbProfile.uid;
      email = fbProfile.email || `google.${uid}@spacex.com`;
      displayName = fbProfile.displayName || 'Google Explorer';
      photoURL = fbProfile.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${uid}`;
    } catch (err: any) {
      console.error("Firebase Google Auth error, utilizing simulated auth:", err);
      throw err;
    }
  } else {
    // Simulated auth fallback
    const randId = Math.random().toString(36).substr(2, 5);
    uid = 'u-g-' + Math.random().toString(36).substr(2, 9);
    email = `starlink.user.${randId}@gmail.com`;
    displayName = `Astro Explorer ${randId.toUpperCase()}`;
    photoURL = `https://api.dicebear.com/7.x/adventurer/svg?seed=${randId}`;
  }

  const users = getDbUsers();
  const lowerEmail = email.toLowerCase();
  let user = users[lowerEmail];

  if (!user) {
    user = {
      uid,
      email,
      displayName,
      role: 'user',
      photoURL,
      status: 'active',
      createdAt: new Date().toISOString(),
      savedMissions: [],
      favoriteSpacecraft: [],
      mfaEnabled: false,
      passwordHash: 'google-sso',
      balance: 15000, // Seed with $15,000 for users to test withdrawals
      upgradeStatus: 'none',
      withdrawalPin: ''
    };
    users[lowerEmail] = user;
    saveDbUsers(users);
  } else if (user.status === 'suspended') {
    throw new Error('auth/user-suspended: Account suspended.');
  }

  const activeUser: SpaceXUser = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    photoURL: user.photoURL,
    status: user.status,
    createdAt: user.createdAt,
    savedMissions: user.savedMissions || [],
    favoriteSpacecraft: user.favoriteSpacecraft || [],
    mfaEnabled: user.mfaEnabled || false,
    balance: user.balance !== undefined ? user.balance : 15000,
    upgradeStatus: user.upgradeStatus || 'none',
    withdrawalPin: user.withdrawalPin || ''
  };

  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(activeUser));
  logActivity(activeUser.uid, activeUser.email, 'Logged In (Google)', 'SSO Authorization successfully granted.');
  return activeUser;
};

export const logoutUserDb = () => {
  const activeSession = localStorage.getItem(CURRENT_USER_KEY);
  if (activeSession) {
    const u = JSON.parse(activeSession);
    logActivity(u.uid, u.email, 'Logged Out', 'Active browser session terminated.');
  }
  localStorage.removeItem(CURRENT_USER_KEY);
};

export const getCurrentSessionUser = (): SpaceXUser | null => {
  const data = localStorage.getItem(CURRENT_USER_KEY);
  return data ? JSON.parse(data) : null;
};

export const updateProfileDb = (uid: string, updates: { displayName?: string; photoURL?: string; mfaEnabled?: boolean }): SpaceXUser => {
  const users = getDbUsers();
  let foundKey = '';
  
  for (const k in users) {
    if (users[k].uid === uid) {
      foundKey = k;
      break;
    }
  }

  if (!foundKey) throw new Error('User not found.');

  if (updates.displayName !== undefined) users[foundKey].displayName = updates.displayName;
  if (updates.photoURL !== undefined) users[foundKey].photoURL = updates.photoURL;
  if (updates.mfaEnabled !== undefined) users[foundKey].mfaEnabled = updates.mfaEnabled;

  saveDbUsers(users);

  const updatedSession: SpaceXUser = {
    uid: users[foundKey].uid,
    email: users[foundKey].email,
    displayName: users[foundKey].displayName,
    role: users[foundKey].role,
    photoURL: users[foundKey].photoURL,
    status: users[foundKey].status,
    createdAt: users[foundKey].createdAt,
    savedMissions: users[foundKey].savedMissions || [],
    favoriteSpacecraft: users[foundKey].favoriteSpacecraft || [],
    mfaEnabled: users[foundKey].mfaEnabled || false
  };

  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updatedSession));
  logActivity(updatedSession.uid, updatedSession.email, 'Profile Updated', 'Modified credential attributes.');
  return updatedSession;
};

export const toggleSaveMission = (uid: string, missionId: string): SpaceXUser => {
  const users = getDbUsers();
  let foundKey = '';
  for (const k in users) {
    if (users[k].uid === uid) {
      foundKey = k;
      break;
    }
  }

  if (!foundKey) throw new Error('User not found.');
  
  if (!users[foundKey].savedMissions) users[foundKey].savedMissions = [];
  const index = users[foundKey].savedMissions.indexOf(missionId);
  if (index > -1) {
    users[foundKey].savedMissions.splice(index, 1);
  } else {
    users[foundKey].savedMissions.push(missionId);
  }

  saveDbUsers(users);
  const updated = {
    ...users[foundKey],
    savedMissions: users[foundKey].savedMissions
  };
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updated));
  return updated;
};

export const toggleFavoriteSpacecraft = (uid: string, craftId: string): SpaceXUser => {
  const users = getDbUsers();
  let foundKey = '';
  for (const k in users) {
    if (users[k].uid === uid) {
      foundKey = k;
      break;
    }
  }

  if (!foundKey) throw new Error('User not found.');
  
  if (!users[foundKey].favoriteSpacecraft) users[foundKey].favoriteSpacecraft = [];
  const index = users[foundKey].favoriteSpacecraft.indexOf(craftId);
  if (index > -1) {
    users[foundKey].favoriteSpacecraft.splice(index, 1);
  } else {
    users[foundKey].favoriteSpacecraft.push(craftId);
  }

  saveDbUsers(users);
  const updated = {
    ...users[foundKey],
    favoriteSpacecraft: users[foundKey].favoriteSpacecraft
  };
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updated));
  return updated;
};

export const submitInvestorVerificationDb = (
  uid: string, 
  data: { 
    firstName: string; 
    secondName: string; 
    lastName: string; 
    annualIncome: string; 
    dob: string; 
    ssn: string; 
    address: string; 
  }
): SpaceXUser => {
  const users = getDbUsers();
  let foundKey = '';
  for (const k in users) {
    if (users[k].uid === uid) {
      foundKey = k;
      break;
    }
  }

  if (!foundKey) throw new Error('User not found.');

  users[foundKey].firstName = data.firstName;
  users[foundKey].secondName = data.secondName;
  users[foundKey].lastName = data.lastName;
  users[foundKey].annualIncome = data.annualIncome;
  users[foundKey].dob = data.dob;
  users[foundKey].ssn = data.ssn;
  users[foundKey].address = data.address;
  users[foundKey].isInvestorRegistered = true;
  users[foundKey].investorStatus = 'pending';

  saveDbUsers(users);
  
  const updated = {
    ...users[foundKey]
  };
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updated));
  
  logActivity(uid, updated.email, 'Investor Profile Submitted', `Accredited investor application submitted for ${data.firstName} ${data.lastName}.`);
  return updated;
};

export const updateInvestorStatusDb = (email: string, status: 'pending' | 'approved' | 'rejected'): void => {
  const users = getDbUsers();
  const lowerEmail = email.toLowerCase();
  if (users[lowerEmail]) {
    users[lowerEmail].investorStatus = status;
    saveDbUsers(users);
    
    // Also update if it is the current user session
    const currentSession = getCurrentSessionUser();
    if (currentSession && currentSession.email.toLowerCase() === lowerEmail) {
      currentSession.investorStatus = status;
      currentSession.firstName = users[lowerEmail].firstName;
      currentSession.secondName = users[lowerEmail].secondName;
      currentSession.lastName = users[lowerEmail].lastName;
      currentSession.annualIncome = users[lowerEmail].annualIncome;
      currentSession.dob = users[lowerEmail].dob;
      currentSession.ssn = users[lowerEmail].ssn;
      currentSession.address = users[lowerEmail].address;
      currentSession.isInvestorRegistered = users[lowerEmail].isInvestorRegistered;
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentSession));
    }
  }
};

// --- FINANCIAL, SOCIALS, & WITHDRAWAL OPERATIONS ---

const SOCIAL_SETTINGS_KEY = 'spacex_portal_social_settings';
const WITHDRAWALS_KEY = 'spacex_portal_withdrawals';

export interface SocialSettings {
  telegram: string;
  whatsapp: string;
}

const DEFAULT_SOCIALS: SocialSettings = {
  telegram: 'https://t.me/SpaceX_Official',
  whatsapp: 'https://wa.me/18149898958'
};

export const getSocialSettingsDb = (): SocialSettings => {
  const data = localStorage.getItem(SOCIAL_SETTINGS_KEY);
  if (!data) {
    localStorage.setItem(SOCIAL_SETTINGS_KEY, JSON.stringify(DEFAULT_SOCIALS));
    return DEFAULT_SOCIALS;
  }
  try {
    const parsed = JSON.parse(data);
    // Auto-migrate old default phone number if present
    if (parsed.whatsapp === 'https://wa.me/1234567890') {
      parsed.whatsapp = 'https://wa.me/18149898958';
      localStorage.setItem(SOCIAL_SETTINGS_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch (e) {
    return DEFAULT_SOCIALS;
  }
};

export const saveSocialSettingsDb = (settings: SocialSettings) => {
  localStorage.setItem(SOCIAL_SETTINGS_KEY, JSON.stringify(settings));
};

export const getWithdrawalsDb = (): WithdrawalRequest[] => {
  const data = localStorage.getItem(WITHDRAWALS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveWithdrawalsDb = (reqs: WithdrawalRequest[]) => {
  localStorage.setItem(WITHDRAWALS_KEY, JSON.stringify(reqs));
};

export const submitWithdrawalDb = (userId: string, amount: number, pin: string): WithdrawalRequest => {
  const users = getDbUsers();
  let foundUserKey = '';
  for (const k in users) {
    if (users[k].uid === userId) {
      foundUserKey = k;
      break;
    }
  }
  if (!foundUserKey) throw new Error('User account not found.');
  const user = users[foundUserKey];

  if ((user.balance || 0) < amount) {
    throw new Error(`Insufficient funds. Your active balance is $${(user.balance || 0).toLocaleString()}`);
  }
  if (user.withdrawalPin && user.withdrawalPin !== pin) {
    throw new Error('Incorrect Security PIN. Authorization denied.');
  }

  const withdrawals = getWithdrawalsDb();
  const req: WithdrawalRequest = {
    id: 'wdr-' + Math.random().toString(36).substr(2, 5),
    userId,
    email: user.email,
    displayName: user.displayName,
    amount,
    status: 'pending',
    createdAt: new Date().toISOString(),
    pinEntered: pin
  };

  withdrawals.unshift(req);
  saveWithdrawalsDb(withdrawals);

  logActivity(userId, user.email, 'Withdrawal Requested', `Submitted withdrawal request of $${amount.toLocaleString()}`);
  return req;
};

export const setUserWithdrawalPinDb = (userId: string, pin: string): SpaceXUser => {
  const users = getDbUsers();
  let foundUserKey = '';
  for (const k in users) {
    if (users[k].uid === userId) {
      foundUserKey = k;
      break;
    }
  }
  if (!foundUserKey) throw new Error('User not found.');
  users[foundUserKey].withdrawalPin = pin;
  saveDbUsers(users);

  // Sync session
  const currentSession = getCurrentSessionUser();
  if (currentSession && currentSession.uid === userId) {
    currentSession.withdrawalPin = pin;
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentSession));
  }

  logActivity(userId, users[foundUserKey].email, 'Withdrawal PIN Configured', 'Set a new 4-digit security withdrawal PIN.');
  return users[foundUserKey];
};

export const submitUpgradeRequestDb = (userId: string): SpaceXUser => {
  const users = getDbUsers();
  let foundUserKey = '';
  for (const k in users) {
    if (users[k].uid === userId) {
      foundUserKey = k;
      break;
    }
  }
  if (!foundUserKey) throw new Error('User not found.');
  users[foundUserKey].upgradeStatus = 'pending';
  saveDbUsers(users);

  // Sync session
  const currentSession = getCurrentSessionUser();
  if (currentSession && currentSession.uid === userId) {
    currentSession.upgradeStatus = 'pending';
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentSession));
  }

  logActivity(userId, users[foundUserKey].email, 'Upgrade Requested', 'Requested an account upgrade to PRO level.');
  return users[foundUserKey];
};

export const updateUserBalanceDb = (email: string, amount: number): void => {
  const users = getDbUsers();
  const lowerEmail = email.toLowerCase();
  if (users[lowerEmail]) {
    users[lowerEmail].balance = amount;
    saveDbUsers(users);

    const currentSession = getCurrentSessionUser();
    if (currentSession && currentSession.email.toLowerCase() === lowerEmail) {
      currentSession.balance = amount;
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentSession));
    }
  }
};

export const updateUserUpgradeStatusDb = (email: string, status: 'none' | 'pending' | 'upgraded'): void => {
  const users = getDbUsers();
  const lowerEmail = email.toLowerCase();
  if (users[lowerEmail]) {
    users[lowerEmail].upgradeStatus = status;
    saveDbUsers(users);

    const currentSession = getCurrentSessionUser();
    if (currentSession && currentSession.email.toLowerCase() === lowerEmail) {
      currentSession.upgradeStatus = status;
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentSession));
    }
  }
};

export const processWithdrawalDb = (id: string, status: 'approved' | 'rejected'): void => {
  const withdrawals = getWithdrawalsDb();
  const req = withdrawals.find(w => w.id === id);
  if (!req) return;

  req.status = status;
  saveWithdrawalsDb(withdrawals);

  if (status === 'approved') {
    // Subtract from user balance
    const users = getDbUsers();
    let foundKey = '';
    for (const k in users) {
      if (users[k].uid === req.userId) {
        foundKey = k;
        break;
      }
    }
    if (foundKey) {
      const user = users[foundKey];
      user.balance = Math.max(0, (user.balance || 0) - req.amount);
      saveDbUsers(users);

      const currentSession = getCurrentSessionUser();
      if (currentSession && currentSession.uid === req.userId) {
        currentSession.balance = user.balance;
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentSession));
      }
    }
  }
};
