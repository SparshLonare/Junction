import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Upload,
  Search,
  Pencil,
  Trash2,
  Package,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { formatINR, formatRelativeTime } from '../utils/format';
import { ConditionBadge, PrivateBadge } from '../components/Badges';
import { PartFormModal } from '../components/PartFormModal';
import { UploadStockModal } from '../components/UploadStockModal';

export function InventoryPage() {
  const [parts, setParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState('');
  const [conditionFilter, setConditionFilter] = useState('all');
  const [visibilityFilter, setVisibilityFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingPart, setEditingPart] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadParts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // GET /parts/mine returns raw Part[] directly
      const data = await api.getMyParts();
      setParts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Could not load your stock.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadParts();
  }, [loadParts]);

  const filteredParts = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return parts.filter((p) => {
      if (conditionFilter !== 'all' && p.condition !== conditionFilter) return false;
      if (visibilityFilter === 'blind' && p.visibility !== 'blind') return false;
      if (visibilityFilter === 'public' && p.visibility === 'blind') return false;
      if (!q) return true;
      return (
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.partNumber || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q)
      );
    });
  }, [parts, searchText, conditionFilter, visibilityFilter]);

  const stats = useMemo(() => {
    const total = parts.length;
    const active = parts.filter((p) => Number(p.quantity) > 0 && p.visibility !== 'blind').length;
    const blindCount = parts.filter((p) => p.visibility === 'blind').length;
    const outOfStock = parts.filter((p) => Number(p.quantity) === 0).length;
    return { total, active, blindCount, outOfStock };
  }, [parts]);

  const handleSavePart = async (payload) => {
    if (editingPart?._id) {
      const updated = await api.updatePart(editingPart._id, payload);
      setParts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      toast.success(`Updated "${updated.name}"`);
    } else {
      const created = await api.createPart(payload);
      setParts((prev) => [created, ...prev]);
      toast.success(`Added "${created.name}" to your stock`);
    }
  };

  const handleDeletePart = async (id, name) => {
    setDeletingId(id);
    try {
      await api.deletePart(id);
      setParts((prev) => prev.filter((p) => p._id !== id));
      setConfirmDeleteId(null);
      toast.success(`Deleted "${name}"`);
    } catch (err) {
      toast.error(err.message || 'Failed to delete part.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpload = async (file, visibility = 'public') => {
    const res = await api.uploadParts(file, visibility);
    toast.success(
      `Imported ${res.inserted} ${visibility === 'blind' ? 'private ' : ''}part${res.inserted === 1 ? '' : 's'}${
        res.skipped ? ` (${res.skipped} skipped)` : ''
      }`
    );
    await loadParts();
    return res;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">My Stock</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage parts you can supply or hold as surplus. Items with quantity &gt; 0 are searchable nearby.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-orange-400 hover:bg-orange-50/40"
          >
            <Upload className="h-4 w-4 text-orange-600" />
            Upload Excel / CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingPart(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Add Part
          </button>
        </div>
      </div>

      {/* Mini Summary Strip */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total SKUs</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Live in Search</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700 tabular-nums">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-700">Private (Blind)</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">{stats.blindCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">Qty 0 (Hidden)</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-700 tabular-nums">{stats.outOfStock}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-5 flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Filter your inventory by name, part number, or category..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value)}
            aria-label="Filter by visibility"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 focus:border-orange-500 focus:outline-none"
          >
            <option value="all">All visibility</option>
            <option value="public">Public</option>
            <option value="blind">Private (Blind)</option>
          </select>
          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            aria-label="Filter by condition"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 focus:border-orange-500 focus:outline-none"
          >
            <option value="all">All conditions</option>
            <option value="new">New</option>
            <option value="refurbished">Refurbished</option>
            <option value="used">Used</option>
          </select>
          <button
            type="button"
            onClick={loadParts}
            disabled={loading}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            title="Refresh stock list"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">Failed to load inventory</p>
            <p className="mt-0.5">{error}</p>
            <button
              type="button"
              onClick={loadParts}
              className="mt-2 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && !error && (
        <div className="mt-5 flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <div className="flex flex-col items-center gap-2 text-slate-500">
            <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
            <p className="text-sm font-medium">Loading your stock...</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && parts.length === 0 && (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Package className="mx-auto h-11 w-11 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">Your inventory is empty</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Add parts manually or upload an Excel/CSV price list so nearby factories can find your stock immediately.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-orange-600" />
              Bulk Upload CSV / Excel
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingPart(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-700"
            >
              <Plus className="h-4 w-4" />
              Add First Part
            </button>
          </div>
        </div>
      )}

      {/* Filtered Empty */}
      {!loading && !error && parts.length > 0 && filteredParts.length === 0 && (
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">No items match your local filter.</p>
          <button
            type="button"
            onClick={() => {
              setSearchText('');
              setConditionFilter('all');
              setVisibilityFilter('all');
            }}
            className="mt-2 text-xs font-bold text-orange-600 hover:underline"
          >
            Clear filter
          </button>
        </div>
      )}

      {/* Desktop Table View */}
      {!loading && !error && filteredParts.length > 0 && (
        <>
          <div className="mt-5 hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">Part</th>
                    <th className="px-4 py-3.5">Part No.</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Condition</th>
                    <th className="px-4 py-3.5 text-right">Qty</th>
                    <th className="px-4 py-3.5 text-right">Price</th>
                    <th className="px-4 py-3.5">Updated</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredParts.map((part) => {
                    const isConfirming = confirmDeleteId === part._id;
                    const isDeleting = deletingId === part._id;
                    return (
                      <tr
                        key={part._id}
                        className={`transition hover:bg-slate-50/80 ${
                          Number(part.quantity) === 0 ? 'opacity-70' : ''
                        }`}
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          <div className="flex flex-wrap items-center gap-2">
                            <span>{part.name}</span>
                            {part.visibility === 'blind' && <PrivateBadge />}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          {part.partNumber || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{part.category || '—'}</td>
                        <td className="px-4 py-3">
                          <ConditionBadge condition={part.condition} />
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                          <span
                            className={
                              Number(part.quantity) === 0 ? 'text-amber-700' : 'text-emerald-700'
                            }
                          >
                            {part.quantity}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                          {formatINR(part.price)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {formatRelativeTime(part.updatedAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleDeletePart(part._id, part.name)}
                                className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                              >
                                {isDeleting ? 'Deleting...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPart(part);
                                  setFormOpen(true);
                                }}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                title="Edit part"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(part._id)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                title="Delete part"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="mt-4 grid gap-3 md:hidden">
            {filteredParts.map((part) => {
              const isConfirming = confirmDeleteId === part._id;
              const isDeleting = deletingId === part._id;
              return (
                <article
                  key={part._id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="flex flex-wrap items-center gap-1.5 font-bold text-slate-900">
                        <span>{part.name}</span>
                        {part.visibility === 'blind' && <PrivateBadge />}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        {part.partNumber && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
                            #{part.partNumber}
                          </span>
                        )}
                        {part.category && <span>{part.category}</span>}
                      </div>
                    </div>
                    <ConditionBadge condition={part.condition} />
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-slate-400">Price</p>
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatINR(part.price)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] uppercase tracking-wide text-slate-400">Quantity</p>
                      <p
                        className={`font-mono text-sm font-bold tabular-nums ${
                          Number(part.quantity) === 0 ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {part.quantity} {Number(part.quantity) === 0 ? '(hidden)' : 'in stock'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span className="text-[11px] text-slate-400">
                      Updated {formatRelativeTime(part.updatedAt)}
                    </span>
                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDeletePart(part._id, part.name)}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          {isDeleting ? 'Deleting...' : 'Delete'}
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPart(part);
                            setFormOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(part._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Modals */}
      <PartFormModal
        open={formOpen}
        initialPart={editingPart}
        onClose={() => {
          setFormOpen(false);
          setEditingPart(null);
        }}
        onSave={handleSavePart}
      />

      <UploadStockModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUpload={handleUpload}
      />
    </div>
  );
}
