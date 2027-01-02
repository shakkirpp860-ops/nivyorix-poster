import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  Crown,
  HelpCircle,
  Image as ImageIcon,
  KeyRound,
  Lightbulb,
  Lock,
  Plus,
  Shuffle,
  Sparkles,
  Tag,
  Trash2,
  Type,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { CURRENCIES } from './types';
import type {
  BusinessIdea,
  CurrencyCode,
  DailyIdea,
  DynamicVisualSpec,
  GeneratedPoster,
  Language,
  LicenseInfo,
  MockupId,
  PosterFormat,
  PriceTagInfo,
  QuotaState,
  SavedPosterEntry,
  TemplateId,
  YouTubeMeta,
  YouTubeTrendIdea,
} from './types';
import { getUIStrings } from './lib/i18n';
import { findBusinessCategory } from './lib/businessCategories';
import { findMockup } from './lib/mockups';
import { findTemplate } from './lib/templates';
import {
  buildPollinationsPhotoUrl,
  buildProductSearchPhotoUrls,
  getCategoryFallbackImage,
  preloadSearchPhotosWithFallback,
  probeCorsImage,
  STUDIO_FALLBACK_POOL,
} from './lib/hdPhotoEngine';
import { compressImageFile, preloadImagesInParallel } from './lib/imagePerformance';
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
import { BusinessTypeSelector } from './components/BusinessTypeSelector';
import { BusinessIdeasPanel } from './components/BusinessIdeasPanel';
import {
  ProductVisualPicker,
  type VisualSourceMode,
} from './components/ProductVisualPicker';
import { QuickGuideModal } from './components/QuickGuideModal';

type ActiveTab = 'create' | 'ideas' | 'saved';

