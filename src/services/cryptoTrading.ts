import { Coin, CryptoHoldings, CryptoTransaction, CryptoSystemSettings } from '../types/crypto';
import { getDbUsers, saveDbUsers, logActivity } from './spacexDb';
import { fetchTransactionDetails, fetchTransactionReceipt } from './alchemy';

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

// Seeding holdings helper
const getInitialHoldings = (userId: string): CryptoHoldings => {
  if (userId === 'spacex-admin-uid-001') {
    return { 'BTC': 2.5, 'ETH': 15.0, 'USDT': 10000 };
  } else if (userId === 'spacex-user-uid-002') {
    return { 'ETH': 4.2, 'SOL': 25.0, 'USDC': 2500 };
  }
  return {};
};

// Seed Transactions with real-looking timestamps
const getInitialTransactions = (): CryptoTransaction[] => {
  return [
    {
      id: 'tx-crypto-001',
      userId: 'spacex-admin-uid-001',
      userEmail: 'admin@globalpresses.com',
      type: 'buy',
      coinId: 'bitcoin',
      symbol: 'BTC',
      amount: 1.5,
      priceAtTx: 95000.00,
      valueUsd: 142500.00,
      feeUsd: 712.50,
      timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
      status: 'completed'
    },
    {
      id: 'tx-crypto-002',
      userId: 'spacex-user-uid-002',
      userEmail: 'user@spacex.com',
      type: 'deposit',
      coinId: 'ethereum',
      symbol: 'ETH',
      amount: 5.0,
      priceAtTx: 3200.00,
      valueUsd: 16000.00,
      feeUsd: 0.00,
      fromAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      timestamp: new Date(Date.now() - 3600000 * 8).toISOString(),
      status: 'completed',
      hash: '0x38b8C6d09102434E0198de7D3Dbc5b0E9102434Ecff0e68be548480749a2a9df2' // actual simulated formatted hash
    }
  ];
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

const saveAllTransactions = (txs: CryptoTransaction[]): void => {
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(txs));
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

// Helper to deduct or add to user off-chain USD cash balance
function updateUsdBalance(userId: string, amountDiff: number): number {
  const db = getDbUsers();
  const email = Object.keys(db).find(e => db[e].uid === userId);
  if (!email) {
    throw new Error('User record not found in system database.');
  }
  
  const user = db[email];
  const currentBalance = user.balance || 0;
  const newBalance = currentBalance + amountDiff;
  
  if (newBalance < 0) {
    throw new Error(`Insufficient USD funds. Available balance: $${currentBalance.toLocaleString()}`);
  }
  
  user.balance = Number(newBalance.toFixed(2));
  saveDbUsers(db);
  
  // Sync in active session if it's the current user
  const currentSession = localStorage.getItem('spacex_current_user');
  if (currentSession) {
    const sessionObj = JSON.parse(currentSession);
    if (sessionObj.uid === userId) {
      sessionObj.balance = user.balance;
      localStorage.setItem('spacex_current_user', JSON.stringify(sessionObj));
    }
  }

  return user.balance;
}

// --- Dynamic Ticker / Ticker Sync (CryptoCompare Public API + CoinGecko fallback) ---

export const getCachedLiveCoins = (): Coin[] => {
  const cached = localStorage.getItem('spacex_crypto_live_prices');
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch (e) {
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
  async buyAsset(userId: string, symbol: string, usdAmount: number): Promise<CryptoTransaction> {
    if (isUserFrozen(userId)) {
      throw new Error('Access Denied: Your account is currently locked by Flight Administrators.');
    }

    const liveCoins = getLiveCoins();
    const coin = liveCoins.find(c => c.symbol === symbol);
    if (!coin) {
      throw new Error(`Asset ${symbol} is not currently supported or is suspended.`);
    }

    const settings = getCryptoSettings();
    const feeRate = settings.fees.buyFeePct / 100;
    const totalFee = usdAmount * feeRate;
    const netUsd = usdAmount - totalFee;
    
    const amountToBuy = netUsd / coin.price;
    if (amountToBuy <= 0) {
      throw new Error('Purchase value too low to cover minimum brokerage fee.');
    }

    // Deduct USD cash
    updateUsdBalance(userId, -usdAmount);

    // Credit crypto holdings
    const holdings = getPortfolioHoldings(userId);
    holdings[symbol] = (holdings[symbol] || 0) + amountToBuy;
    savePortfolioHoldings(userId, holdings);

    // Record Transaction
    const db = getDbUsers();
    const email = Object.keys(db).find(e => db[e].uid === userId) || 'unknown@spacex.com';
    
    const newTx: CryptoTransaction = {
      id: 'tx-crypto-' + Math.random().toString(36).substring(2, 9),
      userId,
      userEmail: email,
      type: 'buy',
      coinId: coin.id,
      symbol,
      amount: Number(amountToBuy.toFixed(8)),
      priceAtTx: coin.price,
      valueUsd: usdAmount,
      feeUsd: totalFee,
      timestamp: new Date().toISOString(),
      status: 'completed'
    };

    const txs = getAllTransactions();
    txs.unshift(newTx);
    saveAllTransactions(txs);

    logActivity(userId, email, 'Crypto Purchase', `Bought ${newTx.amount.toFixed(6)} ${symbol} for $${usdAmount.toLocaleString()} USD`);
    return newTx;
  }

  async sellAsset(userId: string, symbol: string, coinAmount: number): Promise<CryptoTransaction> {
    if (isUserFrozen(userId)) {
      throw new Error('Access Denied: Your account is currently locked by Flight Administrators.');
    }

    const liveCoins = getLiveCoins();
    const coin = liveCoins.find(c => c.symbol === symbol);
    if (!coin) {
      throw new Error(`Asset ${symbol} is not currently supported or is suspended.`);
    }

    const holdings = getPortfolioHoldings(userId);
    const availableCrypto = holdings[symbol] || 0;
    if (availableCrypto < coinAmount) {
      throw new Error(`Insufficient ${symbol} holdings. Available: ${availableCrypto.toFixed(6)}`);
    }

    const settings = getCryptoSettings();
    const rawUsd = coinAmount * coin.price;
    const feeRate = settings.fees.sellFeePct / 100;
    const totalFee = rawUsd * feeRate;
    const netUsd = rawUsd - totalFee;

    // Deduct Crypto
    holdings[symbol] = availableCrypto - coinAmount;
    if (holdings[symbol] <= 0) delete holdings[symbol];
    savePortfolioHoldings(userId, holdings);

    // Credit USD cash
    updateUsdBalance(userId, netUsd);

    // Record Transaction
    const db = getDbUsers();
    const email = Object.keys(db).find(e => db[e].uid === userId) || 'unknown@spacex.com';

    const newTx: CryptoTransaction = {
      id: 'tx-crypto-' + Math.random().toString(36).substring(2, 9),
      userId,
      userEmail: email,
      type: 'sell',
      coinId: coin.id,
      symbol,
      amount: coinAmount,
      priceAtTx: coin.price,
      valueUsd: rawUsd,
      feeUsd: totalFee,
      timestamp: new Date().toISOString(),
      status: 'completed'
    };

    const txs = getAllTransactions();
    txs.unshift(newTx);
    saveAllTransactions(txs);

    logActivity(userId, email, 'Crypto Liquidated', `Sold ${coinAmount} ${symbol} for $${netUsd.toLocaleString()} USD (Net)`);
    return newTx;
  }

  async depositAsset(
    userId: string, 
    symbol: string, 
    coinAmount: number, 
    txHash: string,
    fromAddress: string
  ): Promise<CryptoTransaction> {
    if (isUserFrozen(userId)) {
      throw new Error('Access Denied: Your account is locked by administrators.');
    }

    const liveCoins = getLiveCoins();
    const coin = liveCoins.find(c => c.symbol === symbol);
    if (!coin) {
      throw new Error(`Asset ${symbol} is suspended or not supported.`);
    }

    if (!txHash || !txHash.startsWith('0x') || txHash.length !== 66) {
      throw new Error('Invalid on-chain transaction hash format. Must be a 66-character hex string starting with 0x.');
    }

    // Determine target on-chain network based on token specs
    const network = symbol === 'MATIC' ? 'polygon' : 'ethereum';
    
    // 1. Fetch receipt from Alchemy
    const receipt = await fetchTransactionReceipt(txHash, network);
    if (!receipt) {
      throw new Error(`On-chain transaction hash not found yet. Ensure you are looking up a real completed transaction on the ${network} mainnet.`);
    }

    if (receipt.status !== '0x1') {
      throw new Error('Deposit verification rejected: The transaction has failed status on-chain.');
    }

    // 2. Fetch details from Alchemy
    const txDetails = await fetchTransactionDetails(txHash, network);
    if (!txDetails) {
      throw new Error('Transaction details could not be retrieved from the Alchemy gateway.');
    }

    // 3. Verify sender address
    if (fromAddress && txDetails.from.toLowerCase() !== fromAddress.toLowerCase()) {
      throw new Error(`On-chain sender (${txDetails.from.slice(0, 10)}...) does not match your active connected wallet address (${fromAddress.slice(0, 10)}...).`);
    }

    // 4. Verify recipient and deposit value
    let onChainValue = 0;
    if (symbol === 'ETH' || (symbol === 'MATIC' && network === 'polygon')) {
      const recipient = txDetails.to?.toLowerCase();
      if (recipient !== SPACEX_DEPOSIT_ADDRESS) {
        throw new Error(`On-chain deposit recipient (${recipient}) does not match our SpaceX Hub Deposit address (${SPACEX_DEPOSIT_ADDRESS}).`);
      }
      onChainValue = Number(BigInt(txDetails.value)) / 1e18;
    } else {
      // ERC-20 tokens checking
      const contractAddress = coin.address?.toLowerCase();
      if (!contractAddress) {
        throw new Error(`EVM Contract address is not declared for token ${symbol}.`);
      }

      if (txDetails.to?.toLowerCase() !== contractAddress) {
        throw new Error(`On-chain transaction recipient (${txDetails.to}) is not the ERC20 contract for ${symbol} (${contractAddress}).`);
      }

      const input = txDetails.input || '';
      if (!input.toLowerCase().startsWith('0xa9059cbb')) {
        throw new Error('On-chain transaction payload is not a valid ERC20 transfer(address,uint256) invocation.');
      }

      // Parse parameters (Recipient address is padded to 32 bytes)
      const parsedRecipient = '0x' + input.slice(34, 74).toLowerCase();
      if (parsedRecipient !== SPACEX_DEPOSIT_ADDRESS) {
        throw new Error(`On-chain ERC20 recipient (${parsedRecipient}) does not match our SpaceX Hub Deposit Address (${SPACEX_DEPOSIT_ADDRESS}).`);
      }

      const amountHex = input.slice(74, 138);
      const rawAmount = BigInt('0x' + amountHex);
      const decimals = symbol === 'USDT' || symbol === 'USDC' ? 6 : 18;
      onChainValue = Number(rawAmount) / Math.pow(10, decimals);
    }

    // Allow tiny variations in floating points (e.g. 1%)
    const deviation = Math.abs(onChainValue - coinAmount) / coinAmount;
    if (deviation > 0.05) {
      throw new Error(`Deposited amount verified on-chain (${onChainValue.toFixed(4)}) does not match your entered quantity (${coinAmount.toFixed(4)}).`);
    }

    // Check for double spending
    const transactions = getAllTransactions();
    const isDoubleSpend = transactions.some(t => t.hash?.toLowerCase() === txHash.toLowerCase() && t.type === 'deposit');
    if (isDoubleSpend) {
      throw new Error('This transaction hash has already been credited to a SpaceX portfolio ledger.');
    }

    // Credit holdings
    const holdings = getPortfolioHoldings(userId);
    holdings[symbol] = (holdings[symbol] || 0) + coinAmount;
    savePortfolioHoldings(userId, holdings);

    const db = getDbUsers();
    const email = Object.keys(db).find(e => db[e].uid === userId) || 'unknown@spacex.com';

    const newTx: CryptoTransaction = {
      id: 'tx-crypto-' + Math.random().toString(36).substring(2, 9),
      userId,
      userEmail: email,
      type: 'deposit',
      coinId: coin.id,
      symbol,
      amount: coinAmount,
      priceAtTx: coin.price,
      valueUsd: coinAmount * coin.price,
      feeUsd: 0,
      fromAddress: txDetails.from,
      timestamp: new Date().toISOString(),
      status: 'completed',
      hash: txHash
    };

    const txs = getAllTransactions();
    txs.unshift(newTx);
    saveAllTransactions(txs);

    logActivity(userId, email, 'Crypto Deposited', `Received verified on-chain deposit of ${coinAmount} ${symbol} (Tx: ${txHash})`);
    return newTx;
  }

  async withdrawAsset(
    userId: string, 
    symbol: string, 
    coinAmount: number, 
    toAddress: string
  ): Promise<CryptoTransaction> {
    if (isUserFrozen(userId)) {
      throw new Error('Access Denied: Your account is locked by administrators.');
    }

    const liveCoins = getLiveCoins();
    const coin = liveCoins.find(c => c.symbol === symbol);
    if (!coin) {
      throw new Error(`Asset ${symbol} is suspended or not supported.`);
    }

    const holdings = getPortfolioHoldings(userId);
    const availableCrypto = holdings[symbol] || 0;
    if (availableCrypto < coinAmount) {
      throw new Error(`Insufficient ${symbol} holdings for withdrawal. Available: ${availableCrypto.toFixed(6)}`);
    }

    // Deduct holdings
    holdings[symbol] = availableCrypto - coinAmount;
    if (holdings[symbol] <= 0) delete holdings[symbol];
    savePortfolioHoldings(userId, holdings);

    const db = getDbUsers();
    const email = Object.keys(db).find(e => db[e].uid === userId) || 'unknown@spacex.com';

    const settings = getCryptoSettings();
    const rawUsd = coinAmount * coin.price;
    const feeRate = settings.fees.withdrawalFeePct / 100;
    const feeCrypto = coinAmount * feeRate;
    const netCoinAmount = coinAmount - feeCrypto;

    const newTx: CryptoTransaction = {
      id: 'tx-crypto-' + Math.random().toString(36).substring(2, 9),
      userId,
      userEmail: email,
      type: 'withdraw',
      coinId: coin.id,
      symbol,
      amount: netCoinAmount,
      priceAtTx: coin.price,
      valueUsd: netCoinAmount * coin.price,
      feeUsd: feeCrypto * coin.price,
      toAddress,
      timestamp: new Date().toISOString(),
      status: 'pending' // No hash is returned until administrators verify and broadcast it on-chain
    };

    const txs = getAllTransactions();
    txs.unshift(newTx);
    saveAllTransactions(txs);

    logActivity(userId, email, 'Crypto Withdrawal Queued', `Requested withdrawal of ${coinAmount} ${symbol} to on-chain address ${toAddress}`);
    return newTx;
  }

  async transferAsset(
    userId: string, 
    symbol: string, 
    coinAmount: number, 
    recipient: string
  ): Promise<CryptoTransaction> {
    if (isUserFrozen(userId)) {
      throw new Error('Access Denied: Your account is locked by administrators.');
    }

    const liveCoins = getLiveCoins();
    const coin = liveCoins.find(c => c.symbol === symbol);
    if (!coin) {
      throw new Error(`Asset ${symbol} is suspended or not supported.`);
    }

    const holdings = getPortfolioHoldings(userId);
    const availableCrypto = holdings[symbol] || 0;
    if (availableCrypto < coinAmount) {
      throw new Error(`Insufficient ${symbol} holdings for transfer. Available: ${availableCrypto.toFixed(6)}`);
    }

    const settings = getCryptoSettings();
    const feeRate = settings.fees.transferFeePct / 100;
    const feeCrypto = coinAmount * feeRate;
    const netAmount = coinAmount - feeCrypto;

    // Deduct sender holdings
    holdings[symbol] = availableCrypto - coinAmount;
    if (holdings[symbol] <= 0) delete holdings[symbol];
    savePortfolioHoldings(userId, holdings);

    const db = getDbUsers();
    const senderEmail = Object.keys(db).find(e => db[e].uid === userId) || 'unknown@spacex.com';

    let resolvedRecipientText = recipient;
    let status: 'completed' | 'pending' = 'completed';

    // Check if it's an email inside SpaceX platform
    if (recipient.includes('@')) {
      const targetEmail = recipient.toLowerCase().trim();
      const recipientUser = db[targetEmail];
      if (recipientUser) {
        // Credit recipient holdings
        const recipientHoldings = getPortfolioHoldings(recipientUser.uid);
        recipientHoldings[symbol] = (recipientHoldings[symbol] || 0) + netAmount;
        savePortfolioHoldings(recipientUser.uid, recipientHoldings);
        resolvedRecipientText = recipientUser.displayName + ` (${recipientUser.email})`;
        
        // Write log for recipient
        logActivity(
          recipientUser.uid, 
          recipientUser.email, 
          'Crypto Received', 
          `Received internal transfer of ${netAmount.toFixed(6)} ${symbol} from ${senderEmail}`
        );
      } else {
        throw new Error(`Recipient email ${recipient} is not registered on the SpaceX Platform.`);
      }
    } else {
      // External transfers require on-chain administration payouts
      status = 'pending';
    }

    const newTx: CryptoTransaction = {
      id: 'tx-crypto-' + Math.random().toString(36).substring(2, 9),
      userId,
      userEmail: senderEmail,
      type: 'transfer',
      coinId: coin.id,
      symbol,
      amount: coinAmount,
      priceAtTx: coin.price,
      valueUsd: coinAmount * coin.price,
      feeUsd: feeCrypto * coin.price,
      toAddress: recipient,
      timestamp: new Date().toISOString(),
      status
    };

    const txs = getAllTransactions();
    txs.unshift(newTx);
    saveAllTransactions(txs);

    logActivity(userId, senderEmail, 'Crypto Transferred', `Transferred ${coinAmount} ${symbol} to ${resolvedRecipientText}`);
    return newTx;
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
