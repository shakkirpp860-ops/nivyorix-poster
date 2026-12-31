import React, { useEffect, useState, useCallback } from 'react';
import {
  Ban,
  CalendarPlus,
  Check,
  Copy,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { AdminLicenseRecord } from '../types';

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
}

type AdminStatusMode = 'loading' | 'env' | 'claimed' | 'unclaimed';

export function AdminPanelModal({ open, onClose }: AdminPanelModalProps) {
  const [statusMode, setStatusMode] = useState<AdminStatusMode>('loading');
  const [token, setToken] = useState<string | null>(null); // In-memory only
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [licenses, setLicenses] = useState<AdminLicenseRecord[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [businessName, setBusinessName] = useState('');
  const [planDays, setPlanDays] = useState<30 | 365>(30);
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    setStatusMode('loading');
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/status');
      const data = (await res.json()) as { mode?: 'env' | 'claimed' | 'unclaimed' };
      setStatusMode(data.mode || 'env');
    } catch {
      setStatusMode('env');
      setAuthError('Could not reach server.');
    }
  }, []);

  const fetchLicenses = useCallback(async (authToken: string) => {
    setListLoading(true);
    setListError(null);
    try {
      const res = await fetch('/api/admin/licenses', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      const data = (await res.json()) as { licenses?: AdminLicenseRecord[]; error?: string };
      if (!res.ok) {
        setListError(data.error || 'Could not load licenses.');
      } else {
        setLicenses(data.licenses || []);
      }
    } catch {
      setListError('Network error while loading licenses.');
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchStatus();
      if (token) {
        fetchLicenses(token);
      }
    }
  }, [open, token, fetchStatus, fetchLicenses]);

  if (!open) return null;

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim().length < 6) {
      setAuthError('Choose a passcode of at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passcodes do not match.');
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not set up passcode.');
      } else {
        setToken(data.token);
        setStatusMode('claimed');
        setPassword('');
        setConfirmPassword('');
      }
    } catch {
      setAuthError('Network error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setAuthError('Enter your admin password.');
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect password.');
      } else {
        setToken(data.token);
        setPassword('');
      }
    } catch {
      setAuthError('Network error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || businessName.trim().length < 2) return;
    setCreating(true);
    setListError(null);
    try {
      const res = await fetch('/api/admin/licenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ businessName: businessName.trim(), planDays, notes: notes.trim() }),
      });
      const data = (await res.json()) as { license?: AdminLicenseRecord; error?: string };
      if (!res.ok || !data.license) {
        setListError(data.error || 'Could not generate license key.');
      } else {
        setLicenses((prev) => [data.license!, ...prev]);
        setBusinessName('');
        setNotes('');
      }
    } catch {
      setListError('Network error.');
    } finally {
      setCreating(false);
    }
  };

  const handleExtend = async (key: string, days: number) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/licenses/${encodeURIComponent(key)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ extendDays: days }),
      });
      const data = (await res.json()) as { license?: AdminLicenseRecord };
      if (res.ok && data.license) {
        setLicenses((prev) => prev.map((l) => (l.key === key ? data.license! : l)));
      }
    } catch {
      setListError('Failed to extend license.');
    }
  };

  const handleToggleRevoke = async (record: AdminLicenseRecord) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/licenses/${encodeURIComponent(record.key)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ revoked: !record.revoked }),
      });
      const data = (await res.json()) as { license?: AdminLicenseRecord };
      if (res.ok && data.license) {
        setLicenses((prev) => prev.map((l) => (l.key === record.key ? data.license! : l)));
      }
    } catch {
      setListError('Failed to update license status.');
    }
  };

  const handleDelete = async (key: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/licenses/${encodeURIComponent(key)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setLicenses((prev) => prev.filter((l) => l.key !== key));
      }
    } catch {
      setListError('Failed to delete license.');
    }
  };

  const handleCopy = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">License Admin Panel</h2>
              <p className="text-xs text-slate-500">
                Manage client Pro keys and expiration dates
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {token && (
              <button
                type="button"
                onClick={() => setToken(null)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-6">
          {!token ? (
            statusMode === 'loading' ? (
              <p className="py-12 text-center text-sm text-slate-500">Checking admin access...</p>
            ) : statusMode === 'unclaimed' ? (
              <form onSubmit={handleClaim} className="mx-auto max-w-sm space-y-4 py-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">First-run admin setup</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Set a passcode to lock your License Admin Panel. (Or configure{' '}
                    <span className="font-mono text-xs text-slate-700">ADMIN_PASSWORD</span> in
                    Settings → Secrets.)
                  </p>
                </div>
                <div className="space-y-3">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create admin passcode (min 6 chars)"
                    className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm passcode"
                    className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
                {authError && (
                  <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="min-h-[46px] w-full rounded-xl bg-slate-900 px-5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {authLoading ? 'Saving passcode...' : 'Claim Admin Access'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="mx-auto max-w-sm space-y-4 py-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Sign in to Admin</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Enter your admin passcode to create or manage client license keys.
                  </p>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Admin password"
                  autoFocus
                  className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
                {authError && (
                  <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="min-h-[46px] w-full rounded-xl bg-slate-900 px-5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {authLoading ? 'Signing in...' : 'Unlock Panel'}
                </button>
              </form>
            )
          ) : (
            <div className="space-y-6">
              {/* Create new license key */}
              <form
                onSubmit={handleGenerate}
                className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <KeyRound className="h-4 w-4 text-rose-600" />
                  <span>Generate Client License Key</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Business name (e.g. Royal Oud Shop)"
                    required
                    className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-rose-500 focus:outline-none"
                  />
                  <div className="flex rounded-xl border border-slate-200 bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setPlanDays(30)}
                      className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                        planDays === 30
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      30 Days
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlanDays(365)}
                      className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                        planDays === 365
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      365 Days
                    </button>
                  </div>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional note (e.g. WhatsApp contact or invoice #)"
                    className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-rose-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={creating || businessName.trim().length < 2}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-5 text-sm font-bold text-white whitespace-nowrap shrink-0 hover:bg-rose-700 disabled:opacity-60"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{creating ? 'Generating...' : 'Generate Key'}</span>
                  </button>
                </div>
              </form>

              {listError && (
                <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {listError}
                </p>
              )}

              {/* Existing keys list */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Active &amp; Past Keys ({licenses.length})
                  </h3>
                </div>

                {listLoading ? (
                  <p className="py-8 text-center text-sm text-slate-500">Loading keys...</p>
                ) : licenses.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
                    No license keys generated yet. Create your first client key above.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                    {licenses.map((lic) => {
                      const expired = new Date(lic.expiresAt).getTime() <= Date.now();
                      const statusLabel = lic.revoked
                        ? 'Revoked'
                        : expired
                        ? 'Expired'
                        : 'Active';
                      const statusClass = lic.revoked
                        ? 'text-rose-700'
                        : expired
                        ? 'text-amber-700'
                        : 'text-emerald-700';

                      return (
                        <div
                          key={lic.key}
                          className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="font-bold text-slate-900">{lic.businessName}</span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className={`text-xs font-semibold ${statusClass}`}>
                                {statusLabel}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                              <span className="font-mono font-medium text-slate-800 tabular-nums">
                                {lic.key}
                              </span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                Expires {new Date(lic.expiresAt).toLocaleDateString()}
                              </span>
                            </div>
                            {lic.notes && (
                              <p className="mt-1 text-xs text-slate-500">{lic.notes}</p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopy(lic.key)}
                              title="Copy key"
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              {copiedKey === lic.key ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>{copiedKey === lic.key ? 'Copied' : 'Copy'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExtend(lic.key, 30)}
                              title="Extend +30 days"
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" />
                              <span>+30d</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleRevoke(lic)}
                              title={lic.revoked ? 'Restore key' : 'Revoke key'}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              {lic.revoked ? (
                                <RotateCcw className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Ban className="h-3.5 w-3.5 text-amber-600" />
                              )}
                              <span>{lic.revoked ? 'Restore' : 'Revoke'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(lic.key)}
                              aria-label="Delete license"
                              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
