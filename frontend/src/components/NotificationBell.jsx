import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BellRing,
  CheckCheck,
  Loader2,
  Lock,
  MessageSquare,
  PackageCheck,
  Sparkles,
  Warehouse,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { formatRelativeTime } from '../utils/format';

const POLL_MS = 8000;

export function getNotificationIcon(type) {
  switch (type) {
    case 'blind_invite':
    case 'offer_received':
    case 'offer_accepted':
    case 'offer_rejected':
      return { Icon: Lock, tone: 'bg-slate-900 text-orange-400' };
    case 'part_at_hub':
    case 'deal_completed':
      return { Icon: Warehouse, tone: 'bg-emerald-50 text-emerald-700 border border-emerald-200' };
    case 'part_available':
      return { Icon: PackageCheck, tone: 'bg-emerald-50 text-emerald-700 border border-emerald-200' };
    case 'response_received':
      return { Icon: MessageSquare, tone: 'bg-sky-50 text-sky-700 border border-sky-200' };
    case 'request_match':
    default:
      return { Icon: Sparkles, tone: 'bg-orange-50 text-orange-600 border border-orange-200' };
  }
}

export function NotificationBell() {
  const navigate = useNavigate();
  const location = useLocation();
  const containerRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [permission, setPermission] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported'
  );

  const prevCountRef = useRef(null);
  const mountedRef = useRef(true);

  const fetchList = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoadingList(true);
    try {
      const data = await api.getNotifications({ limit: 15 });
      if (!mountedRef.current) return null;
      const list = Array.isArray(data?.items) ? data.items : [];
      setItems(list);
      if (typeof data?.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);
        prevCountRef.current = data.unreadCount;
      }
      return data;
    } catch {
      return null;
    } finally {
      if (mountedRef.current) setLoadingList(false);
    }
  }, []);

  const pollUnreadCount = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      const data = await api.getUnreadNotificationCount();
      if (!mountedRef.current) return;
      const nextCount = Number(data?.unreadCount || 0);
      const prev = prevCountRef.current;
      prevCountRef.current = nextCount;
      setUnreadCount(nextCount);

      // Alert only when unread count rises after the initial boot read.
      if (prev !== null && nextCount > prev) {
        const listData = await fetchList({ silent: true });
        const newest = listData?.items?.[0];
        if (newest) {
          toast.info(newest.title, {
            description: newest.body || undefined,
            action: newest.link
              ? {
                  label: 'Open',
                  onClick: () => navigate(newest.link),
                }
              : undefined,
          });
          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            window.Notification.permission === 'granted' &&
            document.hidden
          ) {
            try {
              const browserNotif = new window.Notification(newest.title, {
                body: newest.body || undefined,
              });
              browserNotif.onclick = () => {
                window.focus();
                if (newest.link) navigate(newest.link);
              };
            } catch {
              // Ignore browser Notification constructor errors
            }
          }
        }
      }
    } catch {
      // Polling errors are silent to avoid interrupting active work
    }
  }, [fetchList, navigate]);

  useEffect(() => {
    mountedRef.current = true;
    pollUnreadCount();
    const timer = setInterval(pollUnreadCount, POLL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        pollUnreadCount();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      mountedRef.current = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [pollUnreadCount]);

  // Close dropdown on route change
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleBellClick = () => {
    // On mobile (< 640px), navigate directly to the full notifications page.
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      navigate('/notifications');
      return;
    }
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      fetchList();
    }
  };

  const handleItemClick = async (item) => {
    setOpen(false);
    if (!item.readAt) {
      try {
        const res = await api.markNotificationRead(item._id);
        setItems((prev) =>
          prev.map((n) => (n._id === item._id ? res.item || { ...n, readAt: new Date().toISOString() } : n))
        );
        if (typeof res?.unreadCount === 'number') {
          setUnreadCount(res.unreadCount);
          prevCountRef.current = res.unreadCount;
        }
      } catch {
        // Navigate even if mark-read fails transiently
      }
    }
    if (item.link && item.link.startsWith('/')) {
      navigate(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await api.markAllNotificationsRead();
      const nowIso = new Date().toISOString();
      setItems((prev) => prev.map((n) => (n.readAt ? n : { ...n, readAt: nowIso })));
      setUnreadCount(0);
      prevCountRef.current = 0;
      toast.success('All notifications marked read');
    } catch (err) {
      toast.error(err.message || 'Could not mark notifications read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleEnableBrowserAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        toast.success('Browser alerts enabled');
      } else if (result === 'denied') {
        toast.error('Browser alerts blocked in browser settings');
      }
    } catch {
      toast.error('Could not request notification permission.');
    }
  };

  const badgeText = unreadCount > 9 ? '9+' : String(unreadCount);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleBellClick}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white tabular-nums">
            {badgeText}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="animate-modal-in absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Notifications</h2>
              {unreadCount > 0 && (
                <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-orange-700">
                  {unreadCount} unread
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markingAll}
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-60"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          {permission === 'default' && (
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2">
              <span className="text-[11px] text-slate-600">Get alerts when tab is hidden</span>
              <button
                type="button"
                onClick={handleEnableBrowserAlerts}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800 hover:border-orange-400 hover:text-orange-700"
              >
                <BellRing className="h-3 w-3 text-orange-600" />
                Enable browser alerts
              </button>
            </div>
          )}

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {loadingList ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-5 w-5 animate-spin text-orange-600" />
              </div>
            ) : items.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell className="mx-auto h-7 w-7 text-slate-300" />
                <p className="mt-2 text-xs font-semibold text-slate-700">No notifications yet</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Matches, replies, and watch alerts appear here.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const { Icon, tone } = getNotificationIcon(item.type);
                const isUnread = !item.readAt;
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${
                      isUnread ? 'bg-orange-50/40' : 'bg-white'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-xs leading-snug ${
                            isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'
                          }`}
                        >
                          {item.title}
                        </p>
                        {isUnread && (
                          <span
                            className="mt-1 h-2 w-2 shrink-0 rounded-full bg-orange-600"
                            aria-label="Unread"
                          />
                        )}
                      </div>
                      {item.body && (
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                          {item.body}
                        </p>
                      )}
                      <p className="mt-1 text-[10px] font-medium text-slate-400">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-bold text-orange-600 hover:text-orange-700 hover:underline"
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
