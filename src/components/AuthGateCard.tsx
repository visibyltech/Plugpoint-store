import { useState } from 'react';
import { AlertCircle, CheckCircle2, MailCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BUSINESS_INFO } from '../types/store';

interface AuthGateCardProps {
  title?: string;
  subtitle?: string;
  allowRegistration?: boolean;
}

export function AuthGateCard({
  title = 'Sign In to Plugpoints',
  subtitle = 'Access your orders, Save to Buy installment plans, and Credably BNPL applications.',
  allowRegistration = true,
}: AuthGateCardProps) {
  const {
    user,
    isEmailVerified,
    authError,
    clearAuthError,
    signInWithGoogle,
    loginWithEmail,
    registerWithEmail,
    resendVerification,
    refreshAuthUser,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Case 1: Signed in via Email/Password, awaiting email verification
  if (user && !isEmailVerified) {
    return (
      <div className="max-w-md w-full mx-auto bg-white border border-zinc-200 rounded-2xl p-8 space-y-5 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
          <MailCheck className="w-6 h-6 text-amber-700" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#111113]">
            Verify Your Email Address
          </h2>
          <p className="text-sm text-zinc-600 leading-relaxed">
            A verification link was sent to <strong>{user.email}</strong>. Click the link in your inbox, then refresh your verification status below to continue.
          </p>
        </div>

        {infoMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{infoMsg}</span>
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await refreshAuthUser();
                setInfoMsg('Checked verification status.');
              } finally {
                setBusy(false);
              }
            }}
            className="w-full py-2.5 px-4 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#D4AF37] hover:text-black transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            I Have Verified — Refresh Status
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await resendVerification();
                setInfoMsg('Verification email resent. Check your inbox or spam folder.');
              } finally {
                setBusy(false);
              }
            }}
            className="w-full py-2.5 px-4 rounded-lg border border-zinc-300 text-zinc-800 text-xs font-semibold hover:bg-zinc-50 transition-colors cursor-pointer"
          >
            Resend Verification Email
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            className="w-full py-2 text-xs font-medium text-zinc-500 hover:text-zinc-900 cursor-pointer"
          >
            Sign Out &amp; Use Another Account
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setInfoMsg(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        await registerWithEmail({ email, password, fullName, phone });
        setInfoMsg('Account created! Please check your email inbox to verify your address.');
      } else {
        await loginWithEmail(email, password);
      }
    } catch {
      // authError state is populated by AuthContext
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-xl shadow-zinc-900/10">
      <div className="relative overflow-hidden bg-[#0B0B0D] p-7 sm:p-9 text-white flex flex-col justify-between min-h-[250px]">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border border-[#D4AF37]/25" />
        <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full border border-[#D4AF37]/20" />
        <div className="relative flex items-center gap-3">
          <img src={BUSINESS_INFO.logoUrl} alt={BUSINESS_INFO.name} className="h-12 w-12 rounded-full border border-[#D4AF37] object-cover" />
          <div><div className="font-display text-lg font-bold">Plugpoints</div><div className="text-[10px] uppercase tracking-[0.18em] text-[#E4C35B]">Shop smart. Pay your way.</div></div>
        </div>
        <div className="relative py-7">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#E4C35B] font-bold">Welcome to Plugpoints</p>
          <h3 className="font-display text-3xl sm:text-4xl font-bold leading-tight mt-3">Your next home upgrade starts here.</h3>
          <p className="text-sm leading-relaxed text-zinc-300 mt-3 max-w-sm">Discover quality electronics and appliances, then choose to pay in full, save gradually, or apply through Credably.</p>
        </div>
        <div className="relative flex flex-wrap gap-2 text-[10px] font-semibold">
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">Pay Now</span>
          <span className="rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1.5 text-[#F2D77A]">Save to Buy</span>
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">Credably BNPL</span>
        </div>
      </div>
      <div className="p-6 sm:p-9 space-y-6">
      <div className="flex items-center gap-3">
        <img
          src={BUSINESS_INFO.logoUrl}
          alt={BUSINESS_INFO.name}
          className="w-11 h-11 rounded-full object-cover border border-[#D4AF37]"
        />
        <div>
          <h2 className="font-display text-xl font-bold text-[#111113]">{title}</h2>
          <p className="text-xs text-zinc-500">{subtitle}</p>
        </div>
      </div>

      {/* Instant Google Sign-In */}
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          clearAuthError();
          setBusy(true);
          try {
            await signInWithGoogle();
          } finally {
            setBusy(false);
          }
        }}
        className="w-full py-3 px-4 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-zinc-800 transition-colors inline-flex items-center justify-center gap-3 cursor-pointer"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
          />
        </svg>
        Continue with Google (Instant Sign-In)
      </button>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-zinc-200" />
        <span className="px-3 text-xs text-zinc-400">or use email</span>
        <div className="flex-grow border-t border-zinc-200" />
      </div>

      {allowRegistration && (
        <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              clearAuthError();
            }}
            className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#111113] shadow-sm' : 'text-zinc-600'
            }`}
          >
            Customer Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              clearAuthError();
            }}
            className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#111113] shadow-sm' : 'text-zinc-600'
            }`}
          >
            Create Account
          </button>
        </div>
      )}

      {authError && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{authError}</span>
        </div>
      )}

      {infoMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {infoMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'register' && allowRegistration && (
          <>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Chinedu Okafor"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 08031234567"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-sm font-semibold hover:bg-[#E5C354] transition-colors cursor-pointer disabled:opacity-50"
        >
          {busy
            ? 'Please wait...'
            : mode === 'register'
            ? 'Create Customer Account'
            : 'Sign In with Email'}
        </button>
      </form>
      </div>
    </div>
  );
}
