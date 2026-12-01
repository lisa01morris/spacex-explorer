import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Coins, Wallet, RefreshCw, Search, Star, 
  TrendingUp, Lock, ShieldCheck, Layers, ExternalLink, AlertTriangle, Sparkles
} from 'lucide-react';

import { SpaceXUser } from '../types/spacex';
import { Coin, CryptoHoldings, CryptoTransaction, WalletConnection, CryptoSystemSettings } from '../types/crypto';
import { 
  getLiveCoins, getPortfolioHoldings, getCryptoTransactions, getFavoriteCoins, 
  toggleFavoriteCoin, getCryptoSettings, getPortfolioValue, syncLivePrices 
} from '../services/cryptoTrading';
import { fetchNativeBalance, fetchERC20Balance, fetchGasPrice } from '../services/alchemy';

interface CryptoDashboardProps {
  currentUser: SpaceXUser | null;
  onShowToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  onRefreshUser: () => void;
}

export default function CryptoDashboard({ currentUser, onShowToast, onRefreshUser }: CryptoDashboardProps) {
  const activeUid = currentUser?.uid || 'guest';
  const activeBalance = currentUser?.balance || 0;

  // --- STATES ---
  const [coins, setCoins] = useState<Coin[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [holdings, setHoldings] = useState<CryptoHoldings>({});
  const [transactions, setTransactions] = useState<CryptoTransaction[]>([]);
  const [settings, setSettings] = useState<CryptoSystemSettings | null>(null);
  
  // Wallet states (Read-Only Public Address Telemetry Explorer via Alchemy)
  const [wallet, setWallet] = useState<WalletConnection>({
    address: null,
    isConnected: false,
    providerName: null,
    chainId: null,
    networkName: null,
    balances: {}
  });
  const [customAddressInput, setCustomAddressInput] = useState('');
  const [showCustomAddressForm, setShowCustomAddressForm] = useState(false);
  const [gasPrice, setGasPrice] = useState<number>(20);
  const [gasLoading, setGasLoading] = useState(false);

  // Educational Calculator states
  const [selectedCoin, setSelectedCoin] = useState<Coin | null>(null);
  const [simulatorUsdInput, setSimulatorUsdInput] = useState('100');

  // Stats
  const [portfolioValue, setPortfolioValue] = useState(0);

  // Refresh interval
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // --- LOADING DATA ---
  useEffect(() => {
    const syncPrices = async () => {
      const freshPrices = await syncLivePrices();
      setCoins(freshPrices);
      const portValue = currentUser ? getPortfolioValue(activeUid, freshPrices) : 0;
      setPortfolioValue(portValue);
    };
    syncPrices();

    const liveCoins = getLiveCoins();
    setCoins(liveCoins);
    setFavorites(getFavoriteCoins(activeUid));
    setHoldings(currentUser ? getPortfolioHoldings(activeUid) : {});
    setTransactions(currentUser ? getCryptoTransactions(activeUid) : []);
    
    const currSettings = getCryptoSettings();
    setSettings(currSettings);

    const portValue = currentUser ? getPortfolioValue(activeUid, liveCoins) : 0;
    setPortfolioValue(portValue);

    if (!selectedCoin && liveCoins.length > 0) {
      setSelectedCoin(liveCoins[0]);
    }
  }, [activeUid, currentUser, refreshTrigger]);

  // Gas Price fetcher
  const updateGasAndOnChainBalances = async () => {
    setGasLoading(true);
    try {
      const price = await fetchGasPrice();
      setGasPrice(Number(price.toFixed(1)));

      if (wallet.isConnected && wallet.address) {
        const ethBalance = await fetchNativeBalance(wallet.address, 'ethereum');
        const usdtBalance = await fetchERC20Balance(
          wallet.address, 
          '0xdAC17F958D2ee523a2206206994597C13D831ec7', 
          6, 
          'ethereum'
        );
        const usdcBalance = await fetchERC20Balance(
          wallet.address, 
          '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', 
          6, 
          'ethereum'
        );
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
    const interval = setInterval(() => {
      setRefreshTrigger(prev => prev + 1);
    }, 6000);

    return () => clearInterval(interval);
  }, [wallet.isConnected, wallet.address]);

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
      providerName: 'Read-Only Address Tracker',
      chainId: 1,
      networkName: 'Ethereum Mainnet (Read-Only)',
      balances: {
        'ETH': 0,
        'USDT': 0,
        'USDC': 0,
        'MATIC': 0
      }
    });
    setShowCustomAddressForm(false);
    setCustomAddressInput('');
    onShowToast('Connected read-only public address telemetry via Alchemy.', 'success');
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
    onShowToast('Read-only address tracker disconnected.', 'info');
  };

  // --- FILTERS & SEARCH ---
  const filteredCoins = coins.filter(coin => {
    const matchesSearch = coin.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          coin.symbol.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFav = showFavoritesOnly ? favorites.includes(coin.id) : true;
    return matchesSearch && matchesFav;
  });

  const toggleFavorite = (coinId: string) => {
    const updated = toggleFavoriteCoin(activeUid, coinId);
    setFavorites(updated);
  };

  // Strictly $0.00 / 0.00% baseline — no synthetic yield
  const simulatedProfitPct = 0;

  return (
    <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 backdrop-blur-md relative overflow-hidden flex flex-col gap-8">
      
      {/* GLOW DECORATIONS */}
      <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-orange-500/[0.015] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[200px] h-[200px] bg-red-500/[0.01] rounded-full blur-2xl pointer-events-none" />

      {/* EDUCATIONAL / DEMO SAFETY BANNER */}
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-200">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-mono font-bold uppercase text-amber-300">[EDUCATIONAL MARKET FEED & DEMO TELEMETRY]</span>
          <p className="text-[11px] text-amber-100/80 mt-0.5 leading-relaxed">
            Real-money deposits, withdrawals, and live trading are disabled in this educational version. Inspect live CoinGecko/CryptoCompare prices and read-only Ethereum/Polygon balances via Alchemy. To request simulated demo credits, open <strong>Funding Requests</strong> in your Flight Deck.
          </p>
        </div>
      </div>

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-orange-500" />
            <span className="text-[10px] font-mono font-bold tracking-widest text-orange-400 uppercase">EDUCATIONAL MARKET & TELEMETRY TERMINAL</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white mt-1">Multi-Chain Market Watchlist & On-Chain Explorer</h2>
          <p className="text-xs text-slate-400 mt-1">
            Monitor live crypto prices, track gas telemetry, and run simulated demo conversion calculations.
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
        <div className="bg-slate-950/40 border border-slate-850/80 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              <span>Simulated Portfolio (DEMO)</span>
              <TrendingUp className="w-4.5 h-4.5 text-emerald-500" />
            </div>
            <h3 className="text-2xl font-black text-white font-mono mt-1.5 leading-none">
              ${(portfolioValue + activeBalance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono mt-4 font-bold">
            <span>${portfolioValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} sim + ${activeBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</span>
          </div>
        </div>

        <div className="bg-slate-950/40 border border-slate-850/80 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              <span>Simulated Holdings</span>
              <Coins className="w-4 h-4 text-orange-400" />
            </div>
            <h3 className="text-2xl font-black text-orange-400 font-mono mt-1.5 leading-none">
              ${portfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-4">
            {Object.keys(holdings).length} tracked assets (DEMO DATA)
          </div>
        </div>

        <div className="bg-slate-950/40 border border-slate-850/80 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              <span>Available Simulated USD</span>
              <span className="text-[9px] font-mono bg-orange-500/10 text-orange-400 px-1 rounded">DEMO</span>
            </div>
            <h3 className="text-2xl font-black text-white font-mono mt-1.5 leading-none">
              ${activeBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-4">
            Credited only via Super Admin review
          </div>
        </div>

        <div className="bg-slate-950/40 border border-slate-850/80 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              <span>Simulated Return</span>
              <Sparkles className="w-4 h-4 text-yellow-400" />
            </div>
            <h3 className="text-2xl font-black text-slate-300 font-mono mt-1.5 leading-none">
              {simulatedProfitPct.toFixed(2)}%
            </h3>
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-4">
            No artificial gains generated
          </div>
        </div>
      </div>

      {/* READ-ONLY ON-CHAIN ADDRESS TRACKER */}
      <div className="bg-slate-950/60 border border-slate-850/80 rounded-2xl p-5">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Read-Only Ethereum & Polygon Telemetry Tracker</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {wallet.isConnected 
                  ? `Inspecting public telemetry for ${wallet.address} (${wallet.networkName})`
                  : 'Enter any public 0x address to read live on-chain token balances via Alchemy (read-only)'
                }
              </p>
            </div>
          </div>

          {!wallet.isConnected ? (
            <button
              onClick={() => setShowCustomAddressForm(!showCustomAddressForm)}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-xl text-xs font-mono font-bold transition-all"
            >
              Inspect Public 0x Address
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex flex-col text-right hidden sm:block">
                <span className="text-[10px] font-mono font-bold text-slate-500 block">READ-ONLY ADDRESS</span>
                <span className="text-xs font-mono text-emerald-400 font-bold block max-w-[200px] truncate" title={wallet.address || ''}>
                  {wallet.address}
                </span>
              </div>
              <button
                onClick={disconnectWallet}
                className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 rounded-xl text-xs font-bold font-mono transition-all"
              >
                Clear Address
              </button>
            </div>
          )}
        </div>

        <AnimatePresence>
          {showCustomAddressForm && (
            <motion.form 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleCustomAddressSubmit}
              className="mt-4 border-t border-slate-850 pt-4 flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                required
                placeholder="Enter Ethereum public hex address (0x...) to read live balances"
                value={customAddressInput}
                onChange={(e) => setCustomAddressInput(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
              />
              <button 
                type="submit" 
                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-xs font-bold font-mono shrink-0"
              >
                Inspect Address
              </button>
            </motion.form>
          )}
        </AnimatePresence>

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

      {/* CORE MARKET WATCHLIST & SIMULATOR INSPECTOR SPLIT LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: LIVE MARKETS LIST */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-950/20 p-3 rounded-2xl border border-slate-850/60">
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

          <div className="bg-slate-950/40 border border-slate-850/80 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-850 text-[10px] font-mono text-slate-500 uppercase tracking-wider bg-slate-950/60">
                    <th className="py-3 px-4 text-center w-10">Fav</th>
                    <th className="py-3 px-3">Asset</th>
                    <th className="py-3 px-3 text-right">Live Price (USD)</th>
                    <th className="py-3 px-3 text-right">24h Change</th>
                    <th className="py-3 px-4 text-center">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/40 text-xs">
                  {filteredCoins.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-500">
                        No active cryptocurrency assets found matching parameters.
                      </td>
                    </tr>
                  ) : (
                    filteredCoins.map((coin) => {
                      const isCoinFav = favorites.includes(coin.id);
                      const isSelected = selectedCoin?.id === coin.id;

                      return (
                        <tr 
                          key={coin.id}
                          className={`hover:bg-slate-900/30 transition-colors cursor-pointer group ${
                            isSelected ? 'bg-orange-500/[0.03]' : ''
                          }`}
                          onClick={() => setSelectedCoin(coin)}
                        >
                          <td className="py-3.5 px-4 text-center" onClick={(e) => { e.stopPropagation(); toggleFavorite(coin.id); }}>
                            <button className="text-slate-600 hover:text-amber-400 transition-colors">
                              <Star className={`w-4 h-4 ${isCoinFav ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}`} />
                            </button>
                          </td>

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

                          <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-200">
                            ${coin.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                          </td>

                          <td className={`py-3.5 px-3 text-right font-mono font-bold ${
                            coin.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}>
                            {coin.change24h >= 0 ? '+' : ''}{coin.change24h.toFixed(2)}%
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedCoin(coin);
                              }}
                              className={`px-2.5 py-1 text-[10px] font-bold font-mono uppercase rounded-lg border transition-all ${
                                isSelected 
                                  ? 'bg-orange-500 border-orange-600 text-white shadow-md shadow-orange-500/10' 
                                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                              }`}
                            >
                              Simulate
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

        {/* RIGHT COLUMN: EDUCATIONAL CONVERSION SIMULATOR & COMPLIANCE NOTICE */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {selectedCoin ? (
            <div className="bg-slate-950/50 border border-slate-850 rounded-2xl p-5 flex flex-col justify-between h-full relative overflow-hidden">
              <div>
                <div className="flex justify-between items-center pb-4 border-b border-slate-900">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center font-black font-mono text-xs text-orange-500">
                      {selectedCoin.symbol}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{selectedCoin.name} Telemetry</h4>
                      <span className="text-[10px] font-mono uppercase text-slate-500 block tracking-widest mt-0.5">{selectedCoin.symbol} / USD Educational Feed</span>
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

                {/* Educational Calculator */}
                <div className="mt-5 flex flex-col gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300">
                    <p className="font-mono text-[10px] uppercase font-bold text-orange-400 mb-1">
                      Educational Unit Estimator
                    </p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Calculate hypothetical unit equivalents using real-time market quotes. Live buy/sell, on-chain deposits, and withdrawals are disabled in demo mode.
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5 text-xs">
                    <label className="font-semibold text-slate-400">Simulated USD Reference Value</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 font-bold font-mono text-slate-500">$</span>
                      <input
                        type="number"
                        min={1}
                        step="any"
                        value={simulatorUsdInput}
                        onChange={(e) => setSimulatorUsdInput(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 pl-7 pr-4 text-xs text-slate-200 font-mono font-bold focus:outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-900 text-[11px] font-mono flex flex-col gap-2 text-slate-400">
                    <div className="flex justify-between">
                      <span>24h Market Volume:</span>
                      <span className="text-white font-bold">${(selectedCoin.volume24h || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Market Cap:</span>
                      <span className="text-white font-bold">${(selectedCoin.marketCap || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                    </div>
                    <div className="border-t border-slate-900 pt-2 flex justify-between font-bold text-orange-400">
                      <span>Simulated Equivalent:</span>
                      <span>
                        {((parseFloat(simulatorUsdInput) || 0) / selectedCoin.price).toFixed(8)} {selectedCoin.symbol}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-850 text-[11px] text-slate-400 flex items-start gap-2">
                    <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    <span>
                      Real-money deposits, withdrawals, and automated trading remain locked. Simulated balances start at <strong>$0.00</strong> and update only when a Super Admin approves a Funding Request.
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-900 pt-3 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Alchemy Telemetry Active</span>
                </span>
                <span>Est. Gas: {(gasPrice * 0.000021).toFixed(5)} ETH</span>
              </div>
            </div>
          ) : (
            <div className="bg-slate-950/50 border border-slate-850 rounded-2xl p-6 flex flex-col items-center justify-center text-center h-full text-slate-500 py-24">
              <Coins className="w-12 h-12 text-slate-700 mb-3 animate-pulse" />
              <p className="text-xs">Select an asset from the live markets grid to inspect telemetry.</p>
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
