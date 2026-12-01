export type UserRole = 'user' | 'super_admin';

export interface AccountPreferences {
  focusArea: 'missions' | 'research' | 'portfolio' | 'telemetry';
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  emailAlerts: boolean;
}

export interface SpaceXUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  photoURL?: string;
  providerId?: string;
  emailVerified?: boolean;
  status: 'active' | 'suspended';
  createdAt: string;
  savedMissions: string[]; // Mission IDs
  favoriteSpacecraft: string[]; // Spacecraft IDs
  mfaEnabled: boolean;
  // Structured onboarding & profile fields
  legalName?: string;
  country?: string;
  residentialAddress?: string;
  dob?: string;
  annualIncome?: string;
  requiresComplianceVerification?: boolean;
  requiresFinancialEligibility?: boolean;
  ageVerified18Plus?: boolean;
  hasComplianceAddress?: boolean;
  hasFinancialEligibility?: boolean;
  privacyAcceptedAt?: string;
  onboardingCompleted?: boolean;
  onboardingCompletedAt?: string;
  accountPreferences?: AccountPreferences;
  profileCompletionPct?: number;
  // Eligibility & simulated balance status
  isInvestorRegistered?: boolean;
  investorStatus?: 'pending' | 'approved' | 'rejected';
  balance?: number;
  upgradeStatus?: 'none' | 'pending' | 'upgraded';
}

export interface SimulatedFundingRequest {
  id: string;
  userId: string;
  userEmail: string;
  displayName: string;
  amountUsd: number;
  reason: string;
  simulated: true;
  status: 'pending' | 'approved' | 'rejected';
  adminMessage?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  email: string;
  displayName: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface FundingRecord {
  id: string;
  userId: string;
  userEmail: string;
  displayName?: string;
  type: 'deposit' | 'crypto_deposit' | 'bonus' | 'settlement' | 'simulated_allocation';
  asset: string;
  amountUsd: number;
  status: 'completed' | 'pending' | 'failed';
  reference?: string;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetUid?: string;
  targetEmail?: string;
  details: string;
  timestamp: string;
  outcome?: 'allowed' | 'denied';
}

export interface Mission {
  id: string;
  name: string;
  date: string;
  rocket: string;
  payload: string;
  orbit: string;
  customer: string;
  status: 'upcoming' | 'completed' | 'failed';
  launchSite: string;
  videoUrl?: string;
  details: string;
  image: string;
  latitude: number;
  longitude: number;
}

export interface Testimonial {
  id: string;
  client: string;
  logo: string;
  author: string;
  role: string;
  quote: string;
  category: 'starlink' | 'commercial' | 'scientific';
}

export interface SpaceNews {
  id: string;
  title: string;
  date: string;
  summary: string;
  category: 'starship' | 'falcon' | 'dragon' | 'starlink' | 'mars';
  imageUrl: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  type: 'image' | 'video' | '360';
  url: string;
  category: 'launches' | 'spacecraft' | 'mars' | 'starlink';
}

export interface ActivityLog {
  id: string;
  userId: string;
  userEmail: string;
  action: string;
  timestamp: string;
  details: string;
}

export interface NewsletterSubscriber {
  email: string;
  subscribedAt: string;
}

export interface RocketSpec {
  id: string;
  name: string;
  height: string;
  diameter: string;
  mass: string;
  thrust: string;
  stages: number;
  payloadToLeo: string;
  costPerLaunch: string;
  description: string;
  image: string;
}
