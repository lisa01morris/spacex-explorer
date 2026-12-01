import { Coin, CryptoHoldings, CryptoTransaction, CryptoSystemSettings } from '../types/crypto';

// Local storage keys
const HOLDINGS_KEY = 'spacex_crypto_holdings_db';
const TRANSACTIONS_KEY = 'spacex_crypto_transactions_db';
const FAVORITES_KEY = 'spacex_crypto_favorites_db';
const SETTINGS_KEY = 'spacex_crypto_settings_db';

export const SPACEX_DEPOSIT_ADDRESS = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F".toLowerCase();

// Hardcoded initial list of supported assets with real contract addresses where applicable
export const SUPPORTED_COINS: Coin[] = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', price: 96420.50, change24h: 3.42, volume24h: 35600000000, marketCap: 1890000000000 },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', price: 3242.10, change24h: -1.25, volume24h: 18400000000, marketCap: 390000000000 },
  { id: 'tether', symbol: 'USDT', name: 'Tether', price: 1.0002, change24h: 0.01, volume24h: 52000000000, marketCap: 112000000000, address: '0xdAC17F958D2ee523a2206206994597C13D831ec7' },
  { id: 'usd-coin', symbol: 'USDC', name: 'USD Coin', price: 0.9999, change24h: -0.02, volume24h: 6200000000, marketCap: 34000000000, address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' },
  { id: 'solana', symbol: 'SOL', name: 'Solana', price: 184.65, change24h: 8.94, volume24h: 4200000000, marketCap: 85000000000 },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB', price: 612.40, change24h: 0.45, volume24h: 1200000000, marketCap: 89000000000 },
  { id: 'ripple', symbol: 'XRP', name: 'XRP', price: 1.85, change24h: -2.31, volume24h: 2100000000, marketCap: 104000000000 },
  { id: 'cardano', symbol: 'ADA', name: 'Cardano', price: 0.684, change24h: 1.15, volume24h: 450000000, marketCap: 24000000000 },
  { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin', price: 0.382, change24h: 12.65, volume24h: 3100000000, marketCap: 55000000000 },
  { id: 'polygon', symbol: 'MATIC', name: 'Polygon', price: 0.551, change24h: -0.84, volume24h: 280000000, marketCap: 5400000000, address: '0x7D1AfA7B718fb893dB30A3aBc0Cfc608AaCfeBB0' }
];

// Seed Settings
const DEFAULT_SETTINGS: CryptoSystemSettings = {
  supportedCoins: SUPPORTED_COINS.map(c => c.id),
  fees: {
    buyFeePct: 0.5, // 0.5%
    sellFeePct: 0.5, // 0.5%
    transferFeePct: 0.2, // 0.2%
    withdrawalFeePct: 0.8 // 0.8%
  },
  frozenAccounts: [],
  announcements: [
    { id: 'a1', text: 'SpaceX Galactic Liquidity Hub is now operational. Multi-chain bridging enabled via Alchemy gateways.', timestamp: new Date().toISOString() }
  ]
};

// Seeding holdings helper — strictly $0.00 / empty starting holdings for all users
const getInitialHoldings = (_userId: string): CryptoHoldings => {
  return {};
};

// No fake pre-seeded deposits or transactions
const getInitialTransactions = (): CryptoTransaction[] => {
  return [];
};

// --- CORE ACCESSIBLE GETTERS ---

export const getCryptoSettings = (): CryptoSystemSettings => {
  const data = localStorage.getItem(SETTINGS_KEY);
  if (!data) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
    return DEFAULT_SETTINGS;
  }
  return JSON.parse(data);
};

export const saveCryptoSettings = (settings: CryptoSystemSettings): void => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

export const getAllTransactions = (): CryptoTransaction[] => {
  const data = localStorage.getItem(TRANSACTIONS_KEY);
  if (!data) {
    const seeded = getInitialTransactions();
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(seeded));
    return seeded;
  }
  return JSON.parse(data);
};

export const getCryptoTransactions = (userId: string): CryptoTransaction[] => {
  return getAllTransactions().filter(tx => tx.userId === userId);
};

