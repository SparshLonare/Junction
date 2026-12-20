import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Factory,
  Store,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  MapPin,
  Zap,
  PhoneCall,
} from 'lucide-react';
import { toast } from 'sonner';
import { getDefaultRouteForRole, useAuth } from '../context/AuthContext';
import { Logo } from '../components/Logo';

const SHOW_DEMO_ACCOUNTS =
  import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true' || import.meta.env.DEV;

const DEMO_ACCOUNTS = [
  {
    role: 'factory',
    label: 'Factory Demo',
    business: 'Patil Auto Components',
    area: 'Hingna MIDC · Has 1 open critical request',
    email: 'factory1@demo.com',
    password: 'demo1234',
    Icon: Factory,
  },
  {
    role: 'supplier',
    label: 'Supplier Demo',
    business: 'Jain Bearing House',
    area: 'Hingna MIDC · Bearings & industrial stock',
    email: 'supplier1@demo.com',
    password: 'demo1234',
    Icon: Store,
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingEmail, setDemoLoadingEmail] = useState('');
  const [showDemo, setShowDemo] = useState(true);

  const fromLocation = location.state?.from;

  const navigateAfterLogin = (user) => {
    if (fromLocation?.pathname && fromLocation.pathname !== '/login' && fromLocation.pathname !== '/register') {
      navigate(`${fromLocation.pathname}${fromLocation.search || ''}${fromLocation.hash || ''}`, {
        replace: true,
      });
    } else {
      navigate(getDefaultRouteForRole(user?.role), { replace: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const user = await login({ email: trimmedEmail, password });
      toast.success(`Welcome back, ${user?.businessName || user?.name}`);
      navigateAfterLogin(user);
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (acct) => {
    setEmail(acct.email);
    setPassword(acct.password);
    setError('');
    setDemoLoadingEmail(acct.email);
    setSubmitting(true);
    try {
      const user = await login({ email: acct.email, password: acct.password });
      toast.success(`Signed in as ${acct.business} (demo)`);
      navigateAfterLogin(user);
    } catch (err) {
      setError(err.message || 'Demo login failed. Make sure the backend is seeded & running.');
    } finally {
      setDemoLoadingEmail('');
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg lg:grid-cols-12">
        {/* Left Branded Panel */}
        <div className="industrial-grid-dark relative hidden flex-col justify-between bg-slate-900 p-8 text-white lg:col-span-5 lg:flex">
          <div
            className="pointer-events-none absolute -right-16 top-16 h-60 w-60 rounded-full bg-orange-600/20 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative">
            <Link to="/">
              <Logo dark />
            </Link>
            <h1 className="mt-8 text-3xl font-extrabold leading-tight tracking-tight">
              Cut factory downtime from <span className="text-orange-400">days to minutes.</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Sign in to search nearby surplus stock, post urgent breakdown requests, and respond directly to businesses across every area of Nagpur.
            </p>
          </div>

          <div className="relative space-y-3 border-t border-slate-800 pt-6 text-xs text-slate-300">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 text-orange-400">
                <MapPin className="h-4 w-4" />
              </span>
              <span>All Nagpur zones — City Markets &amp; Industrial Belts</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 text-orange-400">
                <Zap className="h-4 w-4" />
              </span>
              <span>Instant matches on every urgent request</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 text-orange-400">
                <PhoneCall className="h-4 w-4" />
              </span>
              <span>One-tap Call &amp; WhatsApp contact</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-8 lg:col-span-7 lg:p-10">
          {/* Tab Switcher */}
          <div className="mb-6 flex items-center justify-between gap-4">
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <span className="rounded-lg bg-white px-4 py-1.5 text-sm font-bold text-slate-900 shadow-xs">
                Log in
              </span>
              <Link
                to="/register"
                className="rounded-lg px-4 py-1.5 text-sm font-semibold text-slate-600 transition hover:text-slate-900"
              >
                Register
              </Link>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Sign in to PartFinder
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {fromLocation?.pathname
                ? `Sign in to continue to ${fromLocation.pathname}`
                : 'Enter your business credentials to access your dashboard.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700">
                Business Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="you@company.com"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative mt-1">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 shadow-xs transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60"
            >
              {submitting && !demoLoadingEmail ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            New business?{' '}
            <Link to="/register" className="font-bold text-orange-600 hover:text-orange-700 hover:underline">
              Create an account
            </Link>
          </p>

          {/* Demo Quick-Login Helper (shown in dev or when VITE_ENABLE_DEMO_LOGIN=true) */}
          {SHOW_DEMO_ACCOUNTS && (
          <div className="mt-7 overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50">
            <button
              type="button"
              onClick={() => setShowDemo((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Demo Accounts (Seeded Test Data)
                </p>
                <p className="text-[11px] text-slate-500">
                  Fake accounts created by <code className="font-mono">npm run seed</code> (all areas of Nagpur) · password:{' '}
                  <code className="rounded bg-slate-200 px-1 font-mono font-semibold text-slate-800">
                    demo1234
                  </code>
                </p>
              </div>
              {showDemo ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
              )}
            </button>

            {showDemo && (
              <div className="grid gap-2.5 border-t border-slate-200 p-3 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map((acct) => {
                  const Icon = acct.Icon;
                  const isLoadingThis = demoLoadingEmail === acct.email;
                  return (
                    <button
                      key={acct.email}
                      type="button"
                      disabled={submitting}
                      onClick={() => handleDemoLogin(acct)}
                      className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-3 text-left shadow-xs transition hover:border-orange-400 hover:bg-orange-50/40 disabled:opacity-60"
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          <Icon
                            className={`h-3.5 w-3.5 ${
                              acct.role === 'supplier' ? 'text-orange-600' : 'text-slate-700'
                            }`}
                          />
                          {acct.label}
                        </span>
                        {isLoadingThis && <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-600" />}
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-800">{acct.business}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{acct.area}</p>
                      <p className="mt-1.5 font-mono text-[11px] font-medium text-orange-700">
                        {acct.email}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
