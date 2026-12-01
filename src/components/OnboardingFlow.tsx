import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  Lock,
  UserCheck,
  Globe,
  Calendar,
  Sliders,
  Info,
  AlertCircle,
  Loader2,
  CheckCircle2,
  LogOut,
  DollarSign,
} from 'lucide-react';
import { SpaceXUser, AccountPreferences } from '../types/spacex';
import { submitOnboardingDb } from '../services/spacexDb';

interface OnboardingFlowProps {
  currentUser: SpaceXUser;
  onOnboardingComplete: (updatedUser: SpaceXUser) => void;
  onLogout: () => void;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

const COUNTRY_OPTIONS = [
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'Germany',
  'France',
  'Japan',
  'Singapore',
  'Netherlands',
  'Switzerland',
  'United Arab Emirates',
  'Nigeria',
  'India',
  'Brazil',
  'Other',
];

export default function OnboardingFlow({
  currentUser,
  onOnboardingComplete,
  onLogout,
  onShowToast,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Identity & Eligibility
  const [legalName, setLegalName] = useState(currentUser.legalName || currentUser.displayName || '');
  const [country, setCountry] = useState(currentUser.country || '');
  const [customCountry, setCustomCountry] = useState('');
  const [dob, setDob] = useState(currentUser.dob || '');

  // Step 2: Conditional Compliance & Adult Financial Eligibility (only if genuinely needed)
  const [requiresComplianceVerification, setRequiresComplianceVerification] = useState(
    Boolean(currentUser.requiresComplianceVerification)
  );
  const [residentialAddress, setResidentialAddress] = useState(currentUser.residentialAddress || '');
  const [requiresFinancialEligibility, setRequiresFinancialEligibility] = useState(
    Boolean(currentUser.requiresFinancialEligibility)
  );
  const [annualIncome, setAnnualIncome] = useState(currentUser.annualIncome || '');

  // Step 3: Profile Preferences & Privacy Notice
  const [displayName, setDisplayName] = useState(currentUser.displayName || '');
  const [focusArea, setFocusArea] = useState<AccountPreferences['focusArea']>(
    currentUser.accountPreferences?.focusArea || 'missions'
  );
  const [experienceLevel, setExperienceLevel] = useState<AccountPreferences['experienceLevel']>(
    currentUser.accountPreferences?.experienceLevel || 'beginner'
  );
  const [emailAlerts, setEmailAlerts] = useState<boolean>(
    currentUser.accountPreferences?.emailAlerts ?? true
  );
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const resolvedCountry = country === 'Other' ? customCountry.trim() : country.trim();

  const validateStep1 = (): boolean => {
    setErrorMsg('');
    if (legalName.trim().length < 2) {
      setErrorMsg('Please enter your full legal name.');
      return false;
    }
    if (!resolvedCountry || resolvedCountry.length < 2) {
      setErrorMsg('Please select or enter your country of residence.');
      return false;
    }
    if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      setErrorMsg('Please provide your valid date of birth for age verification.');
      return false;
    }
    const birthDate = new Date(`${dob}T00:00:00Z`);
    const now = new Date();
    let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
    const m = now.getUTCMonth() - birthDate.getUTCMonth();
    if (m < 0 || (m === 0 && now.getUTCDate() < birthDate.getUTCDate())) {
      age -= 1;
    }
    if (age < 18) {
      setErrorMsg('Age verification check: you must be at least 18 years old to access eligible portal features.');
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    setErrorMsg('');
    if (requiresComplianceVerification && residentialAddress.trim().length < 6) {
      setErrorMsg('Please enter your residential address for compliance verification, or uncheck that optional disclosure.');
      return false;
    }
    if (requiresFinancialEligibility && !annualIncome) {
      setErrorMsg('Please select an annual income tier for adult financial service eligibility, or uncheck that optional disclosure.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep1() || !validateStep2()) return;
    if (!privacyAccepted) {
      setErrorMsg('Please review and accept the Privacy Notice & Simulated Demo Notice.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const updated = await submitOnboardingDb(currentUser.uid, {
        legalName: legalName.trim(),
        displayName: displayName.trim() || legalName.trim(),
        country: resolvedCountry,
        dob,
        requiresComplianceVerification,
        residentialAddress: requiresComplianceVerification ? residentialAddress.trim() : '',
        requiresFinancialEligibility,
        annualIncome: requiresFinancialEligibility ? annualIncome : '',
        accountPreferences: {
          focusArea,
          experienceLevel,
          emailAlerts,
        },
        privacyAccepted: true,
      });
      onShowToast('Onboarding complete! Flight Deck initialized at $0.00 simulated balance.', 'success');
      onOnboardingComplete(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to complete onboarding.');
      onShowToast(err?.message || 'Onboarding failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto py-4">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-slate-900/70 border border-slate-800 rounded-3xl p-5 sm:p-8 backdrop-blur-md shadow-2xl relative overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5 mb-6">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-orange-400 bg-orange-500/10 px-2.5 py-1 rounded border border-orange-500/20">
              Account Onboarding Required
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white mt-2">
              Complete Your AETHERIS Profile
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Complete this quick verification step before entering your Personal Flight Deck.
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="self-start sm:self-center px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-red-500/40 text-xs font-mono text-slate-300 hover:text-red-400 flex items-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>

        {/* Privacy & Data Minimization Banner */}
        <div className="mb-6 bg-slate-950/70 border border-blue-500/20 rounded-2xl p-4 flex items-start gap-3">
          <Lock className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-300 leading-relaxed">
            <p className="font-bold text-blue-300">Privacy & Data Minimization Guarantee</p>
            <p className="text-[11px] text-slate-400 mt-1">
              We only collect information required for identity, age eligibility, and your chosen preferences. Sensitive fields remain private to your account and authorized Super Admins only. New accounts strictly initialize with{' '}
              <span className="text-emerald-400 font-mono font-bold">Available balance: $0.00 (Simulated / Demo Data)</span>.
            </p>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-3 gap-2 mb-6">
          {[
            { num: 1, label: '1. Identity & Age', icon: UserCheck },
            { num: 2, label: '2. Optional Disclosures', icon: Globe },
            { num: 3, label: '3. Preferences & Privacy', icon: Sliders },
          ].map((s) => {
            const IconComp = s.icon;
            const active = step === s.num;
            const completed = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  if (s.num < step) setStep(s.num as 1 | 2 | 3);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 ${
                  active
                    ? 'bg-orange-500/15 border-orange-500/40 text-orange-300'
                    : completed
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-slate-950/40 border-slate-850 text-slate-500'
                }`}
              >
                <IconComp className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[11px] font-mono font-bold truncate">{s.label}</span>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {step === 1 && (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-semibold text-slate-300">Full Legal Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Jordan Taylor Vance"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 focus:outline-none focus:border-orange-500"
                  />
                  <span className="text-[10px] text-slate-500 flex items-start gap-1">
                    <Info className="w-3 h-3 shrink-0 mt-0.5 text-slate-400" />
                    Why collected: Verifies account ownership and matches profile audit records.
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-semibold text-slate-300">Verified Email Address</label>
                  <input
                    type="email"
                    readOnly
                    value={currentUser.email}
                    className="bg-slate-950/50 border border-slate-850 rounded-xl px-3.5 py-2.5 text-slate-400 font-mono cursor-not-allowed"
                  />
                  <span className="text-[10px] text-slate-500 flex items-start gap-1">
                    <Info className="w-3 h-3 shrink-0 mt-0.5 text-slate-400" />
                    Why collected: Locked to your authenticated login identity for security alerts.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-semibold text-slate-300">Country *</label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    required
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 focus:outline-none focus:border-orange-500"
                  >
                    <option value="">Select country...</option>
                    {COUNTRY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  {country === 'Other' && (
                    <input
                      type="text"
                      required
                      placeholder="Enter country name"
                      value={customCountry}
                      onChange={(e) => setCustomCountry(e.target.value)}
                      className="mt-1.5 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-orange-500"
                    />
                  )}
                  <span className="text-[10px] text-slate-500 flex items-start gap-1">
                    <Info className="w-3 h-3 shrink-0 mt-0.5 text-slate-400" />
                    Why collected: Determines regional telemetry availability and regulatory scope.
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-orange-400" />
                    Date of Birth (Age Verification) *
                  </label>
                  <input
                    type="date"
                    required
                    max={new Date().toISOString().slice(0, 10)}
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 focus:outline-none focus:border-orange-500"
                  />
                  <span className="text-[10px] text-slate-500 flex items-start gap-1">
                    <Info className="w-3 h-3 shrink-0 mt-0.5 text-slate-400" />
                    Why collected: Required strictly to verify 18+ age and service eligibility.
                  </span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (validateStep1()) setStep(2);
                  }}
                  className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-orange-500/20 transition-all"
                >
                  Continue to Optional Disclosures →
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-5">
              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 text-xs text-slate-300">
                <p className="font-bold text-white">Conditional Verification Fields (Only Collected When Needed)</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  To avoid collecting unnecessary personal details, leave the options below unchecked unless you specifically require jurisdiction verification or adult financial simulation eligibility.
                </p>
              </div>

              {/* Conditional Residential Address */}
              <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
                <label className="flex items-start gap-3 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={requiresComplianceVerification}
                    onChange={(e) => setRequiresComplianceVerification(e.target.checked)}
                    className="mt-0.5 rounded bg-slate-900 border-slate-700 accent-orange-500"
                  />
                  <div>
                    <span className="font-bold text-slate-200 block">
                      Include Residential Address (Optional — Required only for jurisdiction compliance verification)
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      Why collected: Only used if you request regional accredited compliance verification.
                    </span>
                  </div>
                </label>

                {requiresComplianceVerification && (
                  <div className="pl-6">
                    <input
                      type="text"
                      required={requiresComplianceVerification}
                      placeholder="Street address, city, postal code"
                      value={residentialAddress}
                      onChange={(e) => setResidentialAddress(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                )}
              </div>

              {/* Conditional Annual Income */}
              <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
                <label className="flex items-start gap-3 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={requiresFinancialEligibility}
                    onChange={(e) => setRequiresFinancialEligibility(e.target.checked)}
                    className="mt-0.5 rounded bg-slate-900 border-slate-700 accent-orange-500"
                  />
                  <div>
                    <span className="font-bold text-slate-200 block">
                      Include Annual Income Range (Optional — Only for eligible adult financial simulation services)
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      Why collected: Helps verify adult eligibility thresholds for simulated accredited research tiers. Never required for general telemetry access.
                    </span>
                  </div>
                </label>

                {requiresFinancialEligibility && (
                  <div className="pl-6">
                    <select
                      required={requiresFinancialEligibility}
                      value={annualIncome}
                      onChange={(e) => setAnnualIncome(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-orange-500"
                    >
                      <option value="">Select annual income range...</option>
                      <option value="Under $50,000">Under $50,000</option>
                      <option value="$50,000 - $99,999">$50,000 - $99,999</option>
                      <option value="$100,000 - $199,999">$100,000 - $199,999</option>
                      <option value="$200,000+">$200,000+</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 bg-slate-950 border border-slate-800 text-slate-300 rounded-xl text-xs font-bold hover:text-white"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (validateStep2()) setStep(3);
                  }}
                  className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-orange-500/20"
                >
                  Continue to Preferences →
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-semibold text-slate-300">Flight Deck Callsign (Display Name)</label>
                  <input
                    type="text"
                    required
                    placeholder="Commander Vance"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-semibold text-slate-300">Primary Dashboard Focus</label>
                  <select
                    value={focusArea}
                    onChange={(e) => setFocusArea(e.target.value as AccountPreferences['focusArea'])}
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 focus:outline-none focus:border-orange-500"
                  >
                    <option value="missions">Orbital Missions & Launch Telemetry</option>
                    <option value="research">Investment Intelligence & Research</option>
                    <option value="portfolio">Simulated Portfolio Tracking</option>
                    <option value="telemetry">Spacecraft Configurator & Hardware</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-semibold text-slate-300">Experience Level</label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as AccountPreferences['experienceLevel'])}
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 focus:outline-none focus:border-orange-500"
                  >
                    <option value="beginner">Explorer (New to Aerospace & Markets)</option>
                    <option value="intermediate">Flight Analyst (Intermediate)</option>
                    <option value="advanced">Mission Director (Advanced)</option>
                  </select>
                </div>

                <label className="flex items-center gap-2.5 text-xs text-slate-300 bg-slate-950/50 border border-slate-800 rounded-xl px-3.5 py-3 cursor-pointer mt-4 sm:mt-5">
                  <input
                    type="checkbox"
                    checked={emailAlerts}
                    onChange={(e) => setEmailAlerts(e.target.checked)}
                    className="rounded accent-orange-500"
                  />
                  <span>Receive launch window & account notifications</span>
                </label>
              </div>

              {/* Starting $0.00 Simulated Balance Disclosure */}
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400 shrink-0">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <div className="text-xs">
                    <p className="font-bold text-emerald-300">Starting Account Balance: $0.00 (SIMULATED / DEMO)</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      No funds are pre-credited. Simulated demo credits require a request reviewed by an authorized Super Admin.
                    </p>
                  </div>
                </div>
              </div>

              {/* Privacy Consent */}
              <label className="flex items-start gap-3 p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacyAccepted}
                  onChange={(e) => setPrivacyAccepted(e.target.checked)}
                  className="mt-0.5 rounded accent-orange-500"
                />
                <span className="text-slate-300 leading-relaxed">
                  <strong>Privacy Notice & Educational Simulation Agreement:</strong> I confirm the information provided is accurate, I am at least 18 years old, and I acknowledge that my profile data is stored securely with strict role-based access controls and that all balances/funding requests in this version are strictly <strong>simulated/demo data</strong> involving no real-money transactions.
                </span>
              </label>

              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2.5 bg-slate-950 border border-slate-800 text-slate-300 rounded-xl text-xs font-bold hover:text-white"
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-orange-500/20 flex items-center gap-2"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>Complete Onboarding & Enter Flight Deck</span>
                </button>
              </div>
            </div>
          )}
        </form>

        <div className="mt-6 pt-4 border-t border-slate-800/70 flex items-center justify-between text-[10px] font-mono text-slate-500">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Protected under AETHERIS Privacy & Role Controls
          </span>
          <span>Step {step} of 3</span>
        </div>
      </motion.div>
    </div>
  );
}
