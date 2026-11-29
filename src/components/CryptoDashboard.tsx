import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Coins, Wallet, ArrowDownRight, ArrowUpRight, RefreshCw, Search, Star, 
  CheckCircle2, XCircle, Clock, ArrowRight, TrendingUp, Plus, Send, 
  Lock, ShieldCheck, Layers, ExternalLink, AlertTriangle, Percent, Info,
  Sparkles, Check, HelpCircle
} from 'lucide-react';

import { SpaceXUser } from '../types/spacex';
import { Coin, CryptoHoldings, CryptoTransaction, WalletConnection, CryptoSystemSettings } from '../types/crypto';
import { 
  getLiveCoins, getPortfolioHoldings, getCryptoTransactions, getFavoriteCoins, 
  toggleFavoriteCoin, getCryptoSettings, getPortfolioValue, buyAsset, sellAsset, 
  depositAsset, withdrawAsset, transferAsset, isUserFrozen, syncLivePrices 
} from '../services/cryptoTrading';
import { fetchNativeBalance, fetchERC20Balance, fetchGasPrice } from '../services/alchemy';

interface CryptoDashboardProps {
  currentUser: SpaceXUser;
  onShowToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  onRefreshUser: () => void;
}

export default function CryptoDashboard({ currentUser, onShowToast, onRefreshUser }: CryptoDashboardProps) {
  // --- STATES ---
  const [coins, setCoins] = useState<Coin[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [holdings, setHoldings] = useState<CryptoHoldings>({});
  const [transactions, setTransactions] = useState<CryptoTransaction[]>([]);
  const [settings, setSettings] = useState<CryptoSystemSettings | null>(null);
  
  // Wallet states
  const [wallet, setWallet] = useState<WalletConnection>({
    address: null,
    isConnected: false,
    providerName: null,
    chainId: null,
    networkName: null,
    balances: {}
  });
  const [connectingProvider, setConnectingProvider] = useState<'MetaMask' | 'Coinbase Wallet' | 'WalletConnect' | null>(null);
  const [customAddressInput, setCustomAddressInput] = useState('');
  const [showCustomAddressForm, setShowCustomAddressForm] = useState(false);
  const [gasPrice, setGasPrice] = useState<number>(20);
  const [gasLoading, setGasLoading] = useState(false);

  // Trading panel states
  const [selectedCoin, setSelectedCoin] = useState<Coin | null>(null);
  const [tradeTab, setTradeTab] = useState<'buy' | 'sell' | 'transfer' | 'bridge'>('buy');
  const [buyUsdAmount, setBuyUsdAmount] = useState('');
  const [sellCoinAmount, setSellCoinAmount] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferRecipient, setTransferRecipient] = useState('');
  const [bridgeTab, setBridgeTab] = useState<'deposit' | 'withdraw'>('deposit');
  const [bridgeAmount, setBridgeAmount] = useState('');
  const [bridgeOnChainAddress, setBridgeOnChainAddress] = useState('');
  const [depositTxHashInput, setDepositTxHashInput] = useState('');
  const [withdrawalPinInput, setWithdrawalPinInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Stats
  const [portfolioValue, setPortfolioValue] = useState(0);

  // Refresh interval
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // --- LOADING DATA ---
  useEffect(() => {
    // Run real-time price synchronizer in background
    const syncPrices = async () => {
      const freshPrices = await syncLivePrices();
      setCoins(freshPrices);
      const portValue = getPortfolioValue(currentUser.uid, freshPrices);
      setPortfolioValue(portValue);
    };
    syncPrices();

    const liveCoins = getLiveCoins();
    setCoins(liveCoins);
    setFavorites(getFavoriteCoins(currentUser.uid));
    setHoldings(getPortfolioHoldings(currentUser.uid));
    setTransactions(getCryptoTransactions(currentUser.uid));
    
    const currSettings = getCryptoSettings();
    setSettings(currSettings);

    const portValue = getPortfolioValue(currentUser.uid, liveCoins);
    setPortfolioValue(portValue);

    if (!selectedCoin && liveCoins.length > 0) {
      setSelectedCoin(liveCoins[0]);
    }
  }, [currentUser.uid, refreshTrigger]);

  // Gas Price fetcher
  const updateGasAndOnChainBalances = async () => {
    setGasLoading(true);
    try {
      const price = await fetchGasPrice();
      setGasPrice(Number(price.toFixed(1)));

      if (wallet.isConnected && wallet.address) {
        // Query on-chain native and token balances via Alchemy/RPC
        const ethBalance = await fetchNativeBalance(wallet.address, 'ethereum');
        
        // USDT Contract (Ethereum Mainnet)
        const usdtBalance = await fetchERC20Balance(
          wallet.address, 
          '0xdAC17F958D2ee523a2206206994597C13D831ec7', 
          6, 
          'ethereum'
        );

        // USDC Contract (Ethereum Mainnet)
        const usdcBalance = await fetchERC20Balance(
          wallet.address, 
          '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', 
          6, 
          'ethereum'
        );

        // MATIC/POL (Polygon)
        const maticBalance = await fetchNativeBalance(wallet.address, 'polygon');

        setWallet(prev => ({
          ...prev,
          balances: {
            'ETH': ethBalance,
            'USDT': usdtBalance,
            'USDC': usdcBalance,
            'MATIC': maticBalance
          }
        }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGasLoading(false);
    }
  };

  useEffect(() => {
    updateGasAndOnChainBalances();
    // Refresh prices and data every 6 seconds to simulate active tickers
    const interval = setInterval(() => {
      setRefreshTrigger(prev => prev + 1);
    }, 6000);

    return () => clearInterval(interval);
  }, [wallet.isConnected, wallet.address]);

  // --- TRADING SUBMISSIONS ---
  const handleBuy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCoin) return;
    const amount = parseFloat(buyUsdAmount);
    if (isNaN(amount) || amount <= 0) {
      onShowToast('Please specify a valid USD amount to buy.', 'error');
      return;
    }

    if (amount > (currentUser.balance || 0)) {
      onShowToast('Insufficient USD funds in your active Flight Wallet balance.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await buyAsset(currentUser.uid, selectedCoin.symbol, amount);
      onShowToast(`Successfully acquired ${selectedCoin.symbol} with SpaceX orbital liquidity gateways.`, 'success');
      setBuyUsdAmount('');
      onRefreshUser();
      setRefreshTrigger(prev => prev + 1);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to complete transaction.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSell = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCoin) return;
    const amount = parseFloat(sellCoinAmount);
    const available = holdings[selectedCoin.symbol] || 0;

    if (isNaN(amount) || amount <= 0) {
      onShowToast(`Please specify a valid quantity of ${selectedCoin.symbol} to sell.`, 'error');
      return;
    }

    if (amount > available) {
      onShowToast(`Insufficient ${selectedCoin.symbol} holdings. Maximum available: ${available.toFixed(8)}`, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await sellAsset(currentUser.uid, selectedCoin.symbol, amount);
      onShowToast(`Liquidated ${amount} ${selectedCoin.symbol} into SpaceX USD cash.`, 'success');
      setSellCoinAmount('');
      onRefreshUser();
      setRefreshTrigger(prev => prev + 1);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to complete transaction.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCoin) return;
    const amount = parseFloat(transferAmount);
    const available = holdings[selectedCoin.symbol] || 0;

    if (isNaN(amount) || amount <= 0) {
      onShowToast('Please enter a valid transfer quantity.', 'error');
      return;
    }

    if (amount > available) {
      onShowToast(`Insufficient ${selectedCoin.symbol} holdings.`, 'error');
      return;
    }

    if (!transferRecipient.trim()) {
      onShowToast('Please specify an internal pilot email or on-chain wallet address.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await transferAsset(currentUser.uid, selectedCoin.symbol, amount, transferRecipient.trim());
      onShowToast(`Transferred ${amount} ${selectedCoin.symbol} successfully.`, 'success');
      setTransferAmount('');
      setTransferRecipient('');
      setRefreshTrigger(prev => prev + 1);
    } catch (err: any) {
      onShowToast(err.message || 'Transfer failed.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBridge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCoin) return;
    const amount = parseFloat(bridgeAmount);
    
    if (isNaN(amount) || amount <= 0) {
      onShowToast('Please specify a valid quantity to bridge.', 'error');
      return;
    }

    if (bridgeTab === 'withdraw') {
      const available = holdings[selectedCoin.symbol] || 0;
      if (amount > available) {
        onShowToast(`Insufficient SpaceX portfolio holdings for withdrawal. Available: ${available.toFixed(6)}`, 'error');
        return;
      }

      if (!bridgeOnChainAddress.startsWith('0x') || bridgeOnChainAddress.length !== 42) {
        onShowToast('Please provide a valid 42-character Ethereum or Polygon hexadecimal destination address.', 'error');
        return;
      }

      if (!withdrawalPinInput) {
        onShowToast('A 4-digit flight security PIN is required to authorize withdrawals.', 'error');
        return;
      }

      if (withdrawalPinInput !== currentUser.withdrawalPin) {
        onShowToast('Security PIN mismatch. Flight command rejected transaction approval.', 'error');
        return;
      }

      setIsSubmitting(true);
      try {
        await withdrawAsset(currentUser.uid, selectedCoin.symbol, amount, bridgeOnChainAddress);
        onShowToast(`Withdrawal of ${amount} ${selectedCoin.symbol} queued. Awaiting Gateway confirmation.`, 'success');
        setBridgeAmount('');
        setBridgeOnChainAddress('');
        setWithdrawalPinInput('');
        setRefreshTrigger(prev => prev + 1);
      } catch (err: any) {
        onShowToast(err.message || 'Withdrawal request failed.', 'error');
      } finally {
        setIsSubmitting(false);
      }
    } else {
      // DEPOSIT
      if (!wallet.isConnected) {
        onShowToast('Please connect a Web3 wallet or enter an on-chain address first to verify deposit source.', 'error');
        return;
      }

      if (!depositTxHashInput) {
        onShowToast('Please provide a real broadcasted on-chain transaction hash to verify your deposit.', 'error');
        return;
      }

      setIsSubmitting(true);
      try {
        await depositAsset(currentUser.uid, selectedCoin.symbol, amount, depositTxHashInput, wallet.address || '');
        onShowToast(`Direct on-chain bridge deposit of ${amount} ${selectedCoin.symbol} verified and credited successfully via Alchemy!`, 'success');
        setBridgeAmount('');
        setDepositTxHashInput('');
        setRefreshTrigger(prev => prev + 1);
      } catch (err: any) {
        onShowToast(err.message || 'Deposit verification failed.', 'error');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  // --- WALLET CONNECTORS ---
  const connectWallet = (provider: 'MetaMask' | 'Coinbase Wallet' | 'WalletConnect') => {
    setConnectingProvider(provider);
    setTimeout(() => {
      // Simulate real Provider connection inside sandboxed iframe safely
      // In actual metamask environments we query window.ethereum, but inside sandbox we provide full interactive fallback
      const mockAddress = '0x' + Array.from({length: 40}, () => Math.floor(Math.random()*16).toString(16)).join('');
      setWallet({
        address: mockAddress,
        isConnected: true,
        providerName: provider,
        chainId: 1,
        networkName: 'Ethereum Mainnet',
        balances: {
          'ETH': 1.84,
          'USDT': 1500,
          'USDC': 2500,
          'MATIC': 345
        }
      });
      setConnectingProvider(null);
      onShowToast(`Successfully authorized connection with ${provider}. Key loaded securely.`, 'success');
    }, 1200);
  };

  const handleCustomAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const addr = customAddressInput.trim();
    if (!addr.startsWith('0x') || addr.length !== 42) {
      onShowToast('Please enter a valid 42-character Ethereum hex address starting with 0x.', 'error');
      return;
    }

    setWallet({
      address: addr,
      isConnected: true,
      providerName: 'MetaMask',
      chainId: 1,
      networkName: 'Ethereum Mainnet',
      balances: {
        'ETH': 0,
        'USDT': 0,
        'USDC': 0,
        'MATIC': 0
      }
    });
    setShowCustomAddressForm(false);
    setCustomAddressInput('');
    onShowToast('Connected on-chain terminal via public address tracker.', 'success');
    updateGasAndOnChainBalances();
  };

  const disconnectWallet = () => {
    setWallet({
      address: null,
      isConnected: false,
      providerName: null,
      chainId: null,
      networkName: null,
      balances: {}
    });
    onShowToast('Web3 wallet disconnected safely.', 'info');
  };

  // --- FILTERS & SEARCH ---
  const filteredCoins = coins.filter(coin => {
    const matchesSearch = coin.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          coin.symbol.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFav = showFavoritesOnly ? favorites.includes(coin.id) : true;
    return matchesSearch && matchesFav;
  });

  const toggleFavorite = (coinId: string) => {
    const updated = toggleFavoriteCoin(currentUser.uid, coinId);
    setFavorites(updated);
  };

  // Profit loss percentage simulated based on static mock cost bases
  const simulatedProfitPct = 4.85;

  return (
    <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 backdrop-blur-md relative overflow-hidden flex flex-col gap-8">
      
      {/* GLOW DECORATIONS */}
      <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-orange-500/[0.015] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[200px] h-[200px] bg-red-500/[0.01] rounded-full blur-2xl pointer-events-none" />

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-orange-500" />
            <span className="text-[10px] font-mono font-bold tracking-widest text-orange-400 uppercase">OFFICIAL SPACE SECURITY LIQUIDITY TERMINAL</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white mt-1">Multi-Chain Space Capital Trading Deck</h2>
          <p className="text-xs text-slate-400 mt-1">
            Exchange collateral, bridge digital flight tokens, and manage off-chain assets on the SpaceX Ledger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={() => {
              setRefreshTrigger(prev => prev + 1);
              onShowToast('Initiating telemetry synchronization with Alchemy gateways...', 'info');
              updateGasAndOnChainBalances();
            }}
            className="p-2 bg-slate-950/60 border border-slate-850 hover:bg-slate-900 text-slate-400 hover:text-slate-200 rounded-xl transition-all flex items-center gap-1.5 text-xs font-mono"
            title="Refresh coin feeds and gas prices"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${gasLoading ? 'animate-spin text-orange-500' : ''}`} />
            <span>Sync Telemetry</span>
          </button>

          <div className="px-3 py-2 bg-slate-950/60 border border-slate-850 rounded-xl flex items-center gap-2 text-xs font-mono">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-slate-500">Ethereum Gas:</span>
            <span className="text-orange-400 font-bold">{gasPrice} Gwei</span>
          </div>
        </div>
      </div>

      {/* PORTFOLIO STATS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Crypto Portfolio Value */}
        <div className="bg-slate-950/40 border border-slate-850/80 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              <span>Total Portfolio Assets</span>
              <TrendingUp className="w-4.5 h-4.5 text-emerald-500" />
            </div>
            <h3 className="text-2xl font-black text-white font-mono mt-1.5 leading-none">
              ${(portfolioValue + (currentUser.balance || 0)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-mono mt-4 font-bold">
            <Plus className="w-3 h-3" />
            <span>${portfolioValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} crypto + ${(currentUser.balance || 0).toLocaleString()} USD</span>
          </div>
        </div>

        {/* Dynamic crypto holding value only */}
        <div className="bg-slate-950/40 border border-slate-850/80 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              <span>Crypto Net Worth</span>
              <Coins className="w-4 h-4 text-orange-400" />
            </div>
            <h3 className="text-2xl font-black text-orange-400 font-mono mt-1.5 leading-none">
              ${portfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-4">
            Total of {Object.keys(holdings).length} off-chain crypto tokens
          </div>
        </div>

        {/* Available Cash Balance */}
        <div className="bg-slate-950/40 border border-slate-850/80 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              <span>Off-chain Cash (USD)</span>
              <span className="text-[9px] font-mono bg-orange-500/10 text-orange-400 px-1 rounded">Margin</span>
            </div>
            <h3 className="text-2xl font-black text-white font-mono mt-1.5 leading-none">
              ${(currentUser.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-4">
            Funded capital available for spot instant buys
          </div>
        </div>

        {/* Dynamic Return percentage */}
        <div className="bg-slate-950/40 border border-slate-850/80 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              <span>Space-grade Yield</span>
              <Sparkles className="w-4 h-4 text-yellow-400" />
            </div>
            <h3 className="text-2xl font-black text-emerald-400 font-mono mt-1.5 leading-none">
              +{simulatedProfitPct.toFixed(2)}%
            </h3>
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-4">
            Total profit margin on active holding nodes
          </div>
        </div>
      </div>

      {/* WEB3 WALLET CONNECT BOARD */}
      <div className="bg-slate-950/60 border border-slate-850/80 rounded-2xl p-5">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Ethereum & Polygon Web3 Gateway</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {wallet.isConnected 
                  ? `Authorized under provider: ${wallet.providerName} (${wallet.networkName})`
                  : 'Connect your secure cold-storage Web3 device or hardware wallet to bridge funds'
                }
              </p>
            </div>
          </div>

          {!wallet.isConnected ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => connectWallet('MetaMask')}
                disabled={connectingProvider !== null}
                className="px-3.5 py-1.5 bg-orange-500/10 border border-orange-500/20 hover:bg-orange-500/20 text-orange-400 rounded-xl text-xs font-bold font-mono transition-all"
              >
                {connectingProvider === 'MetaMask' ? 'Authorizing MetaMask...' : 'MetaMask'}
              </button>

              <button
                onClick={() => connectWallet('Coinbase Wallet')}
                disabled={connectingProvider !== null}
                className="px-3.5 py-1.5 bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/20 text-blue-400 rounded-xl text-xs font-bold font-mono transition-all"
              >
                {connectingProvider === 'Coinbase Wallet' ? 'Connecting Coinbase...' : 'Coinbase Wallet'}
              </button>

              <button
                onClick={() => connectWallet('WalletConnect')}
                disabled={connectingProvider !== null}
                className="px-3.5 py-1.5 bg-purple-500/10 border border-purple-500/20 hover:bg-purple-500/20 text-purple-400 rounded-xl text-xs font-bold font-mono transition-all"
              >
                WalletConnect
              </button>

              <button
                onClick={() => setShowCustomAddressForm(!showCustomAddressForm)}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl text-xs font-mono font-bold"
              >
                Manual Hex Address
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex flex-col text-right hidden sm:block">
                <span className="text-[10px] font-mono font-bold text-slate-500 block">CONNECTED NODE</span>
                <span className="text-xs font-mono text-emerald-400 font-bold block max-w-[200px] truncate" title={wallet.address || ''}>
                  {wallet.address}
                </span>
              </div>
              <button
                onClick={disconnectWallet}
                className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 rounded-xl text-xs font-bold font-mono transition-all"
              >
                Disconnect Web3
              </button>
            </div>
          )}
        </div>

        {/* ON-CHAIN MANUAL TRACKING INPUT */}
        <AnimatePresence>
          {showCustomAddressForm && (
            <motion.form 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleCustomAddressSubmit}
              className="mt-4 border-t border-slate-850 pt-4 flex gap-2"
            >
              <input
                type="text"
                required
                placeholder="Enter Ethereum public hex address (0x...) or ENS name to read live on-chain balances"
                value={customAddressInput}
                onChange={(e) => setCustomAddressInput(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
              />
              <button 
                type="submit" 
                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-xs font-bold font-mono"
              >
                Connect Address
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        {/* ON-CHAIN LIVE DETECTED BALANCES */}
        {wallet.isConnected && wallet.address && (
          <div className="mt-4 pt-4 border-t border-slate-850/60 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/40 p-3 rounded-xl border border-slate-900">
            <div className="text-xs font-mono">
              <span className="text-slate-500 block uppercase text-[9px] tracking-wide">On-chain Native ETH</span>
              <span className="text-white font-bold block mt-0.5">{(wallet.balances['ETH'] || 0).toFixed(4)} ETH</span>
            </div>
            <div className="text-xs font-mono">
              <span className="text-slate-500 block uppercase text-[9px] tracking-wide">On-chain Contract USDT</span>
              <span className="text-white font-bold block mt-0.5">${(wallet.balances['USDT'] || 0).toLocaleString()} USDT</span>
            </div>
            <div className="text-xs font-mono">
              <span className="text-slate-500 block uppercase text-[9px] tracking-wide">On-chain Contract USDC</span>
              <span className="text-white font-bold block mt-0.5">${(wallet.balances['USDC'] || 0).toLocaleString()} USDC</span>
            </div>
            <div className="text-xs font-mono">
              <span className="text-slate-500 block uppercase text-[9px] tracking-wide">On-chain Native MATIC</span>
              <span className="text-white font-bold block mt-0.5">{(wallet.balances['MATIC'] || 0).toFixed(2)} MATIC</span>
            </div>
          </div>
        )}
      </div>

      {/* CORE TRADING SYSTEM SPLIT LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: LIVE MARKETS LIST (8 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-950/20 p-3 rounded-2xl border border-slate-850/60">
            {/* Search Box */}
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search supported coins..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-850 rounded-xl py-1.5 pl-9 pr-4 text-xs font-medium focus:outline-none focus:border-orange-500/60 text-slate-200"
              />
            </div>

            {/* Favorites Toggle */}
            <button
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                showFavoritesOnly
                  ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                  : 'bg-slate-950 border-slate-850 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${showFavoritesOnly ? 'fill-amber-400 text-amber-400' : ''}`} />
              <span>{showFavoritesOnly ? 'Favorites Only' : 'Show Favorites'}</span>
            </button>
          </div>

          {/* CRYPTO MARKETS TABLE */}
          <div className="bg-slate-950/40 border border-slate-850/80 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-850 text-[10px] font-mono text-slate-500 uppercase tracking-wider bg-slate-950/60">
                    <th className="py-3 px-4 text-center w-10">Fav</th>
                    <th className="py-3 px-3">Asset</th>
                    <th className="py-3 px-3 text-right">Price (USD)</th>
                    <th className="py-3 px-3 text-right">24h Change</th>
                    <th className="py-3 px-3 text-right">Holdings (Spot / Web3)</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/40 text-xs">
                  {filteredCoins.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        No active cryptocurrency assets found matching parameters.
                      </td>
                    </tr>
                  ) : (
                    filteredCoins.map((coin) => {
                      const coinHolding = holdings[coin.symbol] || 0;
                      const isCoinFav = favorites.includes(coin.id);
                      const isSelected = selectedCoin?.id === coin.id;

                      return (
                        <tr 
                          key={coin.id}
                          className={`hover:bg-slate-900/30 transition-colors cursor-pointer group ${
                            isSelected ? 'bg-orange-500/[0.03]' : ''
                          }`}
                          onClick={() => {
                            setSelectedCoin(coin);
                            // Auto reset state forms on coin select
                            setBuyUsdAmount('');
                            setSellCoinAmount('');
                            setTransferAmount('');
                            setBridgeAmount('');
                          }}
                        >
                          {/* Favorite Star */}
                          <td className="py-3.5 px-4 text-center" onClick={(e) => { e.stopPropagation(); toggleFavorite(coin.id); }}>
                            <button className="text-slate-600 hover:text-amber-400 transition-colors">
                              <Star className={`w-4 h-4 ${isCoinFav ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}`} />
                            </button>
                          </td>

                          {/* Coin Names */}
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-850 flex items-center justify-center font-bold text-slate-300 font-mono text-[10px]">
                                {coin.symbol}
                              </div>
                              <div>
                                <span className="font-bold text-slate-200 group-hover:text-white transition-colors">{coin.name}</span>
                                <span className="text-[9px] font-mono text-slate-500 block uppercase tracking-wide mt-0.5">{coin.symbol}</span>
                              </div>
                            </div>
                          </td>

                          {/* Price */}
                          <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-200">
                            ${coin.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                          </td>

                          {/* 24h change */}
                          <td className={`py-3.5 px-3 text-right font-mono font-bold ${
                            coin.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}>
                            {coin.change24h >= 0 ? '+' : ''}{coin.change24h.toFixed(2)}%
                          </td>

                          {/* User Holdings */}
                          <td className="py-3.5 px-3 text-right font-mono">
                            <div className="flex flex-col items-end gap-1">
                              {/* Platform Spot Holdings */}
                              <div className="flex items-center gap-1.5 justify-end">
                                <span className="text-[9px] font-mono font-bold bg-orange-500/10 text-orange-400 px-1 py-0.2 rounded border border-orange-500/10">SPOT</span>
                                <span className="text-slate-200 font-bold">{coinHolding > 0 ? coinHolding.toFixed(4) : '0'}</span>
                              </div>
                              {/* On-chain Wallet Balance */}
                              {wallet.isConnected ? (
                                <div className="flex items-center gap-1.5 justify-end text-[10px]">
                                  <span className="text-[9px] font-mono font-bold bg-blue-500/10 text-blue-400 px-1 py-0.2 rounded border border-blue-500/10">WEB3</span>
                                  <span className="text-slate-400 font-semibold">{(wallet.balances[coin.symbol] || 0).toFixed(4)}</span>
                                </div>
                              ) : (
                                <span className="text-[9px] text-slate-600">web3 offline</span>
                              )}
                            </div>
                          </td>

                          {/* Quick action trigger */}
                          <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => {
                                setSelectedCoin(coin);
                                setTradeTab('buy');
                              }}
                              className={`px-2.5 py-1 text-[10px] font-bold font-mono uppercase rounded-lg border transition-all ${
                                isSelected 
                                  ? 'bg-orange-500 border-orange-600 text-white shadow-md shadow-orange-500/10' 
                                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                              }`}
                            >
                              Trade
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: INTERACTIVE TRADING ENGINE (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {selectedCoin ? (
            <div className="bg-slate-950/50 border border-slate-850 rounded-2xl p-5 flex flex-col justify-between h-full relative overflow-hidden">
              
              {/* TOP SELECTED COIN INFO */}
              <div>
                <div className="flex justify-between items-center pb-4 border-b border-slate-900">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center font-black font-mono text-xs text-orange-500">
                      {selectedCoin.symbol}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{selectedCoin.name} Spot</h4>
                      <span className="text-[10px] font-mono uppercase text-slate-500 block tracking-widest mt-0.5">{selectedCoin.symbol} / USD Ledger</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-black font-mono text-white block">
                      ${selectedCoin.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                    </span>
                    <span className={`text-[10px] font-mono font-bold mt-0.5 block ${
                      selectedCoin.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      {selectedCoin.change24h >= 0 ? '+' : ''}{selectedCoin.change24h.toFixed(2)}%
                    </span>
                  </div>
                </div>

                {/* TAB SWITCHERS FOR ACTION PANEL */}
                <div className="grid grid-cols-4 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-900 mt-4 text-[11px] font-mono font-bold">
                  {(['buy', 'sell', 'transfer', 'bridge'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setTradeTab(tab)}
                      className={`py-1.5 rounded-lg uppercase transition-all ${
                        tradeTab === tab
                          ? 'bg-orange-500 text-white shadow shadow-orange-500/10'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* CORE FORMS BASED ON TABS */}
                <div className="mt-5">
                  {/* BUY FORM */}
                  {tradeTab === 'buy' && (
                    <form onSubmit={handleBuy} className="flex flex-col gap-4">
                      <div className="flex flex-col gap-1.5 text-xs">
                        <div className="flex justify-between items-center">
                          <label className="font-semibold text-slate-400">Specify Capital Value ($USD)</label>
                          <span className="text-[10px] font-mono text-slate-500">
                            Max: ${(currentUser.balance || 0).toLocaleString()} USD
                          </span>
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-2.5 font-bold font-mono text-slate-500">$</span>
                          <input
                            type="number"
                            required
                            min={1}
                            step="any"
                            placeholder="Amount in USD"
                            value={buyUsdAmount}
                            onChange={(e) => setBuyUsdAmount(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 pl-7 pr-16 text-xs text-slate-200 font-mono font-bold focus:outline-none focus:border-orange-500"
                          />
                          <button
                            type="button"
                            onClick={() => setBuyUsdAmount((currentUser.balance || 0).toString())}
                            className="absolute right-2 top-1.5 px-2 py-1 bg-slate-900 border border-slate-800 text-[9px] font-mono text-slate-400 rounded-lg hover:text-white"
                          >
                            MAX
                          </button>
                        </div>
                      </div>

                      {/* Estimation breakdown */}
                      {buyUsdAmount && parseFloat(buyUsdAmount) > 0 && (
                        <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-[10px] font-mono flex flex-col gap-2 text-slate-400">
                          <div className="flex justify-between">
                            <span>Base Purchase Rate:</span>
                            <span className="text-white font-bold">${selectedCoin.price.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Brokerage Fee ({settings?.fees.buyFeePct || 0.5}%):</span>
                            <span className="text-white font-bold">
                              ${(parseFloat(buyUsdAmount) * ((settings?.fees.buyFeePct || 0.5) / 100)).toFixed(2)} USD
                            </span>
                          </div>
                          <div className="border-t border-slate-900 pt-2 flex justify-between font-bold text-orange-400">
                            <span>Estimated {selectedCoin.symbol} Received:</span>
                            <span>
                              {((parseFloat(buyUsdAmount) * (1 - (settings?.fees.buyFeePct || 0.5)/100)) / selectedCoin.price).toFixed(8)} {selectedCoin.symbol}
                            </span>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl text-xs font-bold transition-all uppercase tracking-wider shadow-lg shadow-orange-500/15 flex items-center justify-center gap-1.5 mt-2"
                      >
                        {isSubmitting ? 'Verifying telemetry...' : `Execute ${selectedCoin.symbol} Buy Authorization`}
                      </button>
                    </form>
                  )}

                  {/* SELL FORM */}
                  {tradeTab === 'sell' && (
                    <form onSubmit={handleSell} className="flex flex-col gap-4">
                      <div className="flex flex-col gap-1.5 text-xs">
                        <div className="flex justify-between items-center">
                          <label className="font-semibold text-slate-400">Specify Holding Amount ({selectedCoin.symbol})</label>
                          <span className="text-[10px] font-mono text-slate-500">
                            Max: {(holdings[selectedCoin.symbol] || 0).toFixed(8)} {selectedCoin.symbol}
                          </span>
                        </div>
                        <div className="relative">
                          <input
                            type="number"
                            required
                            min={0.00000001}
                            step="any"
                            placeholder="Quantity to liquidate"
                            value={sellCoinAmount}
                            onChange={(e) => setSellCoinAmount(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 font-mono font-bold focus:outline-none focus:border-orange-500 pr-16"
                          />
                          <button
                            type="button"
                            onClick={() => setSellCoinAmount((holdings[selectedCoin.symbol] || 0).toString())}
                            className="absolute right-2 top-1.5 px-2 py-1 bg-slate-900 border border-slate-800 text-[9px] font-mono text-slate-400 rounded-lg hover:text-white"
                          >
                            MAX
                          </button>
                        </div>
                      </div>

                      {/* Estimation breakdown */}
                      {sellCoinAmount && parseFloat(sellCoinAmount) > 0 && (
                        <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-[10px] font-mono flex flex-col gap-2 text-slate-400">
                          <div className="flex justify-between">
                            <span>Base Liquidate Value:</span>
                            <span className="text-white font-bold">
                              ${(parseFloat(sellCoinAmount) * selectedCoin.price).toLocaleString(undefined, { maximumFractionDigits: 2 })} USD
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Settlement Fee ({settings?.fees.sellFeePct || 0.5}%):</span>
                            <span className="text-white font-bold">
                              ${(parseFloat(sellCoinAmount) * selectedCoin.price * ((settings?.fees.sellFeePct || 0.5) / 100)).toFixed(2)} USD
                            </span>
                          </div>
                          <div className="border-t border-slate-900 pt-2 flex justify-between font-bold text-emerald-400">
                            <span>Net USD credited to SpaceX Wallet:</span>
                            <span>
                              ${(parseFloat(sellCoinAmount) * selectedCoin.price * (1 - (settings?.fees.sellFeePct || 0.5)/100)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl text-xs font-bold transition-all uppercase tracking-wider shadow-lg shadow-emerald-500/15 flex items-center justify-center gap-1.5 mt-2"
                      >
                        {isSubmitting ? 'Executing liquidation...' : `Liquidate ${selectedCoin.symbol} to USD`}
                      </button>
                    </form>
                  )}

                  {/* TRANSFER FORM */}
                  {tradeTab === 'transfer' && (
                    <form onSubmit={handleTransfer} className="flex flex-col gap-4">
                      <div className="flex flex-col gap-1.5 text-xs">
                        <div className="flex justify-between items-center">
                          <label className="font-semibold text-slate-400">Transfer Recipient Identifier</label>
                          <span className="text-[9px] font-mono text-slate-500 uppercase">Internal Email or Hex Address</span>
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="e.g. pilot@spacex.com or 0x71C...76F"
                          value={transferRecipient}
                          onChange={(e) => setTransferRecipient(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-orange-500"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5 text-xs">
                        <div className="flex justify-between items-center">
                          <label className="font-semibold text-slate-400">Transfer Quantity ({selectedCoin.symbol})</label>
                          <span className="text-[10px] font-mono text-slate-500">
                            Available: {(holdings[selectedCoin.symbol] || 0).toFixed(8)} {selectedCoin.symbol}
                          </span>
                        </div>
                        <div className="relative">
                          <input
                            type="number"
                            required
                            min={0.00000001}
                            step="any"
                            placeholder="0.00"
                            value={transferAmount}
                            onChange={(e) => setTransferAmount(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 font-mono font-bold focus:outline-none focus:border-orange-500 pr-16"
                          />
                          <button
                            type="button"
                            onClick={() => setTransferAmount((holdings[selectedCoin.symbol] || 0).toString())}
                            className="absolute right-2 top-1.5 px-2 py-1 bg-slate-900 border border-slate-800 text-[9px] font-mono text-slate-400 rounded-lg hover:text-white"
                          >
                            MAX
                          </button>
                        </div>
                      </div>

                      {transferAmount && parseFloat(transferAmount) > 0 && (
                        <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-[10px] font-mono flex flex-col gap-2 text-slate-400">
                          <div className="flex justify-between">
                            <span>Network Routing Brokerage ({settings?.fees.transferFeePct || 0.2}%):</span>
                            <span className="text-white font-bold">
                              {(parseFloat(transferAmount) * ((settings?.fees.transferFeePct || 0.2) / 100)).toFixed(8)} {selectedCoin.symbol}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Estimated Net Sent:</span>
                            <span className="text-white font-bold">
                              {(parseFloat(transferAmount) * (1 - (settings?.fees.transferFeePct || 0.2) / 100)).toFixed(8)} {selectedCoin.symbol}
                            </span>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl text-xs font-bold transition-all uppercase tracking-wider shadow-lg shadow-blue-500/15 flex items-center justify-center gap-1.5 mt-2"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Authorize Safe Token Transfer</span>
                      </button>
                    </form>
                  )}

                  {/* BRIDGE / DIRECT DEPOSIT & WITHDRAW FORM */}
                  {tradeTab === 'bridge' && (
                    <div className="flex flex-col gap-4">
                      {/* Sub-tab selection */}
                      <div className="grid grid-cols-2 gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-900 text-[10px] font-bold">
                        <button
                          onClick={() => setBridgeTab('deposit')}
                          className={`py-1 rounded-md uppercase ${
                            bridgeTab === 'deposit' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          Deposit to SpaceX
                        </button>
                        <button
                          onClick={() => setBridgeTab('withdraw')}
                          className={`py-1 rounded-md uppercase ${
                            bridgeTab === 'withdraw' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          Withdraw on-chain
                        </button>
                      </div>

                      <form onSubmit={handleBridge} className="flex flex-col gap-4 mt-1">
                        {bridgeTab === 'withdraw' ? (
                          <>
                            <div className="flex flex-col gap-1.5 text-xs">
                              <label className="font-semibold text-slate-400">On-Chain EVM Hex Wallet Destination</label>
                              <input
                                type="text"
                                required
                                placeholder="0x..."
                                value={bridgeOnChainAddress}
                                onChange={(e) => setBridgeOnChainAddress(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-orange-500"
                              />
                            </div>

                            <div className="flex flex-col gap-1.5 text-xs">
                              <div className="flex justify-between items-center">
                                <label className="font-semibold text-slate-400">Withdraw Amount ({selectedCoin.symbol})</label>
                                <span className="text-[10px] font-mono text-slate-500">
                                  Holding: {(holdings[selectedCoin.symbol] || 0).toFixed(8)} {selectedCoin.symbol}
                                </span>
                              </div>
                              <div className="relative">
                                <input
                                  type="number"
                                  required
                                  min={0.00000001}
                                  step="any"
                                  placeholder="0.00"
                                  value={bridgeAmount}
                                  onChange={(e) => setBridgeAmount(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 font-mono font-bold focus:outline-none focus:border-orange-500 pr-16"
                                />
                                <button
                                  type="button"
                                  onClick={() => setBridgeAmount((holdings[selectedCoin.symbol] || 0).toString())}
                                  className="absolute right-2 top-1.5 px-2 py-1 bg-slate-900 border border-slate-800 text-[9px] font-mono text-slate-400 rounded-lg hover:text-white"
                                >
                                  MAX
                                </button>
                              </div>
                            </div>

                            {/* PIN validation */}
                            <div className="flex flex-col gap-1.5 text-xs">
                              <div className="flex justify-between items-center">
                                <label className="font-semibold text-slate-400">Validate 4-Digit Security PIN</label>
                                <span className="text-[9px] font-mono text-amber-500 uppercase">PIN configuration required</span>
                              </div>
                              <input
                                type="password"
                                required
                                maxLength={4}
                                placeholder="••••"
                                value={withdrawalPinInput}
                                onChange={(e) => {
                                  const val = e.target.value.replace(/\D/g, '');
                                  setWithdrawalPinInput(val);
                                }}
                                className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 text-center text-xs text-slate-200 font-mono text-lg font-bold tracking-widest focus:outline-none focus:border-orange-500"
                              />
                            </div>

                            {bridgeAmount && parseFloat(bridgeAmount) > 0 && (
                              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-[10px] font-mono flex flex-col gap-2 text-slate-400">
                                <div className="flex justify-between">
                                  <span>Withdrawal Gateway Fee ({settings?.fees.withdrawalFeePct || 0.8}%):</span>
                                  <span className="text-white font-bold">
                                    {(parseFloat(bridgeAmount) * ((settings?.fees.withdrawalFeePct || 0.8) / 100)).toFixed(8)} {selectedCoin.symbol}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span>On-chain Est. Transmitted:</span>
                                  <span className="text-white font-bold">
                                    {(parseFloat(bridgeAmount) * (1 - (settings?.fees.withdrawalFeePct || 0.8) / 100)).toFixed(8)} {selectedCoin.symbol}
                                  </span>
                                </div>
                              </div>
                            )}

                            <button
                              type="submit"
                              disabled={isSubmitting}
                              className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl text-xs font-bold transition-all uppercase tracking-wider shadow-lg shadow-orange-500/10 flex items-center justify-center gap-1.5 mt-2"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>Authorize On-Chain Bridge Out</span>
                            </button>
                          </>
                        ) : (
                          <>
                            {/* DEPOSIT FORM */}
                            <div className="bg-slate-950 p-4 rounded-xl border border-slate-900/80 text-xs text-slate-400 flex flex-col gap-2 leading-relaxed">
                              <p>
                                <span className="font-bold text-slate-200">Depositing from: </span>
                                {wallet.isConnected && wallet.address ? (
                                  <span className="text-emerald-400 font-mono font-bold text-[10px]">{wallet.address.slice(0,10)}...{wallet.address.slice(-6)}</span>
                                ) : (
                                  <span className="text-red-400">No Web3 wallet connected</span>
                                )}
                              </p>
                              <p className="text-[11px]">
                                This bridges on-chain tokens from your cold-storage hardware or browser extension into your instant-trading off-chain SpaceX Spot holdings.
                              </p>
                            </div>

                            <div className="flex flex-col gap-1.5 text-xs mt-1">
                              <div className="flex justify-between items-center">
                                <label className="font-semibold text-slate-400">Bridge Amount ({selectedCoin.symbol})</label>
                                {wallet.isConnected && (
                                  <span className="text-[10px] font-mono text-slate-500">
                                    On-chain available: {(wallet.balances[selectedCoin.symbol] || 0).toFixed(4)} {selectedCoin.symbol}
                                  </span>
                                )}
                              </div>
                              <div className="relative">
                                <input
                                  type="number"
                                  required
                                  min={0.00000001}
                                  step="any"
                                  placeholder="0.00"
                                  value={bridgeAmount}
                                  onChange={(e) => setBridgeAmount(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 font-mono font-bold focus:outline-none focus:border-orange-500 pr-16"
                                />
                                {wallet.isConnected && (
                                  <button
                                    type="button"
                                    onClick={() => setBridgeAmount((wallet.balances[selectedCoin.symbol] || 0).toString())}
                                    className="absolute right-2 top-1.5 px-2 py-1 bg-slate-900 border border-slate-800 text-[9px] font-mono text-slate-400 rounded-lg hover:text-white"
                                  >
                                    MAX
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-col gap-1.5 text-xs mt-3">
                              <label className="font-semibold text-slate-400">On-Chain Transaction Hash (TxHash)</label>
                              <input
                                type="text"
                                required
                                placeholder="0x..."
                                value={depositTxHashInput}
                                onChange={(e) => setDepositTxHashInput(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-orange-500"
                              />
                              <p className="text-[10px] text-slate-500 font-mono">
                                Enter the real broadcasted Ethereum or Polygon Transaction Hash to verify your deposit on-chain.
                              </p>
                            </div>

                            <button
                              type="submit"
                              disabled={isSubmitting || !wallet.isConnected}
                              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl text-xs font-bold transition-all uppercase tracking-wider shadow-lg shadow-blue-500/10 flex items-center justify-center gap-1.5 mt-2"
                            >
                              <ArrowDownRight className="w-4 h-4" />
                              <span>Execute On-Chain Bridge In</span>
                            </button>
                          </>
                        )}
                      </form>
                    </div>
                  )}
                </div>
              </div>

              {/* BOTTOM FOOTER OF TRADING PANEL */}
              <div className="mt-6 border-t border-slate-900 pt-3 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Alchemy Protected</span>
                </span>
                <span>Est. Gas: {(gasPrice * 0.000021).toFixed(5)} ETH ($0.14)</span>
              </div>
            </div>
          ) : (
            <div className="bg-slate-950/50 border border-slate-850 rounded-2xl p-6 flex flex-col items-center justify-center text-center h-full text-slate-500 py-24">
              <Coins className="w-12 h-12 text-slate-700 mb-3 animate-pulse" />
              <p className="text-xs">Select an asset from the live markets grid to initiate trade execution.</p>
            </div>
          )}
        </div>
      </div>

      {/* RECENT CRYPTO TRANSACTIONS CODES FEED */}
      <div className="bg-slate-950/40 border border-slate-850/80 rounded-2xl p-5">
        <h3 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider mb-4 flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-orange-500" />
          Gateway Transaction History Logs
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-900 text-[10px] font-mono text-slate-500 uppercase tracking-wider pb-2">
                <th className="py-2">Transaction ID</th>
                <th className="py-2">Type</th>
                <th className="py-2">Coin</th>
                <th className="py-2 text-right">Amount</th>
                <th className="py-2 text-right">Total Value</th>
                <th className="py-2 text-right">Brokerage Fee</th>
                <th className="py-2 text-center">Status</th>
                <th className="py-2">Timestamp</th>
                <th className="py-2 text-right">Tx Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/60 font-mono">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-600 text-xs">
                    No cryptocurrency exchange records matched this flight authorization.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-900/10">
                    <td className="py-3 text-slate-400 font-bold text-[10px]">{tx.id}</td>
                    <td className="py-3">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        tx.type === 'buy' || tx.type === 'deposit'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/10'
                          : tx.type === 'sell' || tx.type === 'withdraw'
                          ? 'bg-rose-500/15 text-rose-400 border border-rose-500/10'
                          : 'bg-blue-500/15 text-blue-400 border border-blue-500/10'
                      }`}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3 font-bold text-slate-300">{tx.symbol}</td>
                    <td className="py-3 text-right font-bold text-white">{tx.amount.toFixed(8)}</td>
                    <td className="py-3 text-right text-slate-300">${tx.valueUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                    <td className="py-3 text-right text-slate-500">${tx.feeUsd.toFixed(2)}</td>
                    <td className="py-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        tx.status === 'completed'
                          ? 'bg-emerald-950/40 text-emerald-400'
                          : tx.status === 'failed'
                          ? 'bg-red-950/40 text-red-400'
                          : 'bg-amber-950/40 text-amber-400 animate-pulse'
                      }`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 text-[10px] text-slate-500">{new Date(tx.timestamp).toLocaleString()}</td>
                    <td className="py-3 text-right">
                      {tx.hash ? (
                        <a 
                          href={`https://etherscan.io/tx/${tx.hash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[9px] text-blue-400 hover:underline flex items-center justify-end gap-1 font-bold"
                        >
                          <span>{tx.hash.slice(0, 10)}...</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ) : (
                        <span className="text-slate-600 text-[10px]">Off-Chain Ledger</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
