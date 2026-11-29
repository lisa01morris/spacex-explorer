export interface Coin {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  volume24h: number;
  marketCap: number;
  address?: string; // Contract address for EVM chains
}

export interface WalletConnection {
  address: string | null;
  isConnected: boolean;
  providerName: 'MetaMask' | 'Coinbase Wallet' | 'WalletConnect' | null;
  chainId: number | null;
  networkName: string | null;
  balances: Record<string, number>; // symbol -> balance
}

export interface CryptoHoldings {
  [symbol: string]: number; // symbol -> quantity held off-chain on SpaceX platform
}

export interface CryptoTransaction {
  id: string;
  userId: string;
  userEmail: string;
  type: 'buy' | 'sell' | 'deposit' | 'withdraw' | 'transfer';
  coinId: string;
  symbol: string;
  amount: number;
  priceAtTx: number;
  valueUsd: number;
  feeUsd: number;
  fromAddress?: string;
  toAddress?: string;
  timestamp: string;
  status: 'pending' | 'completed' | 'failed';
  hash?: string;
}

export interface TradingFeeConfig {
  buyFeePct: number;
  sellFeePct: number;
  transferFeePct: number;
  withdrawalFeePct: number;
}

export interface CryptoSystemSettings {
  supportedCoins: string[]; // List of coin ids e.g., ['bitcoin', 'ethereum', ...]
  fees: TradingFeeConfig;
  frozenAccounts: string[]; // User IDs
  announcements: { id: string; text: string; timestamp: string }[];
}
