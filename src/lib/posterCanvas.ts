import type { GeneratedPoster, Language, PosterFormat, PosterPalette } from '../types';

export interface RenderPosterOptions {
  poster: GeneratedPoster;
  format: PosterFormat;
  photoUrl: string | null;
  logoUrl: string | null;
  isPro: boolean;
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
      return '"Cairo", "Plus Jakarta Sans", sans-serif';
    case 'ur':
      return '"Noto Naskh Arabic", "Cairo", sans-serif';
    case 'ml':
      return '"Noto Sans Malayalam", "Plus Jakarta Sans", sans-serif';
    case 'hi':
      return '"Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    case 'ta':
      return '"Noto Sans Tamil", "Plus Jakarta Sans", sans-serif';
    case 'kn':
      return '"Noto Sans Kannada", "Plus Jakarta Sans", sans-serif';
    case 'te':
      return '"Noto Sans Telugu", "Plus Jakarta Sans", sans-serif';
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

function isIndicScript(lang: Language): boolean {
  return lang === 'ml' || lang === 'hi' || lang === 'ta' || lang === 'kn' || lang === 'te';
}

function isRtlLanguage(lang: Language): boolean {
  return lang === 'ar' || lang === 'ur';
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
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

function drawFramedPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  frameStyle: string,
  p: PosterPalette
) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;

