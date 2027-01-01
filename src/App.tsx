import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Crown,
  ImagePlus,
  KeyRound,
  Lightbulb,
  Lock,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type {
  DailyIdea,
  GeneratedPoster,
  Language,
  LicenseInfo,
  PosterFormat,
  QuotaState,
  SavedPosterEntry,
  YouTubeMeta,
  YouTubeTrendIdea,
} from './types';
import { STRINGS } from './lib/i18n';
import {
  consumeOneQuota,
  deleteSavedPoster,
  getRemainingFree,
  getTodayKey,
  loadLanguage,
  loadQuota,
  loadSavedPosters,
  loadShopProfile,
  loadStoredLicense,
  saveLanguage,
  savePosterEntry,
  saveShopProfile,
  saveStoredLicense,
} from './lib/storage';
import { DailyIdeasStrip } from './components/DailyIdeasStrip';
import { YouTubeTrendsStrip } from './components/YouTubeTrendsStrip';
import { PosterPreviewPanel } from './components/PosterPreviewPanel';
import { ProLicenseModal } from './components/ProLicenseModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';
import { LanguageDropdown } from './components/LanguageDropdown';
import { BrandKitCard } from './components/BrandKitCard';

type ActiveTab = 'create' | 'ideas' | 'saved';

const SAMPLE_PERFUME_URL = '/src/assets/images/sample_perfume_product_1798634426635.jpg';
const SAMPLE_CAFE_URL = '/src/assets/images/sample_coffee_cup_1798634426240.jpg';