export const getPortfolioHoldings = (userId: string): CryptoHoldings => {
  const data = localStorage.getItem(HOLDINGS_KEY);
  let allHoldings: Record<string, CryptoHoldings> = {};
  if (data) {
    allHoldings = JSON.parse(data);
  }
  if (!allHoldings[userId]) {
    allHoldings[userId] = getInitialHoldings(userId);
    localStorage.setItem(HOLDINGS_KEY, JSON.stringify(allHoldings));
  }
  return allHoldings[userId];
};

export const savePortfolioHoldings = (userId: string, holdings: CryptoHoldings): void => {
  const data = localStorage.getItem(HOLDINGS_KEY);
  const allHoldings: Record<string, CryptoHoldings> = data ? JSON.parse(data) : {};
  allHoldings[userId] = holdings;
  localStorage.setItem(HOLDINGS_KEY, JSON.stringify(allHoldings));
};

export const getFavoriteCoins = (userId: string): string[] => {
  const data = localStorage.getItem(FAVORITES_KEY);
  const allFavs: Record<string, string[]> = data ? JSON.parse(data) : {};
  return allFavs[userId] || ['bitcoin', 'ethereum', 'solana'];
};

export const toggleFavoriteCoin = (userId: string, coinId: string): string[] => {
  const data = localStorage.getItem(FAVORITES_KEY);
  const allFavs: Record<string, string[]> = data ? JSON.parse(data) : {};
  let userFavs = allFavs[userId] || ['bitcoin', 'ethereum', 'solana'];
  
  if (userFavs.includes(coinId)) {
    userFavs = userFavs.filter(id => id !== coinId);
  } else {
    userFavs.push(coinId);
  }
  allFavs[userId] = userFavs;
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(allFavs));
  return userFavs;
};

// Check if a user account is frozen
export const isUserFrozen = (userId: string): boolean => {
  const settings = getCryptoSettings();
  return settings.frozenAccounts.includes(userId);
};

// --- Dynamic Ticker / Ticker Sync (CryptoCompare Public API + CoinGecko fallback) ---

export const getCachedLiveCoins = (): Coin[] => {
  const cached = localStorage.getItem('spacex_crypto_live_prices');
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch {
      // ignore
    }
  }
  return SUPPORTED_COINS;
};

export const getLiveCoins = (): Coin[] => {
  const settings = getCryptoSettings();
  const cachedCoins = getCachedLiveCoins();
  return cachedCoins.filter(c => settings.supportedCoins.includes(c.id));
};

