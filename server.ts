import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-3.5-flash-lite';
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length > 0
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface AdminAuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

interface LicenseRecord {
  key: string;
  businessName: string;
  planDays: number;
  createdAt: string;
  expiresAt: string;
  revoked: boolean;
  notes: string;
}

interface StoreData {
  adminAuth: AdminAuthRecord | null;
  licenses: LicenseRecord[];
}

function ensureStoreFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreData = { adminAuth: null, licenses: [] };
    writeStore(initial);
  }
}

function readStore(): StoreData {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      adminAuth: parsed.adminAuth ?? null,
      licenses: Array.isArray(parsed.licenses) ? parsed.licenses : [],
    };
  } catch {
    return { adminAuth: null, licenses: [] };
  }
}

function writeStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function hashPasswordScrypt(password: string, salt: string): Buffer {
  return crypto.scryptSync(password, salt, 64);
}

function verifyPasswordConstantTime(provided: string, expectedPlain: string): boolean {
  const a = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expectedPlain, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function verifyPasswordScrypt(provided: string, auth: AdminAuthRecord): boolean {
  try {
    const derived = hashPasswordScrypt(provided, auth.salt);
    const stored = Buffer.from(auth.hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function createAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      iat: Date.now(),
      exp: Date.now() + 12 * 60 * 60 * 1000,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized. Please sign in as admin.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  next();
}

function generateLicenseKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const segment = () => {
    let out = '';
    const bytes = crypto.randomBytes(4);
    for (let i = 0; i < 4; i++) {
      out += chars[bytes[i] % chars.length];
    }
    return out;
  };
  return `APS-${segment()}-${segment()}-${segment()}`;
}

function isHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

const VALID_LAYOUTS = [
  'editorial-split',
  'bold-banner',
  'luxury-frame',
  'diagonal-energy',
  'arch-showcase',
  'minimal-studio',
  'pop-stamp',
  'spotlight-card',
] as const;

const VALID_BG_TYPES = [
  'gradient-mesh',
  'linear-diagonal',
  'radial-spotlight',
  'duotone-split',
  'textured-dark',
] as const;

const VALID_FONT_PAIRS = [
  'modern-bold',
  'luxury-serif',
  'condensed-impact',
  'editorial-clean',
] as const;

const VALID_BADGE_STYLES = [
  'pill-glow',
  'corner-ribbon',
  'stamp-circle',
  'ribbon-bar',
  'outlined-tag',
] as const;

const VALID_DECOR_STYLES = [
  'geometric-arcs',
  'confetti-burst',
  'botanical-lines',
  'luxury-frame',
  'radial-rays',
  'grid-dots',
  'floating-orbs',
  'corner-brackets',
] as const;

const VALID_FRAME_STYLES = [
  'arch',
  'rounded-card',
  'circle-spotlight',
  'polaroid',
  'full-bleed-overlay',
] as const;

function pickOne<T extends readonly string[]>(arr: T, value: unknown, fallbackIdx: number): T[number] {
  if (typeof value === 'string' && (arr as readonly string[]).includes(value)) {
    return value as T[number];
  }
  return arr[Math.abs(fallbackIdx) % arr.length];
}

function parseJsonSafe(raw: string | undefined): Record<string, unknown> | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; message?: string; error?: { message?: string; code?: number } };
  const msg = e?.error?.message || e?.message || 'AI generation failed. Please try again.';
  const status = e?.status || e?.error?.code || 500;
  if (String(msg).includes('API_KEY_INVALID') || status === 401 || status === 403) {
    return {
      status: 403,
      message: 'Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (String(msg).includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: 'AI quota reached temporarily. Please wait a moment and try again.',
    };
  }
  return { status: typeof status === 'number' && status >= 400 && status < 600 ? status : 500, message: msg };
}

// In-memory cache for daily ideas keyed by date+lang
const dailyIdeasCache = new Map<string, { timestamp: number; ideas: unknown[] }>();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

