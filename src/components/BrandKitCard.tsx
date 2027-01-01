import { useState } from 'react';
import { ChevronDown, MapPin, Palette, Phone, Store } from 'lucide-react';
import type { UIStrings } from '../lib/i18n';

const BRAND_PRESETS = [
  '#E11D48', // Coral Rose
  '#EA580C', // Warm Amber
  '#D97706', // Gold Saffron
  '#059669', // Emerald
  '#0284C7', // Ocean Blue
  '#4F46E5', // Indigo
  '#0F172A', // Midnight Ink
];

interface BrandKitCardProps {
  shopName: string;
  phone: string;
  location: string;
  brandColor: string;
  useBrandColor: boolean;
  onChangeShopName: (val: string) => void;
  onChangePhone: (val: string) => void;
  onChangeLocation: (val: string) => void;
  onChangeBrandColor: (val: string) => void;
  onToggleUseBrandColor: (val: boolean) => void;
  t: UIStrings;
}

export function BrandKitCard({
  shopName,
  phone,
  location,
  brandColor,
  useBrandColor,
  onChangeShopName,
  onChangePhone,
  onChangeLocation,
  onChangeBrandColor,
  onToggleUseBrandColor,
  t,
}: BrandKitCardProps) {
  const [expanded, setExpanded] = useState(false);

  const summary = [shopName.trim(), location.trim()].filter(Boolean).join(' · ');

  return (
    <div className="rounded-3xl border border-slate-200 bg-white shadow-xs">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex min-h-[60px] w-full items-center justify-between gap-3 px-5 py-3.5 text-start transition-colors hover:bg-slate-50/70 rounded-3xl"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: useBrandColor ? brandColor : '#0F172A' }}
          >
            <Store className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">{t.brandKitTitle}</span>
              {useBrandColor && (
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: brandColor }}
                  aria-hidden="true"
                />
              )}
            </div>
            <p className="truncate text-xs text-slate-500">
              {summary || t.brandKitSub}
            </p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-slate-100 px-5 pb-5 pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="brand-shop-name"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-600"
              >
                <Store className="h-3.5 w-3.5 text-slate-400" />
                <span>{t.shopNameLabel}</span>
              </label>
              <input
                id="brand-shop-name"
                type="text"
                value={shopName}
                onChange={(e) => onChangeShopName(e.target.value)}
                placeholder={t.shopNamePlaceholder}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="brand-phone"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-600"
              >
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                <span>{t.phoneLabel}</span>
              </label>
              <input
                id="brand-phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => onChangePhone(e.target.value)}
                placeholder={t.phonePlaceholder}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="brand-location"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-600"
            >
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              <span>{t.locationLabel}</span>
            </label>
            <input
              id="brand-location"
              type="text"
              value={location}
              onChange={(e) => onChangeLocation(e.target.value)}
              placeholder={t.locationPlaceholder}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Brand Accent Color Picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <Palette className="h-3.5 w-3.5 text-slate-400" />
                <span>{t.brandColorLabel}</span>
              </span>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={useBrandColor}
                  onChange={(e) => onToggleUseBrandColor(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span>{t.applyBrandColor}</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {BRAND_PRESETS.map((hex) => {
                const active = brandColor.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select color ${hex}`}
                    onClick={() => {
                      onChangeBrandColor(hex);
                      onToggleUseBrandColor(true);
                    }}
                    className={`h-8 w-8 rounded-lg transition-transform ${
                      active ? 'scale-110 ring-2 ring-slate-900 ring-offset-2' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}

              <input
                type="color"
                value={brandColor}
                aria-label="Custom brand color"
                onChange={(e) => {
                  onChangeBrandColor(e.target.value);
                  onToggleUseBrandColor(true);
                }}
                className="h-8 w-10 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
              />
            </div>
          </div>

          <p className="text-xs text-slate-500">{t.brandKitSaved}</p>
        </div>
      )}
    </div>
  );
}
