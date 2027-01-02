import { findLanguageMeta } from '../types';
import type {
  DynamicVisualSpec,
  GeneratedPoster,
  Language,
  MockupId,
  PosterFormat,
  PosterPalette,
  PriceTagInfo,
  YouTubeCornerBadge,
} from '../types';
import {
  drawMockupLabelOnCover,
  renderDynamicVisualCanvas,
  renderGiftBoxMockupCanvas,
} from './canvasVisuals';
import { ensureFontsReadyOnce, loadImageCached } from './imagePerformance';

export interface RenderPosterOptions {
  poster: GeneratedPoster;
  format: PosterFormat;
  photoUrl: string | null;
  photoUrls?: string[];
  photoLabels?: Record<string, string>;
  logoUrl: string | null;
  isPro: boolean;
  mockupId?: MockupId | null;
  dynamicVisual?: DynamicVisualSpec | null;
  priceTag?: PriceTagInfo;
  ytCornerBadge?: YouTubeCornerBadge;
  ytSpotlightGlow?: boolean;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 15, g: 23, b: 42 };
  const n = parseInt(clean, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = luminance(hexA);
  const l2 = luminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function ensureReadablePalette(raw: PosterPalette): PosterPalette {
  const bgLum = luminance(raw.bgMid);
  let primaryText = raw.primaryText;
  if (contrastRatio(primaryText, raw.bgMid) < 4.2) {
    primaryText = bgLum > 0.45 ? '#0F172A' : '#FFFFFF';
  }
  let secondaryText = raw.secondaryText;
  if (contrastRatio(secondaryText, raw.bgMid) < 3.0) {
    secondaryText = bgLum > 0.45 ? '#334155' : '#E2E8F0';
  }
  let accentText = raw.accentText;
  if (contrastRatio(accentText, raw.accent) < 3.8) {
    accentText = luminance(raw.accent) > 0.48 ? '#0F172A' : '#FFFFFF';
  }
  return {
    ...raw,
    primaryText,
    secondaryText,
    accentText,
  };
}

function getFontStack(pair: string, lang: Language, role: 'display' | 'body'): string {
  switch (lang) {
    case 'ar':
    case 'fa':
    case 'ps':
    case 'sd':
      return '"Cairo", "Noto Naskh Arabic", "Plus Jakarta Sans", sans-serif';
    case 'ur':
      return '"Noto Naskh Arabic", "Cairo", "Plus Jakarta Sans", sans-serif';
    case 'he':
      return '"Noto Sans Hebrew", "Plus Jakarta Sans", sans-serif';
    case 'ml':
      return '"Noto Sans Malayalam", "Plus Jakarta Sans", sans-serif';
    case 'hi':
    case 'mr':
    case 'ne':
      return '"Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    case 'ta':
      return '"Noto Sans Tamil", "Plus Jakarta Sans", sans-serif';
    case 'kn':
      return '"Noto Sans Kannada", "Plus Jakarta Sans", sans-serif';
    case 'te':
      return '"Noto Sans Telugu", "Plus Jakarta Sans", sans-serif';
    case 'bn':
      return '"Noto Sans Bengali", "Plus Jakarta Sans", sans-serif';
    case 'gu':
      return '"Noto Sans Gujarati", "Plus Jakarta Sans", sans-serif';
    case 'pa':
      return '"Noto Sans Gurmukhi", "Plus Jakarta Sans", sans-serif';
    case 'si':
      return '"Noto Sans Sinhala", "Plus Jakarta Sans", sans-serif';
    case 'zh':
    case 'zh-tw':
      return '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", "Plus Jakarta Sans", sans-serif';
    case 'ja':
      return '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", "Plus Jakarta Sans", sans-serif';
    case 'ko':
      return '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Plus Jakarta Sans", sans-serif';
    case 'th':
      return '"Noto Sans Thai", "Plus Jakarta Sans", sans-serif';
    default:
      break;
  }
  if (role === 'body') {
    return '"Plus Jakarta Sans", system-ui, sans-serif';
  }
  switch (pair) {
    case 'luxury-serif':
      return '"Fraunces", Georgia, serif';
    case 'condensed-impact':
      return '"Oswald", "Bricolage Grotesque", sans-serif';
    case 'editorial-clean':
      return '"Plus Jakarta Sans", system-ui, sans-serif';
    default:
      return '"Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
  }
}

const INDIC_LANGS = new Set(['ml', 'hi', 'mr', 'ne', 'ta', 'kn', 'te', 'bn', 'gu', 'pa', 'si']);

function isIndicScript(lang: Language): boolean {
  return INDIC_LANGS.has(lang);
}

function isRtlLanguage(lang: Language): boolean {
  return findLanguageMeta(lang).dir === 'rtl';
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return loadImageCached(src, 3000);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function archPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        current = rest;
        break;
      }
    }
  }
  lines.push(current);

  // Truncate final line only if wildly overflowing
  if (lines.length > 0 && ctx.measureText(lines[lines.length - 1]).width > maxWidth * 1.15) {
    let last = lines[lines.length - 1];
    while (last.length > 4 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trim();
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines.slice(0, maxLines);
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  bgType: string,
  p: PosterPalette
) {
  ctx.save();
  if (bgType === 'radial-spotlight') {
    const grad = ctx.createRadialGradient(W * 0.5, H * 0.38, W * 0.08, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
    grad.addColorStop(0, p.bgStart);
    grad.addColorStop(0.55, p.bgMid);
    grad.addColorStop(1, p.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else if (bgType === 'duotone-split') {
    ctx.fillStyle = p.bgStart;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = p.bgEnd;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.58);
    ctx.lineTo(W, H * 0.44);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    const glow = ctx.createRadialGradient(W * 0.82, H * 0.2, 20, W * 0.82, H * 0.2, W * 0.55);
    glow.addColorStop(0, rgba(p.accent, 0.26));
    glow.addColorStop(1, rgba(p.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  } else if (bgType === 'gradient-mesh') {
    const base = ctx.createLinearGradient(0, 0, W, H);
    base.addColorStop(0, p.bgStart);
    base.addColorStop(0.5, p.bgMid);
    base.addColorStop(1, p.bgEnd);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    const blob1 = ctx.createRadialGradient(W * 0.16, H * 0.18, 20, W * 0.16, H * 0.18, W * 0.55);
    blob1.addColorStop(0, rgba(p.accent, 0.34));
    blob1.addColorStop(1, rgba(p.accent, 0));
    ctx.fillStyle = blob1;
    ctx.fillRect(0, 0, W, H);

    const blob2 = ctx.createRadialGradient(W * 0.88, H * 0.82, 20, W * 0.88, H * 0.82, W * 0.6);
    blob2.addColorStop(0, rgba(p.bgStart, 0.5));
    blob2.addColorStop(1, rgba(p.bgStart, 0));
    ctx.fillStyle = blob2;
    ctx.fillRect(0, 0, W, H);
  } else if (bgType === 'textured-dark') {
    const base = ctx.createLinearGradient(0, 0, W * 0.4, H);
    base.addColorStop(0, p.bgStart);
    base.addColorStop(0.55, p.bgMid);
    base.addColorStop(1, p.bgEnd);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    const spot = ctx.createRadialGradient(W * 0.5, H * 0.34, 40, W * 0.5, H * 0.34, W * 0.72);
    spot.addColorStop(0, rgba(p.accent, 0.2));
    spot.addColorStop(1, rgba(p.accent, 0));
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);
  } else {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, p.bgStart);
    grad.addColorStop(0.52, p.bgMid);
    grad.addColorStop(1, p.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle print grain for studio depth
  ctx.fillStyle = luminance(p.bgMid) > 0.5 ? 'rgba(15,23,42,0.025)' : 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 420; i++) {
    const x = ((i * 733) % 1000) / 1000 * W;
    const y = ((i * 1973) % 1000) / 1000 * H;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}

function drawDecorations(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  decor: string,
  p: PosterPalette
) {
  ctx.save();
  const isLight = luminance(p.bgMid) > 0.5;
  const subtleStroke = isLight ? rgba(p.primaryText, 0.12) : rgba(p.primaryText, 0.14);

  switch (decor) {
    case 'geometric-arcs': {
      ctx.strokeStyle = rgba(p.accent, 0.28);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(W * 0.94, H * 0.12, 220, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = subtleStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W * 0.94, H * 0.12, 290, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(p.accent, 0.2);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W * 0.05, H * 0.88, 190, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'luxury-frame': {
      ctx.strokeStyle = rgba(p.accent, 0.55);
      ctx.lineWidth = 3;
      ctx.strokeRect(36, 36, W - 72, H - 72);
      ctx.strokeStyle = subtleStroke;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(52, 52, W - 104, H - 104);
      break;
    }
    case 'corner-brackets': {
      const len = 76;
      const m = 44;
      ctx.strokeStyle = rgba(p.accent, 0.85);
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      // TL
      ctx.beginPath();
      ctx.moveTo(m, m + len);
      ctx.lineTo(m, m);
      ctx.lineTo(m + len, m);
      ctx.stroke();
      // TR
      ctx.beginPath();
      ctx.moveTo(W - m - len, m);
      ctx.lineTo(W - m, m);
      ctx.lineTo(W - m, m + len);
      ctx.stroke();
      // BL
      ctx.beginPath();
      ctx.moveTo(m, H - m - len);
      ctx.lineTo(m, H - m);
      ctx.lineTo(m + len, H - m);
      ctx.stroke();
      // BR
      ctx.beginPath();
      ctx.moveTo(W - m - len, H - m);
      ctx.lineTo(W - m, H - m);
      ctx.lineTo(W - m, H - m - len);
      ctx.stroke();
      break;
    }
    case 'grid-dots': {
      ctx.fillStyle = subtleStroke;
      for (let gx = 48; gx < W; gx += 46) {
        for (let gy = 48; gy < 280; gy += 46) {
          ctx.beginPath();
          ctx.arc(gx, gy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (let gx = W - 260; gx < W - 36; gx += 46) {
        for (let gy = H - 240; gy < H - 36; gy += 46) {
          ctx.beginPath();
          ctx.arc(gx, gy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'radial-rays': {
      ctx.translate(W * 0.5, H * 0.36);
      ctx.fillStyle = isLight ? rgba(p.accent, 0.08) : rgba('#FFFFFF', 0.05);
      for (let i = 0; i < 16; i++) {
        ctx.rotate((Math.PI * 2) / 16);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-28, -Math.max(W, H));
        ctx.lineTo(28, -Math.max(W, H));
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'confetti-burst': {
      const shapes = [
        [0.09, 0.14, 18, 8, 0.5],
        [0.91, 0.18, 22, 9, -0.4],
        [0.14, 0.42, 14, 7, -0.8],
        [0.86, 0.46, 16, 8, 0.6],
        [0.08, 0.72, 20, 9, 0.2],
        [0.92, 0.78, 18, 8, -0.5],
        [0.24, 0.11, 12, 12, 0.7],
        [0.78, 0.1, 14, 14, 0.3],
      ];
      shapes.forEach(([fx, fy, rw, rh, rot], i) => {
        ctx.save();
        ctx.translate(W * fx, H * fy);
        ctx.rotate(rot);
        ctx.fillStyle = i % 2 === 0 ? rgba(p.accent, 0.65) : subtleStroke;
        roundRectPath(ctx, -rw / 2, -rh / 2, rw, rh, 4);
        ctx.fill();
        ctx.restore();
      });
      break;
    }
    case 'botanical-lines': {
      ctx.strokeStyle = rgba(p.accent, 0.32);
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(W * 0.08, H * 0.16 + i * 26, 65 - i * 8, 18, 0.6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(W * 0.92, H * 0.8 - i * 26, 65 - i * 8, 18, -0.6, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'floating-orbs':
    default: {
      const orbs = [
        [W * 0.12, H * 0.22, 110, rgba(p.accent, 0.16)],
        [W * 0.88, H * 0.28, 86, subtleStroke],
        [W * 0.84, H * 0.78, 130, rgba(p.accent, 0.14)],
      ] as const;
      orbs.forEach(([ox, oy, rad, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ox, oy, rad, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
  }
  ctx.restore();
}

function drawBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  style: string,
  p: PosterPalette,
  fontStack: string,
  isRtl: boolean
) {
  if (!text) return;
  ctx.save();
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  const label = text.slice(0, 22);

  if (style === 'stamp-circle') {
    const r = 84;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.14);
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = rgba(p.accentText, 0.55);
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = p.accentText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 30px ${fontStack}`;
    const lines = wrapTextLines(ctx, label, r * 1.45, 2);
    if (lines.length === 1) {
      ctx.fillText(lines[0], 0, 2);
    } else {
      ctx.font = `800 26px ${fontStack}`;
      ctx.fillText(lines[0], 0, -15);
      ctx.fillText(lines[1], 0, 17);
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  ctx.font = `800 28px ${fontStack}`;
  const metrics = ctx.measureText(label);
  const padX = 34;
  const bw = Math.min(340, metrics.width + padX * 2);
  const bh = 62;
  const bx = x - bw / 2;
  const by = y - bh / 2;

  if (style === 'outlined-tag') {
    roundRectPath(ctx, bx, by, bw, bh, 14);
    ctx.fillStyle = rgba(p.bgMid, 0.72);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = p.accent;
    ctx.stroke();
    ctx.fillStyle = p.primaryText;
  } else if (style === 'ribbon-bar') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.04);
    roundRectPath(ctx, -bw / 2, -bh / 2, bw, bh, 8);
    ctx.fillStyle = p.accent;
    ctx.fill();
    ctx.fillStyle = p.accentText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 2);
    ctx.restore();
    ctx.restore();
    return;
  } else {
    ctx.shadowColor = rgba(p.accent, 0.42);
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    roundRectPath(ctx, bx, by, bw, bh, style === 'corner-ribbon' ? 12 : 999);
    ctx.fillStyle = p.accent;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = p.accentText;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 2);
  ctx.restore();
}

interface VisualRenderPayload {
  photoImgs: HTMLImageElement[];
  photoLabelsList: string[];
  mockupId: MockupId | null;
  dynamicVisual: DynamicVisualSpec | null;
  brandName: string;
  productName: string;
  displayFont: string;
  bodyFont: string;
  isRtl: boolean;
  spotlightGlow?: boolean;
}

function drawCellItemLabel(
  ctx: CanvasRenderingContext2D,
  label: string,
  cellX: number,
  cellY: number,
  cellW: number,
  cellH: number,
  bodyFont: string,
  isRtl: boolean,
  totalCount: number
) {
  const clean = label.trim();
  if (!clean) return;
  ctx.save();
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  const fontSize = totalCount >= 10 ? 13 : totalCount >= 5 ? 15 : 18;
  ctx.font = `700 ${fontSize}px ${bodyFont}`;
  const maxTextW = Math.max(40, cellW - 22);
  const pillPadX = totalCount >= 10 ? 12 : 16;
  const pillH = totalCount >= 10 ? 22 : totalCount >= 5 ? 26 : 30;
  const measured = Math.min(maxTextW, ctx.measureText(clean).width);
  const pillW = Math.min(cellW - 10, measured + pillPadX * 2);
  const pillX = cellX + (cellW - pillW) / 2;
  const pillY = cellY + cellH - pillH - (totalCount >= 10 ? 6 : 10);
  if (pillW < 28 || pillY < cellY + 4) {
    ctx.restore();
    return;
  }
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  roundRectPath(ctx, pillX, pillY, pillW, pillH, 999);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clean, cellX + cellW / 2, pillY + pillH / 2 + 0.5, pillW - 14);
  ctx.restore();
}

function drawNaturalPhotoCollage(
  ctx: CanvasRenderingContext2D,
  imgs: HTMLImageElement[],
  labels: string[],
  cx: number,
  cy: number,
  cw: number,
  ch: number,
  bodyFont: string,
  isRtl: boolean
) {
  const count = imgs.length;
  const gap = count > 9 ? 5 : count > 4 ? 6 : 8;
  ctx.save();
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  const drawCell = (img: HTMLImageElement, idx: number, x: number, y: number, w: number, h: number) => {
    drawCoverImage(ctx, img, x, y, w, h);
    const lbl = labels[idx] || '';
    if (lbl && count > 1) {
      drawCellItemLabel(ctx, lbl, x, y, w, h, bodyFont, isRtl, count);
    }
  };

  if (count === 1) {
    drawCell(imgs[0], 0, cx, cy, cw, ch);
  } else if (count === 2) {
    // Crisp balanced 2-photo side-by-side combo showcase
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx, cy, cw, ch);
    const eachW = (cw - gap) / 2;
    drawCell(imgs[isRtl ? 1 : 0], isRtl ? 1 : 0, cx, cy, eachW, ch);
    drawCell(imgs[isRtl ? 0 : 1], isRtl ? 0 : 1, cx + eachW + gap, cy, eachW, ch);
  } else if (count === 3) {
    // Studio 3-photo editorial bento collage (large hero + 2 crisp stacked items)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx, cy, cw, ch);
    if (cw >= ch * 1.05) {
      const mainW = Math.round((cw - gap) * 0.58);
      const sideW = cw - gap - mainW;
      const halfH = (ch - gap) / 2;
      const mainX = isRtl ? cx + sideW + gap : cx;
      const sideX = isRtl ? cx : cx + mainW + gap;
      drawCell(imgs[0], 0, mainX, cy, mainW, ch);
      drawCell(imgs[1], 1, sideX, cy, sideW, halfH);
      drawCell(imgs[2], 2, sideX, cy + halfH + gap, sideW, halfH);
    } else {
      const topH = Math.round((ch - gap) * 0.56);
      const botH = ch - gap - topH;
      const halfW = (cw - gap) / 2;
      drawCell(imgs[0], 0, cx, cy, cw, topH);
      drawCell(imgs[isRtl ? 2 : 1], isRtl ? 2 : 1, cx, cy + topH + gap, halfW, botH);
      drawCell(imgs[isRtl ? 1 : 2], isRtl ? 1 : 2, cx + halfW + gap, cy + topH + gap, halfW, botH);
    }
  } else {
    // Smart responsive auto-grid collage for ANY number of photos (4, 5, 6, 9, 12, 20+)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx, cy, cw, ch);

    const ratio = Math.max(0.5, cw / Math.max(1, ch));
    let cols: number;
    if (count === 4) {
      cols = 2;
    } else if (count <= 6) {
      cols = ratio >= 0.95 ? 3 : 2;
    } else if (count <= 9) {
      cols = 3;
    } else {
      cols = Math.max(2, Math.min(6, Math.ceil(Math.sqrt(count * ratio))));
    }
    const rows = Math.ceil(count / cols);
    const cellH = (ch - gap * (rows - 1)) / rows;

    let imgIdx = 0;
    for (let r = 0; r < rows; r++) {
      const remaining = count - imgIdx;
      // Balance the final row by expanding cells across the full width (zero orphan gaps)
      const itemsInRow = r === rows - 1 ? remaining : cols;
      const cellW = (cw - gap * (itemsInRow - 1)) / itemsInRow;
      const y = cy + r * (cellH + gap);

      for (let c = 0; c < itemsInRow; c++) {
        const colPos = isRtl ? itemsInRow - 1 - c : c;
        const x = cx + colPos * (cellW + gap);
        drawCell(imgs[imgIdx], imgIdx, x, y, cellW, cellH);
        imgIdx++;
      }
    }
  }
  ctx.restore();
}

function drawSubjectVisual(
  ctx: CanvasRenderingContext2D,
  visual: VisualRenderPayload,
  x: number,
  y: number,
  w: number,
  h: number,
  frameStyle: string,
  p: PosterPalette
) {
  const {
    photoImgs,
    photoLabelsList,
    mockupId,
    dynamicVisual,
    brandName,
    productName,
    displayFont,
    bodyFont,
    isRtl,
    spotlightGlow,
  } = visual;

  ctx.save();
  // Optional YouTube Subject Spotlight Glow
  if (spotlightGlow) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const halo = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.14, cx, cy, Math.max(w, h) * 0.78);
    halo.addColorStop(0, rgba(p.accent, 0.72));
    halo.addColorStop(0.55, rgba(p.accent, 0.25));
    halo.addColorStop(1, rgba(p.accent, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(cx - w, cy - h, w * 2, h * 2);
  }

  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;

  const paintContent = (cx: number, cy: number, cw: number, ch: number) => {
    if (photoImgs.length > 0) {
      // Draw ANY number of photos in TRUE, NATURAL, VIBRANT colors — zero color tint overlay
      drawNaturalPhotoCollage(ctx, photoImgs, photoLabelsList, cx, cy, cw, ch, bodyFont, isRtl);

      if (photoImgs.length === 1 && mockupId && mockupId !== 'gift-box') {
        drawMockupLabelOnCover(
          ctx,
          mockupId,
          photoImgs[0].width,
          photoImgs[0].height,
          cx,
          cy,
          cw,
          ch,
          brandName,
          productName,
          displayFont,
          bodyFont,
          isRtl
        );
      }
    } else if (mockupId === 'gift-box') {
      renderGiftBoxMockupCanvas(ctx, cx, cy, cw, ch, brandName, productName, p.accent, displayFont, bodyFont, isRtl);
    } else if (dynamicVisual) {
      renderDynamicVisualCanvas(ctx, cx, cy, cw, ch, dynamicVisual, brandName, productName, displayFont, bodyFont, isRtl);
    }
  };

  if (frameStyle === 'polaroid') {
    const pad = 18;
    const bottomPad = 42;
    roundRectPath(ctx, x, y, w, h, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save();
    roundRectPath(ctx, x + pad, y + pad, w - pad * 2, h - pad - bottomPad, 12);
    ctx.clip();
    paintContent(x + pad, y + pad, w - pad * 2, h - pad - bottomPad);
    ctx.restore();
  } else if (frameStyle === 'circle-spotlight') {
    const size = Math.min(w, h);
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 - 10, 0, Math.PI * 2);
    ctx.clip();
    paintContent(cx - size / 2 + 10, cy - size / 2 + 10, size - 20, size - 20);
    ctx.restore();
    ctx.strokeStyle = rgba(p.accent, 0.72);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 + 12, 0, Math.PI * 2);
    ctx.stroke();
  } else if (frameStyle === 'arch') {
    archPath(ctx, x, y, w, h);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save();
    archPath(ctx, x + 8, y + 8, w - 16, h - 16);
    ctx.clip();
    paintContent(x + 8, y + 8, w - 16, h - 16);
    ctx.restore();
    ctx.strokeStyle = rgba(p.accent, 0.75);
    ctx.lineWidth = 5;
    archPath(ctx, x, y, w, h);
    ctx.stroke();
  } else {
    // Crisp white gallery rim frame so natural photo colors pop against any background
    roundRectPath(ctx, x, y, w, h, 32);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save();
    roundRectPath(ctx, x + 6, y + 6, w - 12, h - 12, 26);
    ctx.clip();
    paintContent(x + 6, y + 6, w - 12, h - 12);
    ctx.restore();
    ctx.strokeStyle = rgba(p.accent, 0.45);
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, x, y, w, h, 32);
    ctx.stroke();
  }
  // Clean auto-positioned Product Name label strip along the bottom edge (for single photo or unlabeled collage)
  const trimmedProd = productName.trim();
  const hasCellLabels = photoImgs.length > 1 && photoLabelsList.some((l) => l.trim().length > 0);
  if (trimmedProd && photoImgs.length > 0 && !mockupId && !hasCellLabels) {
    ctx.save();
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.font = `700 22px ${bodyFont}`;
    const maxPillW = Math.min(w - 36, 460);
    const pillW = Math.min(maxPillW, ctx.measureText(trimmedProd).width + 40);
    const pillH = 42;
    const pillX = x + (w - pillW) / 2;
    const pillY = frameStyle === 'polaroid' ? y + h - pillH / 2 - 20 : y + h - pillH / 2;
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    roundRectPath(ctx, pillX, pillY, pillW, pillH, 999);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(trimmedProd, x + w / 2, pillY + pillH / 2 + 1, pillW - 24);
    ctx.restore();
  }
  ctx.restore();
}

function drawProminentBrandHeader(
  ctx: CanvasRenderingContext2D,
  brandName: string,
  W: number,
  y: number,
  maxWidth: number,
  p: PosterPalette,
  displayFont: string,
  isRtl: boolean,
  align: 'center' | 'start' = 'center',
  anchorX?: number,
  maxSize = 54
) {
  const brand = brandName.trim();
  if (!brand) return 0;
  ctx.save();
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textBaseline = 'top';
  ctx.textAlign = align === 'center' ? 'center' : isRtl ? 'right' : 'left';
  const x = anchorX ?? W / 2;

  let fontSize = maxSize;
  const text = brand.toUpperCase();
  while (fontSize > 26) {
    ctx.font = `800 ${fontSize}px ${displayFont}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    fontSize -= 2;
  }

  ctx.fillStyle = p.primaryText;
  ctx.font = `800 ${fontSize}px ${displayFont}`;
  ctx.fillText(text, x, y, maxWidth);

  // Subtle accent underline rule for editorial prominence
  const measuredW = Math.min(maxWidth, ctx.measureText(text).width);
  const lineW = Math.min(180, Math.max(72, measuredW * 0.42));
  ctx.fillStyle = p.accent;
  const lineX =
    align === 'center' ? x - lineW / 2 : isRtl ? x - lineW : x;
  roundRectPath(ctx, lineX, y + fontSize + 10, lineW, 5, 3);
  ctx.fill();

  ctx.restore();
  return fontSize + 28;
}

function drawPriceTagBadge(
  ctx: CanvasRenderingContext2D,
  priceTag: PriceTagInfo | undefined,
  x: number,
  y: number,
  p: PosterPalette,
  displayFont: string,
  bodyFont: string,
  align: 'center' | 'start' = 'center',
  isRtl = false
) {
  if (!priceTag?.enabled) return 0;
  const offer = priceTag.offerPrice.trim();
  const old = priceTag.oldPrice.trim();
  if (!offer && !old) return 0;

  ctx.save();
  ctx.direction = 'ltr';
  const offerText = offer ? `${priceTag.currency} ${offer}` : '';
  const oldText = old ? `${priceTag.currency} ${old}` : '';

  ctx.font = `800 32px ${displayFont}`;
  const offerW = offerText ? ctx.measureText(offerText).width : 0;
  ctx.font = `600 22px ${bodyFont}`;
  const oldW = oldText ? ctx.measureText(oldText).width : 0;

  const gap = oldW > 0 && offerW > 0 ? 18 : 0;
  const padX = 28;
  const bh = 62;
  const bw = Math.min(520, offerW + oldW + gap + padX * 2);

  const bx =
    align === 'center' ? x - bw / 2 : isRtl ? x - bw : x;
  const by = y;

  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  roundRectPath(ctx, bx, by, bw, bh, 14);
  ctx.fillStyle = p.accent;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = rgba(p.accentText, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();

  let curX = bx + padX;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const midY = by + bh / 2 + 1;

  if (oldText) {
    ctx.font = `600 22px ${bodyFont}`;
    ctx.fillStyle = rgba(p.accentText, 0.72);
    ctx.fillText(oldText, curX, midY);
    const mw = ctx.measureText(oldText).width;
    ctx.strokeStyle = rgba(p.accentText, 0.9);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(curX - 3, midY);
    ctx.lineTo(curX + mw + 3, midY);
    ctx.stroke();
    curX += mw + gap;
  }

  if (offerText) {
    ctx.font = `800 32px ${displayFont}`;
    ctx.fillStyle = p.accentText;
    ctx.fillText(offerText, curX, midY);
  }

  ctx.restore();
  return bh + 18;
}

function drawYouTubeCornerBadge(
  ctx: CanvasRenderingContext2D,
  badge: YouTubeCornerBadge | undefined,
  W: number,
  isRtl: boolean,
  displayFont: string
) {
  if (!badge) return;
  ctx.save();
  ctx.direction = 'ltr';
  ctx.font = `800 24px ${displayFont}`;
  const tw = ctx.measureText(badge).width;
  const padX = 24;
  const bw = tw + padX * 2;
  const bh = 48;
  const bx = isRtl ? 42 : W - 42 - bw;
  const by = 32;

  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRectPath(ctx, bx, by, bw, bh, 12);
  ctx.fillStyle = badge === 'LIVE' ? '#DC2626' : badge === '100% FREE' ? '#059669' : '#FACC15';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.fillStyle = badge === 'NEW' || badge === 'MUST WATCH' || badge === 'EPISODE' ? '#0F172A' : '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, bx + bw / 2, by + bh / 2 + 1);
  ctx.restore();
}

export type TrendingTextStyle =
  | '3D Glassmorphism'
  | 'Editorial Swiss Grid'
  | 'Bold Gradient Mesh'
  | 'Dynamic Geometric Split'
  | 'Luxury Spotlight';

const TRENDING_TEXT_STYLES: ReadonlyArray<TrendingTextStyle> = [
  '3D Glassmorphism',
  'Editorial Swiss Grid',
  'Bold Gradient Mesh',
  'Dynamic Geometric Split',
  'Luxury Spotlight',
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Picks a fresh, auto-evolving trending graphic style for text-only posters
 * based on today's date + the poster ID so styles rotate naturally over time.
 */
export function getTrendingTextStyleName(posterId: string, themeName = ''): TrendingTextStyle {
  const dateKey = new Date().toISOString().slice(0, 10);
  const idx = hashString(`${dateKey}:${posterId}:${themeName}`) % TRENDING_TEXT_STYLES.length;
  return TRENDING_TEXT_STYLES[idx];
}

function drawNoPhotoArtCard(
  ctx: CanvasRenderingContext2D,
  W: number,
  topY: number,
  bottomY: number,
  p: PosterPalette,
  style: TrendingTextStyle
) {
  const isLight = luminance(p.bgMid) > 0.5;
  const cx = W / 2;
  const cy = (topY + bottomY) / 2;
  const cardX = W > 1100 ? 96 : 64;
  const cardW = W - cardX * 2;
  const cardH = Math.max(240, bottomY - topY);

  ctx.save();

  switch (style) {
    case '3D Glassmorphism': {
      // Glowing floating spheres behind frosted card
      const orbs = [
        [cardX + cardW * 0.14, topY + cardH * 0.22, cardW * 0.19, rgba(p.accent, 0.55)],
        [cardX + cardW * 0.88, topY + cardH * 0.78, cardW * 0.22, rgba(p.accent, 0.4)],
        [cardX + cardW * 0.76, topY + cardH * 0.16, cardW * 0.11, isLight ? 'rgba(255,255,255,0.75)' : rgba(p.primaryText, 0.18)],
      ] as const;
      orbs.forEach(([ox, oy, rad, color]) => {
        const g = ctx.createRadialGradient(ox - rad * 0.25, oy - rad * 0.25, rad * 0.08, ox, oy, rad);
        g.addColorStop(0, color);
        g.addColorStop(1, rgba(p.accent, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, oy, rad, 0, Math.PI * 2);
        ctx.fill();
      });

      // Back tilted glass slab for 3D depth
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.028);
      roundRectPath(ctx, -cardW / 2 + 12, -cardH / 2 + 14, cardW - 24, cardH - 28, 36);
      ctx.fillStyle = isLight ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.restore();

      // Main frosted glass panel
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 44;
      ctx.shadowOffsetY = 18;
      roundRectPath(ctx, cardX, topY, cardW, cardH, 36);
      const glassGrad = ctx.createLinearGradient(cardX, topY, cardX + cardW, topY + cardH);
      if (isLight) {
        glassGrad.addColorStop(0, 'rgba(255,255,255,0.76)');
        glassGrad.addColorStop(1, 'rgba(255,255,255,0.34)');
      } else {
        glassGrad.addColorStop(0, 'rgba(255,255,255,0.16)');
        glassGrad.addColorStop(1, 'rgba(255,255,255,0.05)');
      }
      ctx.fillStyle = glassGrad;
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Crisp specular border
      const rim = ctx.createLinearGradient(cardX, topY, cardX + cardW, topY + cardH);
      rim.addColorStop(0, isLight ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.45)');
      rim.addColorStop(0.5, rgba(p.accent, 0.45));
      rim.addColorStop(1, 'rgba(255,255,255,0.12)');
      ctx.strokeStyle = rim;
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, cardX, topY, cardW, cardH, 36);
      ctx.stroke();
      break;
    }

    case 'Editorial Swiss Grid': {
      // Crisp architectural poster grid
      ctx.strokeStyle = isLight ? rgba(p.primaryText, 0.1) : rgba(p.primaryText, 0.12);
      ctx.lineWidth = 1.5;
      const cols = 4;
      for (let i = 0; i <= cols; i++) {
        const gx = cardX + (cardW / cols) * i;
        ctx.beginPath();
        ctx.moveTo(gx, topY);
        ctx.lineTo(gx, topY + cardH);
        ctx.stroke();
      }
      const rows = 3;
      for (let j = 0; j <= rows; j++) {
        const gy = topY + (cardH / rows) * j;
        ctx.beginPath();
        ctx.moveTo(cardX, gy);
        ctx.lineTo(cardX + cardW, gy);
        ctx.stroke();
      }
      // Strong accent top bar + left vertical anchor
      ctx.fillStyle = p.accent;
      ctx.fillRect(cardX, topY, cardW * 0.36, 10);
      ctx.fillRect(cardX, topY, 10, cardH * 0.28);
      // Clean solid plate border
      ctx.strokeStyle = isLight ? rgba(p.primaryText, 0.28) : rgba(p.primaryText, 0.24);
      ctx.lineWidth = 2;
      ctx.strokeRect(cardX, topY, cardW, cardH);

      // Minimal date stamp inside top-right corner
      const stamp = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }).toUpperCase();
      ctx.direction = 'ltr';
      ctx.fillStyle = rgba(p.primaryText, 0.45);
      ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(`EDITION · ${stamp}`, cardX + cardW - 22, topY + 20);
      break;
    }

    case 'Bold Gradient Mesh': {
      roundRectPath(ctx, cardX, topY, cardW, cardH, 40);
      ctx.save();
      ctx.clip();
      const meshA = ctx.createRadialGradient(cardX + cardW * 0.2, topY + cardH * 0.2, 20, cardX + cardW * 0.2, topY + cardH * 0.2, cardW * 0.72);
      meshA.addColorStop(0, rgba(p.accent, 0.42));
      meshA.addColorStop(1, rgba(p.accent, 0));
      ctx.fillStyle = meshA;
      ctx.fillRect(cardX, topY, cardW, cardH);

      const meshB = ctx.createRadialGradient(cardX + cardW * 0.85, topY + cardH * 0.82, 20, cardX + cardW * 0.85, topY + cardH * 0.82, cardW * 0.65);
      meshB.addColorStop(0, isLight ? rgba(p.primaryText, 0.14) : rgba('#FFFFFF', 0.2));
      meshB.addColorStop(1, rgba(p.bgEnd, 0));
      ctx.fillStyle = meshB;
      ctx.fillRect(cardX, topY, cardW, cardH);

      // Sweeping vector ribbon arcs
      ctx.strokeStyle = rgba(p.accent, 0.35);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cardX + cardW * 0.5, topY + cardH * 1.15, cardW * 0.62, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cardX + cardW * 0.5, topY - cardH * 0.22, cardW * 0.52, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = rgba(p.accent, 0.5);
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, cardX, topY, cardW, cardH, 40);
      ctx.stroke();
      break;
    }

    case 'Dynamic Geometric Split': {
      roundRectPath(ctx, cardX, topY, cardW, cardH, 28);
      ctx.save();
      ctx.clip();
      // Diagonal split wedge
      ctx.fillStyle = isLight ? rgba(p.primaryText, 0.05) : rgba('#FFFFFF', 0.06);
      ctx.beginPath();
      ctx.moveTo(cardX, topY);
      ctx.lineTo(cardX + cardW * 0.64, topY);
      ctx.lineTo(cardX + cardW * 0.34, topY + cardH);
      ctx.lineTo(cardX, topY + cardH);
      ctx.closePath();
      ctx.fill();

      // Diagonal accent ribbon stroke
      ctx.strokeStyle = rgba(p.accent, 0.72);
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cardX + cardW * 0.66, topY - 10);
      ctx.lineTo(cardX + cardW * 0.36, topY + cardH + 10);
      ctx.stroke();

      // Target corner rings
      ctx.strokeStyle = rgba(p.accent, 0.3);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cardX + cardW * 0.92, topY + cardH * 0.18, 96, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cardX + cardW * 0.92, topY + cardH * 0.18, 132, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = rgba(p.primaryText, 0.16);
      ctx.lineWidth = 2;
      roundRectPath(ctx, cardX, topY, cardW, cardH, 28);
      ctx.stroke();
      break;
    }

    case 'Luxury Spotlight':
    default: {
      // Dramatic overhead theatrical spotlight cone
      const beam = ctx.createRadialGradient(cx, topY - 20, 20, cx, cy, Math.max(cardW, cardH) * 0.78);
      beam.addColorStop(0, rgba(p.accent, 0.34));
      beam.addColorStop(0.55, rgba(p.accent, 0.08));
      beam.addColorStop(1, rgba(p.accent, 0));
      ctx.fillStyle = beam;
      ctx.fillRect(0, topY - 30, W, cardH + 60);

      // Double metallic hairline frame with subtle corner diamonds
      ctx.strokeStyle = rgba(p.accent, 0.62);
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, cardX, topY, cardW, cardH, 16);
      ctx.stroke();

      ctx.strokeStyle = rgba(p.primaryText, 0.18);
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, cardX + 16, topY + 16, cardW - 32, cardH - 32, 10);
      ctx.stroke();

      // Subtle concentric halo behind headline
      ctx.strokeStyle = rgba(p.accent, 0.25);
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(cardW, cardH) * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
  }

  ctx.restore();
}

function drawLogoMark(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement,
  W: number,
  topMargin: number,
  isRtl: boolean
) {
  ctx.save();
  const boxSize = 84;
  const x = isRtl ? W - 60 - boxSize : 60;
  const y = topMargin;
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRectPath(ctx, x, y, boxSize, boxSize, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  roundRectPath(ctx, x + 8, y + 8, boxSize - 16, boxSize - 16, 14);
  ctx.clip();
  drawCoverImage(ctx, logoImg, x + 8, y + 8, boxSize - 16, boxSize - 16);
  ctx.restore();
  ctx.restore();
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  shopName: string,
  phone: string,
  location: string,
  ctaText: string,
  p: PosterPalette,
  bodyFont: string,
  isRtl: boolean,
  isPro: boolean
) {
  const hasShop = shopName.trim().length > 0;
  const hasPhone = phone.trim().length > 0;
  const hasLocation = location.trim().length > 0;
  const footerY = H - (isPro ? 114 : 134);

  ctx.save();
  ctx.direction = isRtl ? 'rtl' : 'ltr';

  if (ctaText) {
    ctx.font = `700 28px ${bodyFont}`;
    const cw = Math.min(460, ctx.measureText(ctaText).width + 88);
    const ch = 62;
    const cx = W / 2 - cw / 2;
    const cy = footerY - 80;
    roundRectPath(ctx, cx, cy, cw, ch, 999);
    ctx.fillStyle = p.accent;
    ctx.fill();
    ctx.fillStyle = p.accentText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaText, W / 2, cy + ch / 2 + 1);
  }

  if (hasShop || hasPhone || hasLocation) {
    ctx.fillStyle = luminance(p.bgMid) > 0.5 ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.12)';
    roundRectPath(ctx, 64, footerY, W - 128, 72, 20);
    ctx.fill();

    ctx.fillStyle = p.primaryText;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const pieces = [
      hasShop ? shopName.trim() : '',
      hasLocation ? location.trim() : '',
      hasPhone ? phone.trim() : '',
    ].filter(Boolean);
    const barText = pieces.join('   ·   ');
    ctx.font = `700 ${pieces.length === 3 ? 23 : 26}px ${bodyFont}`;
    ctx.fillText(barText, W / 2, footerY + 37, W - 168);
  }

  if (!isPro) {
    ctx.direction = 'ltr';
    ctx.font = `600 18px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = rgba(p.primaryText, 0.55);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Created with AI Poster Studio', W / 2, H - 32);
  }

  ctx.restore();
}

export async function renderPosterToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderPosterOptions
): Promise<void> {
  const {
    poster,
    format,
    photoUrl,
    photoUrls,
    photoLabels,
    logoUrl,
    isPro,
    mockupId = poster.mockupId ?? null,
    dynamicVisual = poster.dynamicVisual ?? null,
    priceTag = poster.priceTag,
    ytCornerBadge,
    ytSpotlightGlow = false,
  } = options;
  const isYoutube = format === 'youtube';
  const isStory = format === 'story';
  const W = isYoutube ? 1280 : 1080;
  const H = isYoutube ? 720 : isStory ? 1920 : 1080;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Warm web fonts once per session so template switching & HD export stay < 200ms
  await ensureFontsReadyOnce();

  const p = ensureReadablePalette(poster.design.palette);
  const lang = poster.language;
  const isRtl = isRtlLanguage(lang);
  const isIndic = isIndicScript(lang);
  const displayFont = getFontStack(poster.design.fontPair, lang, 'display');
  const bodyFont = getFontStack(poster.design.fontPair, lang, 'body');

  // Unlimited photos — no cap!
  const requestedPhotoUrls =
    photoUrls && photoUrls.length > 0 ? photoUrls : photoUrl ? [photoUrl] : [];

  const [loadedPhotos, logoImg] = await Promise.all([
    Promise.all(requestedPhotoUrls.map((u) => loadImage(u))),
    isPro && logoUrl ? loadImage(logoUrl) : Promise.resolve(null),
  ]);
  const photoImgs: HTMLImageElement[] = [];
  const photoLabelsList: string[] = [];
  loadedPhotos.forEach((img, idx) => {
    if (img) {
      photoImgs.push(img);
      const urlKey = requestedPhotoUrls[idx];
      photoLabelsList.push((photoLabels?.[urlKey] || '').trim());
    }
  });

  const hasVisual = Boolean(photoImgs.length > 0 || mockupId === 'gift-box' || dynamicVisual);
  const visualPayload: VisualRenderPayload = {
    photoImgs,
    photoLabelsList,
    mockupId,
    dynamicVisual,
    brandName: poster.shopName || '',
    productName: poster.productName || '',
    displayFont,
    bodyFont,
    isRtl,
    spotlightGlow: isYoutube && ytSpotlightGlow,
  };

  const trendingTextStyle = getTrendingTextStyleName(poster.id, poster.design.themeName);

  // 1. Base Background
  drawBackground(ctx, W, H, poster.design.backgroundType, p);

  // IMPORTANT COLOR RULE: Never apply heavy color tints over real or uploaded photographs.
  // Photos always render in their TRUE, NATURAL, VIBRANT colors inside a crisp showcase card/frame.
  const useFullBleed = false;

  // 2. Decorative accents
  drawDecorations(ctx, W, H, poster.design.decorStyle, p);

  // 3. Optional Custom Pro Shop Logo
  if (logoImg) {
    drawLogoMark(ctx, logoImg, W, isStory ? 84 : isYoutube ? 38 : 52, isRtl);
  }

  ctx.direction = isRtl ? 'rtl' : 'ltr';

  // Dedicated 1280x720 High-CTR YouTube Thumbnail Layout
  if (isYoutube) {
    const logoOffsetY = logoImg ? 76 : 0;

    if (hasVisual && !useFullBleed) {
      const textX = isRtl ? W - 76 : 76;
      const photoW = 508;
      const photoH = 516;
      const photoX = isRtl ? 56 : W - 56 - photoW;
      const photoY = 104;

      drawSubjectVisual(ctx, visualPayload, photoX, photoY, photoW, photoH, poster.design.frameStyle, p);
      drawBadge(
        ctx,
        poster.poster.badgeText,
        isRtl ? photoX + photoW - 44 : photoX + 44,
        photoY + 34,
        poster.design.badgeStyle,
        p,
        displayFont,
        isRtl
      );

      let cy = Math.max(66, 48 + logoOffsetY);
      if (poster.shopName.trim()) {
        cy += drawProminentBrandHeader(
          ctx,
          poster.shopName,
          W,
          cy,
          600,
          p,
          displayFont,
          isRtl,
          'start',
          textX,
          44
        );
      }

      ctx.textAlign = isRtl ? 'right' : 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = p.accent;
      ctx.font = `800 22px ${bodyFont}`;
      ctx.fillText(poster.poster.kicker.toUpperCase(), textX, cy, 620);
      cy += 40;

      ctx.fillStyle = p.primaryText;
      const headSize = isIndic ? 58 : isRtl ? 68 : 74;
      ctx.font = `800 ${headSize}px ${displayFont}`;
      const hLines = wrapTextLines(ctx, poster.poster.headline, 620, 3);
      hLines.forEach((line) => {
        ctx.fillText(line, textX, cy);
        cy += headSize * 1.08;
      });

      cy += 14;
      const priceH = drawPriceTagBadge(ctx, priceTag, textX, cy, p, displayFont, bodyFont, 'start', isRtl);
      if (priceH > 0) {
        cy += priceH;
      } else {
        ctx.fillStyle = p.accent;
        roundRectPath(ctx, isRtl ? textX - 112 : textX, cy, 112, 8, 4);
        ctx.fill();
        cy += 26;
      }

      ctx.fillStyle = p.secondaryText;
      ctx.font = `600 26px ${bodyFont}`;
      const sLines = wrapTextLines(ctx, poster.poster.subheadline, 600, 2);
      sLines.forEach((line) => {
        ctx.fillText(line, textX, cy);
        cy += 36;
      });

      const meta = [(poster.location || '').trim(), poster.phone.trim()]
        .filter(Boolean)
        .join('  ·  ');
      if (meta) {
        ctx.fillStyle = rgba(p.primaryText, 0.85);
        ctx.font = `700 20px ${bodyFont}`;
        ctx.textBaseline = 'bottom';
        ctx.fillText(meta, textX, H - 44, 600);
      }
    } else {
      if (!useFullBleed) {
        drawNoPhotoArtCard(ctx, W, 62, H - 78, p, trendingTextStyle);
      }
      const align = useFullBleed ? 'start' : 'center';
      const anchorX = useFullBleed ? (isRtl ? W - 88 : 88) : W / 2;
      ctx.textAlign = useFullBleed ? (isRtl ? 'right' : 'left') : 'center';
      ctx.textBaseline = 'top';

      let cy = useFullBleed ? Math.max(76, 56 + logoOffsetY) : 76;
      if (poster.shopName.trim()) {
        cy += drawProminentBrandHeader(
          ctx,
          poster.shopName,
          W,
          cy,
          useFullBleed ? 760 : 940,
          p,
          displayFont,
          isRtl,
          align,
          anchorX,
          50
        );
      }

      drawBadge(
        ctx,
        poster.poster.badgeText,
        useFullBleed ? (isRtl ? anchorX - 110 : anchorX + 110) : W / 2,
        cy + 26,
        poster.design.badgeStyle,
        p,
        displayFont,
        isRtl
      );
      cy += 78;

      ctx.fillStyle = p.accent;
      ctx.font = `800 24px ${bodyFont}`;
      ctx.fillText(poster.poster.kicker.toUpperCase(), anchorX, cy, useFullBleed ? 760 : 960);
      cy += 42;

      ctx.fillStyle = p.primaryText;
      const headSize = isIndic ? 64 : isRtl ? 78 : 86;
      ctx.font = `800 ${headSize}px ${displayFont}`;
      const hLines = wrapTextLines(ctx, poster.poster.headline, useFullBleed ? 820 : 980, 2);
      hLines.forEach((line) => {
        ctx.fillText(line, anchorX, cy);
        cy += headSize * 1.08;
      });

      cy += 16;
      const priceH = drawPriceTagBadge(ctx, priceTag, anchorX, cy, p, displayFont, bodyFont, align, isRtl);
      if (priceH > 0) {
        cy += priceH;
      } else {
        ctx.fillStyle = p.accent;
        const barX = useFullBleed ? (isRtl ? anchorX - 120 : anchorX) : W / 2 - 64;
        roundRectPath(ctx, barX, cy, 128, 9, 5);
        ctx.fill();
        cy += 28;
      }

      ctx.fillStyle = p.secondaryText;
      ctx.font = `600 28px ${bodyFont}`;
      const sLines = wrapTextLines(ctx, poster.poster.subheadline, useFullBleed ? 780 : 900, 2);
      sLines.forEach((line) => {
        ctx.fillText(line, anchorX, cy);
        cy += 38;
      });

      const meta = [(poster.location || '').trim(), poster.phone.trim()]
        .filter(Boolean)
        .join('  ·  ');
      if (meta) {
        ctx.fillStyle = rgba(p.primaryText, 0.85);
        ctx.font = `700 20px ${bodyFont}`;
        ctx.textBaseline = 'bottom';
        ctx.fillText(meta, anchorX, H - 44, 860);
      }
    }

    drawYouTubeCornerBadge(ctx, ytCornerBadge, W, isRtl, displayFont);

    if (!isPro) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.font = `600 17px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = rgba(p.primaryText, 0.55);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Created with AI Poster Studio', W - 40, H - 20);
      ctx.restore();
    }
    return;
  }

  const isSplit = Boolean(
    hasVisual &&
      !useFullBleed &&
      !isStory &&
      (poster.design.layoutStyle === 'editorial-split' ||
        poster.design.layoutStyle === 'diagonal-energy')
  );

  // Prominent Top Brand / Shop Name Banner on Post & Story
  const topBrandStartY = isStory ? 96 : 56;
  const topBrandH = poster.shopName.trim()
    ? drawProminentBrandHeader(
        ctx,
        poster.shopName,
        W,
        topBrandStartY,
        logoImg ? W - 300 : W - 140,
        p,
        displayFont,
        isRtl,
        'center',
        W / 2,
        isStory ? 62 : 50
      )
    : 0;

  if (isSplit && hasVisual) {
    // 2-column magazine split for 1080x1080
    const textX = isRtl ? W - 76 : 76;
    const photoX = isRtl ? 70 : W - 486;
    const photoW = 416;
    const photoH = 510;
    const photoY = Math.max(176, topBrandStartY + topBrandH + 28);

    drawSubjectVisual(ctx, visualPayload, photoX, photoY, photoW, photoH, poster.design.frameStyle, p);
    drawBadge(
      ctx,
      poster.poster.badgeText,
      isRtl ? photoX + photoW - 36 : photoX + 36,
      photoY + 34,
      poster.design.badgeStyle,
      p,
      displayFont,
      isRtl
    );

    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.textBaseline = 'top';
    let cy = photoY + 28;

    ctx.fillStyle = p.accent;
    ctx.font = `700 22px ${bodyFont}`;
    ctx.fillText(poster.poster.kicker.toUpperCase(), textX, cy, 460);
    cy += 44;

    ctx.fillStyle = p.primaryText;
    const headSize = isRtl ? 64 : isIndic ? 50 : 66;
    ctx.font = `800 ${headSize}px ${displayFont}`;
    const hLines = wrapTextLines(ctx, poster.poster.headline, 465, 3);
    hLines.forEach((line) => {
      ctx.fillText(line, textX, cy);
      cy += headSize * 1.1;
    });

    cy += 14;
    const priceH = drawPriceTagBadge(ctx, priceTag, textX, cy, p, displayFont, bodyFont, 'start', isRtl);
    if (priceH > 0) {
      cy += priceH;
    } else {
      ctx.fillStyle = p.accent;
      roundRectPath(ctx, isRtl ? textX - 96 : textX, cy, 96, 8, 4);
      ctx.fill();
      cy += 28;
    }

    ctx.fillStyle = p.secondaryText;
    ctx.font = `500 27px ${bodyFont}`;
    const sLines = wrapTextLines(ctx, poster.poster.subheadline, 455, 3);
    sLines.forEach((line) => {
      ctx.fillText(line, textX, cy);
      cy += 38;
    });
  } else if (hasVisual && !useFullBleed) {
    // Centered hero showcase (Post & Story)
    const kickerY = Math.max(isStory ? 210 : 122, topBrandStartY + topBrandH + 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    ctx.fillStyle = p.accent;
    ctx.font = `700 ${isStory ? 26 : 21}px ${bodyFont}`;
    ctx.fillText(poster.poster.kicker.toUpperCase(), W / 2, kickerY, W - 180);

    const isMulti = photoImgs.length >= 2;
    const isDense = photoImgs.length >= 4;
    const frameW = isStory
      ? isDense ? 880 : isMulti ? 820 : 780
      : isDense ? 760 : isMulti ? 640 : 540;
    const frameH = isStory ? (isDense ? 820 : 760) : 416;
    const frameX = (W - frameW) / 2;
    const frameY = kickerY + (isStory ? 52 : 34);
    const effectiveFrameStyle =
      isDense && poster.design.frameStyle === 'circle-spotlight'
        ? 'rounded-card'
        : poster.design.frameStyle;
    drawSubjectVisual(ctx, visualPayload, frameX, frameY, frameW, frameH, effectiveFrameStyle, p);

    drawBadge(
      ctx,
      poster.poster.badgeText,
      isRtl ? frameX + 44 : frameX + frameW - 44,
      frameY + 42,
      poster.design.badgeStyle,
      p,
      displayFont,
      isRtl
    );

    let cy = frameY + frameH + (isStory ? 56 : 24);
    ctx.fillStyle = p.primaryText;
    const headSize = isStory ? (isIndic ? 62 : 76) : isIndic ? 44 : 54;
    ctx.font = `800 ${headSize}px ${displayFont}`;
    const hLines = wrapTextLines(ctx, poster.poster.headline, W - 140, isStory ? 3 : 2);
    hLines.forEach((line) => {
      ctx.fillText(line, W / 2, cy);
      cy += headSize * 1.1;
    });

    cy += isStory ? 18 : 10;
    const priceH = drawPriceTagBadge(ctx, priceTag, W / 2, cy, p, displayFont, bodyFont, 'center', isRtl);
    if (priceH > 0) {
      cy += priceH;
    }

    ctx.fillStyle = p.secondaryText;
    ctx.font = `500 ${isStory ? 32 : 24}px ${bodyFont}`;
    const sLines = wrapTextLines(ctx, poster.poster.subheadline, W - 180, 2);
    sLines.forEach((line) => {
      ctx.fillText(line, W / 2, cy);
      cy += isStory ? 44 : 32;
    });
  } else {
    // Typographic hero poster (auto-updating trending graphic styles)
    const centerTop = Math.max(isStory ? 310 : 160, topBrandStartY + topBrandH + 24);
    if (!useFullBleed) {
      drawNoPhotoArtCard(ctx, W, centerTop - 22, H - (isStory ? 410 : 270), p, trendingTextStyle);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    drawBadge(
      ctx,
      poster.poster.badgeText,
      W / 2,
      centerTop + 36,
      poster.design.badgeStyle,
      p,
      displayFont,
      isRtl
    );

    let cy = centerTop + (isStory ? 150 : 118);

    ctx.fillStyle = p.accent;
    ctx.font = `700 ${isStory ? 28 : 24}px ${bodyFont}`;
    ctx.fillText(poster.poster.kicker.toUpperCase(), W / 2, cy, W - 160);
    cy += isStory ? 66 : 50;

    ctx.fillStyle = p.primaryText;
    const headSize = isStory ? (isIndic ? 74 : 100) : isIndic ? 58 : 82;
    ctx.font = `800 ${headSize}px ${displayFont}`;
    const hLines = wrapTextLines(ctx, poster.poster.headline, W - 150, 4);
    hLines.forEach((line) => {
      ctx.fillText(line, W / 2, cy);
      cy += headSize * 1.1;
    });

    cy += 18;
    const priceH = drawPriceTagBadge(ctx, priceTag, W / 2, cy, p, displayFont, bodyFont, 'center', isRtl);
    if (priceH > 0) {
      cy += priceH;
    } else {
      ctx.fillStyle = p.accent;
      roundRectPath(ctx, W / 2 - 64, cy, 128, 10, 5);
      ctx.fill();
      cy += 38;
    }

    ctx.fillStyle = p.secondaryText;
    ctx.font = `500 ${isStory ? 36 : 30}px ${bodyFont}`;
    const sLines = wrapTextLines(ctx, poster.poster.subheadline, W - 190, 3);
    sLines.forEach((line) => {
      ctx.fillText(line, W / 2, cy);
      cy += isStory ? 50 : 42;
    });
  }

  // 4. Footer CTA + Shop info + Free Watermark
  drawFooter(
    ctx,
    W,
    H,
    poster.shopName,
    poster.phone,
    poster.location || '',
    poster.poster.ctaText,
    p,
    bodyFont,
    isRtl,
    isPro
  );
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function exportPosterPngBlob(options: RenderPosterOptions): Promise<Blob | null> {
  const offscreen = document.createElement('canvas');
  await renderPosterToCanvas(offscreen, options);
  return canvasToPngBlob(offscreen);
}