  if (frameStyle === 'polaroid') {
    const pad = 20;
    const bottomPad = 52;
    roundRectPath(ctx, x, y, w, h, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save();
    roundRectPath(ctx, x + pad, y + pad, w - pad * 2, h - pad - bottomPad, 10);
    ctx.clip();
    drawCoverImage(ctx, img, x + pad, y + pad, w - pad * 2, h - pad - bottomPad);
    ctx.restore();
  } else if (frameStyle === 'circle-spotlight') {
    const size = Math.min(w, h);
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = p.accent;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 - 10, 0, Math.PI * 2);
    ctx.clip();
    drawCoverImage(ctx, img, cx - size / 2 + 10, cy - size / 2 + 10, size - 20, size - 20);
    ctx.restore();
    ctx.strokeStyle = rgba(p.primaryText, 0.3);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 + 14, 0, Math.PI * 2);
    ctx.stroke();
  } else if (frameStyle === 'arch') {
    archPath(ctx, x, y, w, h);
    ctx.fillStyle = p.surfaceTint;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save();
    archPath(ctx, x + 8, y + 8, w - 16, h - 16);
    ctx.clip();
    drawCoverImage(ctx, img, x + 8, y + 8, w - 16, h - 16);
    ctx.restore();
    ctx.strokeStyle = rgba(p.accent, 0.72);
    ctx.lineWidth = 5;
    archPath(ctx, x, y, w, h);
    ctx.stroke();
  } else {
    roundRectPath(ctx, x, y, w, h, 36);
    ctx.fillStyle = p.surfaceTint;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 36);
    ctx.clip();
    drawCoverImage(ctx, img, x, y, w, h);
    ctx.restore();
    ctx.strokeStyle = rgba(p.primaryText, 0.22);
    ctx.lineWidth = 3;
    roundRectPath(ctx, x, y, w, h, 36);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNoPhotoArtCard(
  ctx: CanvasRenderingContext2D,
  W: number,
  topY: number,
  bottomY: number,
  p: PosterPalette
) {
  const cx = W / 2;
  const cy = (topY + bottomY) / 2;
  const r = Math.min(180, (bottomY - topY) * 0.38);
  ctx.save();
  const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, r * 1.9);
  glow.addColorStop(0, rgba(p.accent, 0.26));
  glow.addColorStop(1, rgba(p.accent, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(p.accent, 0.45);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = rgba(p.primaryText, 0.16);
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.4, 0, Math.PI * 2);
  ctx.stroke();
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
  const boxSize = 86;
  const x = isRtl ? W - 64 - boxSize : 64;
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
  const footerY = H - (isPro ? 118 : 138);

  ctx.save();
  ctx.direction = isRtl ? 'rtl' : 'ltr';

  // CTA button pill
  if (ctaText) {
    ctx.font = `700 28px ${bodyFont}`;
    const cw = Math.min(460, ctx.measureText(ctaText).width + 88);
    const ch = 64;
    const cx = W / 2 - cw / 2;
    const cy = footerY - 82;
    roundRectPath(ctx, cx, cy, cw, ch, 999);
    ctx.fillStyle = p.accent;
    ctx.fill();
    ctx.fillStyle = p.accentText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaText, W / 2, cy + ch / 2 + 1);
  }

  // Shop / Location / Phone bar
  if (hasShop || hasPhone || hasLocation) {
    ctx.fillStyle = luminance(p.bgMid) > 0.5 ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.12)';
    roundRectPath(ctx, 64, footerY, W - 128, 74, 20);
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
    ctx.fillText(barText, W / 2, footerY + 38, W - 168);
  }

  // Subtle watermark ONLY for free tier
  if (!isPro) {
    ctx.direction = 'ltr';
    ctx.font = `600 18px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = rgba(p.primaryText, 0.55);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Created with AI Poster Studio', W / 2, H - 34);
  }

  ctx.restore();
}

export async function renderPosterToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderPosterOptions
): Promise<void> {
  const { poster, format, photoUrl, logoUrl, isPro } = options;
  const isYoutube = format === 'youtube';
  const isStory = format === 'story';
  const W = isYoutube ? 1280 : 1080;
  const H = isYoutube ? 720 : isStory ? 1920 : 1080;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Ensure web fonts are loaded for crisp canvas typography
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    } catch {
      // continue
    }
  }

  const p = ensureReadablePalette(poster.design.palette);
  const lang = poster.language;
  const isRtl = isRtlLanguage(lang);
  const isIndic = isIndicScript(lang);
  const displayFont = getFontStack(poster.design.fontPair, lang, 'display');
  const bodyFont = getFontStack(poster.design.fontPair, lang, 'body');

  const [photoImg, logoImg] = await Promise.all([
    photoUrl ? loadImage(photoUrl) : Promise.resolve(null),
    isPro && logoUrl ? loadImage(logoUrl) : Promise.resolve(null),
  ]);

  // 1. Base Background
  drawBackground(ctx, W, H, poster.design.backgroundType, p);

  // Full-bleed overlay photo mode
  const useFullBleed = Boolean(photoImg && poster.design.frameStyle === 'full-bleed-overlay');
  if (useFullBleed && photoImg) {
    ctx.save();
    drawCoverImage(ctx, photoImg, 0, 0, W, H);
    const scrim = isYoutube
      ? ctx.createLinearGradient(isRtl ? W : 0, 0, isRtl ? 0 : W, 0)
      : ctx.createLinearGradient(0, 0, 0, H);
    if (isYoutube) {
      scrim.addColorStop(0, rgba(p.bgEnd, 0.94));
      scrim.addColorStop(0.55, rgba(p.bgMid, 0.78));
      scrim.addColorStop(1, rgba(p.bgStart, 0.35));
    } else {
      scrim.addColorStop(0, rgba(p.bgStart, 0.55));
      scrim.addColorStop(0.45, rgba(p.bgMid, 0.72));
      scrim.addColorStop(1, rgba(p.bgEnd, 0.92));
    }
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // 2. Decorative accents
  drawDecorations(ctx, W, H, poster.design.decorStyle, p);

  // 3. Optional Custom Pro Shop Logo
  if (logoImg) {
    drawLogoMark(ctx, logoImg, W, isStory ? 84 : isYoutube ? 38 : 56, isRtl);
  }

  ctx.direction = isRtl ? 'rtl' : 'ltr';

  // Dedicated 1280x720 High-CTR YouTube Thumbnail Layout
  if (isYoutube) {
    const logoOffsetY = logoImg ? 78 : 0;

    if (photoImg && !useFullBleed) {
      // Bold 16:9 side-by-side split
      const textX = isRtl ? W - 76 : 76;
      const photoW = 472;
      const photoH = 516;
      const photoX = isRtl ? 64 : W - 64 - photoW;
      const photoY = 102;

      drawFramedPhoto(ctx, photoImg, photoX, photoY, photoW, photoH, poster.design.frameStyle, p);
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

      ctx.textAlign = isRtl ? 'right' : 'left';
      ctx.textBaseline = 'top';
      let cy = Math.max(118, 88 + logoOffsetY);

      ctx.fillStyle = p.accent;
      ctx.font = `800 24px ${bodyFont}`;
      ctx.fillText(poster.poster.kicker.toUpperCase(), textX, cy, 620);
      cy += 46;

      ctx.fillStyle = p.primaryText;
      const headSize = isIndic ? 62 : isRtl ? 74 : 82;
      ctx.font = `800 ${headSize}px ${displayFont}`;
      const hLines = wrapTextLines(ctx, poster.poster.headline, 620, 3);
      hLines.forEach((line) => {
        ctx.fillText(line, textX, cy);
        cy += headSize * 1.1;
      });

      cy += 16;
      ctx.fillStyle = p.accent;
      roundRectPath(ctx, isRtl ? textX - 112 : textX, cy, 112, 10, 5);
      ctx.fill();
      cy += 34;

      ctx.fillStyle = p.secondaryText;
      ctx.font = `600 29px ${bodyFont}`;
      const sLines = wrapTextLines(ctx, poster.poster.subheadline, 610, 2);
      sLines.forEach((line) => {
        ctx.fillText(line, textX, cy);
        cy += 40;
      });

      // Quiet channel/shop footer inside text column
      const meta = [poster.shopName.trim(), (poster.location || '').trim(), poster.phone.trim()]
        .filter(Boolean)
        .join('  ·  ');
      if (meta) {
        ctx.fillStyle = rgba(p.primaryText, 0.85);
        ctx.font = `700 21px ${bodyFont}`;
        ctx.textBaseline = 'bottom';
        ctx.fillText(meta, textX, H - 50, 610);
      }
    } else {
      // Full-bleed OR Typographic 1280x720 Hero Thumbnail
      if (!useFullBleed) {
        drawNoPhotoArtCard(ctx, W, 90, H - 90, p);
      }
      ctx.textAlign = useFullBleed ? (isRtl ? 'right' : 'left') : 'center';
      const anchorX = useFullBleed ? (isRtl ? W - 88 : 88) : W / 2;
      ctx.textBaseline = 'top';

      drawBadge(
        ctx,
        poster.poster.badgeText,
        useFullBleed ? (isRtl ? anchorX - 110 : anchorX + 110) : W / 2,
        useFullBleed ? Math.max(122, 92 + logoOffsetY) : 138,
        poster.design.badgeStyle,
        p,
        displayFont,
        isRtl
      );

      let cy = useFullBleed ? Math.max(204, 174 + logoOffsetY) : 216;
      ctx.fillStyle = p.accent;
      ctx.font = `800 26px ${bodyFont}`;
      ctx.fillText(poster.poster.kicker.toUpperCase(), anchorX, cy, useFullBleed ? 760 : 960);
      cy += 48;

      ctx.fillStyle = p.primaryText;
      const headSize = isIndic ? 68 : isRtl ? 84 : 94;
      ctx.font = `800 ${headSize}px ${displayFont}`;
      const hLines = wrapTextLines(ctx, poster.poster.headline, useFullBleed ? 820 : 980, 2);
      hLines.forEach((line) => {
        ctx.fillText(line, anchorX, cy);
        cy += headSize * 1.1;
      });

      cy += 18;
      ctx.fillStyle = p.accent;
      const barX = useFullBleed ? (isRtl ? anchorX - 120 : anchorX) : W / 2 - 64;
      roundRectPath(ctx, barX, cy, 128, 10, 5);
      ctx.fill();
      cy += 36;

      ctx.fillStyle = p.secondaryText;
      ctx.font = `600 32px ${bodyFont}`;
      const sLines = wrapTextLines(ctx, poster.poster.subheadline, useFullBleed ? 780 : 900, 2);
      sLines.forEach((line) => {
        ctx.fillText(line, anchorX, cy);
        cy += 42;
      });

      const meta = [poster.shopName.trim(), (poster.location || '').trim(), poster.phone.trim()]
        .filter(Boolean)
        .join('  ·  ');
      if (meta) {
        ctx.fillStyle = rgba(p.primaryText, 0.85);
        ctx.font = `700 21px ${bodyFont}`;
        ctx.textBaseline = 'bottom';
        ctx.fillText(meta, anchorX, H - 48, 860);
      }
    }

    if (!isPro) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.font = `600 17px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = rgba(p.primaryText, 0.55);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Created with AI Poster Studio', W - 40, H - 22);
      ctx.restore();
    }
    return;
  }

  const isSplit = Boolean(
    photoImg &&
      !useFullBleed &&
      !isStory &&
      (poster.design.layoutStyle === 'editorial-split' ||
        poster.design.layoutStyle === 'diagonal-energy')
  );

  if (isSplit && photoImg) {
    // 2-column magazine split for 1080x1080
    const textX = isRtl ? W - 80 : 80;
    const photoX = isRtl ? 74 : W - 490;
    const photoW = 416;
    const photoH = 540;
    const photoY = 180;

    drawFramedPhoto(ctx, photoImg, photoX, photoY, photoW, photoH, poster.design.frameStyle, p);
    drawBadge(
      ctx,
      poster.poster.badgeText,
      isRtl ? photoX + photoW - 36 : photoX + 36,
      photoY + 36,
      poster.design.badgeStyle,
      p,
      displayFont,
      isRtl
    );

    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.textBaseline = 'top';
    let cy = 220;

    // Kicker
    ctx.fillStyle = p.accent;
    ctx.font = `700 24px ${bodyFont}`;
    ctx.fillText(poster.poster.kicker.toUpperCase(), textX, cy, 460);
    cy += 52;

    // Headline
    ctx.fillStyle = p.primaryText;
    const headSize = isRtl ? 70 : isIndic ? 56 : 74;
    ctx.font = `800 ${headSize}px ${displayFont}`;
    const hLines = wrapTextLines(ctx, poster.poster.headline, 465, 4);
    hLines.forEach((line) => {
      ctx.fillText(line, textX, cy);
      cy += headSize * 1.12;
    });

    // Accent bar
    cy += 14;
    ctx.fillStyle = p.accent;
    roundRectPath(ctx, isRtl ? textX - 96 : textX, cy, 96, 8, 4);
    ctx.fill();
    cy += 34;

    // Subheadline
    ctx.fillStyle = p.secondaryText;
    ctx.font = `500 30px ${bodyFont}`;
    const sLines = wrapTextLines(ctx, poster.poster.subheadline, 455, 3);
    sLines.forEach((line) => {
      ctx.fillText(line, textX, cy);
      cy += 42;
    });
  } else if (photoImg && !useFullBleed) {
    // Centered hero showcase (Post & Story)
    const topStart = isStory ? 190 : 82;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // Kicker
    ctx.fillStyle = p.accent;
    ctx.font = `700 ${isStory ? 28 : 23}px ${bodyFont}`;
    ctx.fillText(poster.poster.kicker.toUpperCase(), W / 2, topStart, W - 180);

    // Photo frame
    const frameW = isStory ? 740 : 480;
    const frameH = isStory ? 740 : 390;
    const frameX = (W - frameW) / 2;
    const frameY = isStory ? 270 : 138;
    drawFramedPhoto(ctx, photoImg, frameX, frameY, frameW, frameH, poster.design.frameStyle, p);

    // Offer badge tucked dynamically over photo corner
    drawBadge(
      ctx,
      poster.poster.badgeText,
      isRtl ? frameX + 44 : frameX + frameW - 44,
      frameY + 46,
      poster.design.badgeStyle,
      p,
      displayFont,
      isRtl
    );

    // Headline below photo
    let cy = frameY + frameH + (isStory ? 78 : 42);
    ctx.fillStyle = p.primaryText;
    const headSize = isStory ? (isIndic ? 66 : 84) : isIndic ? 50 : 66;
    ctx.font = `800 ${headSize}px ${displayFont}`;
    const hLines = wrapTextLines(ctx, poster.poster.headline, W - 140, isStory ? 3 : 2);
    hLines.forEach((line) => {
      ctx.fillText(line, W / 2, cy);
      cy += headSize * 1.14;
    });

    cy += isStory ? 26 : 12;
    ctx.fillStyle = p.secondaryText;
    ctx.font = `500 ${isStory ? 34 : 28}px ${bodyFont}`;
    const sLines = wrapTextLines(ctx, poster.poster.subheadline, W - 180, 2);
    sLines.forEach((line) => {
      ctx.fillText(line, W / 2, cy);
      cy += isStory ? 46 : 36;
    });
  } else {
    // Typographic hero poster (No photo OR full-bleed photo scrim)
    const centerTop = isStory ? 320 : 145;
    if (!useFullBleed) {
      drawNoPhotoArtCard(ctx, W, centerTop - 30, H - (isStory ? 420 : 280), p);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // Badge above headline
    drawBadge(
      ctx,
      poster.poster.badgeText,
      W / 2,
      centerTop + 40,
      poster.design.badgeStyle,
      p,
      displayFont,
      isRtl
    );

    let cy = centerTop + (isStory ? 160 : 130);

    // Kicker
    ctx.fillStyle = p.accent;
    ctx.font = `700 ${isStory ? 30 : 26}px ${bodyFont}`;
    ctx.fillText(poster.poster.kicker.toUpperCase(), W / 2, cy, W - 160);
    cy += isStory ? 74 : 58;

    // Monumental Headline
    ctx.fillStyle = p.primaryText;
    const headSize = isStory ? (isIndic ? 78 : 108) : isIndic ? 64 : 92;
    ctx.font = `800 ${headSize}px ${displayFont}`;
    const hLines = wrapTextLines(ctx, poster.poster.headline, W - 150, 4);
    hLines.forEach((line) => {
      ctx.fillText(line, W / 2, cy);
      cy += headSize * 1.12;
    });

    // Accent bar
    cy += 22;
    ctx.fillStyle = p.accent;
    roundRectPath(ctx, W / 2 - 64, cy, 128, 10, 5);
    ctx.fill();
    cy += 44;

    // Subheadline
    ctx.fillStyle = p.secondaryText;
    ctx.font = `500 ${isStory ? 38 : 34}px ${bodyFont}`;
    const sLines = wrapTextLines(ctx, poster.poster.subheadline, W - 190, 3);
    sLines.forEach((line) => {
      ctx.fillText(line, W / 2, cy);
      cy += isStory ? 54 : 46;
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

export async function exportPosterPngBlob(options: RenderPosterOptions): Promise<Blob | null> {
  const offscreen = document.createElement('canvas');
  await renderPosterToCanvas(offscreen, options);
  return new Promise((resolve) => {
    offscreen.toBlob((blob) => resolve(blob), 'image/png', 1.0);
  });
}
