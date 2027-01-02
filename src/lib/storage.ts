import type { LicenseInfo, QuotaState, SavedPosterEntry, Language } from '../types';

const KEYS = {
  quota: 'aps_quota_v1',
  saved: 'aps_saved_posters_v1',
  license: 'aps_license_v1',
  shopProfile: 'aps_shop_profile_v1',
  language: 'aps_language_v1',
};

export interface ShopProfile {
  shopName: string;
  phone: string;
  location: string;
  brandColor: string;
  useBrandColor: boolean;
  logoDataUrl: string | null;
  businessType: string;
  customBusinessName: string;
  productName: string;
  currency: 'BHD' | 'AED' | 'SAR' | 'QAR' | 'OMR' | 'KWD' | 'INR' | 'USD';
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadQuota(): QuotaState {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(KEYS.quota);
    if (!raw) {
      const fresh: QuotaState = {
        initialGranted: 3,
        initialUsed: 0,
        lastBonusDate: today,
        bonusRemaining: 0, // First day gets the 3 immediate free posters; subsequent days grant +1 bonus
      };
      localStorage.setItem(KEYS.quota, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as QuotaState;
    if (parsed.lastBonusDate !== today) {
      const updated: QuotaState = {
        initialGranted: 3,
        initialUsed: typeof parsed.initialUsed === 'number' ? parsed.initialUsed : 0,
        lastBonusDate: today,
        bonusRemaining: 1,
      };
      localStorage.setItem(KEYS.quota, JSON.stringify(updated));
      return updated;
    }
    return {
      initialGranted: 3,
      initialUsed: typeof parsed.initialUsed === 'number' ? parsed.initialUsed : 0,
      lastBonusDate: parsed.lastBonusDate,
      bonusRemaining: typeof parsed.bonusRemaining === 'number' ? parsed.bonusRemaining : 0,
    };
  } catch {
    return {
      initialGranted: 3,
      initialUsed: 0,
      lastBonusDate: today,
      bonusRemaining: 0,
    };
  }
}

export function getRemainingFree(quota: QuotaState): number {
  const baseLeft = Math.max(0, quota.initialGranted - quota.initialUsed);
  return baseLeft + Math.max(0, quota.bonusRemaining);
}

export function consumeOneQuota(quota: QuotaState): QuotaState {
  const next: QuotaState = { ...quota };
  if (next.initialUsed < next.initialGranted) {
    next.initialUsed += 1;
  } else if (next.bonusRemaining > 0) {
    next.bonusRemaining -= 1;
  }
  try {
    localStorage.setItem(KEYS.quota, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function loadSavedPosters(): SavedPosterEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.saved);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 18) : [];
  } catch {
    return [];
  }
}

export function savePosterEntry(entry: SavedPosterEntry): SavedPosterEntry[] {
  const existing = loadSavedPosters().filter((p) => p.id !== entry.id);
  const next = [entry, ...existing].slice(0, 12);
  try {
    localStorage.setItem(KEYS.saved, JSON.stringify(next));
  } catch {
    // Retry without photo data URL if localStorage is tight
    const trimmed = next.map(({ photoDataUrl: _drop, ...rest }) => rest);
    try {
      localStorage.setItem(KEYS.saved, JSON.stringify(trimmed));
      return trimmed;
    } catch {
      return existing;
    }
  }
  return next;
}

export function deleteSavedPoster(id: string): SavedPosterEntry[] {
  const next = loadSavedPosters().filter((p) => p.id !== id);
  try {
    localStorage.setItem(KEYS.saved, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadStoredLicense(): LicenseInfo | null {
  try {
    const raw = localStorage.getItem(KEYS.license);
    if (!raw) return null;
    return JSON.parse(raw) as LicenseInfo;
  } catch {
    return null;
  }
}

export function saveStoredLicense(info: LicenseInfo | null): void {
  try {
    if (!info) {
      localStorage.removeItem(KEYS.license);
    } else {
      localStorage.setItem(KEYS.license, JSON.stringify(info));
    }
  } catch {
    // ignore
  }
}

const VALID_CURRENCIES = ['BHD', 'AED', 'SAR', 'QAR', 'OMR', 'KWD', 'INR', 'USD'] as const;

export function loadShopProfile(): ShopProfile {
  const defaults: ShopProfile = {
    shopName: '',
    phone: '',
    location: '',
    brandColor: '#E11D48',
    useBrandColor: false,
    logoDataUrl: null,
    businessType: 'perfume-oud',
    customBusinessName: '',
    productName: '',
    currency: 'BHD',
  };
  try {
    const raw = localStorage.getItem(KEYS.shopProfile);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ShopProfile>;
    return {
      shopName: typeof parsed.shopName === 'string' ? parsed.shopName : '',
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
      location: typeof parsed.location === 'string' ? parsed.location : '',
      brandColor:
        typeof parsed.brandColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.brandColor)
          ? parsed.brandColor
          : '#E11D48',
      useBrandColor: Boolean(parsed.useBrandColor),
      logoDataUrl: typeof parsed.logoDataUrl === 'string' ? parsed.logoDataUrl : null,
      businessType: typeof parsed.businessType === 'string' ? parsed.businessType : 'perfume-oud',
      customBusinessName:
        typeof parsed.customBusinessName === 'string' ? parsed.customBusinessName : '',
      productName: typeof parsed.productName === 'string' ? parsed.productName : '',
      currency:
        parsed.currency && (VALID_CURRENCIES as readonly string[]).includes(parsed.currency)
          ? parsed.currency
          : 'BHD',
    };
  } catch {
    return defaults;
  }
}

export function saveShopProfile(profile: ShopProfile): void {
  try {
    localStorage.setItem(KEYS.shopProfile, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

const VALID_LANGS: Language[] = ['en', 'ar', 'ml', 'hi', 'ta', 'ur', 'kn', 'te', 'fr', 'es'];

export function loadLanguage(): Language {
  try {
    const raw = localStorage.getItem(KEYS.language) as Language | null;
    if (raw && VALID_LANGS.includes(raw)) return raw;
    return 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(KEYS.language, lang);
  } catch {
    // ignore
  }
}
