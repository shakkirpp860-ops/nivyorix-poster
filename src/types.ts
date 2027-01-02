export type Language =
  | 'en'
  | 'ar'
  | 'ml'
  | 'hi'
  | 'ta'
  | 'ur'
  | 'kn'
  | 'te'
  | 'fr'
  | 'es';

export const SUPPORTED_LANGUAGES: ReadonlyArray<{
  code: Language;
  short: string;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}> = [
  { code: 'en', short: 'EN', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { code: 'ar', short: 'AR', label: 'Arabic', nativeLabel: 'عربي', dir: 'rtl' },
  { code: 'ml', short: 'ML', label: 'Malayalam', nativeLabel: 'മലയാളം', dir: 'ltr' },
  { code: 'hi', short: 'HI', label: 'Hindi', nativeLabel: 'हिन्दी', dir: 'ltr' },
  { code: 'ta', short: 'TA', label: 'Tamil', nativeLabel: 'தமிழ்', dir: 'ltr' },
  { code: 'ur', short: 'UR', label: 'Urdu', nativeLabel: 'اردو', dir: 'rtl' },
  { code: 'kn', short: 'KN', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', dir: 'ltr' },
  { code: 'te', short: 'TE', label: 'Telugu', nativeLabel: 'తెలుగు', dir: 'ltr' },
  { code: 'fr', short: 'FR', label: 'French', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'es', short: 'ES', label: 'Spanish', nativeLabel: 'Español', dir: 'ltr' },
];

export type PosterFormat = 'post' | 'story' | 'youtube';

export type LayoutStyle =
  | 'editorial-split'
  | 'bold-banner'
  | 'luxury-frame'
  | 'diagonal-energy'
  | 'arch-showcase'
  | 'minimal-studio'
  | 'pop-stamp'
  | 'spotlight-card';

export type BackgroundType =
  | 'gradient-mesh'
  | 'linear-diagonal'
  | 'radial-spotlight'
  | 'duotone-split'
  | 'textured-dark';

export type FontPair =
  | 'modern-bold'
  | 'luxury-serif'
  | 'condensed-impact'
  | 'editorial-clean';

export type BadgeStyle =
  | 'pill-glow'
  | 'corner-ribbon'
  | 'stamp-circle'
  | 'ribbon-bar'
  | 'outlined-tag';

export type DecorStyle =
  | 'geometric-arcs'
  | 'confetti-burst'
  | 'botanical-lines'
  | 'luxury-frame'
  | 'radial-rays'
  | 'grid-dots'
  | 'floating-orbs'
  | 'corner-brackets';

export type FrameStyle =
  | 'arch'
  | 'rounded-card'
  | 'circle-spotlight'
  | 'polaroid'
  | 'full-bleed-overlay';

export interface PosterPalette {
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  primaryText: string;
  secondaryText: string;
  accent: string;
  accentText: string;
  surfaceTint: string;
  borderColor: string;
}

export interface PosterDesignSpec {
  themeName: string;
  layoutStyle: LayoutStyle;
  backgroundType: BackgroundType;
  palette: PosterPalette;
  fontPair: FontPair;
  badgeStyle: BadgeStyle;
  decorStyle: DecorStyle;
  frameStyle: FrameStyle;
  textAlign: 'center' | 'start';
}

export interface PosterCopy {
  kicker: string;
  headline: string;
  subheadline: string;
  badgeText: string;
  ctaText: string;
}

export interface SocialCaptions {
  instagram: string;
  whatsapp: string;
  tiktok: string;
}

export type CurrencyCode = 'BHD' | 'AED' | 'SAR' | 'QAR' | 'OMR' | 'KWD' | 'INR' | 'USD';

export const CURRENCIES: ReadonlyArray<CurrencyCode> = [
  'BHD',
  'AED',
  'SAR',
  'QAR',
  'OMR',
  'KWD',
  'INR',
  'USD',
];

export type TemplateId =
  | 'royal-gold'
  | 'botanical-glow'
  | 'modern-sale'
  | 'studio-minimal'
  | 'velvet-neon'
  | 'festive-celebration';

export type MockupId =
  | 'perfume-bottle'
  | 'hair-oil'
  | 'shampoo'
  | 'soap-bar'
  | 'cream-jar'
  | 'coffee-pouch'
  | 'honey-jar'
  | 'gift-box';

export type YouTubeCornerBadge = '' | 'NEW' | 'MUST WATCH' | 'LIVE' | '100% FREE' | 'EPISODE';

export const YOUTUBE_CORNER_BADGES: ReadonlyArray<Exclude<YouTubeCornerBadge, ''>> = [
  'NEW',
  'MUST WATCH',
  'LIVE',
  '100% FREE',
  'EPISODE',
];

export interface PriceTagInfo {
  enabled: boolean;
  currency: CurrencyCode;
  oldPrice: string;
  offerPrice: string;
}

export type VisualMotif =
  | 'luxury-bottle'
  | 'jewelry-ring'
  | 'tech-device'
  | 'coffee-cup'
  | 'food-platter'
  | 'medical-cross'
  | 'cosmetic-jar'
  | 'gift-box'
  | 'fashion-tag'
  | 'travel-globe'
  | 'auto-shine'
  | 'fitness-bell'
  | 'shopping-bag'
  | 'book-pen'
  | 'bakery-cake'
  | 'grocery-basket'
  | 'dental-tooth'
  | 'lab-flask'
  | 'hotel-key'
  | 'flower-bloom'
  | 'eyewear'
  | 'home-key';

export interface DynamicVisualSpec {
  id: string;
  styleName: string;
  motif: VisualMotif;
  labelSubtitle: string;
  lightingAngle: 'left' | 'right' | 'top';
  palette: {
    bgStart: string;
    bgEnd: string;
    pedestal: string;
    accent: string;
    labelBg: string;
    labelInk: string;
  };
}

export interface BusinessIdea {
  id: string;
  title: string;
  tag: string;
  dialogue: string;
  hook: string;
  accentColor: string;
  suggestedMockup?: MockupId;
}

export interface YouTubeMeta {
  title: string;
  titleVariations?: string[];
  description: string;
  hashtags: string[];
}

export interface GeneratedPoster {
  id: string;
  createdAt: string;
  language: Language;
  offerInput: string;
  businessType?: string;
  productName?: string;
  shopName: string;
  phone: string;
  location?: string;
  brandColor?: string;
  templateId?: TemplateId;
  mockupId?: MockupId | null;
  dynamicVisual?: DynamicVisualSpec | null;
  priceTag?: PriceTagInfo;
  design: PosterDesignSpec;
  poster: PosterCopy;
  captions: SocialCaptions;
  youtube?: YouTubeMeta;
}

export interface DailyIdea {
  id: string;
  title: string;
  category: string;
  offerPrompt: string;
  hook: string;
  accentColor: string;
}

export interface YouTubeTrendIdea {
  id: string;
  title: string;
  styleTag: string;
  topicPrompt: string;
  hook: string;
  accentColor: string;
  recommendedFormatHint: string;
}

export interface SavedPosterEntry extends GeneratedPoster {
  photoDataUrl?: string;
}

export interface LicenseInfo {
  valid: boolean;
  key?: string;
  businessName?: string;
  expiresAt?: string;
  planDays?: number;
  reason?: string;
}

export interface AdminLicenseRecord {
  key: string;
  businessName: string;
  planDays: number;
  createdAt: string;
  expiresAt: string;
  revoked: boolean;
  notes: string;
}

export interface QuotaState {
  initialGranted: number;
  initialUsed: number;
  lastBonusDate: string;
  bonusRemaining: number;
}