const LANG_LABEL: Record<string, string> = {
  en: 'English',
  ar: 'Arabic (natural Gulf/Modern Standard Arabic suitable for retail promotions, proper Arabic script)',
  ml: 'Malayalam (natural Kerala retail marketing Malayalam, proper Malayalam script)',
  hi: 'Hindi (natural conversational Indian retail marketing Hindi, proper Devanagari script)',
  ta: 'Tamil (natural retail marketing Tamil, proper Tamil script)',
  ur: 'Urdu (natural polite promotional Urdu, proper Nastaliq/Arabic Urdu script)',
  kn: 'Kannada (natural retail marketing Kannada, proper Kannada script)',
  te: 'Telugu (natural retail marketing Telugu, proper Telugu script)',
  bn: 'Bengali (natural retail marketing Bengali, proper Bengali script)',
  mr: 'Marathi (natural retail marketing Marathi, proper Devanagari script)',
  gu: 'Gujarati (natural retail marketing Gujarati, proper Gujarati script)',
  pa: 'Punjabi (natural retail marketing Punjabi, proper Gurmukhi script)',
  si: 'Sinhala (natural retail marketing Sinhala, proper Sinhala script)',
  ne: 'Nepali (natural retail marketing Nepali, proper Devanagari script)',
  fa: 'Persian / Farsi (natural promotional Iranian/Dari Farsi, proper Persian script)',
  ps: 'Pashto (natural promotional Pashto, proper Arabic-Pashto script)',
  sd: 'Sindhi (natural promotional Sindhi, proper Arabic-Sindhi script)',
  he: 'Hebrew (natural modern Israeli marketing Hebrew, proper Hebrew script)',
  tr: 'Turkish (natural modern retail marketing Turkish with proper diacritics)',
  tl: 'Tagalog / Filipino (natural catchy Philippine retail Tagalog/Filipino)',
  id: 'Indonesian (natural energetic Bahasa Indonesia retail marketing)',
  ms: 'Malay (natural engaging Bahasa Melayu retail marketing)',
  th: 'Thai (natural retail marketing Thai, proper Thai script)',
  vi: 'Vietnamese (natural retail marketing Vietnamese with proper diacritics)',
  my: 'Burmese (natural retail marketing Myanmar Burmese, proper Myanmar script)',
  km: 'Khmer (natural retail marketing Cambodian Khmer, proper Khmer script)',
  lo: 'Lao (natural retail marketing Lao, proper Lao script)',
  zh: 'Simplified Chinese (natural catchy retail marketing Simplified Chinese characters)',
  'zh-tw': 'Traditional Chinese (natural catchy retail marketing Traditional Chinese characters)',
  ja: 'Japanese (natural modern retail marketing Japanese)',
  ko: 'Korean (natural catchy retail marketing Korean Hangul)',
  fr: 'French (natural modern retail marketing French with proper accents)',
  es: 'Spanish (natural energetic retail marketing Spanish with proper accents)',
  de: 'German (natural crisp retail marketing German)',
  it: 'Italian (natural vibrant retail marketing Italian)',
  pt: 'Portuguese (natural engaging retail marketing Portuguese)',
  nl: 'Dutch (natural retail marketing Dutch)',
  ru: 'Russian (natural persuasive retail marketing Russian Cyrillic)',
  uk: 'Ukrainian (natural persuasive retail marketing Ukrainian Cyrillic)',
  pl: 'Polish (natural retail marketing Polish with proper diacritics)',
  el: 'Greek (natural retail marketing Greek)',
  cs: 'Czech (natural retail marketing Czech with proper diacritics)',
  ro: 'Romanian (natural retail marketing Romanian with proper diacritics)',
  hu: 'Hungarian (natural retail marketing Hungarian with proper diacritics)',
  sv: 'Swedish (natural retail marketing Swedish)',
  no: 'Norwegian (natural retail marketing Norwegian)',
  da: 'Danish (natural retail marketing Danish)',
  fi: 'Finnish (natural retail marketing Finnish)',
  sw: 'Swahili (natural warm East African retail marketing Kiswahili)',
  am: 'Amharic (natural retail marketing Amharic Ethiopic script)',
  so: 'Somali (natural retail marketing Somali)',
  ha: 'Hausa (natural retail marketing Hausa)',
  yo: 'Yoruba (natural retail marketing Yoruba with proper tone marks)',
  ig: 'Igbo (natural retail marketing Igbo)',
  az: 'Azerbaijani (natural retail marketing Azerbaijani)',
  uz: 'Uzbek (natural retail marketing Uzbek Latin script)',
  kk: 'Kazakh (natural retail marketing Kazakh Cyrillic script)',
  ka: 'Georgian (natural retail marketing Georgian Mkhedruli script)',
};

const VALID_LANG_CODES = Object.keys(LANG_LABEL);

function normalizeLang(raw: unknown): string {
  const code = cleanText(raw, 8).toLowerCase();
  return VALID_LANG_CODES.includes(code) ? code : 'en';
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'ai-poster-studio' });
});

