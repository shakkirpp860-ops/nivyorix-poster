export type Language = 'en' | 'ar' | 'ml';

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

export interface YouTubeMeta {
  title: string;
  description: string;
  hashtags: string[];
}

export interface GeneratedPoster {
  id: string;
  createdAt: string;
  language: Language;
  offerInput: string;
  shopName: string;
  phone: string;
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
