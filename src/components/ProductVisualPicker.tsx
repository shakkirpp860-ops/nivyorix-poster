import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Gift,
  Image as ImageIcon,
  ImagePlus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import type { DynamicVisualSpec, MockupId } from '../types';
import { PRODUCT_MOCKUPS } from '../lib/mockups';
import { compressFilesInParallel } from '../lib/imagePerformance';

export type VisualSourceMode = 'hd-photo' | 'search' | 'auto' | 'mockup' | 'upload' | 'text-only';

interface ProductVisualPickerProps {
  mode: VisualSourceMode;
  categoryLabel: string;
  hdPhotoUrl: string | null;
  hdPhotoLoading: boolean;
  hdPhotoError: string | null;
  searchQuery: string;
  searchResults: string[];
  searchLoading: boolean;
  selectedPhotos: string[];
  photoLabels: Record<string, string>;
  mockupId: MockupId | null;
  dynamicVisual: DynamicVisualSpec | null;
  dynamicVisualLoading: boolean;
  dynamicVisualError: string | null;
  onChangeSearchQuery: (q: string) => void;
  onRunPhotoSearch: () => void;
  onToggleSelectedPhoto: (url: string) => void;
  onChangePhotoLabel: (url: string, label: string) => void;
  onClearSelectedPhotos: () => void;
  onAddUploadedPhotos: (dataUrls: string[]) => void;
  onSelectHdPhoto: () => void;
  onRefreshHdPhoto: () => void;
  onSelectMockup: (id: MockupId) => void;
  onSelectAutoVisual: () => void;
  onRefreshDynamicVisual: () => void;
}

