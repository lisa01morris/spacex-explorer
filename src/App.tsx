import React, { useState } from 'react';
import { Rocket, Shield, Database, Smartphone, Globe, CheckCircle2, ArrowRight, Github, Upload, Layers } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'overview' | 'roadmap' | 'config'>('overview');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-indigo-600 to-violet-500 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
              <Rocket className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                SpaceX Explorer
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/25">
                  Workspace Ready
                </span>
              </h1>
              <p className="text-xs text-slate-400">React + TypeScript • Supabase & Vercel Ready</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
              <span className="w-2 h-2 mr-1.5 rounded-full bg-emerald-400 animate-ping"></span>
              Environment Active
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-indigo-950/40 via-slate-900/60 to-slate-900 border border-indigo-500/20 p-8 md:p-12 shadow-2xl mb-8">
          <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="relative z-10 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-indigo-500/20 text-indigo-300 mb-6 border border-indigo-500/30">
              <Layers className="w-3.5 h-3.5" /> Workspace Prepared for Source Code Upload
            </div>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white mb-4">
              Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-400">SpaceX Explorer</span>
            </h2>
            <p className="text-slate-300 text-base md:text-lg mb-8 leading-relaxed">
              Your clean development workspace is fully initialized and configured. You can now reconnect your original application source code via GitHub or ZIP upload, integrate Supabase, secure the admin dashboard, and prepare for seamless Vercel deployment.
            </p>
            <div className="flex flex-wrap gap-4">
              <a
                href="#roadmap"
                onClick={() => setActiveTab('roadmap')}
                className="inline-flex items-center px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition shadow-lg shadow-indigo-600/30"
              >
                View Migration Roadmap <ArrowRight className="w-4 h-4 ml-2" />
              </a>
              <div className="inline-flex items-center px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm border border-slate-700 transition">
                <Github className="w-4 h-4 mr-2" /> GitHub & Supabase Ready
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 mb-8 space-x-6">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-3 text-sm font-medium border-b-2 transition ${
              activeTab === 'overview'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Workspace Overview
          </button>
          <button
            onClick={() => setActiveTab('roadmap')}
            className={`pb-3 text-sm font-medium border-b-2 transition ${
              activeTab === 'roadmap'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Development Roadmap
          </button>
          <button
            onClick={() => setActiveTab('config')}
            className={`pb-3 text-sm font-medium border-b-2 transition ${
              activeTab === 'config'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Environment & Config
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl hover:border-slate-700 transition">
              <div className="w-12 h-12 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 mb-4 border border-indigo-500/20">
                <Upload className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">1. Source Code Reconnection</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Connect your GitHub repository or upload your recovered ZIP archive containing your React & TypeScript components, styles, and assets.
              </p>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl hover:border-slate-700 transition">
              <div className="w-12 h-12 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-400 mb-4 border border-violet-500/20">
                <Database className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">2. Supabase Integration</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Configure Supabase Auth and database tables to persist mission data, user profiles, and real-time telemetry securely.
              </p>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl hover:border-slate-700 transition">
              <div className="w-12 h-12 rounded-lg bg-pink-500/10 flex items-center justify-center text-pink-400 mb-4 border border-pink-500/20">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">3. Admin Security & Vercel</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Implement robust Row Level Security (RLS) for the admin dashboard, ensure mobile responsiveness, and prepare for Vercel deployment.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'roadmap' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-8 shadow-xl">
            <h3 className="text-xl font-bold text-white mb-6">Execution & Development Roadmap</h3>
            <div className="space-y-6">
              <div className="flex items-start space-x-4">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0 font-bold border border-emerald-500/30">
                  ✓
                </div>
                <div>
                  <h4 className="text-base font-semibold text-white">Project Initialization & Workspace Setup</h4>
                  <p className="text-slate-400 text-sm">Configured project metadata, Vite + React + TypeScript environment, Tailwind CSS, and icon libraries.</p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center flex-shrink-0 font-bold border border-indigo-500/30">
                  2
                </div>
                <div>
                  <h4 className="text-base font-semibold text-white">Source Code Integration</h4>
                  <p className="text-slate-400 text-sm">Upload or merge your existing SpaceX Explorer code components into <code className="text-indigo-300 bg-slate-800 px-1.5 py-0.5 rounded">/src</code>.</p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center flex-shrink-0 font-bold border border-indigo-500/30">
                  3
                </div>
                <div>
                  <h4 className="text-base font-semibold text-white">Supabase Client & Auth Setup</h4>
                  <p className="text-slate-400 text-sm">Add your Supabase credentials to <code className="text-indigo-300 bg-slate-800 px-1.5 py-0.5 rounded">.env.example</code> / environment variables and wire up authentication.</p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center flex-shrink-0 font-bold border border-indigo-500/30">
                  4
                </div>
                <div>
                  <h4 className="text-base font-semibold text-white">Admin Dashboard Security & Mobile Responsiveness</h4>
                  <p className="text-slate-400 text-sm">Secure admin routes with role checks, verify responsive layouts across iPhone, tablet, and desktop screens.</p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center flex-shrink-0 font-bold border border-indigo-500/30">
                  5
                </div>
                <div>
                  <h4 className="text-base font-semibold text-white">Production Build & Vercel Deployment</h4>
                  <p className="text-slate-400 text-sm">Verify production build compatibility (<code className="text-indigo-300 bg-slate-800 px-1.5 py-0.5 rounded">npm run build</code>) and deploy to Vercel.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'config' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-8 shadow-xl">
            <h3 className="text-xl font-bold text-white mb-4">Environment & Tech Stack</h3>
            <p className="text-slate-400 text-sm mb-6">
              The workspace is equipped with modern web standards ready for your SpaceX Explorer application.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-950/60 p-4 rounded-lg border border-slate-800">
                <span className="text-xs text-indigo-400 font-semibold uppercase tracking-wider">Frontend Framework</span>
                <p className="text-white font-medium mt-1">React 19 + TypeScript + Vite</p>
              </div>
              <div className="bg-slate-950/60 p-4 rounded-lg border border-slate-800">
                <span className="text-xs text-indigo-400 font-semibold uppercase tracking-wider">Styling</span>
                <p className="text-white font-medium mt-1">Tailwind CSS v4 + Lucide Icons</p>
              </div>
              <div className="bg-slate-950/60 p-4 rounded-lg border border-slate-800">
                <span className="text-xs text-indigo-400 font-semibold uppercase tracking-wider">Backend & Database</span>
                <p className="text-white font-medium mt-1">Supabase (Auth, Database, RLS)</p>
              </div>
              <div className="bg-slate-950/60 p-4 rounded-lg border border-slate-800">
                <span className="text-xs text-indigo-400 font-semibold uppercase tracking-wider">Hosting / Deployment</span>
                <p className="text-white font-medium mt-1">Vercel Ready</p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/30 py-6 text-center text-xs text-slate-500">
        SpaceX Explorer Workspace • Ready for GitHub & Supabase integration.
      </footer>
    </div>
  );
}
