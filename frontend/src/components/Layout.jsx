import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Search,
  Package,
  PlusCircle,
  ClipboardList,
  Radar,
  LogOut,
  Menu,
  X,
  MapPin,
  EyeOff,
  Warehouse,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from './Logo';
import { RoleBadge } from './Badges';
import { NotificationBell } from './NotificationBell';

function getNavItems(user) {
  const role = user?.role;
  const items =
    role === 'supplier'
      ? [
          { to: '/requests/nearby', label: 'Nearby', shortLabel: 'Nearby', icon: Radar },
          { to: '/inventory', label: 'My Stock', shortLabel: 'Stock', icon: Package },
          { to: '/search', label: 'Search', shortLabel: 'Search', icon: Search },
          { to: '/blind/invites', label: 'Blind Invites', shortLabel: 'Blind', icon: EyeOff },
          { to: '/requests/mine', label: 'My Requests', shortLabel: 'Mine', icon: ClipboardList },
          { to: '/requests/new', label: 'Post Urgent', shortLabel: 'Post', icon: PlusCircle, accent: true },
        ]
      : [
          { to: '/search', label: 'Search', shortLabel: 'Search', icon: Search },
          { to: '/requests/mine', label: 'My Requests', shortLabel: 'Requests', icon: ClipboardList },
          { to: '/blind/invites', label: 'Blind Invites', shortLabel: 'Blind', icon: EyeOff },
          { to: '/requests/new', label: 'Post Urgent', shortLabel: 'Post', icon: PlusCircle, accent: true },
          { to: '/requests/nearby', label: 'Nearby', shortLabel: 'Nearby', icon: Radar },
          { to: '/inventory', label: 'My Stock', shortLabel: 'Stock', icon: Package },
        ];

  if (user?.isHub) {
    items.push({ to: '/hub', label: 'Hub Desk', shortLabel: 'Hub', icon: Warehouse });
  }
  return items;
}

export function Layout({ children }) {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const navItems = isAuthenticated ? getNavItems(user) : [];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link to="/" className="shrink-0 focus:outline-none">
              <Logo />
            </Link>

            {/* Desktop navigation */}
            <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary navigation">
              {!isAuthenticated ? (
                <NavLink
                  to="/search"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Search className="h-4 w-4" />
                  Search Parts
                </NavLink>
              ) : (
                navItems.map(({ to, label, icon: Icon, accent }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/requests/mine' || to === '/requests/nearby' || to === '/requests/new' || to === '/blind/invites' || to === '/hub'}
                    className={({ isActive }) => {
                      if (accent) {
                        return `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition xl:text-sm ${
                          isActive
                            ? 'bg-orange-700 text-white shadow-xs'
                            : 'bg-orange-600 text-white shadow-xs hover:bg-orange-700'
                        }`;
                      }
                      return `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium whitespace-nowrap transition xl:text-sm ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`;
                    }}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {label}
                  </NavLink>
                ))
              )}
            </nav>
          </div>

          {/* Right side controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {!isAuthenticated ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-orange-700 active:scale-[0.98]"
                >
                  Register
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                <NotificationBell key={user?._id || 'anon'} />
                <div className="hidden items-center gap-3 md:flex">
                  <div className="flex flex-col items-end leading-tight">
                    <span className="max-w-[190px] truncate text-sm font-semibold text-slate-900">
                      {user?.businessName}
                    </span>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <RoleBadge role={user?.role} />
                      {user?.area && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-500">
                          <MapPin className="h-3 w-3" />
                          {user.area}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    title="Log out"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
            {isAuthenticated ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-sm font-bold text-slate-900">{user?.businessName}</p>
                  <p className="text-xs text-slate-500">{user?.name} · {user?.email}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <RoleBadge role={user?.role} />
                    {user?.area && (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                        <MapPin className="h-3 w-3 text-orange-600" />
                        {user.area}
                      </span>
                    )}
                  </div>
                </div>

                <nav className="grid gap-1">
                  {navItems.map(({ to, label, icon: Icon, accent }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={to === '/requests/mine' || to === '/requests/nearby' || to === '/requests/new' || to === '/blind/invites' || to === '/hub'}
                      className={({ isActive }) => {
                        if (accent) {
                          return 'flex items-center gap-2.5 rounded-lg bg-orange-600 px-3.5 py-2.5 text-sm font-semibold text-white';
                        }
                        return `flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                          isActive
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`;
                      }}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </NavLink>
                  ))}
                </nav>

                <button
                  type="button"
                  onClick={logout}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="grid gap-2">
                <Link
                  to="/search"
                  className="flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  <Search className="h-4 w-4" />
                  Search Parts
                </Link>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-800"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-lg bg-orange-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Register
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className={`flex-1 ${isAuthenticated ? 'pb-20 lg:pb-8' : 'pb-8'}`}>
        {children}
      </main>

      {/* Footer */}
      <footer className="hidden border-t border-slate-200 bg-white lg:block">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">PartFinder</span>
            <span>·</span>
            <span>Spare Parts &amp; Surplus Network — Across All Areas of Nagpur</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/search" className="hover:text-slate-900">
              Search
            </Link>
            {!isAuthenticated ? (
              <>
                <Link to="/login" className="hover:text-slate-900">
                  Log in
                </Link>
                <Link to="/register" className="hover:text-slate-900">
                  Register
                </Link>
              </>
            ) : (
              <>
                <Link to="/requests/new" className="hover:text-slate-900">
                  Post Urgent Request
                </Link>
                <Link to="/inventory" className="hover:text-slate-900">
                  Manage Stock
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (logged-in shop-floor ergonomics) */}
      {isAuthenticated && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden"
          aria-label="Mobile bottom navigation"
        >
          <div className="flex overflow-x-auto">
            {navItems.map(({ to, shortLabel, icon: Icon, accent }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/requests/mine' || to === '/requests/nearby' || to === '/requests/new' || to === '/blind/invites' || to === '/hub'}
                className={({ isActive }) =>
                  `flex min-w-[58px] flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold transition ${
                    accent
                      ? isActive
                        ? 'text-orange-700'
                        : 'text-orange-600'
                      : isActive
                        ? 'text-slate-900'
                        : 'text-slate-500'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                        accent
                          ? 'bg-orange-600 text-white shadow-xs'
                          : isActive
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-500'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="truncate">{shortLabel}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
