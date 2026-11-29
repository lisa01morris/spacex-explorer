import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  getRocketSpecs 
} from '../services/spacexDb';
import { 
  RocketSpec 
} from '../types/spacex';
import { 
  Settings, 
  Cpu, 
  Layers, 
  Weight, 
  Compass, 
  FlameKindling,
  Sparkles,
  Info,
  DollarSign,
  ChevronRight,
  Anchor,
  Activity,
  Heart
} from 'lucide-react';

interface RocketConfiguratorProps {
  onFavoriteToggle?: (craftId: string) => void;
  favorites?: string[];
}

export default function RocketConfigurator({ onFavoriteToggle, favorites = [] }: RocketConfiguratorProps) {
  const rockets = getRocketSpecs();
  const [selectedRocketId, setSelectedRocketId] = useState<string>('starship');
  
  // Customization states
  const [payloadType, setPayloadType] = useState<'satellites' | 'crewed' | 'heavy_cargo'>('satellites');
  const [engineCount, setEngineCount] = useState<number>(33); // For super heavy booster
  const [gridFinType, setGridFinType] = useState<'titanium' | 'steel'>('titanium');
  const [thermalShieldRatio, setThermalShieldRatio] = useState<number>(100); // % shield coverage

  const currentRocket = rockets.find(r => r.id === selectedRocketId) || rockets[0];
  const isFavorite = favorites.includes(selectedRocketId);

  // Dynamic calculations based on customizations
  const calculateConfiguredMass = () => {
    let baseMass = selectedRocketId === 'starship' ? 5000000 : selectedRocketId === 'falcon9' ? 549000 : 1420000;
    
    if (payloadType === 'heavy_cargo') baseMass += 120000;
    if (payloadType === 'crewed') baseMass += 45000;
    if (gridFinType === 'steel') baseMass += 12000;
    if (selectedRocketId === 'starship') {
      baseMass += (engineCount - 33) * 1600; // Merlin/Raptor mass changes
    }
    return baseMass.toLocaleString() + ' kg';
  };

  const calculateConfiguredThrust = () => {
    if (selectedRocketId === 'starship') {
      const perEngine = 2200; // kN per Raptor engine
      return `${(engineCount * perEngine).toLocaleString()} kN`;
    }
    return currentRocket.thrust;
  };

  const calculateConfiguredCost = () => {
    let baseCost = selectedRocketId === 'starship' ? 10000000 : selectedRocketId === 'falcon9' ? 67000000 : 97000000;
    if (payloadType === 'crewed') baseCost += 15000000;
    if (payloadType === 'heavy_cargo') baseCost += 5000000;
    if (gridFinType === 'steel') baseCost -= 800000; // Steel cheaper but heavier
    return `$${(baseCost / 1000000).toFixed(1)}M`;
  };

  // Preset switch handles
  const handleRocketChange = (id: string) => {
    setSelectedRocketId(id);
    if (id === 'starship') {
      setEngineCount(33);
      setGridFinType('steel');
    } else if (id === 'falcon9') {
      setEngineCount(9);
      setGridFinType('titanium');
    } else {
      setEngineCount(27);
      setGridFinType('titanium');
    }
  };

  return (
    <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-md w-full relative overflow-hidden" id="rocket-configurator-card">
      <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <span className="text-[10px] bg-orange-500/15 text-orange-400 px-2 py-0.5 rounded font-mono border border-orange-500/10 uppercase tracking-wider font-bold">
            Interactive Engineering
          </span>
          <h2 className="text-xl font-bold tracking-tight text-white mt-1 flex items-center gap-2">
            <Layers className="w-5 h-5 text-orange-500" />
            3D Rocket Configurator & Specs
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Simulate fuel ratios, payload types, and structural components to preview custom launch metrics.
          </p>
        </div>

        {/* Rocket Select Tabs */}
        <div className="flex flex-wrap gap-1 bg-slate-950 p-1.5 rounded-xl border border-slate-800/60">
          {rockets.map((r) => (
            <button
              key={r.id}
              onClick={() => handleRocketChange(r.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                selectedRocketId === r.id
                  ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        
        {/* Left Column - Configurator Sliders & Swappers */}
        <div className="lg:col-span-4 flex flex-col gap-6 justify-between border-b lg:border-b-0 lg:border-r border-slate-800/60 pb-6 lg:pb-0 lg:pr-6">
          <div className="flex flex-col gap-5">
            <h3 className="text-xs font-bold text-slate-300 font-mono tracking-wider uppercase border-b border-slate-800/80 pb-2">
              Parameters Configuration
            </h3>

            {/* Favorite craft */}
            {onFavoriteToggle && (
              <button
                onClick={() => onFavoriteToggle(selectedRocketId)}
                className={`flex items-center justify-center gap-2 w-full py-2 rounded-xl text-xs font-semibold transition-all duration-150 border ${
                  isFavorite
                    ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                    : 'bg-slate-950 hover:bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-rose-400' : ''}`} />
                <span>{isFavorite ? 'Saved in Favorites' : 'Add to Favorites'}</span>
              </button>
            )}

            {/* Payload choice */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-slate-400 flex items-center justify-between">
                <span>Payload Module</span>
                <span className="text-[10px] text-orange-400 font-mono capitalize">{payloadType.replace('_', ' ')}</span>
              </label>
              <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-900">
                <button
                  onClick={() => setPayloadType('satellites')}
                  className={`py-1.5 rounded text-[10px] font-bold transition-all ${
                    payloadType === 'satellites' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Starlink Array
                </button>
                <button
                  onClick={() => setPayloadType('crewed')}
                  className={`py-1.5 rounded text-[10px] font-bold transition-all ${
                    payloadType === 'crewed' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Crew Cabin
                </button>
                <button
                  onClick={() => setPayloadType('heavy_cargo')}
                  className={`py-1.5 rounded text-[10px] font-bold transition-all ${
                    payloadType === 'heavy_cargo' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Deep Exploration
                </button>
              </div>
            </div>

            {/* Engine booster dial */}
            {selectedRocketId === 'starship' && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-400">
                    Raptor Engine Cluster
                  </label>
                  <span className="text-xs font-mono font-bold text-orange-400">{engineCount} Engines</span>
                </div>
                <input
                  type="range"
                  min="29"
                  max="39"
                  value={engineCount}
                  onChange={(e) => setEngineCount(Number(e.target.value))}
                  className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
                <p className="text-[10px] text-slate-500 font-medium">
                  Standard configuration is 33 engines. High throttle requires up to 39.
                </p>
              </div>
            )}

            {/* Grid Fin Finishes */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-slate-400 flex items-center justify-between">
                <span>Stabilizing Grid Fins</span>
                <span className="text-[10px] text-orange-400 font-mono capitalize">{gridFinType}</span>
              </label>
              <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-900">
                <button
                  onClick={() => setGridFinType('titanium')}
                  className={`py-1.5 rounded text-[10px] font-bold transition-all ${
                    gridFinType === 'titanium' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Cast Titanium
                </button>
                <button
                  onClick={() => setGridFinType('steel')}
                  className={`py-1.5 rounded text-[10px] font-bold transition-all ${
                    gridFinType === 'steel' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Stainless Steel
                </button>
              </div>
            </div>

            {/* Thermal heat tiles slider */}
            {selectedRocketId === 'starship' && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-400">
                    Thermal Protection Hex-Tiles
                  </label>
                  <span className="text-xs font-mono font-bold text-orange-400">{thermalShieldRatio}% Shielding</span>
                </div>
                <input
                  type="range"
                  min="70"
                  max="100"
                  value={thermalShieldRatio}
                  onChange={(e) => setThermalShieldRatio(Number(e.target.value))}
                  className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>
            )}
          </div>

          {/* Dynamic computed parameters card */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 flex flex-col gap-3 mt-4">
            <h4 className="text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">
              Configured Simulation Metrics
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <Weight className="w-4 h-4 text-orange-400 shrink-0" />
                <div>
                  <p className="text-[9px] text-slate-500 font-semibold font-mono uppercase">LIFTOFF MASS</p>
                  <p className="text-xs font-bold text-slate-200 font-mono">{calculateConfiguredMass()}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <FlameKindling className="w-4 h-4 text-orange-400 shrink-0" />
                <div>
                  <p className="text-[9px] text-slate-500 font-semibold font-mono uppercase">BOOSTER THRUST</p>
                  <p className="text-xs font-bold text-slate-200 font-mono">{calculateConfiguredThrust()}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-orange-400 shrink-0" />
                <div>
                  <p className="text-[9px] text-slate-500 font-semibold font-mono uppercase">ESTIMATED COST</p>
                  <p className="text-xs font-bold text-emerald-400 font-mono">{calculateConfiguredCost()}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-orange-400 shrink-0" />
                <div>
                  <p className="text-[9px] text-slate-500 font-semibold font-mono uppercase">STAGE RECOVERY</p>
                  <p className="text-xs font-bold text-slate-200 font-mono">
                    {gridFinType === 'titanium' ? '98.4%' : '92.1%'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Column - Vector blueprint visualization */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center bg-slate-950/40 border border-slate-850 rounded-xl p-4 relative min-h-[300px]">
          <div className="absolute top-2 left-2 text-[9px] text-slate-500 font-mono flex items-center gap-1">
            <Cpu className="w-3 h-3 text-orange-500" />
            BLUEPRINT VIEWPORT_MODE_STABLE
          </div>

          {/* Graphical Representation using SVGs */}
          <div className="w-full flex flex-col items-center h-full justify-center py-6">
            <svg viewBox="0 0 100 240" className="w-full max-w-[140px] drop-shadow-[0_0_15px_rgba(249,115,22,0.15)]">
              {/* Starlink/Payload Module Shroud */}
              {payloadType === 'satellites' && (
                <path d="M 50,15 C 38,30 38,50 38,65 L 62,65 C 62,50 62,30 50,15 Z" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
              )}
              {payloadType === 'crewed' && (
                <>
                  <path d="M 50,10 C 35,28 35,48 35,65 L 65,65 C 65,48 65,28 50,10 Z" fill="#e2e8f0" stroke="#f8fafc" strokeWidth="1.2" />
                  <circle cx="50" cy="35" r="3" fill="#1e293b" />
                  <circle cx="50" cy="48" r="3" fill="#1e293b" />
                </>
              )}
              {payloadType === 'heavy_cargo' && (
                <path d="M 50,20 C 32,35 32,55 32,65 L 68,65 C 68,55 68,35 50,20 Z" fill="#334155" stroke="#f97316" strokeWidth="1" />
              )}

              {/* Upper Stage Tank */}
              <rect x="38" y="65" width="24" height="60" fill="#1e293b" stroke="#475569" strokeWidth="1" />
              {/* Oxygen Fuel lines lines */}
              <line x1="50" y1="65" x2="50" y2="125" stroke="#38bdf8" strokeWidth="0.8" strokeDasharray="3,3" />

              {/* Thermal Shield representation (black carbon side) */}
              {selectedRocketId === 'starship' && (
                <path d={`M 38,65 L 38,125`} stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" opacity={thermalShieldRatio / 100} />
              )}

              {/* Interstage Connector Ring */}
              <polygon points="36,125 64,125 62,130 38,130" fill="#f97316" opacity="0.8" />

              {/* Booster Superheavy Stage */}
              <rect x="38" y="130" width="24" height="90" fill="#334155" stroke="#475569" strokeWidth="1" />
              {/* Grid Fins */}
              <rect x="35" y="132" width="3" height="12" fill={gridFinType === 'titanium' ? '#f59e0b' : '#94a3b8'} rx="1" />
              <rect x="62" y="132" width="3" height="12" fill={gridFinType === 'titanium' ? '#f59e0b' : '#94a3b8'} rx="1" />

              {/* Lower Propulsion Section / Merlin engines */}
              <polygon points="36,220 64,220 66,225 34,225" fill="#1e293b" />

              {/* Dynamic Engines fire representation */}
              <path d="M 38,225 L 50,245 L 62,225 Z" fill="url(#fireGradient)" />
              <line x1="50" y1="225" x2="50" y2="242" stroke="#fff" strokeWidth="1" />

              <defs>
                <linearGradient id="fireGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fff" />
                  <stop offset="20%" stopColor="#f97316" />
                  <stop offset="100%" stopColor="rgba(239, 68, 68, 0)" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          <div className="text-center">
            <span className="text-[10px] text-slate-500 font-mono uppercase">Blueprints Scale 1:200</span>
            <p className="text-xs text-slate-300 font-bold mt-0.5">{currentRocket.name} Customizer</p>
          </div>
        </div>

        {/* Right Column - Engineering Details & Technical Description */}
        <div className="lg:col-span-4 flex flex-col gap-6 justify-between">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-orange-500/10 text-orange-400">
                <Compass className="w-4 h-4" />
              </span>
              <div>
                <h4 className="text-xs font-bold text-slate-300 font-mono uppercase tracking-wider">Specifications & Dimensions</h4>
                <p className="text-[10px] text-slate-500 font-medium">Official verified aerospace metrics.</p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between text-xs py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Total Structural Height</span>
                <span className="font-mono text-slate-200 font-semibold">{currentRocket.height}</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Booster Diameter</span>
                <span className="font-mono text-slate-200 font-semibold">{currentRocket.diameter}</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Liftoff Mass (Standard)</span>
                <span className="font-mono text-slate-200 font-semibold">{currentRocket.mass}</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Total Booster Stages</span>
                <span className="font-mono text-slate-200 font-semibold">{currentRocket.stages}</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Max Payload Limit (LEO)</span>
                <span className="font-mono text-slate-200 font-semibold">{currentRocket.payloadToLeo}</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Standard Launch Budget</span>
                <span className="font-mono text-emerald-400 font-semibold">{currentRocket.costPerLaunch}</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-4">
            <h4 className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-wider mb-1 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-orange-500" />
              Aerospace Overview
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              {currentRocket.description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