export default function App() {
  const [language, setLanguage] = useState<Language>(() => loadLanguage());
  const [activeTab, setActiveTab] = useState<ActiveTab>('create');

  const initialProfile = loadShopProfile();
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [offerText, setOfferText] = useState('');
  const [shopName, setShopName] = useState(initialProfile.shopName);
  const [phone, setPhone] = useState(initialProfile.phone);
  const [location, setLocation] = useState(initialProfile.location);
  const [brandColor, setBrandColor] = useState(initialProfile.brandColor);
  const [useBrandColor, setUseBrandColor] = useState(initialProfile.useBrandColor);
  const [logoUrl, setLogoUrl] = useState<string | null>(initialProfile.logoDataUrl);

  const [quota, setQuota] = useState<QuotaState>(() => loadQuota());
  const [license, setLicense] = useState<LicenseInfo | null>(() => loadStoredLicense());
  const [savedPosters, setSavedPosters] = useState<SavedPosterEntry[]>(() => loadSavedPosters());
  const [currentPoster, setCurrentPoster] = useState<GeneratedPoster | null>(null);
  const [format, setFormat] = useState<PosterFormat>('post');

  const [ideas, setIdeas] = useState<DailyIdea[]>([]);
  const [ideasLoading, setIdeasLoading] = useState(false);
  const [ideasError, setIdeasError] = useState<string | null>(null);

  const [ytTrends, setYtTrends] = useState<YouTubeTrendIdea[]>([]);
  const [ytTrendsLoading, setYtTrendsLoading] = useState(false);
  const [ytTrendsError, setYtTrendsError] = useState<string | null>(null);
  const [selectedYtTrend, setSelectedYtTrend] = useState<YouTubeTrendIdea | null>(null);

  const [isPolishing, setIsPolishing] = useState(false);
  const [polishError, setPolishError] = useState<string | null>(null);
  const [polishAlternatives, setPolishAlternatives] = useState<string[]>([]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isRedesigning, setIsRedesigning] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [showProModal, setShowProModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const previewAnchorRef = useRef<HTMLDivElement | null>(null);

  const t = STRINGS[language];
  const isPro = Boolean(license?.valid);
  const remainingFree = getRemainingFree(quota);

  // Sync HTML lang + dir for RTL languages (Arabic, Urdu)
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = t.dir;
    saveLanguage(language);
  }, [language, t.dir]);

  // Persist Brand Kit convenience fields locally
  useEffect(() => {
    saveShopProfile({
      shopName,
      phone,
      location,
      brandColor,
      useBrandColor,
      logoDataUrl: logoUrl,
    });
  }, [shopName, phone, location, brandColor, useBrandColor, logoUrl]);

  // Re-verify stored license key on boot against server
  useEffect(() => {
    const stored = loadStoredLicense();
    if (!stored?.key) return;
    fetch('/api/licenses/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: stored.key }),
    })
      .then((res) => res.json())
      .then((data: LicenseInfo) => {
        if (data.valid) {
          setLicense(data);
          saveStoredLicense(data);
        } else {
          setLicense(null);
          saveStoredLicense(null);
        }
      })
      .catch(() => {
        // Keep cached valid status while offline
      });
  }, []);

  const fetchDailyIdeas = useCallback(
    async (lang: Language, forceRefresh = false) => {
      setIdeasLoading(true);
      setIdeasError(null);
      try {
        const params = new URLSearchParams({
          date: getTodayKey(),
          lang,
          ...(forceRefresh ? { refresh: 'true' } : {}),
        });
        const res = await fetch(`/api/daily-ideas?${params.toString()}`);
        const data = (await res.json()) as { ideas?: DailyIdea[]; error?: string };
        if (!res.ok) {
          setIdeasError(data.error || 'Could not load daily ideas.');
        } else {
          setIdeas(data.ideas || []);
        }
      } catch {
        setIdeasError('Could not load daily ideas. Check your connection.');
      } finally {
        setIdeasLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchDailyIdeas(language, false);
  }, [language, fetchDailyIdeas]);

  const fetchYouTubeTrends = useCallback(
    async (lang: Language, forceRefresh = false) => {
      setYtTrendsLoading(true);
      setYtTrendsError(null);
      try {
        const params = new URLSearchParams({
          date: getTodayKey(),
          lang,
          ...(forceRefresh ? { refresh: 'true' } : {}),
        });
        const res = await fetch(`/api/youtube-trends?${params.toString()}`);
        const data = (await res.json()) as { trends?: YouTubeTrendIdea[]; error?: string };
        if (!res.ok) {
          setYtTrendsError(data.error || 'Could not load trending YouTube styles.');
        } else {
          setYtTrends(data.trends || []);
        }
      } catch {
        setYtTrendsError('Could not load trending YouTube styles. Check your connection.');
      } finally {
        setYtTrendsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (format === 'youtube') {
      fetchYouTubeTrends(language, false);
    }
  }, [format, language, fetchYouTubeTrends]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePolishOffer = async () => {
    if (offerText.trim().length < 2) {
      setPolishError(t.offerPlaceholder);
      return;
    }
    setIsPolishing(true);
    setPolishError(null);
    try {
      const res = await fetch('/api/polish-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerText: offerText.trim(),
          shopName: shopName.trim(),
          location: location.trim(),
          language,
        }),
      });
      const data = (await res.json()) as {
        polished?: string;
        alternatives?: string[];
        error?: string;
      };
      if (!res.ok || !data.polished) {
        setPolishError(`${t.errorPrefix} ${data.error || 'Could not polish offer text.'}`);
        return;
      }
      setOfferText(data.polished);
      setPolishAlternatives(Array.isArray(data.alternatives) ? data.alternatives : []);
      if (genError) setGenError(null);
    } catch {
      setPolishError(`${t.errorPrefix} Network error. Please check your connection.`);
    } finally {
      setIsPolishing(false);
    }
  };

  const runGeneration = async (mode: 'create' | 'redesign' | 'surprise') => {
    if (!isPro && remainingFree <= 0 && mode !== 'redesign') {
      setShowProModal(true);
      setGenError(t.quotaExhausted);
      return;
    }

    if (mode !== 'surprise' && offerText.trim().length < 2) {
      setGenError(t.offerPlaceholder);
      return;
    }

    setGenError(null);
    if (mode === 'redesign') {
      setIsRedesigning(true);
    } else {
      setIsGenerating(true);
    }

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerText: offerText.trim(),
          shopName: shopName.trim(),
          phone: phone.trim(),
          location: location.trim(),
          brandColor: useBrandColor ? brandColor : '',
          language,
          format,
          styleHint:
            format === 'youtube' && selectedYtTrend
              ? `${selectedYtTrend.styleTag} — ${selectedYtTrend.recommendedFormatHint}`
              : '',
          mode,
          hasPhoto: Boolean(photoUrl),
          previousThemeName: currentPoster?.design.themeName || '',
          seed: Math.floor(Math.random() * 100000),
        }),
      });
      const data = (await res.json()) as GeneratedPoster & { error?: string };
      if (!res.ok) {
        setGenError(`${t.errorPrefix} ${data.error || 'Please try again.'}`);
        return;
      }

      setCurrentPoster(data);
      if (mode === 'surprise' && !offerText.trim()) {
        setOfferText(data.poster.headline);
      }

      // Deduct quota for new creations (free tier)
      if (!isPro && mode !== 'redesign') {
        const updatedQuota = consumeOneQuota(quota);
        setQuota(updatedQuota);
      }

      // Save to history
      const entry: SavedPosterEntry = {
        ...data,
        photoDataUrl: photoUrl && photoUrl.length < 350000 ? photoUrl : undefined,
      };
      setSavedPosters(savePosterEntry(entry));
      setActiveTab('create');

      // On mobile, scroll gently to the freshly generated poster preview
      if (window.innerWidth < 1024 && previewAnchorRef.current) {
        setTimeout(() => {
          previewAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      }
    } catch {
      setGenError(`${t.errorPrefix} Network error. Please check your connection.`);
    } finally {
      setIsGenerating(false);
      setIsRedesigning(false);
    }
  };

  const handleSelectIdea = (idea: DailyIdea) => {
    setOfferText(idea.offerPrompt);
    setPolishAlternatives([]);
    setPolishError(null);
    setGenError(null);
    setActiveTab('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectYtTrend = (trend: YouTubeTrendIdea) => {
    setSelectedYtTrend(trend);
    setOfferText(trend.topicPrompt);
    setPolishAlternatives([]);
    setPolishError(null);
    setGenError(null);
    setActiveTab('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSaved = (entry: SavedPosterEntry) => {
    setCurrentPoster(entry);
    setOfferText(entry.offerInput);
    setPolishAlternatives([]);
    setPolishError(null);
    if (entry.photoDataUrl) {
      setPhotoUrl(entry.photoDataUrl);
    }
    setActiveTab('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSaved = (id: string) => {
    setSavedPosters(deleteSavedPoster(id));
  };

  const handleYoutubeSeoUpdated = (meta: YouTubeMeta) => {
    if (!currentPoster) return;
    const updated: GeneratedPoster = { ...currentPoster, youtube: meta };
    setCurrentPoster(updated);
    const entry: SavedPosterEntry = {
      ...updated,
      photoDataUrl: photoUrl && photoUrl.length < 350000 ? photoUrl : undefined,
    };
    setSavedPosters(savePosterEntry(entry));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 lg:pb-12">
      {/* Top Bar — clean single-row 3-zone header */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className="font-display flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <img
              src="/icon.svg"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 rounded-lg shrink-0"
            />
            <span>AI Poster Studio</span>
          </button>

          {/* Zone 2: Clean desktop text navigation links */}
          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                activeTab === 'create' ? 'text-rose-600' : ''
              }`}
            >
              {t.navCreate}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ideas')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                activeTab === 'ideas' ? 'text-rose-600' : ''
              }`}
            >
              {t.navIdeas}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                activeTab === 'saved' ? 'text-rose-600' : ''
              }`}
            >
              {t.navSaved}
            </button>
          </nav>

          {/* Zone 3: Language dropdown + subtle Admin lock + PWA Install */}
          <div className="flex items-center gap-2 shrink-0">
            <LanguageDropdown value={language} onChange={setLanguage} />

            <div className="hidden sm:block">
              <PWAInstallButton t={t} />
            </div>

            <button
              type="button"
              onClick={() => setShowAdminModal(true)}
              title={t.adminTooltip}
              aria-label={t.adminTooltip}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-800 shrink-0"
            >
              <Lock className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:pt-8">
        {activeTab === 'create' && (
          <div className="space-y-10">
            {/* Compact Hero Intro + Freemium Banner */}
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-xl">
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
                  {t.heroTitle}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {t.heroSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-medium text-slate-600 tabular-nums">
                  {isPro ? t.quotaProLabel : `${t.quotaFreeLabel(remainingFree)} · ${t.quotaDailyBonus}`}
                </span>
                <button
                  type="button"
                  onClick={() => setShowProModal(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800"
                >
                  <Crown className="h-3.5 w-3.5 text-amber-400" />
                  <span>{isPro ? t.proActiveTitle : t.unlockProCta}</span>
                </button>
              </div>
            </div>

            {/* 2-Column Desktop Studio / Single-Column Mobile */}
            <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Left: Saved Brand Kit + Ultra-Simple 3-Step Form */}
              <div className="space-y-4 lg:col-span-5">
                <BrandKitCard
                  shopName={shopName}
                  phone={phone}
                  location={location}
                  brandColor={brandColor}
                  useBrandColor={useBrandColor}
                  onChangeShopName={setShopName}
                  onChangePhone={setPhone}
                  onChangeLocation={setLocation}
                  onChangeBrandColor={setBrandColor}
                  onToggleUseBrandColor={setUseBrandColor}
                  t={t}
                />

                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  {/* Step 1: Upload Product Photo */}
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="text-sm font-bold text-slate-900">{t.step1Label}</h2>
                      <span className="text-xs text-slate-400">{t.step1Hint}</span>
                    </div>

                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />

                    {photoUrl ? (
                      <div className="mt-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-200">
                          <img
                            src={photoUrl}
                            alt="Product"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => photoInputRef.current?.click()}
                            className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                          >
                            {t.changePhoto}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPhotoUrl(null)}
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>{t.removePhoto}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="mt-3 flex min-h-[96px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-sm font-semibold text-slate-700 transition-colors hover:border-rose-400 hover:bg-rose-50/40"
                      >
                        <ImagePlus className="h-6 w-6 text-rose-500" />
                        <span>{t.uploadPhoto}</span>
                      </button>
                    )}

                    {/* Quick 1-tap sample photos */}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-500">{t.orTrySample}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoUrl(SAMPLE_PERFUME_URL);
                          if (!offerText) setOfferText('Weekend 20% Off on Arabic Perfume');
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-300"
                      >
                        <img
                          src={SAMPLE_PERFUME_URL}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-5 w-5 rounded object-cover"
                        />
                        <span>{t.samplePerfume}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoUrl(SAMPLE_CAFE_URL);
                          if (!offerText) setOfferText('Fresh Iced Latte & Croissant Combo');
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-300"
                      >
                        <img
                          src={SAMPLE_CAFE_URL}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-5 w-5 rounded object-cover"
                        />
                        <span>{t.sampleCafe}</span>
                      </button>
                    </div>
                  </div>

                  <hr className="my-5 border-slate-100" />

                  {/* Step 2: Offer + AI Copy Enhancer + Custom Shop Logo */}
                  <div className="space-y-4">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="offer-input" className="block text-sm font-bold text-slate-900">
                          {t.step2Label}
                        </label>
                        <button
                          type="button"
                          onClick={handlePolishOffer}
                          disabled={isPolishing}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200/80 whitespace-nowrap transition-colors hover:bg-amber-100 disabled:opacity-60"
                        >
                          <Sparkles className={`h-3.5 w-3.5 shrink-0 ${isPolishing ? 'animate-pulse' : ''}`} />
                          <span>{isPolishing ? t.polishingOffer : t.polishOffer}</span>
                        </button>
                      </div>
                      <textarea
                        id="offer-input"
                        rows={3}
                        value={offerText}
                        onChange={(e) => {
                          setOfferText(e.target.value);
                          if (genError) setGenError(null);
                          if (polishError) setPolishError(null);
                        }}
                        placeholder={t.offerPlaceholder}
                        className="mt-2 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:bg-white focus:outline-none"
                      />

                      {polishError && (
                        <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                          {polishError}
                        </p>
                      )}

                      {polishAlternatives.length > 0 && (
                        <div className="mt-2.5 space-y-1.5">
                          <p className="text-[11px] font-semibold text-slate-500">
                            {t.polishAlternatives}
                          </p>
                          <div className="flex flex-col gap-1.5">
                            {polishAlternatives.map((alt, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setOfferText(alt);
                                  if (genError) setGenError(null);
                                }}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-start text-xs font-medium text-slate-700 transition-colors hover:border-amber-300 hover:bg-amber-50/60 hover:text-slate-900"
                              >
                                {alt}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {format === 'youtube' && selectedYtTrend && (
                        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-600">
                          <span className="truncate">
                            {t.activeStyleHint}:{' '}
                            <span
                              className="font-semibold"
                              style={{ color: selectedYtTrend.accentColor }}
                            >
                              {selectedYtTrend.styleTag}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedYtTrend(null)}
                            className="font-semibold text-slate-500 hover:text-slate-900 shrink-0"
                          >
                            {t.clearStyleHint}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Custom Shop Logo (Pro Feature) */}
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                      <div className="flex min-w-0 items-center gap-2.5">
                        {isPro && logoUrl ? (
                          <img
                            src={logoUrl}
                            alt="Shop logo"
                            referrerPolicy="no-referrer"
                            className="h-8 w-8 rounded-lg border border-slate-200 bg-white object-contain"
                          />
                        ) : (
                          <Crown className={`h-4 w-4 shrink-0 ${isPro ? 'text-emerald-600' : 'text-amber-500'}`} />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-800">{t.customLogoLabel}</p>
                          {!isPro && (
                            <p className="truncate text-[11px] text-slate-500">{t.customLogoLocked}</p>
                          )}
                        </div>
                      </div>

                      {isPro ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => logoInputRef.current?.click()}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>{t.uploadLogo}</span>
                          </button>
                          {logoUrl && (
                            <button
                              type="button"
                              onClick={() => setLogoUrl(null)}
                              aria-label={t.removeLogo}
                              className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowProModal(true)}
                          className="min-h-[36px] rounded-lg bg-white px-3 text-xs font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-100 shrink-0"
                        >
                          {t.navPro}
                        </button>
                      )}
                    </div>
                  </div>

                  {genError && (
                    <div className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                      {genError}
                    </div>
                  )}

                  {/* Step 3: Primary Create + Surprise Me */}
                  <div className="mt-5 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => runGeneration('create')}
                      disabled={isGenerating || isRedesigning}
                      className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 px-5 py-3.5 text-base font-bold text-white shadow-sm shadow-rose-600/20 transition-all duration-150 hover:bg-rose-700 active:scale-[0.99] disabled:opacity-60"
                    >
                      <Wand2 className={`h-5 w-5 shrink-0 ${isGenerating ? 'animate-pulse' : ''}`} />
                      <span>{isGenerating ? t.creating : t.step3Cta}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => runGeneration('surprise')}
                      disabled={isGenerating || isRedesigning}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60"
                    >
                      <Shuffle className="h-4 w-4 shrink-0 text-rose-500" />
                      <span>{t.surpriseMe}</span>
                    </button>
                  </div>
                </div>

                {/* Clean Freemium Upgrade Strip */}
                {!isPro && (
                  <button
                    type="button"
                    onClick={() => setShowProModal(true)}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-start transition-colors hover:border-rose-300"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                        <KeyRound className="h-4 w-4" />
                      </div>
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {t.unlockProBanner}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-rose-600 whitespace-nowrap shrink-0">
                      {t.unlockProCta}
                    </span>
                  </button>
                )}
              </div>

              {/* Right: Live HD Preview & Export Panel */}
              <div ref={previewAnchorRef} className="scroll-mt-20 lg:sticky lg:top-20 lg:col-span-7">
                <PosterPreviewPanel
                  poster={currentPoster}
                  format={format}
                  onFormatChange={setFormat}
                  photoUrl={photoUrl}
                  logoUrl={logoUrl}
                  isPro={isPro}
                  isRedesigning={isRedesigning}
                  onNewDesign={() => runGeneration('redesign')}
                  onYoutubeSeoUpdated={handleYoutubeSeoUpdated}
                  t={t}
                />
              </div>
            </div>

            {/* Automatic Daily Trending YouTube Styles when YouTube Thumbnail mode is active */}
            {format === 'youtube' && (
              <YouTubeTrendsStrip
                trends={ytTrends}
                loading={ytTrendsLoading}
                error={ytTrendsError}
                activeTrendId={selectedYtTrend?.id ?? null}
                t={t}
                onSelectTrend={handleSelectYtTrend}
                onRefresh={() => fetchYouTubeTrends(language, true)}
              />
            )}

            {/* Today's Fresh Post Ideas Auto-Feed on Home */}
            <div className="border-t border-slate-200/80 pt-8">
              <DailyIdeasStrip
                ideas={ideas}
                loading={ideasLoading}
                error={ideasError}
                t={t}
                onSelectIdea={handleSelectIdea}
                onRefresh={() => fetchDailyIdeas(language, true)}
              />
            </div>

            {/* Mobile PWA install nudge when applicable */}
            <div className="flex justify-center sm:hidden">
              <PWAInstallButton t={t} />
            </div>
          </div>
        )}

        {activeTab === 'ideas' && (
          <div className="space-y-6">
            <DailyIdeasStrip
              ideas={ideas}
              loading={ideasLoading}
              error={ideasError}
              t={t}
              onSelectIdea={handleSelectIdea}
              onRefresh={() => fetchDailyIdeas(language, true)}
            />
          </div>
        )}

        {activeTab === 'saved' && (
          <section className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
                {t.savedTitle}
              </h1>
              <button
                type="button"
                onClick={() => setActiveTab('create')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                <Plus className="h-4 w-4" />
                <span>{t.navCreate}</span>
              </button>
            </div>

            {savedPosters.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-slate-500">
                {t.savedEmpty}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {savedPosters.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    <div
                      className="flex h-36 flex-col justify-end p-4"
                      style={{
                        background: `linear-gradient(135deg, ${entry.design.palette.bgStart}, ${entry.design.palette.bgEnd})`,
                        color: entry.design.palette.primaryText,
                      }}
                    >
                      <span
                        className="text-[11px] font-bold uppercase tracking-wide"
                        style={{ color: entry.design.palette.accent }}
                      >
                        {entry.poster.badgeText}
                      </span>
                      <p className="mt-1 line-clamp-2 font-display text-lg font-extrabold leading-tight">
                        {entry.poster.headline}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 p-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {entry.design.themeName}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {new Date(entry.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenSaved(entry)}
                          className="min-h-[36px] rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          {t.openPoster}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSaved(entry.id)}
                          aria-label={t.deleteSaved}
                          className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (Compact 64px) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden">
        <div className="grid h-full grid-cols-4 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'create' ? 'text-rose-600' : 'text-slate-500'
            }`}
          >
            <Wand2 className="h-5 w-5" />
            <span>{t.navCreate}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ideas')}
            className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'ideas' ? 'text-rose-600' : 'text-slate-500'
            }`}
          >
            <Lightbulb className="h-5 w-5" />
            <span>{t.navIdeas}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'saved' ? 'text-rose-600' : 'text-slate-500'
            }`}
          >
            <Bookmark className="h-5 w-5" />
            <span>{t.navSaved}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowProModal(true)}
            className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              isPro ? 'text-emerald-600' : 'text-slate-500'
            }`}
          >
            <Crown className="h-5 w-5" />
            <span>{t.navPro}</span>
          </button>
        </div>
      </nav>

      {/* Modals & Offline Banner */}
      <ProLicenseModal
        open={showProModal}
        onClose={() => setShowProModal(false)}
        license={license}
        onActivated={(info) => {
          setLicense(info);
          saveStoredLicense(info);
          setGenError(null);
        }}
        onDeactivate={() => {
          setLicense(null);
          saveStoredLicense(null);
        }}
        t={t}
      />

      <AdminPanelModal open={showAdminModal} onClose={() => setShowAdminModal(false)} />

      <OfflineBanner t={t} />
    </div>
  );
}