// Daily fresh post ideas using Gemini AI
app.get('/api/daily-ideas', async (req: Request, res: Response) => {
  const dateRaw = cleanText(req.query.date, 20);
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw)
    ? dateRaw
    : new Date().toISOString().slice(0, 10);
  const lang = normalizeLang(req.query.lang);
  const forceRefresh = req.query.refresh === 'true';

  const cacheKey = `${dateStr}:${lang}`;
  if (!forceRefresh) {
    const cached = dailyIdeasCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      res.json({ date: dateStr, language: lang, ideas: cached.ideas });
      return;
    }
  }

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
    });
    return;
  }

  try {
    const parsedDate = new Date(`${dateStr}T12:00:00Z`);
    const formattedDate = parsedDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });

    const nonce = forceRefresh ? `Variation #${crypto.randomInt(1000, 9999)}.` : '';

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are a top retail social media creative director helping local shop owners (perfumes, cafes, bakeries, boutiques, salons, electronics, grocery) post high-converting daily offers. Return exactly 4 diverse, timely, exciting post ideas.',
      input: `Today's date is ${formattedDate}. Language: ${LANG_LABEL[lang]}. ${nonce} Generate 4 fresh, trending daily social media poster ideas tailored to the day of the week and season (such as Flash Sale, New Arrival, Customer Favorite, Festive/Seasonal Offer, Bundle Deal, Weekend Special). Every text field must be written in ${LANG_LABEL[lang]} (except accentColor which is a vibrant hex color like #E11D48, #0D9488, #D97706, #4F46E5, #059669). Keep title 2-4 words, category 1-3 words, offerPrompt 6-14 words (ready to auto-fill into the poster form), and hook 6-12 words.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            ideas: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  category: { type: 'string' },
                  offerPrompt: { type: 'string' },
                  hook: { type: 'string' },
                  accentColor: { type: 'string' },
                },
                required: ['title', 'category', 'offerPrompt', 'hook', 'accentColor'],
              },
            },
          },
          required: ['ideas'],
        },
      },
    });

    const parsed = parseJsonSafe(interaction.output_text);
    const rawIdeas = Array.isArray(parsed?.ideas) ? parsed.ideas : [];
    const defaultAccents = ['#E11D48', '#D97706', '#0D9488', '#4F46E5'];

    const ideas = rawIdeas.slice(0, 4).map((item, idx) => {
      const obj = (item || {}) as Record<string, unknown>;
      return {
        id: `${dateStr}-${lang}-${idx}-${Date.now()}`,
        title: cleanText(obj.title, 60) || `Idea ${idx + 1}`,
        category: cleanText(obj.category, 30) || 'Trending',
        offerPrompt: cleanText(obj.offerPrompt, 140),
        hook: cleanText(obj.hook, 120),
        accentColor: isHexColor(obj.accentColor) ? obj.accentColor : defaultAccents[idx % defaultAccents.length],
      };
    });

    if (ideas.length === 0) {
      throw new Error('Could not parse daily ideas from AI response.');
    }

    dailyIdeasCache.set(cacheKey, { timestamp: Date.now(), ideas });
    res.json({ date: dateStr, language: lang, ideas });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// In-memory cache for daily trending YouTube thumbnail styles & topic ideas
const youtubeTrendsCache = new Map<string, { timestamp: number; trends: unknown[] }>();

app.get('/api/youtube-trends', async (req: Request, res: Response) => {
  const dateRaw = cleanText(req.query.date, 20);
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw)
    ? dateRaw
    : new Date().toISOString().slice(0, 10);
  const lang = normalizeLang(req.query.lang);
  const forceRefresh = req.query.refresh === 'true';

  const cacheKey = `${dateStr}:${lang}`;
  if (!forceRefresh) {
    const cached = youtubeTrendsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      res.json({ date: dateStr, language: lang, trends: cached.trends });
      return;
    }
  }

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
    });
    return;
  }

  try {
    const parsedDate = new Date(`${dateStr}T12:00:00Z`);
    const formattedDate = parsedDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });

    const nonce = forceRefresh ? `Fresh shuffle #${crypto.randomInt(1000, 9999)}.` : '';

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are a YouTube packaging & high-CTR thumbnail strategist advising local businesses, creators, and shops. Suggest modern, currently trending thumbnail aesthetic styles and timely video topic ideas that drive high click-through rates without outdated clutter.',
      input: `Today's date is ${formattedDate}. Language: ${LANG_LABEL[lang]}. ${nonce} Generate 4 distinct, fresh trending YouTube thumbnail styles and video topic ideas (for example: Before & After Transformation, Bold Price Comparison, Top 3 Buyer Mistakes, Unboxing Reveal, Weekend Deal Breakdown, Insider Secret). Write title (2-4 words), styleTag (2-4 words describing visual aesthetic like "High-Contrast Split" or "Minimal Dark Glow"), topicPrompt (8-16 words ready to auto-fill as a video offer/topic), hook (6-12 words explaining why it boosts clicks), recommendedFormatHint (short visual direction for colors/layout), and accentColor (vibrant 6-digit hex like #E11D48, #EA580C, #0284C7, #059669, #D97706). All text fields must be in ${LANG_LABEL[lang]}.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            trends: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  styleTag: { type: 'string' },
                  topicPrompt: { type: 'string' },
                  hook: { type: 'string' },
                  accentColor: { type: 'string' },
                  recommendedFormatHint: { type: 'string' },
                },
                required: [
                  'title',
                  'styleTag',
                  'topicPrompt',
                  'hook',
                  'accentColor',
                  'recommendedFormatHint',
                ],
              },
            },
          },
          required: ['trends'],
        },
      },
    });

    const parsed = parseJsonSafe(interaction.output_text);
    const rawTrends = Array.isArray(parsed?.trends) ? parsed.trends : [];
    const defaultAccents = ['#E11D48', '#0284C7', '#D97706', '#059669'];

    const trends = rawTrends.slice(0, 4).map((item, idx) => {
      const obj = (item || {}) as Record<string, unknown>;
      return {
        id: `yt-${dateStr}-${lang}-${idx}-${Date.now()}`,
        title: cleanText(obj.title, 60) || `Trend ${idx + 1}`,
        styleTag: cleanText(obj.styleTag, 40) || 'High-CTR Split',
        topicPrompt: cleanText(obj.topicPrompt, 150),
        hook: cleanText(obj.hook, 120),
        accentColor: isHexColor(obj.accentColor)
          ? obj.accentColor
          : defaultAccents[idx % defaultAccents.length],
        recommendedFormatHint: cleanText(obj.recommendedFormatHint, 100),
      };
    });

    if (trends.length === 0) {
      throw new Error('Could not parse YouTube trends from AI response.');
    }

    youtubeTrendsCache.set(cacheKey, { timestamp: Date.now(), trends });
    res.json({ date: dateStr, language: lang, trends });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// In-memory cache for business-specific promotional ad dialogues
const businessIdeasCache = new Map<string, { timestamp: number; ideas: unknown[] }>();

const VALID_MOCKUP_IDS = [
  'perfume-bottle',
  'hair-oil',
  'shampoo',
  'soap-bar',
  'cream-jar',
  'coffee-pouch',
  'honey-jar',
  'gift-box',
] as const;

const VALID_VISUAL_MOTIFS = [
  'luxury-bottle',
  'jewelry-ring',
  'tech-device',
  'coffee-cup',
  'food-platter',
  'medical-cross',
  'cosmetic-jar',
  'gift-box',
  'fashion-tag',
  'travel-globe',
  'auto-shine',
  'fitness-bell',
  'shopping-bag',
  'book-pen',
  'bakery-cake',
  'grocery-basket',
  'dental-tooth',
  'lab-flask',
  'hotel-key',
  'flower-bloom',
  'eyewear',
  'home-key',
] as const;

const VALID_CURRENCIES_SERVER = ['BHD', 'AED', 'SAR', 'QAR', 'OMR', 'KWD', 'INR', 'USD'] as const;

// Auto-fetch 4 fresh trending promotional ad dialogues for the selected Business Type
app.get('/api/business-ideas', async (req: Request, res: Response) => {
  const category = cleanText(req.query.category, 60) || 'perfume-oud';
  const categoryLabel = cleanText(req.query.categoryLabel, 80) || 'Local Shop';
  const productName = cleanText(req.query.productName, 80);
  const lang = normalizeLang(req.query.lang);
  const forceRefresh = req.query.refresh === 'true';
  const dateStr = new Date().toISOString().slice(0, 10);

  const cacheKey = `${dateStr}:${category}:${lang}:${productName.toLowerCase()}`;
  if (!forceRefresh) {
    const cached = businessIdeasCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      res.json({ category, language: lang, ideas: cached.ideas });
      return;
    }
  }

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
    });
    return;
  }

  try {
    const nonce = forceRefresh ? `Shuffle variation #${crypto.randomInt(1000, 9999)}.` : '';
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are a high-converting retail ad copywriter specializing in fast, thumb-stopping social media promotions for local businesses across the Middle East, India, and globally. Never invent fake prices or phone numbers.',
      input: [
        `Business Category: "${categoryLabel}"`,
        productName ? `Featured Product / Service: "${productName}"` : '',
        `Target Language for ALL text fields: ${LANG_LABEL[lang]}`,
        nonce,
        'Generate 4 distinct, fresh, high-converting promotional ad dialogues tailored specifically to this business type (e.g., Weekend Flash Deal, New Arrival Spotlight, Customer Favorite, Bundle / Family Offer).',
        'For each item return: title (2-4 words), tag (1-2 words like "Flash Deal" or "New Launch"), dialogue (1 punchy, ready-to-post promotional ad offer of 8-16 words that users can turn into a poster in 1 tap), hook (short 5-9 word benefit line), accentColor (vibrant 6-digit hex), and suggestedMockup (one of: perfume-bottle, hair-oil, shampoo, soap-bar, cream-jar, coffee-pouch, honey-jar, gift-box — pick the closest match or gift-box).',
      ]
        .filter(Boolean)
        .join('\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            ideas: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  tag: { type: 'string' },
                  dialogue: { type: 'string' },
                  hook: { type: 'string' },
                  accentColor: { type: 'string' },
                  suggestedMockup: { type: 'string' },
                },
                required: ['title', 'tag', 'dialogue', 'hook', 'accentColor'],
              },
            },
          },
          required: ['ideas'],
        },
      },
    });

    const parsed = parseJsonSafe(interaction.output_text);
    const rawIdeas = Array.isArray(parsed?.ideas) ? parsed.ideas : [];
    const defaultAccents = ['#D97706', '#E11D48', '#059669', '#0284C7'];

    const ideas = rawIdeas.slice(0, 4).map((item, idx) => {
      const obj = (item || {}) as Record<string, unknown>;
      const rawMockup = cleanText(obj.suggestedMockup, 30);
      return {
        id: `biz-${category}-${lang}-${idx}-${Date.now()}`,
        title: cleanText(obj.title, 60) || `Promo ${idx + 1}`,
        tag: cleanText(obj.tag, 24) || 'Trending',
        dialogue: cleanText(obj.dialogue, 180),
        hook: cleanText(obj.hook, 110),
        accentColor: isHexColor(obj.accentColor)
          ? obj.accentColor
          : defaultAccents[idx % defaultAccents.length],
        suggestedMockup: (VALID_MOCKUP_IDS as readonly string[]).includes(rawMockup)
          ? rawMockup
          : undefined,
      };
    });

    if (ideas.length === 0) {
      throw new Error('Could not parse business ad ideas from AI response.');
    }

    businessIdeasCache.set(cacheKey, { timestamp: Date.now(), ideas });
    res.json({ category, language: lang, ideas });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Auto-Updating Trending Product Visual generator (powered by gemini-3.5-flash-lite)
