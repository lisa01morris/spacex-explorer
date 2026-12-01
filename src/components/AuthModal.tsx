import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  authenticateUser, 
  registerUserDb, 
  authenticateWithGoogleDb,
  resetUserPasswordDb
} from '../services/spacexDb';
import { 
  SpaceXUser 
} from '../types/spacex';
import { 
  Mail, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  LogIn, 
  Sparkles, 
  Loader2, 
  X,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: SpaceXUser) => void;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
  initialScreen?: 'login' | 'register' | 'forgot';
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess, onShowToast, initialScreen = 'login' }: AuthModalProps) {
  const [screen, setScreen] = useState<'login' | 'register' | 'forgot'>(initialScreen);
  
  // Inputs
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setScreen(initialScreen);
      setErrorMessage('');
    }
  }, [isOpen, initialScreen]);

  if (!isOpen) return null;

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    
    setLoading(true);
    setErrorMessage('');
    
    try {
      const profile = await authenticateUser(email, password);
      onAuthSuccess(profile);
      onShowToast(`Welcome back, ${profile.displayName}!`, 'success');
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed.');
      onShowToast(err.message || 'Verification failure.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !displayName) return;

    setLoading(true);
    setErrorMessage('');

    try {
      const profile = await registerUserDb(email, password, displayName);
      onAuthSuccess(profile);
      onShowToast('Flight account created successfully!', 'success');
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed.');
      onShowToast(err.message || 'Account registration failure.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMessage('');

    try {
      const profile = await authenticateWithGoogleDb();
      onAuthSuccess(profile);
      onShowToast(`Google authorization successful! Connected as ${profile.displayName}`, 'success');
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed.');
      onShowToast(err.message || 'Authentication failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setErrorMessage('');
    try {
      await resetUserPasswordDb(email);
      onShowToast('Passcode reset link has been dispatched to your email coordinates.', 'success');
      setScreen('login');
    } catch (err: any) {
      setErrorMessage(err.message || 'Password reset failed.');
      onShowToast(err.message || 'Password reset failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl overflow-hidden"
      >
        {/* Glow decoration */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-2xl pointer-events-none"></div>

        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center mb-6">
          <div className="w-10 h-10 rounded-xl bg-orange-500/15 flex items-center justify-center text-orange-400 mb-2 border border-orange-500/20">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            {screen === 'login' ? 'Flight Authorization' : screen === 'register' ? 'Create AETHERIS Account' : 'Transmit Reset Coordinate'}
          </h2>
          <p className="text-xs text-slate-400 mt-1 text-center">
            {screen === 'login'
              ? 'Enter credentials to authorize telemetry streams.'
              : screen === 'register'
              ? 'Sign up via Google or email. New accounts start at $0.00 simulated balance.'
              : 'Reset your authorization passcode.'}
          </p>
        </div>

        {errorMessage && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {screen === 'login' && (
            <motion.form 
              key="login" 
              onSubmit={handleEmailLogin}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5 text-xs">
                <label className="font-semibold text-slate-400">Email coordinate</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="astronaut@spacex.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-orange-500/50"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <label className="font-semibold text-slate-400">Security Passcode</label>
                  <button 
                    type="button" 
                    onClick={() => setScreen('forgot')}
                    className="text-[10px] text-orange-400 font-mono hover:underline"
                  >
                    Forgot passcode?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-lg py-2.5 pl-10 pr-10 text-slate-200 focus:outline-none focus:border-orange-500/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                <span>Authorize Terminal Access</span>
              </button>

              <div className="relative my-2 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-800" />
                </div>
                <span className="relative bg-slate-900 px-3 text-[10px] text-slate-500 font-mono">OR SSO AUTH</span>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-2.5 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.47 15 0 12 0 7.35 0 3.33 2.67 1.42 6.56l3.86 2.99c.9-2.69 3.42-4.51 6.72-4.51z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.43c-.28 1.44-1.1 2.66-2.33 3.48l3.61 2.8c2.11-1.95 3.33-4.82 3.33-8.43z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.5c-.23-.69-.36-1.42-.36-2.18s.13-1.49.36-2.18L1.42 6.56C.51 8.4 0 10.45 0 12.63s.51 4.23 1.42 6.07l3.86-3.2c-.23-.69-.36-1.42-.36-2.18z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.61-2.8c-1.1.74-2.5 1.18-4.32 1.18-3.3 0-5.82-1.82-6.72-4.51L1.42 18.07C3.33 21.33 7.35 24 12 24z"
                  />
                </svg>
                <span>Authorize with Google SSO</span>
              </button>

              <p className="text-[11px] text-slate-500 text-center mt-2">
                New flight commander?{' '}
                <button 
                  type="button" 
                  onClick={() => setScreen('register')}
                  className="text-orange-400 hover:underline"
                >
                  Create credentials
                </button>
              </p>
            </motion.form>
          )}

          {screen === 'register' && (
            <motion.form 
              key="register" 
              onSubmit={handleRegister}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5 text-xs">
                <label className="font-semibold text-slate-400">Commander display name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="Astro Kelly"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-orange-500/50"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5 text-xs">
                <label className="font-semibold text-slate-400">Email coordinates</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="kelly@spacex.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-orange-500/50"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5 text-xs">
                <label className="font-semibold text-slate-400">Security passcode</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-lg py-2.5 pl-10 pr-10 text-slate-200 focus:outline-none focus:border-orange-500/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Create Account & Continue to Onboarding</span>
              </button>

              <div className="relative my-1 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-800" />
                </div>
                <span className="relative bg-slate-900 px-3 text-[10px] text-slate-500 font-mono">OR SIGN UP WITH GOOGLE</span>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-2.5 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.47 15 0 12 0 7.35 0 3.33 2.67 1.42 6.56l3.86 2.99c.9-2.69 3.42-4.51 6.72-4.51z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.43c-.28 1.44-1.1 2.66-2.33 3.48l3.61 2.8c2.11-1.95 3.33-4.82 3.33-8.43z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.5c-.23-.69-.36-1.42-.36-2.18s.13-1.49.36-2.18L1.42 6.56C.51 8.4 0 10.45 0 12.63s.51 4.23 1.42 6.07l3.86-3.2c-.23-.69-.36-1.42-.36-2.18z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.61-2.8c-1.1.74-2.5 1.18-4.32 1.18-3.3 0-5.82-1.82-6.72-4.51L1.42 18.07C3.33 21.33 7.35 24 12 24z"
                  />
                </svg>
                <span>Sign up with Google SSO</span>
              </button>

              <p className="text-[11px] text-slate-500 text-center mt-1">
                Already registered?{' '}
                <button 
                  type="button" 
                  onClick={() => setScreen('login')}
                  className="text-orange-400 hover:underline"
                >
                  Log in
                </button>
              </p>
            </motion.form>
          )}

          {screen === 'forgot' && (
            <motion.form 
              key="forgot" 
              onSubmit={handleResetPassword}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col gap-4"
            >
              <p className="text-xs text-slate-400 leading-relaxed">
                Provide your flight registry email and we will dispatch a passcode reset link.
              </p>

              <div className="flex flex-col gap-1.5 text-xs">
                <label className="font-semibold text-slate-400">Email coordinate</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="explorer@spacex.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-orange-500/50"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                <span>Transmit Passcode Reset link</span>
              </button>

              <button
                type="button"
                onClick={() => setScreen('login')}
                className="text-xs text-slate-400 hover:text-white underline mt-2 text-center block"
              >
                Return to authorization portal
              </button>
            </motion.form>
          )}
        </AnimatePresence>

      </motion.div>
    </div>
  );
}