export function ProductVisualPicker({
  mode,
  categoryLabel,
  hdPhotoUrl,
  hdPhotoLoading,
  hdPhotoError,
  searchQuery,
  searchResults,
  searchLoading,
  selectedPhotos,
  photoLabels,
  mockupId,
  dynamicVisual,
  dynamicVisualLoading,
  dynamicVisualError,
  onChangeSearchQuery,
  onRunPhotoSearch,
  onToggleSelectedPhoto,
  onChangePhotoLabel,
  onClearSelectedPhotos,
  onAddUploadedPhotos,
  onSelectHdPhoto,
  onRefreshHdPhoto,
  onSelectMockup,
  onSelectAutoVisual,
  onRefreshDynamicVisual,
}: ProductVisualPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});
  const [showItemLabels, setShowItemLabels] = useState(false);
  const [compressing, setCompressing] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (files.length === 0) return;

    setCompressing(true);
    try {
      const compressed = await compressFilesInParallel(files, 800, 0.82, 4);
      if (compressed.length > 0) {
        onAddUploadedPhotos(compressed);
      }
    } finally {
      setCompressing(false);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onRunPhotoSearch();
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Hidden inputs for unlimited multi-file gallery upload & mobile camera */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFile}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        className="hidden"
      />

      {/* Optional Unlimited Product Image Search & Smart Auto-Collage */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-800">
            Search Product Photos (Unlimited Collage)
          </p>
          {selectedPhotos.length > 0 && (
            <button
              type="button"
              onClick={onClearSelectedPhotos}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 whitespace-nowrap"
            >
              <X className="h-3 w-3" />
              <span>Clear All ({selectedPhotos.length})</span>
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="e.g. Gold Bangle, Chicken Biryani, Karak Tea"
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white ps-9 pe-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onRunPhotoSearch}
            disabled={searchLoading || searchQuery.trim().length < 2}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${searchLoading ? 'animate-spin' : ''}`} />
            <span>Find Photos</span>
          </button>
        </div>

        {/* 4 Instant HD Visual Results — Tap any number of photos across multiple searches */}
        {searchResults.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <p className="text-[11px] font-medium text-slate-500">
              Tap any photos (no limit) to auto-arrange a smart grid collage
            </p>
            <div className="grid grid-cols-4 gap-2">
              {searchResults.map((url, idx) => {
                const selectedIdx = selectedPhotos.indexOf(url);
                const isSelected = selectedIdx !== -1;
                return (
                  <button
                    key={url}
                    type="button"
                    onClick={() => onToggleSelectedPhoto(url)}
                    aria-label={`Select photo result ${idx + 1}`}
                    className={`group relative aspect-square overflow-hidden rounded-xl bg-slate-200 transition-all ${
                      isSelected
                        ? 'ring-2 ring-rose-600 ring-offset-1'
                        : 'hover:ring-2 hover:ring-slate-400'
                    }`}
                  >
                    {!loadedMap[url] && (
                      <div className="absolute inset-0 animate-pulse bg-slate-200" />
                    )}
                    <img
                      src={url}
                      alt={`${searchQuery} ${idx + 1}`}
                      crossOrigin="anonymous"
                      referrerPolicy="no-referrer"
                      decoding="async"
                      onLoad={() => setLoadedMap((m) => ({ ...m, [url]: true }))}
                      onError={() => setLoadedMap((m) => ({ ...m, [url]: true }))}
                      className="h-full w-full object-cover"
                    />
                    {isSelected && (
                      <span className="absolute end-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-[11px] font-extrabold text-white shadow-sm">
                        {selectedIdx + 1}
                      </span>
                    )}
                    {!isSelected && loadedMap[url] && (
                      <span className="absolute end-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/50 text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Unlimited Multi-Photo Selection Tray (searched + uploaded) */}
        {selectedPhotos.length > 0 && (
          <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-800">
                {selectedPhotos.length === 1
                  ? '1 hero photo selected'
                  : `${selectedPhotos.length} photos · Auto-Grid Collage`}
              </span>
              {selectedPhotos.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setShowItemLabels((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                    showItemLabels
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Tag className="h-3 w-3 shrink-0" />
                  <span>{showItemLabels ? 'Hide Labels' : 'Add Item Labels'}</span>
                </button>
              )}
            </div>

            {showItemLabels && selectedPhotos.length >= 2 ? (
              <div className="max-h-56 space-y-1.5 overflow-y-auto pe-1">
                {selectedPhotos.map((url, idx) => (
                  <div key={url} className="flex items-center gap-2">
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      <img
                        src={url}
                        alt={`Selected ${idx + 1}`}
                        crossOrigin="anonymous"
                        referrerPolicy="no-referrer"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <input
                      type="text"
                      value={photoLabels[url] || ''}
                      onChange={(e) => onChangePhotoLabel(url, e.target.value)}
                      placeholder={`Item ${idx + 1} label (optional)`}
                      maxLength={28}
                      className="min-h-[34px] min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => onToggleSelectedPhoto(url)}
                      aria-label={`Remove selected photo ${idx + 1}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex max-h-40 flex-wrap items-center gap-2 overflow-y-auto pe-1">
                {selectedPhotos.map((url, idx) => (
                  <div
                    key={url}
                    className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-rose-300 bg-white shadow-xs"
                  >
                    <img
                      src={url}
                      alt={`Selected ${idx + 1}`}
                      crossOrigin="anonymous"
                      referrerPolicy="no-referrer"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onToggleSelectedPhoto(url)}
                      aria-label={`Remove selected photo ${idx + 1}`}
                      className="absolute end-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-rose-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Upload Multiple / Take Custom Photo Bar */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={compressing}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 whitespace-nowrap transition-colors hover:border-rose-300 hover:bg-rose-50/40 disabled:opacity-60"
        >
          {compressing ? (
            <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-rose-600" />
          ) : (
            <ImagePlus className="h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{compressing ? 'Optimizing…' : 'Upload Photos'}</span>
        </button>
        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          disabled={compressing}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 whitespace-nowrap transition-colors hover:border-rose-300 hover:bg-rose-50/40 disabled:opacity-60"
        >
          <Camera className="h-4 w-4 shrink-0 text-rose-600" />
          <span>Take Photo</span>
        </button>
      </div>

      {/* Auto-Picked Category HD Photo Bar (Used automatically when skipping search!) */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border px-3 py-2.5 transition-colors ${
          mode === 'hd-photo' && selectedPhotos.length === 0
            ? 'border-rose-300 bg-rose-50/60'
            : 'border-slate-200 bg-slate-50/70'
        }`}
      >
        <button
          type="button"
          onClick={onSelectHdPhoto}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-start"
        >
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-slate-200 ring-1 ring-slate-300/70">
            {hdPhotoUrl ? (
              <img
                src={hdPhotoUrl}
                alt={categoryLabel}
                crossOrigin="anonymous"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-slate-800 text-white">
                <ImageIcon className="h-5 w-5" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900">
              {mode === 'hd-photo' && selectedPhotos.length === 0
                ? 'Auto Category HD Photo Active'
                : 'Auto-Pick Category HD Photo'}
            </p>
            <p className="truncate text-[11px] text-slate-600">
              {hdPhotoLoading
                ? `Loading vibrant photo for ${categoryLabel}...`
                : `True natural colors · ${categoryLabel}`}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onRefreshHdPhoto}
          disabled={hdPhotoLoading}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-white px-2.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${hdPhotoLoading ? 'animate-spin' : ''}`} />
          <span>New Photo</span>
        </button>
      </div>

      {hdPhotoError && (
        <p className="text-[11px] font-medium text-amber-700">{hdPhotoError}</p>
      )}

      {/* Auto-Updating Graphic Emblem Visual Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2">
        <button
          type="button"
          onClick={onSelectAutoVisual}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-start"
        >
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
            style={{
              backgroundColor:
                mode === 'auto' ? dynamicVisual?.palette.accent || '#E11D48' : '#334155',
            }}
          >
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900">
              {mode === 'auto' ? 'Studio Emblem Active' : 'Studio Emblem Card'}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {dynamicVisual?.styleName || 'Clean icon scene + printed brand'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onRefreshDynamicVisual}
          disabled={dynamicVisualLoading}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-xl bg-white px-2.5 text-[11px] font-bold text-slate-800 ring-1 ring-slate-200 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw className={`h-3 w-3 ${dynamicVisualLoading ? 'animate-spin' : ''}`} />
          <span>New Visual</span>
        </button>
      </div>

      {dynamicVisualError && (
        <p className="text-xs font-medium text-rose-600">{dynamicVisualError}</p>
      )}

      {/* 8 Unbranded Studio Mockups Grid */}
      <div>
        <p className="mb-2 text-[11px] font-semibold text-slate-500">
          8 studio mockups (prints your brand on the label)
        </p>
        <div className="grid grid-cols-4 gap-2">
          {PRODUCT_MOCKUPS.map((item) => {
            const active = mode === 'mockup' && mockupId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMockup(item.id)}
                className={`group flex flex-col items-center gap-1 rounded-xl p-1.5 text-center transition-all ${
                  active
                    ? 'bg-slate-900 text-white ring-2 ring-rose-500 ring-offset-1'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="aspect-square w-full overflow-hidden rounded-lg bg-slate-200">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.label}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-stone-900 via-stone-800 to-amber-950 text-amber-300">
                      <Gift className="h-6 w-6" />
                    </div>
                  )}
                </div>
                <span className="w-full truncate text-[10px] font-semibold leading-tight">
                  {item.label.replace(' Bottle', '').replace(' Pouch', '')}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