app.post('/api/product-visual', async (req: Request, res: Response) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
    });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const categoryLabel = cleanText(body.categoryLabel, 80) || 'Local Shop';
  const productName = cleanText(body.productName, 80);
  const shopName = cleanText(body.shopName, 80);
  const brandColor = isHexColor(body.brandColor) ? body.brandColor : '';
  const defaultMotif = cleanText(body.defaultMotif, 30);
  const seed = Number.isFinite(Number(body.seed)) ? Number(body.seed) : crypto.randomInt(1, 99999);
  const previousStyle = cleanText(body.previousStyle, 60);

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are a commercial studio product art director. Design a fresh, ultra-modern, high-contrast studio product visual stage (pedestal, backdrop gradient, lighting direction, product emblem motif, and packaging label colors) tailored to any retail or service business.',
      input: [
        `Business Category: "${categoryLabel}"`,
        productName ? `Product / Service Name: "${productName}"` : '',
        shopName ? `Brand / Shop Name: "${shopName}"` : '',
        brandColor ? `Preferred Accent Color: "${brandColor}"` : '',
        defaultMotif ? `Suggested motif: "${defaultMotif}"` : '',
        previousStyle ? `Do NOT repeat previous style "${previousStyle}".` : '',
        `Creative seed: ${seed}`,
        `Allowed motifs: ${VALID_VISUAL_MOTIFS.join(', ')}.`,
        'Allowed lightingAngle: left, right, top.',
        'Ensure strong contrast between labelBg and labelInk, and between bgStart/bgEnd and accent.',
        'Keep styleName 2-4 words (e.g. "Warm Travertine Gold") and labelSubtitle 2-3 short uppercase words (e.g. "SIGNATURE BLEND" or "CARE PACKAGE").',
      ]
        .filter(Boolean)
        .join('\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            styleName: { type: 'string' },
            motif: { type: 'string' },
            labelSubtitle: { type: 'string' },
            lightingAngle: { type: 'string' },
            palette: {
              type: 'object',
              properties: {
                bgStart: { type: 'string' },
                bgEnd: { type: 'string' },
                pedestal: { type: 'string' },
                accent: { type: 'string' },
                labelBg: { type: 'string' },
                labelInk: { type: 'string' },
              },
              required: ['bgStart', 'bgEnd', 'pedestal', 'accent', 'labelBg', 'labelInk'],
            },
          },
          required: ['styleName', 'motif', 'labelSubtitle', 'lightingAngle', 'palette'],
        },
      },
    });

    const parsed = parseJsonSafe(interaction.output_text);
    const pal = (parsed?.palette || {}) as Record<string, unknown>;
    const angleRaw = cleanText(parsed?.lightingAngle, 10);
    const lightingAngle: 'left' | 'right' | 'top' =
      angleRaw === 'left' || angleRaw === 'right' ? angleRaw : 'top';

    const visual = {
      id: `vis_${Date.now()}_${crypto.randomInt(100, 999)}`,
      styleName: cleanText(parsed?.styleName, 48) || 'Studio Signature Stage',
      motif: pickOne(VALID_VISUAL_MOTIFS, parsed?.motif ?? defaultMotif, seed),
      labelSubtitle: cleanText(parsed?.labelSubtitle, 32) || 'FEATURED EDITION',
      lightingAngle,
      palette: {
        bgStart: isHexColor(pal.bgStart) ? pal.bgStart : '#F5F0E8',
        bgEnd: isHexColor(pal.bgEnd) ? pal.bgEnd : '#D8CCB8',
        pedestal: isHexColor(pal.pedestal) ? pal.pedestal : '#E7E0D5',
        accent: brandColor || (isHexColor(pal.accent) ? pal.accent : '#B45309'),
        labelBg: isHexColor(pal.labelBg) ? pal.labelBg : '#FAF7F2',
        labelInk: isHexColor(pal.labelInk) ? pal.labelInk : '#1C1917',
      },
    };

    res.json({ visual });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Generate dynamic poster design + copy + multi-platform captions