export default function App() {
  const [language, setLanguage] = useState<Language>(() => loadLanguage());
  const [activeTab, setActiveTab] = useState<ActiveTab>('create');

  const initialProfile = loadShopProfile();
  const initialCategory = findBusinessCategory(initialProfile.businessType);
  const [businessType, setBusinessType] = useState(initialProfile.businessType);
  const [customBusinessName, setCustomBusinessName] = useState(initialProfile.customBusinessName);
  const [productName, setProductName] = useState(initialProfile.productName);

  const [visualMode, setVisualMode] = useState<VisualSourceMode>('hd-photo');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [hdPhotoUrl, setHdPhotoUrl] = useState<string | null>(() =>
    getCategoryFallbackImage(initialProfile.businessType)
  );
  const [hdPhotoLoading, setHdPhotoLoading] = useState(false);
  const [hdPhotoError, setHdPhotoError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<string[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [photoLabels, setPhotoLabels] = useState<Record<string, string>>({});
  const [mockupId, setMockupId] = useState<MockupId | null>(initialCategory.defaultMockup);
  const [dynamicVisual, setDynamicVisual] = useState<DynamicVisualSpec | null>(null);
  const [dynamicVisualLoading, setDynamicVisualLoading] = useState(false);
  const [dynamicVisualError, setDynamicVisualError] = useState<string | null>(null);

  const [priceTagOpen, setPriceTagOpen] = useState(false);
  const [priceTag, setPriceTag] = useState<PriceTagInfo>({
    enabled: false,
    currency: initialProfile.currency,
    oldPrice: '',
    offerPrice: '',
  });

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

  const [bizIdeas, setBizIdeas] = useState<BusinessIdea[]>([]);
  const [bizIdeasLoading, setBizIdeasLoading] = useState(false);
  const [bizIdeasError, setBizIdeasError] = useState<string | null>(null);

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
  const [showGuideModal, setShowGuideModal] = useState(false);

  const hdFetchTokenRef = useRef(0);
  const searchTokenRef = useRef(0);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const previewAnchorRef = useRef<HTMLDivElement | null>(null);

  const t = getUIStrings(language);
  const isPro = Boolean(license?.valid);
  const remainingFree = getRemainingFree(quota);
  const selectedCategory = findBusinessCategory(businessType);
  const categoryLabel =
    businessType === 'other-custom' && customBusinessName.trim()
      ? customBusinessName.trim()
      : selectedCategory.label;

  // Sync HTML lang + dir for RTL languages (Arabic, Urdu)
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = t.dir;
    saveLanguage(language);
  }, [language, t.dir]);

  // Persist Brand Kit + Business & Product convenience fields locally
  useEffect(() => {
    saveShopProfile({
      shopName,
      phone,
      location,
      brandColor,
      useBrandColor,
      logoDataUrl: logoUrl,
      businessType,
      customBusinessName,
      productName,
      currency: priceTag.currency,
    });
  }, [
    shopName,
    phone,
    location,
    brandColor,
    useBrandColor,
    logoUrl,
    businessType,
    customBusinessName,
    productName,
    priceTag.currency,
  ]);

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

  const fetchBusinessIdeas = useCallback(
    async (
      catId: string,
      catLabel: string,
      prodName: string,
      lang: Language,
      forceRefresh = false
    ) => {
      setBizIdeasLoading(true);
      setBizIdeasError(null);
      try {
        const params = new URLSearchParams({
          categoryId: catId,
          categoryLabel: catLabel,
          productName: prodName.trim(),
          lang,
          date: getTodayKey(),
          ...(forceRefresh ? { refresh: 'true' } : {}),
        });
        const res = await fetch(`/api/business-ideas?${params.toString()}`);
        const data = (await res.json()) as { ideas?: BusinessIdea[]; error?: string };
        if (!res.ok) {
          setBizIdeasError(data.error || 'Could not load ad ideas.');
        } else {
          setBizIdeas(data.ideas || []);
        }
      } catch {
        setBizIdeasError('Could not load ad ideas. Check your connection.');
      } finally {
        setBizIdeasLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchBusinessIdeas(businessType, categoryLabel, productName, language, false);
    // Refresh category-specific ad dialogues whenever business type or language changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessType, language, fetchBusinessIdeas]);

  const fetchDynamicVisual = useCallback(
    async (overrideCategoryLabel?: string, overrideMotif?: string) => {
      setDynamicVisualLoading(true);
      setDynamicVisualError(null);
      try {
        const res = await fetch('/api/product-visual', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            categoryLabel: overrideCategoryLabel || categoryLabel,
            productName: productName.trim(),
            shopName: shopName.trim(),
            brandColor: useBrandColor ? brandColor : '',
            defaultMotif: overrideMotif || selectedCategory.defaultMotif,
            previousStyle: dynamicVisual?.styleName || '',
            seed: Math.floor(Math.random() * 100000),
          }),
        });
        const data = (await res.json()) as { visual?: DynamicVisualSpec; error?: string };
        if (!res.ok || !data.visual) {
          setDynamicVisualError(data.error || 'Could not refresh product visual.');
          return;
        }
        setDynamicVisual(data.visual);
      } catch {
        setDynamicVisualError('Network error while generating visual.');
      } finally {
        setDynamicVisualLoading(false);
      }
    },
    [
      categoryLabel,
      productName,
      shopName,
      useBrandColor,
      brandColor,
      selectedCategory.defaultMotif,
      dynamicVisual?.styleName,
    ]
  );

  // Warm local studio fallback images once on boot for instant 0ms fallback & canvas rendering
  useEffect(() => {
    void preloadImagesInParallel([...STUDIO_FALLBACK_POOL], 3000);
  }, []);

  const fetchHdCategoryPhoto = useCallback(
    async (catId: string, catLabel: string, prodName: string) => {
      const token = ++hdFetchTokenRef.current;
      const fallback = getCategoryFallbackImage(catId);
      // Show crisp local fallback immediately so mobile users never stare at a spinner
      setHdPhotoUrl((prev) => prev || fallback);
      setHdPhotoLoading(true);
      setHdPhotoError(null);
      const seed = Math.floor(Math.random() * 999999);
      const url = buildPollinationsPhotoUrl(catId, catLabel, prodName, seed);

      // Fast 3-second timeout — swaps smoothly if live HD photo loads quickly, else keeps instant studio fallback
      const ok = await probeCorsImage(url, 3000);
      if (token !== hdFetchTokenRef.current) return;

      if (ok) {
        setHdPhotoUrl(url);
      } else {
        setHdPhotoUrl(fallback);
      }
      setHdPhotoLoading(false);
    },
    []
  );

  // Auto-fetch a real vibrant HD photo for the active business category on first load
  useEffect(() => {
    void fetchHdCategoryPhoto(businessType, categoryLabel, productName);
    // Only auto-trigger when category changes; manual edits use "New Photo" button
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessType, fetchHdCategoryPhoto]);

  const handleRunPhotoSearch = useCallback(() => {
    const q = searchQuery.trim() || productName.trim();
    if (q.length < 2) return;
    const token = ++searchTokenRef.current;
    setSearchLoading(true);
    const seed = Math.floor(Math.random() * 900000) + 1000;
    const urls = buildProductSearchPhotoUrls(q, categoryLabel, seed);
    setSearchResults(urls);
    setVisualMode('search');

    // Parallel preload with fast 3-second timeout fallback to instant studio visuals
    void preloadSearchPhotosWithFallback(urls, 3000, seed).then((resolved) => {
      if (token !== searchTokenRef.current) return;
      setSearchResults(resolved);
      const swapMap = new Map<string, string>();
      urls.forEach((orig, idx) => {
        if (resolved[idx] && resolved[idx] !== orig) {
          swapMap.set(orig, resolved[idx]);
        }
      });
      if (swapMap.size > 0) {
        setSelectedPhotos((prev) =>
          prev.some((u) => swapMap.has(u))
            ? Array.from(new Set(prev.map((u) => swapMap.get(u) ?? u)))
            : prev
        );
        setPhotoLabels((prev) => {
          let changed = false;
          const next = { ...prev };
          swapMap.forEach((fallbackUrl, origUrl) => {
            if (origUrl in next) {
              if (!next[fallbackUrl]) next[fallbackUrl] = next[origUrl];
              delete next[origUrl];
              changed = true;
            }
          });
          return changed ? next : prev;
        });
      }
      setSearchLoading(false);
    });
  }, [searchQuery, productName, categoryLabel]);

  const handleToggleSelectedPhoto = useCallback((url: string) => {
    setSelectedPhotos((prev) => {
      if (prev.includes(url)) {
        const next = prev.filter((item) => item !== url);
        if (next.length === 0) {
          setVisualMode('hd-photo');
        }
        setPhotoLabels((labels) => {
          if (!(url in labels)) return labels;
          const copy = { ...labels };
          delete copy[url];
          return copy;
        });
        return next;
      }
      setVisualMode('search');
      return [...prev, url];
    });
  }, []);

  const handleChangePhotoLabel = useCallback((url: string, label: string) => {
    setPhotoLabels((prev) => ({ ...prev, [url]: label }));
  }, []);

  const handleAddUploadedPhotos = useCallback((dataUrls: string[]) => {
    if (dataUrls.length === 0) return;
    setPhotoUrl(dataUrls[0]);
    setSelectedPhotos((prev) => {
      const additions = dataUrls.filter((u) => !prev.includes(u));
      if (additions.length === 0) return prev;
      return [...prev, ...additions];
    });
    setVisualMode('upload');
  }, []);

  const handleChangeBusinessType = (nextId: string) => {
    const nextCat = findBusinessCategory(nextId);
    setBusinessType(nextId);
    const nextLabel = nextId === 'other-custom' && customBusinessName.trim()
      ? customBusinessName.trim()
      : nextCat.label;
    if (visualMode !== 'upload' && visualMode !== 'text-only' && selectedPhotos.length === 0) {
      setVisualMode('hd-photo');
      setHdPhotoUrl(getCategoryFallbackImage(nextId));
      void fetchHdCategoryPhoto(nextId, nextLabel, productName);
    }
    if (nextCat.defaultMockup) {
      setMockupId(nextCat.defaultMockup);
    }
  };

  useEffect(() => {
    if (format === 'youtube') {
      fetchYouTubeTrends(language, false);
    }
  }, [format, language, fetchYouTubeTrends]);

  const isTextOnlyMode = visualMode === 'text-only';
  const effectiveMockupId: MockupId | null =
    !isTextOnlyMode && visualMode === 'mockup' && selectedPhotos.length === 0 ? mockupId : null;
  const effectivePhotoUrls: string[] = isTextOnlyMode
    ? []
    : selectedPhotos.length > 0
    ? selectedPhotos
    : visualMode === 'upload' && photoUrl
    ? [photoUrl]
    : visualMode === 'mockup'
    ? (() => {
        const mUrl = findMockup(mockupId)?.imageUrl;
        return mUrl ? [mUrl] : [];
      })()
    : visualMode === 'hd-photo' && hdPhotoUrl
    ? [hdPhotoUrl]
    : [];
  const effectivePhotoUrl: string | null = effectivePhotoUrls[0] ?? null;

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const compressed = await compressImageFile(file, 512, 0.9, true);
    if (compressed) {
      setLogoUrl(compressed);
    }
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

  const runGeneration = async (
    mode: 'create' | 'redesign' | 'surprise',
    overrideOfferText?: string,
    overrideMockupId?: MockupId | null
  ) => {
    if (!isPro && remainingFree <= 0 && mode !== 'redesign') {
      setShowProModal(true);
      setGenError(t.quotaExhausted);
      return;
    }

    const activeOffer = (overrideOfferText ?? offerText).trim();
    if (mode !== 'surprise' && activeOffer.length < 2) {
      setGenError(t.offerPlaceholder);
      return;
    }

    const resolvedMockup =
      overrideMockupId !== undefined ? overrideMockupId : effectiveMockupId;
    const resolvedHasPhoto =
      overrideMockupId !== undefined ? Boolean(overrideMockupId) : Boolean(effectivePhotoUrl);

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
          offerText: activeOffer,
          businessType: categoryLabel,
          productName: productName.trim(),
          shopName: shopName.trim(),
          phone: phone.trim(),
          location: location.trim(),
          brandColor: useBrandColor ? brandColor : '',
          mockupId: resolvedMockup,
          priceTag: priceTag.enabled ? priceTag : undefined,
          language,
          format,
          styleHint:
            format === 'youtube' && selectedYtTrend
              ? `${selectedYtTrend.styleTag} — ${selectedYtTrend.recommendedFormatHint}`
              : '',
          mode,
          hasPhoto: resolvedHasPhoto,
          previousThemeName: currentPoster?.design.themeName || '',
          seed: Math.floor(Math.random() * 100000),
        }),
      });
      const data = (await res.json()) as GeneratedPoster & { error?: string };
      if (!res.ok) {
        setGenError(`${t.errorPrefix} ${data.error || 'Please try again.'}`);
        return;
      }

      const enriched: GeneratedPoster = {
        ...data,
        businessType: categoryLabel,
        productName: productName.trim(),
        mockupId: resolvedMockup,
        dynamicVisual: visualMode === 'auto' ? dynamicVisual : null,
        priceTag: priceTag.enabled ? { ...priceTag } : undefined,
      };

      setCurrentPoster(enriched);
      if (mode === 'surprise' && !activeOffer) {
        setOfferText(enriched.poster.headline);
      }

      // Deduct quota for new creations (free tier)
      if (!isPro && mode !== 'redesign') {
        const updatedQuota = consumeOneQuota(quota);
        setQuota(updatedQuota);
      }

      // Save to history (keep remote URLs or small data URLs inside localStorage budget)
      const safeSavedUrls = effectivePhotoUrls
        .filter((u) => !u.startsWith('data:') || u.length < 150000)
        .slice(0, 12);
      const entry: SavedPosterEntry = {
        ...enriched,
        photoDataUrl:
          visualMode === 'upload' && photoUrl && photoUrl.length < 350000
            ? photoUrl
            : undefined,
        photoUrls: safeSavedUrls.length > 0 ? safeSavedUrls : undefined,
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

  const handleSelectTemplate = (templateId: TemplateId) => {
    if (!currentPoster) return;
    const tpl = findTemplate(templateId);
    if (!tpl) return;
    const updated: GeneratedPoster = {
      ...currentPoster,
      templateId,
      design: {
        ...currentPoster.design,
        ...tpl.designOverride,
        themeName: tpl.name,
      },
    };
    setCurrentPoster(updated);
    const entry: SavedPosterEntry = {
      ...updated,
      photoDataUrl:
        visualMode === 'upload' && photoUrl && photoUrl.length < 350000
          ? photoUrl
          : undefined,
    };
    setSavedPosters(savePosterEntry(entry));
  };

  const handleFillBusinessIdea = (idea: BusinessIdea) => {
    setOfferText(idea.dialogue);
    if (idea.suggestedMockup && visualMode !== 'upload' && visualMode !== 'text-only' && selectedPhotos.length === 0) {
      setMockupId(idea.suggestedMockup);
      setVisualMode('mockup');
    }
    setPolishAlternatives([]);
    setPolishError(null);
    setGenError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOneTapCreateIdea = (idea: BusinessIdea) => {
    setOfferText(idea.dialogue);
    setPolishAlternatives([]);
    setPolishError(null);
    setGenError(null);
    let nextMockup: MockupId | null | undefined = undefined;
    if (idea.suggestedMockup && visualMode !== 'upload' && visualMode !== 'text-only' && selectedPhotos.length === 0) {
      setMockupId(idea.suggestedMockup);
      setVisualMode('mockup');
      nextMockup = idea.suggestedMockup;
    }
    void runGeneration('create', idea.dialogue, nextMockup);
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
    if (entry.productName !== undefined) setProductName(entry.productName);
    if (entry.priceTag) {
      setPriceTag(entry.priceTag);
      setPriceTagOpen(entry.priceTag.enabled);
    }
    setPolishAlternatives([]);
    setPolishError(null);
    if (entry.photoUrls && entry.photoUrls.length > 0) {
      setSelectedPhotos(entry.photoUrls);
      setVisualMode(entry.photoUrls[0].startsWith('data:') ? 'upload' : 'search');
    } else if (entry.photoDataUrl) {
      setPhotoUrl(entry.photoDataUrl);
      setSelectedPhotos([entry.photoDataUrl]);
      setVisualMode('upload');
    } else if (entry.mockupId) {
      setSelectedPhotos([]);
      setMockupId(entry.mockupId);
      setVisualMode('mockup');
    } else if (entry.dynamicVisual) {
      setSelectedPhotos([]);
      setDynamicVisual(entry.dynamicVisual);
      setVisualMode('auto');
    } else {
      setSelectedPhotos([]);
      setVisualMode('text-only');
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

          {/* Zone 3: Quick Guide + Language dropdown + subtle Admin lock + PWA Install */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              aria-label={t.guideBtn}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900"
            >
              <HelpCircle className="h-4 w-4 text-rose-500 shrink-0" />
              <span className="hidden sm:inline">{t.guideBtn}</span>
            </button>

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
                  {/* Step 1: Select Business Type + Simple 2-Mode Poster Switch */}
                  <div>
                    <h2 className="mb-2.5 text-sm font-bold text-slate-900">
                      1. Select Your Business Type
                    </h2>
                    <BusinessTypeSelector
                      value={businessType}
                      customValue={customBusinessName}
                      onChange={handleChangeBusinessType}
                      onCustomChange={setCustomBusinessName}
                    />

                    {/* Simple 2-Mode Poster Switch */}
                    <div
                      role="group"
                      aria-label="Poster mode"
                      className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (visualMode === 'text-only') {
                            setVisualMode(selectedPhotos.length > 0 ? 'search' : 'hd-photo');
                            if (selectedPhotos.length === 0 && !hdPhotoUrl) {
                              void fetchHdCategoryPhoto(businessType, categoryLabel, productName);
                            }
                          }
                        }}
                        className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold whitespace-nowrap transition-all ${
                          !isTextOnlyMode
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <ImageIcon className="h-4 w-4 shrink-0 text-rose-600" />
                        <span>Photo Ad Poster</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisualMode('text-only')}
                        className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold whitespace-nowrap transition-all ${
                          isTextOnlyMode
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Type className="h-4 w-4 shrink-0" />
                        <span>Text-Only Poster</span>
                      </button>
                    </div>
                  </div>

                  <hr className="my-5 border-slate-100" />

                  {/* Step 2: Brand / Shop Name & Optional Product Name (Auto-saved) */}
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="text-sm font-bold text-slate-900">
                        2. Brand / Shop Name
                      </h2>
                      <span className="text-[11px] font-medium text-emerald-700">
                        Auto-saved locally
                      </span>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        placeholder="Brand / Shop Name (bold on poster)"
                        className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-rose-500 focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        placeholder="Product / Service (optional)"
                        className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <hr className="my-5 border-slate-100" />

                  {/* Step 3: Photo Ad Controls OR Clean Text-Only Note */}
                  {isTextOnlyMode ? (
                    <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                        <Type className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">
                          Text-Only Trending Poster Active
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                          Zero photos — automatically cycles through 3D Glassmorphism, Swiss Grid, Gradient Mesh, Geometric Split &amp; Luxury Spotlight.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="mb-2.5 flex items-baseline justify-between gap-2">
                        <h2 className="text-sm font-bold text-slate-900">
                          3. Product Photos (Unlimited)
                        </h2>
                        <span className="text-xs text-slate-400">
                          Smart auto-grid collage
                        </span>
                      </div>
                      <ProductVisualPicker
                        mode={visualMode}
                        categoryLabel={categoryLabel}
                        hdPhotoUrl={hdPhotoUrl}
                        hdPhotoLoading={hdPhotoLoading}
                        hdPhotoError={hdPhotoError}
                        searchQuery={searchQuery}
                        searchResults={searchResults}
                        searchLoading={searchLoading}
                        selectedPhotos={selectedPhotos}
                        photoLabels={photoLabels}
                        mockupId={mockupId}
                        dynamicVisual={dynamicVisual}
                        dynamicVisualLoading={dynamicVisualLoading}
                        dynamicVisualError={dynamicVisualError}
                        onChangeSearchQuery={setSearchQuery}
                        onRunPhotoSearch={handleRunPhotoSearch}
                        onToggleSelectedPhoto={handleToggleSelectedPhoto}
                        onChangePhotoLabel={handleChangePhotoLabel}
                        onClearSelectedPhotos={() => {
                          setSelectedPhotos([]);
                          setPhotoLabels({});
                          setPhotoUrl(null);
                          setVisualMode('hd-photo');
                        }}
                        onAddUploadedPhotos={handleAddUploadedPhotos}
                        onSelectHdPhoto={() => {
                          setSelectedPhotos([]);
                          setVisualMode('hd-photo');
                          if (!hdPhotoUrl) {
                            void fetchHdCategoryPhoto(businessType, categoryLabel, productName);
                          }
                        }}
                        onRefreshHdPhoto={() => {
                          setSelectedPhotos([]);
                          setVisualMode('hd-photo');
                          void fetchHdCategoryPhoto(businessType, categoryLabel, productName);
                        }}
                        onSelectMockup={(id) => {
                          setSelectedPhotos([]);
                          setMockupId(id);
                          setVisualMode('mockup');
                        }}
                        onSelectAutoVisual={() => {
                          setSelectedPhotos([]);
                          setVisualMode('auto');
                          if (!dynamicVisual) {
                            void fetchDynamicVisual();
                          }
                        }}
                        onRefreshDynamicVisual={() => {
                          setSelectedPhotos([]);
                          setVisualMode('auto');
                          void fetchDynamicVisual();
                        }}
                      />
                    </div>
                  )}

                  <hr className="my-5 border-slate-100" />

                  {/* Offer Copy + AI Copy Enhancer + Collapsible Price Tag + Logo */}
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

                    {/* Collapsible Optional Price Tag (BHD, AED, SAR, QAR, OMR, KWD, INR, USD) */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70">
                      <button
                        type="button"
                        onClick={() => {
                          setPriceTagOpen((prev) => {
                            const next = !prev;
                            if (next && !priceTag.enabled) {
                              setPriceTag((p) => ({ ...p, enabled: true }));
                            }
                            return next;
                          });
                        }}
                        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-start text-xs font-bold text-slate-800 hover:text-slate-950"
                      >
                        <span className="flex items-center gap-2">
                          <Tag className="h-4 w-4 text-rose-500 shrink-0" />
                          <span>+ Add Offer Price Tag (Optional)</span>
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-slate-400 transition-transform ${
                            priceTagOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {priceTagOpen && (
                        <div className="space-y-3 border-t border-slate-200/70 px-3.5 py-3">
                          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                            <input
                              type="checkbox"
                              checked={priceTag.enabled}
                              onChange={(e) =>
                                setPriceTag((p) => ({ ...p, enabled: e.target.checked }))
                              }
                              className="h-4 w-4 rounded accent-rose-600"
                            />
                            <span>Show strikethrough price badge on poster</span>
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            <select
                              aria-label="Currency"
                              value={priceTag.currency}
                              onChange={(e) =>
                                setPriceTag((p) => ({
                                  ...p,
                                  currency: e.target.value as CurrencyCode,
                                }))
                              }
                              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-900 focus:border-rose-500 focus:outline-none"
                            >
                              {CURRENCIES.map((cur) => (
                                <option key={cur} value={cur}>
                                  {cur}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={priceTag.oldPrice}
                              onChange={(e) =>
                                setPriceTag((p) => ({
                                  ...p,
                                  oldPrice: e.target.value,
                                  enabled: true,
                                }))
                              }
                              placeholder="Old Price"
                              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none tabular-nums"
                            />
                            <input
                              type="text"
                              value={priceTag.offerPrice}
                              onChange={(e) =>
                                setPriceTag((p) => ({
                                  ...p,
                                  offerPrice: e.target.value,
                                  enabled: true,
                                }))
                              }
                              placeholder="Offer Price"
                              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-rose-700 placeholder:font-normal placeholder:text-slate-400 focus:border-rose-500 focus:outline-none tabular-nums"
                            />
                          </div>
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
                  photoUrl={effectivePhotoUrl}
                  photoUrls={effectivePhotoUrls}
                  photoLabels={photoLabels}
                  mockupId={effectiveMockupId}
                  dynamicVisual={visualMode === 'auto' ? dynamicVisual : null}
                  priceTag={priceTag}
                  logoUrl={logoUrl}
                  isPro={isPro}
                  isRedesigning={isRedesigning}
                  onNewDesign={() => runGeneration('redesign')}
                  onSelectTemplate={handleSelectTemplate}
                  onYoutubeSeoUpdated={handleYoutubeSeoUpdated}
                  t={t}
                />
              </div>
            </div>

            {/* Category-Specific Instant 1-Tap Ad Ideas */}
            <BusinessIdeasPanel
              categoryLabel={categoryLabel}
              ideas={bizIdeas}
              loading={bizIdeasLoading}
              error={bizIdeasError}
              disabled={isGenerating || isRedesigning}
              onRefresh={() =>
                fetchBusinessIdeas(businessType, categoryLabel, productName, language, true)
              }
              onFillText={handleFillBusinessIdea}
              onOneTapCreate={handleOneTapCreateIdea}
            />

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

      {/* Subtle Agency Branding Footer */}
      <footer className="mx-auto mt-10 max-w-6xl px-4 pb-4 text-center sm:px-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-4 py-1.5 text-xs font-medium text-slate-500 shadow-2xs">
          <span>Powered by</span>
          <span className="font-bold tracking-tight text-slate-800">Nivyorix AI</span>
        </div>
      </footer>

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

      <QuickGuideModal
        open={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        t={t}
      />

      <OfflineBanner t={t} />
    </div>
  );
}
