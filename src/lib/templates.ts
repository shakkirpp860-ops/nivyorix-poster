import type { PosterDesignSpec, TemplateId } from '../types';

export interface PosterTemplateDef {
  id: TemplateId;
  name: string;
  shortName: string;
  swatch: string;
  designOverride: Omit<PosterDesignSpec, 'themeName'>;
}

export const POSTER_TEMPLATES: ReadonlyArray<PosterTemplateDef> = [
  {
    id: 'royal-gold',
    name: 'Royal Gold Luxury',
    shortName: 'Royal Gold',
    swatch: '#D4AF37',
    designOverride: {
      layoutStyle: 'luxury-frame',
      backgroundType: 'textured-dark',
      fontPair: 'luxury-serif',
      badgeStyle: 'outlined-tag',
      decorStyle: 'luxury-frame',
      frameStyle: 'arch',
      textAlign: 'center',
      palette: {
        bgStart: '#1C1814',
        bgMid: '#120F0C',
        bgEnd: '#080705',
        primaryText: '#FAF3E0',
        secondaryText: '#D6C7A9',
        accent: '#D4AF37',
        accentText: '#14110D',
        surfaceTint: '#26201A',
        borderColor: '#D4AF37',
      },
    },
  },
  {
    id: 'botanical-glow',
    name: 'Botanical Herbal Glow',
    shortName: 'Botanical',
    swatch: '#15803D',
    designOverride: {
      layoutStyle: 'arch-showcase',
      backgroundType: 'gradient-mesh',
      fontPair: 'luxury-serif',
      badgeStyle: 'pill-glow',
      decorStyle: 'botanical-lines',
      frameStyle: 'arch',
      textAlign: 'center',
      palette: {
        bgStart: '#ECFDF5',
        bgMid: '#F4F7F2',
        bgEnd: '#DCE8DA',
        primaryText: '#143322',
        secondaryText: '#3A5A46',
        accent: '#15803D',
        accentText: '#FFFFFF',
        surfaceTint: '#E5EFE3',
        borderColor: '#86B692',
      },
    },
  },
  {
    id: 'modern-sale',
    name: 'Modern Sale Burst',
    shortName: 'Sale Burst',
    swatch: '#E11D48',
    designOverride: {
      layoutStyle: 'editorial-split',
      backgroundType: 'duotone-split',
      fontPair: 'condensed-impact',
      badgeStyle: 'stamp-circle',
      decorStyle: 'radial-rays',
      frameStyle: 'rounded-card',
      textAlign: 'start',
      palette: {
        bgStart: '#FFF1F2',
        bgMid: '#FFE4E6',
        bgEnd: '#9F1239',
        primaryText: '#1F1218',
        secondaryText: '#4A2533',
        accent: '#E11D48',
        accentText: '#FFFFFF',
        surfaceTint: '#FFFFFF',
        borderColor: '#FB7185',
      },
    },
  },
  {
    id: 'studio-minimal',
    name: 'Studio Minimalist',
    shortName: 'Minimal',
    swatch: '#0F172A',
    designOverride: {
      layoutStyle: 'minimal-studio',
      backgroundType: 'linear-diagonal',
      fontPair: 'modern-bold',
      badgeStyle: 'outlined-tag',
      decorStyle: 'grid-dots',
      frameStyle: 'rounded-card',
      textAlign: 'center',
      palette: {
        bgStart: '#FFFFFF',
        bgMid: '#F8FAFC',
        bgEnd: '#E2E8F0',
        primaryText: '#0F172A',
        secondaryText: '#475569',
        accent: '#0F172A',
        accentText: '#FFFFFF',
        surfaceTint: '#FFFFFF',
        borderColor: '#CBD5E1',
      },
    },
  },
  {
    id: 'velvet-neon',
    name: 'Velvet Night Neon',
    shortName: 'Velvet Night',
    swatch: '#06B6D4',
    designOverride: {
      layoutStyle: 'diagonal-energy',
      backgroundType: 'radial-spotlight',
      fontPair: 'condensed-impact',
      badgeStyle: 'corner-ribbon',
      decorStyle: 'corner-brackets',
      frameStyle: 'circle-spotlight',
      textAlign: 'start',
      palette: {
        bgStart: '#172554',
        bgMid: '#0B1120',
        bgEnd: '#020617',
        primaryText: '#F8FAFC',
        secondaryText: '#94A3B8',
        accent: '#06B6D4',
        accentText: '#020617',
        surfaceTint: '#0F172A',
        borderColor: '#38BDF8',
      },
    },
  },
  {
    id: 'festive-celebration',
    name: 'Festive Celebration',
    shortName: 'Festive',
    swatch: '#D97706',
    designOverride: {
      layoutStyle: 'bold-banner',
      backgroundType: 'gradient-mesh',
      fontPair: 'modern-bold',
      badgeStyle: 'ribbon-bar',
      decorStyle: 'confetti-burst',
      frameStyle: 'polaroid',
      textAlign: 'center',
      palette: {
        bgStart: '#7C2D12',
        bgMid: '#9A3412',
        bgEnd: '#431407',
        primaryText: '#FFFBEB',
        secondaryText: '#FED7AA',
        accent: '#F59E0B',
        accentText: '#1C1917',
        surfaceTint: '#7C2D12',
        borderColor: '#FBBF24',
      },
    },
  },
];

export function findTemplate(id: TemplateId | undefined | null): PosterTemplateDef | null {
  if (!id) return null;
  return POSTER_TEMPLATES.find((t) => t.id === id) || null;
}
