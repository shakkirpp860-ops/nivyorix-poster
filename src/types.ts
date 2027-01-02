export interface LanguageMeta {
  code: string;
  short: string;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: ReadonlyArray<LanguageMeta> = [
  { code: 'en', short: 'EN', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { code: 'ar', short: 'AR', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'ml', short: 'ML', label: 'Malayalam', nativeLabel: 'മലയാളം', dir: 'ltr' },
  { code: 'hi', short: 'HI', label: 'Hindi', nativeLabel: 'हिन्दी', dir: 'ltr' },
  { code: 'ta', short: 'TA', label: 'Tamil', nativeLabel: 'தமிழ்', dir: 'ltr' },
  { code: 'ur', short: 'UR', label: 'Urdu', nativeLabel: 'اردو', dir: 'rtl' },
  { code: 'kn', short: 'KN', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', dir: 'ltr' },
  { code: 'te', short: 'TE', label: 'Telugu', nativeLabel: 'తెలుగు', dir: 'ltr' },
  { code: 'bn', short: 'BN', label: 'Bengali', nativeLabel: 'বাংলা', dir: 'ltr' },
  { code: 'mr', short: 'MR', label: 'Marathi', nativeLabel: 'मराठी', dir: 'ltr' },
  { code: 'gu', short: 'GU', label: 'Gujarati', nativeLabel: 'ગુજરાતી', dir: 'ltr' },
  { code: 'pa', short: 'PA', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ', dir: 'ltr' },
  { code: 'si', short: 'SI', label: 'Sinhala', nativeLabel: 'සිංහල', dir: 'ltr' },
  { code: 'ne', short: 'NE', label: 'Nepali', nativeLabel: 'नेपाली', dir: 'ltr' },
  { code: 'fa', short: 'FA', label: 'Persian (Farsi)', nativeLabel: 'فارسی', dir: 'rtl' },
  { code: 'ps', short: 'PS', label: 'Pashto', nativeLabel: 'پښتو', dir: 'rtl' },
  { code: 'sd', short: 'SD', label: 'Sindhi', nativeLabel: 'سنڌي', dir: 'rtl' },
  { code: 'he', short: 'HE', label: 'Hebrew', nativeLabel: 'עברית', dir: 'rtl' },
  { code: 'tr', short: 'TR', label: 'Turkish', nativeLabel: 'Türkçe', dir: 'ltr' },
  { code: 'tl', short: 'TL', label: 'Tagalog / Filipino', nativeLabel: 'Filipino', dir: 'ltr' },
  { code: 'id', short: 'ID', label: 'Indonesian', nativeLabel: 'Bahasa Indonesia', dir: 'ltr' },
  { code: 'ms', short: 'MS', label: 'Malay', nativeLabel: 'Bahasa Melayu', dir: 'ltr' },
  { code: 'th', short: 'TH', label: 'Thai', nativeLabel: 'ไทย', dir: 'ltr' },
  { code: 'vi', short: 'VI', label: 'Vietnamese', nativeLabel: 'Tiếng Việt', dir: 'ltr' },
  { code: 'my', short: 'MY', label: 'Burmese', nativeLabel: 'မြန်မာ', dir: 'ltr' },
  { code: 'km', short: 'KM', label: 'Khmer', nativeLabel: 'ខ្មែរ', dir: 'ltr' },
  { code: 'lo', short: 'LO', label: 'Lao', nativeLabel: 'ລາວ', dir: 'ltr' },
  { code: 'zh', short: 'ZH', label: 'Chinese (Simplified)', nativeLabel: '中文', dir: 'ltr' },
  { code: 'zh-tw', short: 'TW', label: 'Chinese (Traditional)', nativeLabel: '繁體中文', dir: 'ltr' },
  { code: 'ja', short: 'JA', label: 'Japanese', nativeLabel: '日本語', dir: 'ltr' },
  { code: 'ko', short: 'KO', label: 'Korean', nativeLabel: '한국어', dir: 'ltr' },
  { code: 'fr', short: 'FR', label: 'French', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'es', short: 'ES', label: 'Spanish', nativeLabel: 'Español', dir: 'ltr' },
  { code: 'de', short: 'DE', label: 'German', nativeLabel: 'Deutsch', dir: 'ltr' },
  { code: 'it', short: 'IT', label: 'Italian', nativeLabel: 'Italiano', dir: 'ltr' },
  { code: 'pt', short: 'PT', label: 'Portuguese', nativeLabel: 'Português', dir: 'ltr' },
  { code: 'nl', short: 'NL', label: 'Dutch', nativeLabel: 'Nederlands', dir: 'ltr' },
  { code: 'ru', short: 'RU', label: 'Russian', nativeLabel: 'Русский', dir: 'ltr' },
  { code: 'uk', short: 'UK', label: 'Ukrainian', nativeLabel: 'Українська', dir: 'ltr' },
  { code: 'pl', short: 'PL', label: 'Polish', nativeLabel: 'Polski', dir: 'ltr' },
  { code: 'el', short: 'EL', label: 'Greek', nativeLabel: 'Ελληνικά', dir: 'ltr' },
  { code: 'cs', short: 'CS', label: 'Czech', nativeLabel: 'Čeština', dir: 'ltr' },
  { code: 'ro', short: 'RO', label: 'Romanian', nativeLabel: 'Română', dir: 'ltr' },
  { code: 'hu', short: 'HU', label: 'Hungarian', nativeLabel: 'Magyar', dir: 'ltr' },
  { code: 'sv', short: 'SV', label: 'Swedish', nativeLabel: 'Svenska', dir: 'ltr' },
  { code: 'no', short: 'NO', label: 'Norwegian', nativeLabel: 'Norsk', dir: 'ltr' },
  { code: 'da', short: 'DA', label: 'Danish', nativeLabel: 'Dansk', dir: 'ltr' },
  { code: 'fi', short: 'FI', label: 'Finnish', nativeLabel: 'Suomi', dir: 'ltr' },
  { code: 'sw', short: 'SW', label: 'Swahili', nativeLabel: 'Kiswahili', dir: 'ltr' },
  { code: 'am', short: 'AM', label: 'Amharic', nativeLabel: 'አማርኛ', dir: 'ltr' },
  { code: 'so', short: 'SO', label: 'Somali', nativeLabel: 'Soomaali', dir: 'ltr' },
  { code: 'ha', short: 'HA', label: 'Hausa', nativeLabel: 'Hausa', dir: 'ltr' },
  { code: 'yo', short: 'YO', label: 'Yoruba', nativeLabel: 'Yorùbá', dir: 'ltr' },
  { code: 'ig', short: 'IG', label: 'Igbo', nativeLabel: 'Igbo', dir: 'ltr' },
  { code: 'az', short: 'AZ', label: 'Azerbaijani', nativeLabel: 'Azərbaycan', dir: 'ltr' },
  { code: 'uz', short: 'UZ', label: 'Uzbek', nativeLabel: 'Oʻzbek', dir: 'ltr' },
  { code: 'kk', short: 'KK', label: 'Kazakh', nativeLabel: 'Қазақша', dir: 'ltr' },
  { code: 'ka', short: 'KA', label: 'Georgian', nativeLabel: 'ქართული', dir: 'ltr' },
];

export type Language = string;

export function findLanguageMeta(code: string): LanguageMeta {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}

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
  photoUrls?: string[];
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