export async function syncLivePrices(): Promise<Coin[]> {
  try {
    const res = await fetch('https://min-api.cryptocompare.com/data/pricemultifull?fsyms=BTC,ETH,USDT,USDC,SOL,BNB,XRP,ADA,DOGE,MATIC&tsyms=USD');
    const data = await res.json();
    if (data && data.RAW) {
      const livePrices = SUPPORTED_COINS.map(coin => {
        const raw = data.RAW[coin.symbol]?.USD;
        if (raw) {
          return {
            ...coin,
            price: raw.PRICE,
            change24h: raw.CHANGEPCT24HOUR,
            volume24h: raw.VOLUME24HOUR,
            marketCap: raw.MKTCAP
          };
        }
        return coin;
      });
      localStorage.setItem('spacex_crypto_live_prices', JSON.stringify(livePrices));
      return livePrices;
    }
  } catch (err) {
    console.warn('Failed to fetch from CryptoCompare, attempting CoinGecko fallback...', err);
    try {
      const coingeckoIds = SUPPORTED_COINS.map(c => c.id).join(',');
      const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coingeckoIds}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_market_cap=true`);
      const data = await res.json();
      if (data) {
        const livePrices = SUPPORTED_COINS.map(coin => {
          const raw = data[coin.id];
          if (raw) {
            return {
              ...coin,
              price: raw.usd,
              change24h: raw.usd_24h_change || 0,
              volume24h: raw.usd_24h_vol || 0,
              marketCap: raw.usd_market_cap || 0
            };
          }
          return coin;
        });
        localStorage.setItem('spacex_crypto_live_prices', JSON.stringify(livePrices));
        return livePrices;
      }
    } catch (cgErr) {
      console.error('All live price APIs failed. Utilizing current cached price points.', cgErr);
    }
  }
  return getCachedLiveCoins();
}

// --- MODULAR CRYPTO TRADING INTERFACES & SERVICE PATTERNS ---

export interface ICryptoExchangeService {
  buyAsset(userId: string, symbol: string, usdAmount: number): Promise<CryptoTransaction>;
  sellAsset(userId: string, symbol: string, coinAmount: number): Promise<CryptoTransaction>;
  depositAsset(userId: string, symbol: string, coinAmount: number, txHash: string, fromAddress: string): Promise<CryptoTransaction>;
  withdrawAsset(userId: string, symbol: string, coinAmount: number, toAddress: string): Promise<CryptoTransaction>;
  transferAsset(userId: string, symbol: string, coinAmount: number, recipient: string): Promise<CryptoTransaction>;
}

class SpaceXExchangeService implements ICryptoExchangeService {
  async buyAsset(_userId: string, _symbol: string, _usdAmount: number): Promise<CryptoTransaction> {
    throw new Error('Live crypto trading is disabled in this educational/demo release.');
  }

  async sellAsset(_userId: string, _symbol: string, _coinAmount: number): Promise<CryptoTransaction> {
    throw new Error('Live crypto trading is disabled in this educational/demo release.');
  }

  async depositAsset(
    _userId: string,
    _symbol: string,
    _coinAmount: number,
    _txHash: string,
    _fromAddress: string
  ): Promise<CryptoTransaction> {
    throw new Error('Real-money and on-chain deposits are disabled in this educational/demo release.');
  }

  async withdrawAsset(
    _userId: string,
    _symbol: string,
    _coinAmount: number,
    _toAddress: string
  ): Promise<CryptoTransaction> {
    throw new Error('Real-money and on-chain withdrawals are disabled in this educational/demo release.');
  }

  async transferAsset(
    _userId: string,
    _symbol: string,
    _coinAmount: number,
    _recipient: string
  ): Promise<CryptoTransaction> {
    throw new Error('Real-money asset transfers are disabled in this educational/demo release.');
  }
}

// Active exchange service instance (can be swapped with any other liquidity provider later)
let activeExchangeService: ICryptoExchangeService = new SpaceXExchangeService();

export function setExchangeProvider(provider: ICryptoExchangeService) {
  activeExchangeService = provider;
}

export function getExchangeProvider(): ICryptoExchangeService {
  return activeExchangeService;
}

export async function buyAsset(userId: string, symbol: string, usdAmount: number) {
  return activeExchangeService.buyAsset(userId, symbol, usdAmount);
}

export async function sellAsset(userId: string, symbol: string, coinAmount: number) {
  return activeExchangeService.sellAsset(userId, symbol, coinAmount);
}

export async function depositAsset(userId: string, symbol: string, coinAmount: number, txHash: string, fromAddress: string) {
  return activeExchangeService.depositAsset(userId, symbol, coinAmount, txHash, fromAddress);
}

export async function withdrawAsset(userId: string, symbol: string, coinAmount: number, toAddress: string) {
  return activeExchangeService.withdrawAsset(userId, symbol, coinAmount, toAddress);
}

export async function transferAsset(userId: string, symbol: string, coinAmount: number, recipient: string) {
  return activeExchangeService.transferAsset(userId, symbol, coinAmount, recipient);
}

/**
 * Helper to calculate total value of a user's off-chain portfolio in USD
 */
export const getPortfolioValue = (userId: string, liveCoins: Coin[]): number => {
  const holdings = getPortfolioHoldings(userId);
  let totalValue = 0;
  
  Object.keys(holdings).forEach(symbol => {
    const coin = liveCoins.find(c => c.symbol === symbol);
    if (coin) {
      totalValue += holdings[symbol] * coin.price;
    }
  });
  
  return totalValue;
};