app.post('/api/generate', async (req: Request, res: Response) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
    });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const offerText = cleanText(body.offerText, 240);
  const businessType = cleanText(body.businessType, 80);
  const productName = cleanText(body.productName, 80);
  const shopName = cleanText(body.shopName, 80);
  const phone = cleanText(body.phone, 40);
  const location = cleanText(body.location, 80);
  const brandColor = isHexColor(body.brandColor) ? body.brandColor : '';
  const templateId = cleanText(body.templateId, 32);
  const mockupIdRaw = cleanText(body.mockupId, 32);
  const mockupId = (VALID_MOCKUP_IDS as readonly string[]).includes(mockupIdRaw)
    ? mockupIdRaw
    : null;
  const rawPrice = (body.priceTag || {}) as Record<string, unknown>;
  const priceTag = rawPrice.enabled
    ? {
        enabled: true,
        currency: pickOne(VALID_CURRENCIES_SERVER, rawPrice.currency, 0),
        oldPrice: cleanText(rawPrice.oldPrice, 20),
        offerPrice: cleanText(rawPrice.offerPrice, 20),
      }
    : undefined;
  const language = normalizeLang(body.language);
  const mode = cleanText(body.mode, 20) || 'create'; // 'create' | 'redesign' | 'surprise'
  const formatRaw = cleanText(body.format, 12);
  const format: 'post' | 'story' | 'youtube' =
    formatRaw === 'story' || formatRaw === 'youtube' ? formatRaw : 'post';
  const styleHint = cleanText(body.styleHint, 140);
  const hasPhoto = Boolean(body.hasPhoto);
  const previousThemeName = cleanText(body.previousThemeName, 60);
  const seed = Number.isFinite(Number(body.seed)) ? Number(body.seed) : crypto.randomInt(1, 99999);

  if (mode !== 'surprise' && offerText.length < 2) {
    res.status(400).json({ error: 'Please type a few words about your offer or product.' });
    return;
  }

  const effectiveOffer =
    offerText.length >= 2
      ? offerText
      : `Trending Daily Special Offer${businessType ? ` for ${businessType}` : ''}${productName ? ` — ${productName}` : ''}`;

  const avoidLine = previousThemeName
    ? `IMPORTANT: Do NOT reuse the previous visual theme "${previousThemeName}". Pick a completely different color palette, layoutStyle, decorStyle, and fontPair for fresh visual variety.`
    : '';

  const surpriseInstruction =
    mode === 'surprise'
      ? 'This is SURPRISE ME Magic Mode: invent an irresistible, trending seasonal campaign idea and ultra-catchy headline for this business.'
      : mode === 'redesign'
      ? 'This is AUTO-REFRESH HIGH-CTR DESIGN mode: keep the topic accurate, but dramatically reimagine the layout, bold color contrast, badge style, and headline phrasing for maximum click-through rate.'
      : 'Create a bold, scroll-stopping studio poster design and high-converting social media copy.';

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are an award-winning retail graphic designer and social media copywriter. You produce structured visual design systems (guaranteed high WCAG contrast between primaryText and bgStart/bgMid/bgEnd, rich modern palettes — avoid boring generic purple unless suited to luxury fragrance) and catchy captions for Instagram, WhatsApp Status, and TikTok. Never invent fake prices or phone numbers not provided.',
      input: [
        `Offer / Product: "${effectiveOffer}"`,
        businessType ? `Business Category: "${businessType}"` : '',
        productName ? `Product / Service Name: "${productName}"` : '',
        shopName ? `Shop / Brand Name: "${shopName}"` : 'Shop Name: (not specified)',
        phone ? `Phone/WhatsApp: "${phone}"` : 'Phone/WhatsApp: (not specified)',
        location ? `Shop Location: "${location}"` : '',
        priceTag?.offerPrice
          ? `Price Tag: ${priceTag.oldPrice ? `was ${priceTag.currency} ${priceTag.oldPrice}, ` : ''}now ${priceTag.currency} ${priceTag.offerPrice}`
          : '',
        brandColor
          ? `Preferred Brand Accent Color: "${brandColor}" — use this exact hex as palette.accent (or very closely harmonious) and ensure high-contrast accentText.`
          : '',
        `Has uploaded product photo: ${hasPhoto ? 'YES' : 'NO (design will use bold typographic & decorative hero card)'}`,
        `Target Format: ${format === 'youtube' ? 'YouTube Thumbnail (1280x720, 16:9 high-CTR bold headline, ultra-punchy 2-4 words)' : format === 'story' ? 'Instagram Story (1080x1920)' : 'Instagram Post (1080x1080)'}`,
        styleHint ? `Requested Trending Style Direction: "${styleHint}"` : '',
        `Target Language for ALL text fields (kicker, headline, subheadline, badgeText, ctaText, captions, youtube): ${LANG_LABEL[language]}`,
        `Creative variation seed: ${seed}`,
        surpriseInstruction,
        avoidLine,
        'Choose harmonious, high-contrast 6-digit hex colors. For light backgrounds use dark ink (#0F172A, #1C1917, #111827) for primaryText. For dark or rich saturated backgrounds use crisp light ink (#FFFFFF, #F8FAFC, #FEF3C7) for primaryText. Make sure badge accentText contrasts sharply with accent.',
        'Allowed layoutStyle: editorial-split, bold-banner, luxury-frame, diagonal-energy, arch-showcase, minimal-studio, pop-stamp, spotlight-card.',
        'Allowed backgroundType: gradient-mesh, linear-diagonal, radial-spotlight, duotone-split, textured-dark.',
        'Allowed fontPair: modern-bold, luxury-serif, condensed-impact, editorial-clean.',
        'Allowed badgeStyle: pill-glow, corner-ribbon, stamp-circle, ribbon-bar, outlined-tag.',
        'Allowed decorStyle: geometric-arcs, confetti-burst, botanical-lines, luxury-frame, radial-rays, grid-dots, floating-orbs, corner-brackets.',
        'Allowed frameStyle: arch, rounded-card, circle-spotlight, polaroid, full-bleed-overlay.',
        'Keep headline punchy (2-6 words), kicker short (2-4 words), subheadline 5-12 words, badgeText very short (1-3 words like "20% OFF" or "NEW"), ctaText 2-4 words.',
        'Also generate a high-CTR SEO-friendly YouTube package: youtube.title (50-70 chars, curiosity/benefit hook with search keywords), youtube.titleVariations (array of 3 distinct high-CTR clickable YouTube video titles 45-70 chars each), youtube.description (engaging 2-3 short paragraphs with call-to-action and shop contact if provided, zero fabricated details), and youtube.hashtags (array of 8-12 concise trending #hashtags relevant to the product/offer/language).',
      ]
        .filter(Boolean)
        .join('\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            design: {
              type: 'object',
              properties: {
                themeName: { type: 'string' },
                layoutStyle: { type: 'string' },
                backgroundType: { type: 'string' },
                fontPair: { type: 'string' },
                badgeStyle: { type: 'string' },
                decorStyle: { type: 'string' },
                frameStyle: { type: 'string' },
                textAlign: { type: 'string' },
                palette: {
                  type: 'object',
                  properties: {
                    bgStart: { type: 'string' },
                    bgMid: { type: 'string' },
                    bgEnd: { type: 'string' },
                    primaryText: { type: 'string' },
                    secondaryText: { type: 'string' },
                    accent: { type: 'string' },
                    accentText: { type: 'string' },
                    surfaceTint: { type: 'string' },
                    borderColor: { type: 'string' },
                  },
                  required: [
                    'bgStart',
                    'bgMid',
                    'bgEnd',
                    'primaryText',
                    'secondaryText',
                    'accent',
                    'accentText',
                    'surfaceTint',
                    'borderColor',
                  ],
                },
              },
              required: [
                'themeName',
                'layoutStyle',
                'backgroundType',
                'fontPair',
                'badgeStyle',
                'decorStyle',
                'frameStyle',
                'textAlign',
                'palette',
              ],
            },
            poster: {
              type: 'object',
              properties: {
                kicker: { type: 'string' },
                headline: { type: 'string' },
                subheadline: { type: 'string' },
                badgeText: { type: 'string' },
                ctaText: { type: 'string' },
              },
              required: ['kicker', 'headline', 'subheadline', 'badgeText', 'ctaText'],
            },
            captions: {
              type: 'object',
              properties: {
                instagram: { type: 'string' },
                whatsapp: { type: 'string' },
                tiktok: { type: 'string' },
              },
              required: ['instagram', 'whatsapp', 'tiktok'],
            },
            youtube: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                titleVariations: {
                  type: 'array',
                  items: { type: 'string' },
                },
                description: { type: 'string' },
                hashtags: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
              required: ['title', 'titleVariations', 'description', 'hashtags'],
            },
          },
          required: ['design', 'poster', 'captions', 'youtube'],
        },
      },
    });

    const parsed = parseJsonSafe(interaction.output_text);
    if (!parsed) {
      throw new Error('Could not parse poster design from AI response.');
    }

    const rawDesign = (parsed.design || {}) as Record<string, unknown>;
    const rawPalette = (rawDesign.palette || {}) as Record<string, unknown>;
    const rawPoster = (parsed.poster || {}) as Record<string, unknown>;
    const rawCaptions = (parsed.captions || {}) as Record<string, unknown>;
    const rawYoutube = (parsed.youtube || {}) as Record<string, unknown>;
    const rawHashtags = Array.isArray(rawYoutube.hashtags) ? rawYoutube.hashtags : [];
    const hashtags = rawHashtags
      .map((tag) => cleanText(tag, 40).replace(/\s+/g, ''))
      .filter(Boolean)
      .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
      .slice(0, 15);
    const titleVariations = (
      Array.isArray(rawYoutube.titleVariations) ? rawYoutube.titleVariations : []
    )
      .map((t) => cleanText(t, 100))
      .filter(Boolean)
      .slice(0, 3);

    const result = {
      id: `poster_${Date.now()}_${crypto.randomInt(100, 999)}`,
      createdAt: new Date().toISOString(),
      language,
      offerInput: effectiveOffer,
      businessType: businessType || undefined,
      productName: productName || undefined,
      shopName,
      phone,
      location,
      brandColor: brandColor || undefined,
      templateId: templateId || undefined,
      mockupId,
      priceTag,
      design: {
        themeName: cleanText(rawDesign.themeName, 60) || 'Studio Signature',
        layoutStyle: pickOne(VALID_LAYOUTS, rawDesign.layoutStyle, seed),
        backgroundType: pickOne(VALID_BG_TYPES, rawDesign.backgroundType, seed + 1),
        fontPair: pickOne(VALID_FONT_PAIRS, rawDesign.fontPair, seed + 2),
        badgeStyle: pickOne(VALID_BADGE_STYLES, rawDesign.badgeStyle, seed + 3),
        decorStyle: pickOne(VALID_DECOR_STYLES, rawDesign.decorStyle, seed + 4),
        frameStyle: pickOne(VALID_FRAME_STYLES, rawDesign.frameStyle, seed + 5),
        textAlign: rawDesign.textAlign === 'start' ? 'start' : 'center',
        palette: {
          bgStart: isHexColor(rawPalette.bgStart) ? rawPalette.bgStart : '#0F172A',
          bgMid: isHexColor(rawPalette.bgMid) ? rawPalette.bgMid : '#1E293B',
          bgEnd: isHexColor(rawPalette.bgEnd) ? rawPalette.bgEnd : '#020617',
          primaryText: isHexColor(rawPalette.primaryText) ? rawPalette.primaryText : '#FFFFFF',
          secondaryText: isHexColor(rawPalette.secondaryText) ? rawPalette.secondaryText : '#CBD5E1',
          accent: brandColor || (isHexColor(rawPalette.accent) ? rawPalette.accent : '#E11D48'),
          accentText: isHexColor(rawPalette.accentText) ? rawPalette.accentText : '#FFFFFF',
          surfaceTint: isHexColor(rawPalette.surfaceTint) ? rawPalette.surfaceTint : '#1E293B',
          borderColor: isHexColor(rawPalette.borderColor) ? rawPalette.borderColor : '#334155',
        },
      },
      poster: {
        kicker: cleanText(rawPoster.kicker, 50) || 'SPECIAL OFFER',
        headline: cleanText(rawPoster.headline, 80) || effectiveOffer.slice(0, 48),
        subheadline: cleanText(rawPoster.subheadline, 140) || 'Available today while stocks last.',
        badgeText: cleanText(rawPoster.badgeText, 24) || 'HOT DEAL',
        ctaText: cleanText(rawPoster.ctaText, 40) || 'Order Now',
      },
      captions: {
        instagram: cleanText(rawCaptions.instagram, 1200) || effectiveOffer,
        whatsapp: cleanText(rawCaptions.whatsapp, 600) || effectiveOffer,
        tiktok: cleanText(rawCaptions.tiktok, 800) || effectiveOffer,
      },
      youtube: {
        title:
          cleanText(rawYoutube.title, 100) ||
          titleVariations[0] ||
          cleanText(rawPoster.headline, 100) ||
          effectiveOffer.slice(0, 70),
        titleVariations:
          titleVariations.length > 0
            ? titleVariations
            : [cleanText(rawYoutube.title, 100) || effectiveOffer.slice(0, 70)],
        description: cleanText(rawYoutube.description, 2000) || effectiveOffer,
        hashtags,
      },
    };

    res.json(result);
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Generate YouTube SEO metadata on demand for existing/saved posters
app.post('/api/youtube-seo', async (req: Request, res: Response) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
    });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const offerText = cleanText(body.offerText, 240);
  const headline = cleanText(body.headline, 100);
  const shopName = cleanText(body.shopName, 80);
  const phone = cleanText(body.phone, 40);
  const location = cleanText(body.location, 80);
  const language = normalizeLang(body.language);

  const topic = offerText || headline;
  if (topic.length < 2) {
    res.status(400).json({ error: 'Please enter your offer or video topic first.' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are a YouTube growth and SEO specialist helping small businesses maximize video click-through rate and search discovery. Never invent prices or phone numbers not provided.',
      input: [
        `Topic / Offer: "${topic}"`,
        headline ? `Thumbnail Headline: "${headline}"` : '',
        shopName ? `Shop / Channel Name: "${shopName}"` : '',
        phone ? `Contact / WhatsApp: "${phone}"` : '',
        location ? `Location: "${location}"` : '',
        `Target Language for ALL output fields: ${LANG_LABEL[language]}`,
        'Return an SEO-friendly YouTube Video Title (50-70 characters, punchy and clickable), titleVariations (array of 3 distinct high-CTR clickable YouTube video title variations 45-70 chars each), an engaging Description (2-3 short paragraphs with CTA and contact details if given), and 8-12 trending #hashtags.',
      ]
        .filter(Boolean)
        .join('\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            titleVariations: {
              type: 'array',
              items: { type: 'string' },
            },
            description: { type: 'string' },
            hashtags: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['title', 'titleVariations', 'description', 'hashtags'],
        },
      },
    });

    const parsed = parseJsonSafe(interaction.output_text);
    if (!parsed) {
      throw new Error('Could not parse YouTube SEO from AI response.');
    }

    const hashtags = (Array.isArray(parsed.hashtags) ? parsed.hashtags : [])
      .map((tag) => cleanText(tag, 40).replace(/\s+/g, ''))
      .filter(Boolean)
      .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
      .slice(0, 15);
    const titleVariations = (
      Array.isArray(parsed.titleVariations) ? parsed.titleVariations : []
    )
      .map((t) => cleanText(t, 100))
      .filter(Boolean)
      .slice(0, 3);

    res.json({
      youtube: {
        title: cleanText(parsed.title, 100) || titleVariations[0] || topic.slice(0, 70),
        titleVariations:
          titleVariations.length > 0
            ? titleVariations
            : [cleanText(parsed.title, 100) || topic.slice(0, 70)],
        description: cleanText(parsed.description, 2000) || topic,
        hashtags,
      },
    });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// AI Offer Copy Enhancer — polish rough notes into high-converting promotional copy
