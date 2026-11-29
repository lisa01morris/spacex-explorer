export type UserRole = 'user' | 'admin';

export interface SpaceXUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  photoURL?: string;
  status: 'active' | 'suspended';
  createdAt: string;
  savedMissions: string[]; // Mission IDs
  favoriteSpacecraft: string[]; // Spacecraft IDs
  mfaEnabled: boolean;
  firstName?: string;
  secondName?: string;
  lastName?: string;
  annualIncome?: string;
  dob?: string;
  ssn?: string;
  address?: string;
  isInvestorRegistered?: boolean;
  investorStatus?: 'pending' | 'approved' | 'rejected';
  balance?: number;
  upgradeStatus?: 'none' | 'pending' | 'upgraded';
  withdrawalPin?: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  email: string;
  displayName: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  pinEntered?: string;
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
