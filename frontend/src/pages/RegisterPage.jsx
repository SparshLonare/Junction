import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Factory,
  Store,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  LocateFixed,
  MapPin,
  ArrowRight,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getDefaultRouteForRole, useAuth } from '../context/AuthContext';
import { findNagpurArea, NAGPUR_AREAS } from '../data/nagpurAreas';
import { NagpurAreaPicker } from '../components/NagpurAreaPicker';
import { Logo } from '../components/Logo';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRole = searchParams.get('role') === 'supplier' ? 'supplier' : 'factory';

  const [form, setForm] = useState({
    name: '',
    businessName: '',
    email: '',
    password: '',
    role: initialRole,
    phone: '',
    area: '',
    lat: '',
    lng: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const applyAreaPreset = (preset) => {
    setForm((prev) => ({
      ...prev,
      area: preset.label,
      lat: preset.lat,
      lng: preset.lng,
    }));
    toast.success(`Location set to ${preset.label}`);
  };

  const handleAreaInputChange = (e) => {
    const val = e.target.value;
    const match = findNagpurArea(val);
    setForm((prev) => ({
      ...prev,
      area: val,
      // Auto-fill coords when user picks an exact Nagpur locality from datalist
      lat: match ? match.lat : prev.lat,
      lng: match ? match.lng : prev.lng,
    }));
    if (error) setError('');
  };

  const clearCoords = () => {
    setForm((prev) => ({ ...prev, lat: '', lng: '' }));
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          lat: pos.coords.latitude.toFixed(5),
          lng: pos.coords.longitude.toFixed(5),
        }));
        setLocating(false);
        toast.success('Current location captured');
      },
      (geoErr) => {
        setLocating(false);
        toast.error(geoErr.message || 'Could not access location permission.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, businessName, email, password, role, phone, area, lat, lng } = form;

    if (!name.trim() || !businessName.trim() || !email.trim() || !password || !phone.trim()) {
      setError('Please fill in all required fields marked with *.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setError('Please enter a valid 10-digit mobile number for Call/WhatsApp links.');
      return;
    }
    if ((lat.trim() !== '' && lng.trim() === '') || (lat.trim() === '' && lng.trim() !== '')) {
      setError('Provide both Latitude and Longitude, or leave both blank.');
      return;
    }
    if (lat.trim() !== '' && lng.trim() !== '') {
      const latNum = Number(lat);
      const lngNum = Number(lng);
      if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
        setError('Latitude must be a number between -90 and 90.');
        return;
      }
      if (!Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
        setError('Longitude must be a number between -180 and 180.');
        return;
      }
    }

    setSubmitting(true);
    setError('');
    try {
      // api.register omits lat/lng automatically when blank (never sends "")
      const user = await register({
        name,
        businessName,
        email,
        password,
        role,
        phone,
        area,
        lat,
        lng,
      });
      toast.success(`Account created for ${user?.businessName}!`);
      navigate(getDefaultRouteForRole(user?.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
        {/* Header bar */}
        <div className="industrial-grid-dark flex flex-wrap items-center justify-between gap-4 bg-slate-900 px-6 py-5 text-white sm:px-8">
          <div>
            <Link to="/" className="inline-block">
              <Logo dark />
            </Link>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight">
              Create your business account
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Join Nagpur&apos;s emergency spare-parts network in under a minute.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-800 p-1">
            <Link
              to="/login"
              className="rounded-lg px-4 py-1.5 text-sm font-semibold text-slate-300 transition hover:text-white"
            >
              Log in
            </Link>
            <span className="rounded-lg bg-orange-600 px-4 py-1.5 text-sm font-bold text-white shadow-xs">
              Register
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-8" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Visual Role Cards */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              Primary Business Role <span className="text-red-500">*</span>
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition ${
                  form.role === 'factory'
                    ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/10'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value="factory"
                  checked={form.role === 'factory'}
                  onChange={setField('role')}
                  className="sr-only"
                />
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    form.role === 'factory'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Factory className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">Factory</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Post urgent part requests when a machine or line stops.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition ${
                  form.role === 'supplier'
                    ? 'border-orange-600 bg-orange-50/50 ring-2 ring-orange-500/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value="supplier"
                  checked={form.role === 'supplier'}
                  onChange={setField('role')}
                  className="sr-only"
                />
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    form.role === 'supplier'
                      ? 'bg-orange-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Store className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Supplier / Dealer / Surplus Stock
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    List stock (manual or Excel/CSV) &amp; respond to nearby requests.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Core Details */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700">
                Contact Person Name <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={form.name}
                onChange={setField('name')}
                placeholder="e.g., Rakesh Patil"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label htmlFor="reg-business" className="block text-xs font-semibold text-slate-700">
                Company / Shop Name <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-business"
                type="text"
                required
                value={form.businessName}
                onChange={setField('businessName')}
                placeholder="e.g., Patil Auto Components"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={setField('email')}
                placeholder="you@company.com"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700">
                Mobile Number (Call &amp; WhatsApp) <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                value={form.phone}
                onChange={setField('phone')}
                placeholder="e.g., 9890000010"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700">
                Password (min 6 chars) <span className="text-red-500">*</span>
              </label>
              <div className="relative mt-1">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={form.password}
                  onChange={setField('password')}
                  placeholder="Create a password"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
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

            <div>
              <label htmlFor="reg-area" className="block text-xs font-semibold text-slate-700">
                Nagpur Area / Locality <span className="text-slate-400">(optional)</span>
              </label>
              <input
                id="reg-area"
                type="text"
                list="nagpur-areas-datalist"
                value={form.area}
                onChange={handleAreaInputChange}
                placeholder="e.g., Sitabuldi, Itwari, Lakadganj, Dharampeth, Hingna MIDC..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              <datalist id="nagpur-areas-datalist">
                {NAGPUR_AREAS.map((area) => (
                  <option key={area.id} value={area.label} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Optional Location Picker */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <MapPin className="h-3.5 w-3.5 text-orange-600" />
                  Location Coordinates <span className="font-normal normal-case text-slate-500">(optional — enables distance sorting)</span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition hover:border-orange-400 hover:text-orange-700 disabled:opacity-60"
              >
                {locating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-600" />
                ) : (
                  <LocateFixed className="h-3.5 w-3.5 text-orange-600" />
                )}
                Use my current location
              </button>
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500">
                  All Nagpur localities (Central, West, East, North, South &amp; Industrial Belts):
                </span>
                {(form.lat || form.lng) && (
                  <button
                    type="button"
                    onClick={clearCoords}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium text-slate-500 hover:bg-slate-200 hover:text-slate-800"
                  >
                    <X className="h-3 w-3" />
                    Clear coords
                  </button>
                )}
              </div>
              <NagpurAreaPicker
                selectedLat={form.lat}
                selectedLng={form.lng}
                selectedLabel={form.area}
                onSelect={applyAreaPreset}
                selectLabel="Select a Nagpur area"
              />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-lat" className="block text-[11px] font-semibold text-slate-600">
                  Latitude
                </label>
                <input
                  id="reg-lat"
                  type="number"
                  step="any"
                  value={form.lat}
                  onChange={setField('lat')}
                  placeholder="Omitted if blank"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>
              <div>
                <label htmlFor="reg-lng" className="block text-[11px] font-semibold text-slate-600">
                  Longitude
                </label>
                <input
                  id="reg-lng"
                  type="number"
                  step="any"
                  value={form.lng}
                  onChange={setField('lng')}
                  placeholder="Omitted if blank"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Leaving coordinates blank is totally fine — they will be omitted safely from registration (never saved as 0, 0).
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-700 active:scale-[0.99] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create Account
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <p className="text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-bold text-slate-900 hover:underline">
              Log in here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