app.post('/api/polish-offer', async (req: Request, res: Response) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
    });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const offerText = cleanText(body.offerText, 240);
  const shopName = cleanText(body.shopName, 80);
  const location = cleanText(body.location, 80);
  const language = normalizeLang(body.language);

  if (offerText.length < 2) {
    res.status(400).json({ error: 'Type a few rough notes about your offer first.' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are a top retail conversion copywriter. Turn rough, messy shop notes into crisp, high-converting promotional offer text ready for a social media poster. Never invent fake prices, discounts, or dates not implied by the user.',
      input: [
        `Rough notes: "${offerText}"`,
        shopName ? `Shop Name: "${shopName}"` : '',
        location ? `Location: "${location}"` : '',
        `Target Language: ${LANG_LABEL[language]}`,
        'Return polished (1 punchy, ready-to-use promotional offer sentence of 6-16 words) and alternatives (array of 2 distinct catchy alternative versions of 6-16 words each). Keep everything in the target language.',
      ]
        .filter(Boolean)
        .join('\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            polished: { type: 'string' },
            alternatives: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['polished', 'alternatives'],
        },
      },
    });

    const parsed = parseJsonSafe(interaction.output_text);
    const polished = cleanText(parsed?.polished, 200);
    const alternatives = (Array.isArray(parsed?.alternatives) ? parsed.alternatives : [])
      .map((s) => cleanText(s, 200))
      .filter(Boolean)
      .slice(0, 2);

    if (!polished) {
      throw new Error('Could not polish offer text. Please try again.');
    }

    res.json({ polished, alternatives });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Public License Verification
