import React, { useRef } from 'react';
import { Camera, Gift, ImagePlus, RefreshCw, Sparkles, X } from 'lucide-react';
import type { DynamicVisualSpec, MockupId } from '../types';
import { PRODUCT_MOCKUPS } from '../lib/mockups';

export type VisualSourceMode = 'auto' | 'mockup' | 'upload';

interface ProductVisualPickerProps {
  mode: VisualSourceMode;
  photoUrl: string | null;
  mockupId: MockupId | null;
  dynamicVisual: DynamicVisualSpec | null;
  dynamicVisualLoading: boolean;
  dynamicVisualError: string | null;
  onUploadPhoto: (dataUrl: string) => void;
  onSelectMockup: (id: MockupId) => void;
  onSelectAutoVisual: () => void;
  onRefreshDynamicVisual: () => void;
  onClearVisual: () => void;
}

export function ProductVisualPicker({
  mode,
  photoUrl,
  mockupId,
  dynamicVisual,
  dynamicVisualLoading,
  dynamicVisualError,
  onUploadPhoto,
  onSelectMockup,
  onSelectAutoVisual,
  onRefreshDynamicVisual,
  onClearVisual,
}: ProductVisualPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      {/* Hidden inputs for gallery upload & mobile camera */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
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

      {/* Primary Upload / Camera Bar */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 whitespace-nowrap transition-colors hover:border-rose-300 hover:bg-rose-50/40"
        >
          <ImagePlus className="h-4 w-4 shrink-0 text-rose-600" />
          <span>Upload Photo</span>
        </button>
        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 whitespace-nowrap transition-colors hover:border-rose-300 hover:bg-rose-50/40"
        >
          <Camera className="h-4 w-4 shrink-0 text-rose-600" />
          <span>Take Photo</span>
        </button>
      </div>

      {/* Active Upload Preview */}
      {mode === 'upload' && photoUrl && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/40 p-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={photoUrl}
              alt="Uploaded product"
              referrerPolicy="no-referrer"
              className="h-12 w-12 shrink-0 rounded-xl object-cover"
            />
            <span className="truncate text-xs font-semibold text-slate-800">
              Custom product photo active
            </span>
          </div>
          <button
            type="button"
            onClick={onClearVisual}
            aria-label="Remove uploaded photo"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-rose-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Auto-Updating Trending Product Visual Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
        <button
          type="button"
          onClick={onSelectAutoVisual}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-start"
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
            style={{
              backgroundColor:
                mode === 'auto' ? dynamicVisual?.palette.accent || '#E11D48' : '#334155',
            }}
          >
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900">
              {mode === 'auto' ? 'Auto-Trending Visual Active' : 'Use Auto-Trending Visual'}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {dynamicVisual?.styleName || 'Matches category & prints your brand'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onRefreshDynamicVisual}
          disabled={dynamicVisualLoading}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-white px-2.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${dynamicVisualLoading ? 'animate-spin' : ''}`} />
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
