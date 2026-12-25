import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  BellRing,
  CheckCheck,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { formatDateTime, formatRelativeTime } from '../utils/format';
import { getNotificationIcon } from '../components/NotificationBell';

const POLL_MS = 8000;

export function NotificationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState('');
  const [permission, setPermission] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported'
  );
  const mountedRef = useRef(true);

  const loadNotifications = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const data = await api.getNotifications({
          unread: unreadOnly,
          limit: 100,
        });
        if (!mountedRef.current) return;
        setItems(Array.isArray(data?.items) ? data.items : []);
        setUnreadCount(Number(data?.unreadCount || 0));
        setError('');
      } catch (err) {
        if (!mountedRef.current) return;
        if (!silent) setError(err.message || 'Could not load notifications.');
      } finally {
        if (!mountedRef.current) return;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [unreadOnly]
  );

  useEffect(() => {
    mountedRef.current = true;
    loadNotifications();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadNotifications({ silent: true });
      }
    }, POLL_MS);
    return () => {
      mountedRef.current = false;
      clearInterval(timer);
    };
  }, [loadNotifications]);

  const handleItemClick = async (item) => {
    if (!item.readAt) {
      try {
        const res = await api.markNotificationRead(item._id);
        setItems((prev) =>
          unreadOnly
            ? prev.filter((n) => n._id !== item._id)
            : prev.map((n) =>
                n._id === item._id
                  ? res.item || { ...n, readAt: new Date().toISOString() }
                  : n
              )
        );
        if (typeof res?.unreadCount === 'number') {
          setUnreadCount(res.unreadCount);
        }
      } catch {
        // Proceed to target link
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
      setItems((prev) =>
        unreadOnly ? [] : prev.map((n) => (n.readAt ? n : { ...n, readAt: nowIso }))
      );
      setUnreadCount(0);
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
      if (result === 'granted') toast.success('Browser alerts enabled');
      else if (result === 'denied') toast.error('Browser alerts blocked in browser settings');
    } catch {
      toast.error('Could not request notification permission.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Stock matches, responses, watch-mode alerts, and anonymous Blind Match updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permission === 'default' && (
            <button
              type="button"
              onClick={handleEnableBrowserAlerts}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-orange-400 hover:text-orange-700"
            >
              <BellRing className="h-3.5 w-3.5 text-orange-600" />
              Enable browser alerts
            </button>
          )}
          <button
            type="button"
            onClick={() => loadNotifications({ silent: false })}
            disabled={loading || refreshing}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading || refreshing ? 'animate-spin' : ''}`} />
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markingAll}
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read ({unreadCount})
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mt-5 inline-flex rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setUnreadOnly(false)}
          className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
            !unreadOnly
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => setUnreadOnly(true)}
          className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
            unreadOnly
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">Could not load notifications</p>
            <p className="mt-0.5">{error}</p>
            <button
              type="button"
              onClick={() => loadNotifications()}
              className="mt-2 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {loading && !error && (
        <div className="mt-5 flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Bell className="mx-auto h-11 w-11 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            {unreadOnly ? 'All caught up!' : 'No notifications yet'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {unreadOnly
              ? 'You have no unread notifications right now.'
              : 'When requests match your stock, suppliers respond, or watched parts are listed, alerts will appear here.'}
          </p>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs divide-y divide-slate-100">
          {items.map((item) => {
            const { Icon, tone } = getNotificationIcon(item.type);
            const isUnread = !item.readAt;
            return (
              <button
                key={item._id}
                type="button"
                onClick={() => handleItemClick(item)}
                className={`flex w-full items-start gap-3.5 px-4 py-4 text-left transition hover:bg-slate-50 sm:px-5 ${
                  isUnread ? 'bg-orange-50/45' : 'bg-white'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p
                      className={`text-sm leading-snug ${
                        isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'
                      }`}
                    >
                      {item.title}
                    </p>
                    {isUnread && (
                      <span className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        New
                      </span>
                    )}
                  </div>
                  {item.body && (
                    <p className="mt-1 text-sm text-slate-600">{item.body}</p>
                  )}
                  <p className="mt-1.5 text-xs text-slate-400">
                    {formatRelativeTime(item.createdAt)} · {formatDateTime(item.createdAt)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