app.post('/api/licenses/verify', (req: Request, res: Response) => {
  const key = cleanText((req.body || {}).key, 40).toUpperCase();
  if (!key) {
    res.status(400).json({ valid: false, reason: 'Please enter a license key.' });
    return;
  }

  const store = readStore();
  const found = store.licenses.find((l) => l.key.toUpperCase() === key);
  if (!found) {
    res.status(200).json({ valid: false, reason: 'License key not found.' });
    return;
  }
  if (found.revoked) {
    res.status(200).json({ valid: false, reason: 'This license key has been revoked.' });
    return;
  }
  if (new Date(found.expiresAt).getTime() <= Date.now()) {
    res.status(200).json({
      valid: false,
      businessName: found.businessName,
      expiresAt: found.expiresAt,
      reason: 'This license key has expired.',
    });
    return;
  }

  res.json({
    valid: true,
    key: found.key,
    businessName: found.businessName,
    expiresAt: found.expiresAt,
    planDays: found.planDays,
  });
});

// Admin Auth Status (public, non-sensitive)
app.get('/api/admin/status', (_req: Request, res: Response) => {
  const envPass = getEnvAdminPassword();
  if (envPass.length > 0) {
    res.json({ configured: true, mode: 'env' });
    return;
  }
  const store = readStore();
  if (store.adminAuth) {
    res.json({ configured: true, mode: 'claimed' });
    return;
  }
  res.json({ configured: false, mode: 'unclaimed' });
});

