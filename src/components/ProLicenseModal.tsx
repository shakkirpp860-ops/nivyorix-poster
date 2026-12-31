import React, { useState } from 'react';
import { Check, KeyRound, ShieldCheck, X } from 'lucide-react';
import type { LicenseInfo } from '../types';
import type { UIStrings } from '../lib/i18n';

interface ProLicenseModalProps {
  open: boolean;
  onClose: () => void;
  license: LicenseInfo | null;
  onActivated: (info: LicenseInfo) => void;
  onDeactivate: () => void;
  t: UIStrings;
}

export function ProLicenseModal({
  open,
  onClose,
  license,
  onActivated,
  onDeactivate,
  t,
}: ProLicenseModalProps) {
  const [keyInput, setKeyInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const isActive = Boolean(license?.valid);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim().toUpperCase();
    if (!trimmed) {
      setError('Please enter your license key.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/licenses/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: trimmed }),
      });
      const data = (await res.json()) as LicenseInfo;
      if (!res.ok || !data.valid) {
        setError(data.reason || 'Invalid or expired license key.');
      } else {
        onActivated(data);
        setKeyInput('');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              {isActive ? <ShieldCheck className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isActive ? t.proActiveTitle : t.proModalTitle}
              </h2>
              <p className="text-xs text-slate-500">
                {isActive ? license?.businessName : t.proModalSub}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isActive && license ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{license.businessName}</span>
                <span className="font-mono text-xs tabular-nums">{license.key}</span>
              </div>
              {license.expiresAt && (
                <p className="mt-1.5 text-xs text-emerald-800">
                  {t.proExpiresOn}:{' '}
                  <span className="font-semibold tabular-nums">
                    {new Date(license.expiresAt).toLocaleDateString()}
                  </span>
                </p>
              )}
            </div>

            <ul className="space-y-2.5 text-sm text-slate-700">
              {[t.proBenefit1, t.proBenefit2, t.proBenefit3].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={onDeactivate}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              {t.deactivateLicense}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <ul className="space-y-2.5 text-sm text-slate-700">
              {[t.proBenefit1, t.proBenefit2, t.proBenefit3].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="space-y-2">
              <label htmlFor="license-key-input" className="block text-xs font-semibold text-slate-700">
                License Key
              </label>
              <input
                id="license-key-input"
                type="text"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value.toUpperCase())}
                placeholder={t.licenseInputPlaceholder}
                autoComplete="off"
                dir="ltr"
                className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm tracking-wide text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="min-h-[48px] w-full rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
            >
              {loading ? t.verifying : t.activateLicense}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
