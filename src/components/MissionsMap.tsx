import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  getMissions, 
  toggleSaveMissionDb 
} from '../services/spacexDb';
import { 
  Mission, 
  SpaceXUser 
} from '../types/spacex';
import { 
  Search, 
  Filter, 
  Calendar, 
  Video, 
  MapPin, 
  User, 
  Globe, 
  Eye, 
  Bookmark, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  Play
} from 'lucide-react';

interface MissionsMapProps {
  currentUser: SpaceXUser | null;
  onUpdateUserSession?: (updatedUser: SpaceXUser) => void;
  onShowToast?: (message: string, type: 'success' | 'error' | 'info') => void;
}

export default function MissionsMap({ currentUser, onUpdateUserSession, onShowToast }: MissionsMapProps) {
  const [missions, setMissions] = useState<Mission[]>(getMissions());
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'upcoming' | 'completed'>('all');
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  const [playVideoId, setPlayVideoId] = useState<string | null>(null);

  // Filter & Search Logic
  const filteredMissions = missions.filter((m) => {
    const matchesSearch = 
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.rocket.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.payload.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.orbit.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = 
      filterStatus === 'all' || 
      m.status === filterStatus;

    return matchesSearch && matchesFilter;
  });

  const handleSaveToggle = async (missionId: string) => {
    if (!currentUser) {
      onShowToast?.('Please sign in to save space missions.', 'info');
      return;
    }
    try {
      const updatedUser = await toggleSaveMissionDb(currentUser.savedMissions || [], missionId);
      onUpdateUserSession?.(updatedUser);

      const isSaved = updatedUser.savedMissions.includes(missionId);
      onShowToast?.(
        isSaved ? 'Mission bookmarked in your account database.' : 'Mission removed from bookmarks.',
        'success'
      );
    } catch (err: any) {
      onShowToast?.(err?.message || 'Unable to update bookmarked missions.', 'error');
    }
  };

  const getYoutubeId = (url?: string) => {
    if (!url) return '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : '';
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 w-full" id="missions-section-container">
      
      {/* Left Columns - Filter and List registry */}
      <div className="xl:col-span-7 flex flex-col gap-6">
        
        {/* Filter and Search Bar header */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-md flex flex-col md:flex-row gap-4 items-center justify-between">
          
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search flight name, rocket, orbit..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-800/80 rounded-xl py-2 pl-10 pr-4 text-xs font-medium focus:outline-none focus:border-orange-500/60 text-slate-200"
            />
          </div>

          <div className="flex gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            {(['all', 'upcoming', 'completed'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize font-mono transition-all whitespace-nowrap ${
                  filterStatus === status
                    ? 'bg-orange-500/20 border border-orange-500/40 text-orange-400'
                    : 'bg-slate-950/60 border border-slate-850 text-slate-400 hover:text-slate-200'
                }`}
              >
                {status === 'all' ? 'All Missions' : status}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Cards List */}
        <div className="flex flex-col gap-4 max-h-[550px] overflow-y-auto pr-2 custom-scrollbar">
          <AnimatePresence>
            {filteredMissions.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/10 border border-slate-850 rounded-2xl p-6">
                <AlertTriangle className="w-8 h-8 text-amber-500/70 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-400">No missions found matching coordinates.</p>
                <p className="text-xs text-slate-500 mt-1">Try relaxing your search terms or filters.</p>
              </div>
            ) : (
              filteredMissions.map((m) => {
                const isSaved = currentUser?.savedMissions.includes(m.id);
                return (
                  <motion.div
                    key={m.id}
                    layoutId={`mission-layout-${m.id}`}
                    className={`bg-slate-900/30 border transition-all duration-200 rounded-2xl p-5 flex flex-col md:flex-row gap-4 justify-between items-start cursor-pointer hover:border-slate-700/80 ${
                      selectedMission?.id === m.id ? 'border-orange-500/50 bg-orange-500/[0.01]' : 'border-slate-800/80'
                    }`}
                    onClick={() => {
                      setSelectedMission(m);
                      setPlayVideoId(null);
                    }}
                  >
                    <div className="flex gap-4">
                      {/* Rocket thumbnail placeholder / icon */}
                      <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                        {m.status === 'upcoming' ? (
                          <Clock className="w-5 h-5 text-amber-500 animate-pulse" />
                        ) : (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        )}
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-100 hover:text-orange-400 transition-colors">
                            {m.name}
                          </h3>
                          <span className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                            m.status === 'upcoming' 
                              ? 'bg-amber-400/10 text-amber-400 border-amber-400/10' 
                              : 'bg-emerald-400/10 text-emerald-400 border-emerald-400/10'
                          }`}>
                            {m.status}
                          </span>
                        </div>
                        
                        <p className="text-xs text-slate-400 line-clamp-1">{m.details}</p>

                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2 text-[10px] text-slate-500 font-mono">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-orange-500/70" />
                            {new Date(m.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-orange-500/70" />
                            {m.launchSite.split(',')[0]}
                          </span>
                          <span className="flex items-center gap-1">
                            <Globe className="w-3.5 h-3.5 text-orange-500/70" />
                            {m.orbit}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex md:flex-col items-end gap-3 w-full md:w-auto shrink-0 border-t md:border-t-0 border-slate-800/60 pt-3 md:pt-0 justify-between md:justify-start">
                      <span className="text-[10px] bg-slate-950 px-2 py-1 rounded border border-slate-850 text-slate-300 font-mono font-bold">
                        {m.rocket}
                      </span>

                      <div className="flex gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSaveToggle(m.id);
                          }}
                          className={`p-1.5 rounded-lg border transition-all ${
                            isSaved 
                              ? 'bg-orange-500/20 border-orange-500/40 text-orange-400' 
                              : 'bg-slate-950 border-slate-850 hover:border-slate-700 text-slate-400 hover:text-slate-200'
                          }`}
                          title="Save Mission"
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-orange-400' : ''}`} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedMission(m);
                            setPlayVideoId(null);
                          }}
                          className="p-1.5 rounded-lg border bg-slate-950 border-slate-850 hover:border-slate-700 text-slate-400 hover:text-slate-200"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Right Columns - Interactive Tactical Map / Orbit Telemetry & Detailed View */}
      <div className="xl:col-span-5 flex flex-col gap-6">
        
        {/* Tactical Map telemetry Card */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-md relative overflow-hidden flex flex-col justify-between h-[230px]">
          <div className="absolute top-3 left-3 text-[9px] text-slate-500 font-mono flex items-center gap-1.5 z-10">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-ping" />
            LIVE_MISSION_TRACKER_ONLINE
          </div>

          {/* Simple Vector Map representation */}
          <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center pointer-events-none select-none">
            <svg viewBox="0 0 400 200" className="w-full h-full opacity-20">
              {/* Fake grid map */}
              <path d="M 0,50 L 400,50 M 0,100 L 400,100 M 0,150 L 400,150" stroke="#f97316" strokeWidth="0.5" strokeDasharray="5,5" />
              <path d="M 100,0 L 100,200 M 200,0 L 200,200 M 300,0 L 300,200" stroke="#f97316" strokeWidth="0.5" strokeDasharray="5,5" />
              
              {/* continents */}
              <path d="M 50,40 Q 110,60 140,40 T 220,50 T 280,30 T 350,60" fill="none" stroke="#475569" strokeWidth="1.5" />
              <path d="M 80,140 Q 140,160 190,130 T 320,160" fill="none" stroke="#475569" strokeWidth="1.5" />

              {/* Orbital trajectory lines */}
              <path d="M 100,120 Q 180,60 260,110 T 350,90" fill="none" stroke="#f97316" strokeWidth="1" strokeDasharray="3,3" />

              {/* Radar rings on Florida, Texas */}
              <circle cx="100" cy="120" r="15" fill="none" stroke="#ea580c" strokeWidth="0.5" opacity="0.6">
                <animate attributeName="r" values="5;25;5" dur="4s" repeatCount="indefinite" />
              </circle>
              <circle cx="260" cy="110" r="10" fill="none" stroke="#38bdf8" strokeWidth="0.5" opacity="0.6" />
            </svg>
          </div>

          {/* Telemetry coordinate indicators */}
          <div className="mt-8 flex flex-col justify-end gap-1.5 z-10 font-mono">
            {selectedMission ? (
              <>
                <p className="text-[10px] text-orange-400 font-semibold uppercase">ACTIVE PLOT: {selectedMission.name}</p>
                <div className="grid grid-cols-2 gap-4 text-xs text-slate-300">
                  <div>
                    <span className="text-[9px] text-slate-500 font-semibold uppercase block">LAUNCH SITE LAT</span>
                    <span className="font-bold">{selectedMission.latitude.toFixed(4)}° N</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 font-semibold uppercase block">LAUNCH SITE LONG</span>
                    <span className="font-bold">{selectedMission.longitude.toFixed(4)}° W</span>
                  </div>
                </div>
                <div className="mt-2 text-[10px] text-slate-500 flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-emerald-400" />
                  <span>Telemetry telemetry synchronization: SUCCESS_100</span>
                </div>
              </>
            ) : (
              <div className="text-center py-6">
                <p className="text-xs text-slate-400">Select a mission from the registry to sync telemetry charts.</p>
              </div>
            )}
          </div>
        </div>

        {/* Selected Mission Details display */}
        {selectedMission ? (
          <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-5 backdrop-blur-md flex flex-col gap-4 relative">
            <h3 className="text-xs font-bold text-slate-300 font-mono tracking-wider uppercase border-b border-slate-800/80 pb-2">
              Flight Parameters Log
            </h3>

            {playVideoId ? (
              <div className="aspect-video w-full rounded-xl overflow-hidden border border-slate-800 bg-black">
                <iframe
                  width="100%"
                  height="100%"
                  src={`https://www.youtube.com/embed/${playVideoId}?autoplay=1`}
                  title="SpaceX Launch Playback"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            ) : selectedMission.image ? (
              <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-950 group">
                <img 
                  src={selectedMission.image} 
                  alt={selectedMission.name}
                  className="w-full h-full object-cover opacity-80"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent flex items-end p-4">
                  <div className="flex justify-between items-center w-full">
                    <p className="text-[10px] text-slate-300 font-mono font-bold">
                      SYSTEM_CAM_STREAM_0{selectedMission.id.replace('ms-','')}
                    </p>

                    {selectedMission.videoUrl && (
                      <button
                        onClick={() => {
                          const ytId = getYoutubeId(selectedMission.videoUrl);
                          if (ytId) setPlayVideoId(ytId);
                        }}
                        className="flex items-center gap-1 px-3 py-1 bg-orange-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-orange-500/20 hover:scale-105 transition-transform"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Replay Launch</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-100">{selectedMission.name}</h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {selectedMission.details}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 text-xs border-t border-slate-800/40">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] text-slate-500 font-semibold font-mono uppercase">LAUNCH CUSTOMER</span>
                  <span className="text-slate-300 font-semibold">{selectedMission.customer}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] text-slate-500 font-semibold font-mono uppercase">PAYLOAD WEIGHT</span>
                  <span className="text-slate-300 font-semibold">{selectedMission.payload}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-900/10 border border-slate-850 rounded-2xl p-6 text-center py-12 flex flex-col items-center justify-center gap-2">
            <Globe className="w-8 h-8 text-slate-600 animate-spin" style={{ animationDuration: '20s' }} />
            <p className="text-xs text-slate-400">Select any active mission to inspect visual telemetry and flight launch video archives.</p>
          </div>
        )}
      </div>

    </div>
  );
}