// First-run one-time admin passcode claim (only active when ADMIN_PASSWORD env is unset and no hash exists)
app.post('/api/admin/claim', (req: Request, res: Response) => {
  if (getEnvAdminPassword().length > 0) {
    res.status(409).json({ error: 'Admin password is managed by server environment.' });
    return;
  }
  const store = readStore();
  if (store.adminAuth) {
    res.status(409).json({ error: 'Admin passcode has already been claimed. Please sign in.' });
    return;
  }
  const password = String((req.body || {}).password || '').trim();
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Choose a passcode between 6 and 128 characters.' });
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPasswordScrypt(password, salt).toString('hex');
  store.adminAuth = {
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };
  writeStore(store);

  const token = createAdminToken();
  res.status(201).json({ token, mode: 'claimed' });
});

// Admin Login
app.post('/api/admin/login', (req: Request, res: Response) => {
  const password = String((req.body || {}).password || '').trim();
  if (!password) {
    res.status(400).json({ error: 'Please enter the admin password.' });
    return;
  }

  const envPass = getEnvAdminPassword();
  if (envPass.length > 0) {
    if (!verifyPasswordConstantTime(password, envPass)) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }
    res.json({ token: createAdminToken(), mode: 'env' });
    return;
  }

  const store = readStore();
  if (!store.adminAuth) {
    res.status(400).json({ error: 'Admin passcode not set up yet. Please claim it first.' });
    return;
  }
  if (!verifyPasswordScrypt(password, store.adminAuth)) {
    res.status(401).json({ error: 'Incorrect admin password.' });
    return;
  }
  res.json({ token: createAdminToken(), mode: 'claimed' });
});

// Protected Admin License CRUD
app.get('/api/admin/licenses', requireAdmin, (_req: Request, res: Response) => {
  const store = readStore();
  res.json({ licenses: store.licenses });
});

app.post('/api/admin/licenses', requireAdmin, (req: Request, res: Response) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const businessName = cleanText(body.businessName, 100);
  const notes = cleanText(body.notes, 200);
  const planDays = Number(body.planDays) === 365 ? 365 : 30;

  if (businessName.length < 2) {
    res.status(400).json({ error: 'Please enter a business name.' });
    return;
  }

  const store = readStore();
  let key = generateLicenseKey();
  while (store.licenses.some((l) => l.key === key)) {
    key = generateLicenseKey();
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + planDays * 24 * 60 * 60 * 1000).toISOString();

  const record: LicenseRecord = {
    key,
    businessName,
    planDays,
    createdAt: now.toISOString(),
    expiresAt,
    revoked: false,
    notes,
  };

  store.licenses.unshift(record);
  writeStore(store);

  res.status(201).json({ license: record });
});

app.patch('/api/admin/licenses/:key', requireAdmin, (req: Request, res: Response) => {
  const keyParam = cleanText(req.params.key, 40).toUpperCase();
  const body = (req.body || {}) as Record<string, unknown>;
  const store = readStore();
  const target = store.licenses.find((l) => l.key.toUpperCase() === keyParam);

  if (!target) {
    res.status(404).json({ error: 'License key not found.' });
    return;
  }

  if (typeof body.revoked === 'boolean') {
    target.revoked = body.revoked;
  }

  if (typeof body.extendDays === 'number' && Number.isFinite(body.extendDays)) {
    const days = Math.max(1, Math.min(730, Math.round(body.extendDays)));
    const baseMs = Math.max(Date.now(), new Date(target.expiresAt).getTime());
    target.expiresAt = new Date(baseMs + days * 24 * 60 * 60 * 1000).toISOString();
    target.planDays = days;
  }

  writeStore(store);
  res.json({ license: target });
});

app.delete('/api/admin/licenses/:key', requireAdmin, (req: Request, res: Response) => {
  const keyParam = cleanText(req.params.key, 40).toUpperCase();
  const store = readStore();
  const next = store.licenses.filter((l) => l.key.toUpperCase() !== keyParam);
  if (next.length === store.licenses.length) {
    res.status(404).json({ error: 'License key not found.' });
    return;
  }
  store.licenses = next;
  writeStore(store);
  res.json({ deleted: true });
});

async function startServer(): Promise<void> {
  ensureStoreFile();

  if (process.env.NODE_ENV !== 'production') {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-hmr-ws-client',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('vite/dist/client/client.mjs')) {
              return code
                .replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* HMR WebSocket disabled */'
                )
                .replace(
                  'else throw new SendBeforeConnectError("send was called before connect");',
                  'else return;'
                )
                .replace(
                  'else throw new SendBeforeConnectError("invoke was called before connect");',
                  'else return;'
                );
            }
            return null;
          },
        },
      ],
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Poster Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
