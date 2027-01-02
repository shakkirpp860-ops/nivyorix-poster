import type { DynamicVisualSpec, MockupId, VisualMotif } from '../types';
import { findMockup } from './mockups';

function roundRect(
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

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxFont: number,
  minFont: number,
  weight: number,
  fontFamily: string
): number {
  let size = maxFont;
  while (size > minFont) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 1;
  }
  return minFont;
}

/**
 * Draw crisp Brand / Product label directly onto the calibrated blank label area
 * of a studio mockup image drawn with object-fit: cover.
 */
export function drawMockupLabelOnCover(
  ctx: CanvasRenderingContext2D,
  mockupId: MockupId,
  imgW: number,
  imgH: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  brandName: string,
  productName: string,
  displayFont: string,
  bodyFont: string,
  isRtl: boolean
) {
  const mockup = findMockup(mockupId);
  if (!mockup) return;
  const brand = brandName.trim();
  const product = productName.trim();
  if (!brand && !product) return;

  // Map normalized image coordinates (0..1) into box coordinates matching object-fit: cover
  const imgRatio = imgW / Math.max(1, imgH);
  const boxRatio = boxW / Math.max(1, boxH);
  let sx = 0;
  let sy = 0;
  let sw = imgW;
  let sh = imgH;
  if (imgRatio > boxRatio) {
    sw = imgH * boxRatio;
    sx = (imgW - sw) / 2;
  } else {
    sh = imgW / boxRatio;
    sy = (imgH - sh) / 2;
  }

  const lz = mockup.labelZone;
  const imgCx = lz.x * imgW;
  const imgCy = lz.y * imgH;
  const drawCx = boxX + ((imgCx - sx) / sw) * boxW;
  const drawCy = boxY + ((imgCy - sy) / sh) * boxH;
  const drawW = ((lz.w * imgW) / sw) * boxW;
  const drawH = ((lz.h * imgH) / sh) * boxH;

  ctx.save();
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (lz.backingColor) {
    const bw = drawW * 1.12;
    const bh = drawH * 0.96;
    roundRect(ctx, drawCx - bw / 2, drawCy - bh / 2, bw, bh, 8);
    ctx.fillStyle = lz.backingColor;
    ctx.fill();
    if (lz.backingBorder) {
      ctx.strokeStyle = lz.backingBorder;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  const labelFont =
    lz.fontStyle === 'serif'
      ? isRtl
        ? displayFont
        : '"Fraunces", Georgia, serif'
      : lz.fontStyle === 'bold'
      ? displayFont
      : bodyFont;

  const usableW = drawW * 0.92;
  if (brand) {
    const maxF = Math.max(13, Math.min(28, drawH * 0.28));
    const size = fitText(ctx, brand.toUpperCase(), usableW, maxF, 10, 800, labelFont);
    ctx.font = `800 ${size}px ${labelFont}`;
    ctx.fillStyle = lz.inkColor;
    const yOff = product ? -drawH * 0.14 : 0;
    ctx.fillText(brand.toUpperCase(), drawCx, drawCy + yOff, usableW);

    // Fine decorative rule under brand name
    ctx.strokeStyle = lz.subColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    const ruleW = Math.min(usableW * 0.55, 56);
    ctx.beginPath();
    ctx.moveTo(drawCx - ruleW / 2, drawCy + (product ? 1 : size * 0.72));
    ctx.lineTo(drawCx + ruleW / 2, drawCy + (product ? 1 : size * 0.72));
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (product) {
    const maxF = Math.max(10, Math.min(18, drawH * 0.18));
    const size = fitText(ctx, product, usableW, maxF, 8, 600, bodyFont);
    ctx.font = `600 ${size}px ${bodyFont}`;
    ctx.fillStyle = lz.subColor;
    const yOff = brand ? drawH * 0.19 : 0;
    ctx.fillText(product, drawCx, drawCy + yOff, usableW);
  }

  ctx.restore();
}

/**
 * Draw a crisp, unbranded 3D-shaded Luxury Gift Box studio mockup on canvas,
 * printing Brand Name and Product Name in gold foil across the front box face.
 */
export function renderGiftBoxMockupCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  brandName: string,
  productName: string,
  accentHex: string,
  displayFont: string,
  bodyFont: string,
  isRtl: boolean
) {
  ctx.save();
  // Studio backdrop
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, '#2A231E');
  bg.addColorStop(0.55, '#191410');
  bg.addColorStop(1, '#0F0C0A');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // Soft warm spotlight halo
  const cx = x + w / 2;
  const spot = ctx.createRadialGradient(cx, y + h * 0.34, w * 0.04, cx, y + h * 0.48, w * 0.62);
  spot.addColorStop(0, 'rgba(253, 230, 138, 0.30)');
  spot.addColorStop(0.5, 'rgba(217, 170, 72, 0.12)');
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(x, y, w, h);

  // Travertine studio surface
  const floorY = y + h * 0.72;
  const floorGrad = ctx.createLinearGradient(x, floorY, x, y + h);
  floorGrad.addColorStop(0, '#3B3128');
  floorGrad.addColorStop(1, '#201914');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(x, floorY, w, h - (floorY - y));

  // Contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx, floorY + h * 0.09, w * 0.34, h * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();

  // Box geometry
  const boxW = w * 0.56;
  const boxH = h * 0.40;
  const bx = cx - boxW / 2;
  const by = floorY - boxH + h * 0.08;

  // Box body
  const bodyGrad = ctx.createLinearGradient(bx, by, bx + boxW, by + boxH);
  bodyGrad.addColorStop(0, '#1E1A16');
  bodyGrad.addColorStop(0.6, '#14110E');
  bodyGrad.addColorStop(1, '#0C0A08');
  roundRect(ctx, bx, by, boxW, boxH, 10);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.48)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Vertical gold ribbon
  const ribW = boxW * 0.11;
  const ribGrad = ctx.createLinearGradient(cx - ribW / 2, by, cx + ribW / 2, by);
  ribGrad.addColorStop(0, accentHex || '#B4882A');
  ribGrad.addColorStop(0.5, '#FDE68A');
  ribGrad.addColorStop(1, accentHex || '#996F1C');
  ctx.fillStyle = ribGrad;
  ctx.fillRect(cx - ribW / 2, by, ribW, boxH);

  // Box lid
  const lidW = boxW * 1.07;
  const lidH = boxH * 0.24;
  const lx = cx - lidW / 2;
  const ly = by - lidH * 0.55;
  const lidGrad = ctx.createLinearGradient(lx, ly, lx + lidW, ly + lidH);
  lidGrad.addColorStop(0, '#2B251F');
  lidGrad.addColorStop(0.5, '#1D1813');
  lidGrad.addColorStop(1, '#120F0C');
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, lx, ly, lidW, lidH, 8);
  ctx.fillStyle = lidGrad;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = ribGrad;
  ctx.fillRect(cx - ribW / 2, ly, ribW, lidH);

  // Bow loops on top of lid
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = Math.max(4, w * 0.014);
  ctx.beginPath();
  ctx.ellipse(cx - ribW * 1.15, ly - lidH * 0.14, ribW * 1.05, lidH * 0.42, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + ribW * 1.15, ly - lidH * 0.14, ribW * 1.05, lidH * 0.42, 0.35, 0, Math.PI * 2);
  ctx.stroke();

  // Printed gold-foil brand label plate on front face
  const brand = brandName.trim() || 'LUXURY EDITION';
  const product = productName.trim();
  const plateW = boxW * 0.78;
  const plateH = boxH * (product ? 0.36 : 0.25);
  const px = cx - plateW / 2;
  const py = by + boxH * 0.56 - plateH / 2;

  roundRect(ctx, px, py, plateW, plateH, 8);
  ctx.fillStyle = 'rgba(20, 16, 12, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontFam = isRtl ? displayFont : '"Fraunces", Georgia, serif';
  const bSize = fitText(ctx, brand.toUpperCase(), plateW * 0.88, Math.min(24, plateH * 0.42), 11, 800, fontFam);
  ctx.font = `800 ${bSize}px ${fontFam}`;
  ctx.fillStyle = '#FEF3C7';
  ctx.fillText(brand.toUpperCase(), cx, py + plateH * (product ? 0.36 : 0.5), plateW * 0.88);

  if (product) {
    const pSize = fitText(ctx, product, plateW * 0.86, Math.min(14, plateH * 0.26), 9, 600, bodyFont);
    ctx.font = `600 ${pSize}px ${bodyFont}`;
    ctx.fillStyle = '#FCD34D';
    ctx.fillText(product, cx, py + plateH * 0.72, plateW * 0.86);
  }

  ctx.restore();
}

/**
 * Draw crisp geometric industry emblem for the Auto-Updating Trending Product Visual generator.
 */
function drawMotifEmblem(
  ctx: CanvasRenderingContext2D,
  motif: VisualMotif,
  cx: number,
  cy: number,
  r: number,
  color: string,
  secondary: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(3, r * 0.085);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (motif) {
    case 'luxury-bottle':
      roundRect(ctx, -r * 0.42, -r * 0.25, r * 0.84, r * 0.92, r * 0.14);
      ctx.stroke();
      roundRect(ctx, -r * 0.18, -r * 0.56, r * 0.36, r * 0.31, r * 0.06);
      ctx.fill();
      ctx.fillStyle = secondary;
      roundRect(ctx, -r * 0.28, r * 0.04, r * 0.56, r * 0.34, r * 0.06);
      ctx.fill();
      break;
    case 'jewelry-ring':
      ctx.beginPath();
      ctx.arc(0, r * 0.14, r * 0.44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.66);
      ctx.lineTo(r * 0.28, -r * 0.38);
      ctx.lineTo(0, -r * 0.18);
      ctx.lineTo(-r * 0.28, -r * 0.38);
      ctx.closePath();
      ctx.fill();
      break;
    case 'tech-device':
      roundRect(ctx, -r * 0.34, -r * 0.62, r * 0.68, r * 1.24, r * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.12, -r * 0.46);
      ctx.lineTo(r * 0.12, -r * 0.46);
      ctx.stroke();
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.arc(0, r * 0.44, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'coffee-cup':
      roundRect(ctx, -r * 0.42, -r * 0.24, r * 0.84, r * 0.72, r * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.46, r * 0.1, r * 0.18, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, r * 0.56);
      ctx.lineTo(r * 0.56, r * 0.56);
      ctx.stroke();
      // Steam
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, -r * 0.38);
      ctx.quadraticCurveTo(-r * 0.26, -r * 0.52, -r * 0.12, -r * 0.64);
      ctx.moveTo(r * 0.12, -r * 0.38);
      ctx.quadraticCurveTo(r * 0.02, -r * 0.52, r * 0.16, -r * 0.64);
      ctx.stroke();
      break;
    case 'food-platter':
    case 'bakery-cake':
      ctx.beginPath();
      ctx.arc(0, r * 0.22, r * 0.52, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.66, r * 0.28);
      ctx.lineTo(r * 0.66, r * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.38, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'medical-cross':
      roundRect(ctx, -r * 0.18, -r * 0.54, r * 0.36, r * 1.08, r * 0.08);
      ctx.fill();
      roundRect(ctx, -r * 0.54, -r * 0.18, r * 1.08, r * 0.36, r * 0.08);
      ctx.fill();
      break;
    case 'dental-tooth':
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, -r * 0.12);
      ctx.bezierCurveTo(-r * 0.48, -r * 0.58, -r * 0.05, -r * 0.56, 0, -r * 0.34);
      ctx.bezierCurveTo(r * 0.05, -r * 0.56, r * 0.48, -r * 0.58, r * 0.42, -r * 0.12);
      ctx.bezierCurveTo(r * 0.36, r * 0.34, r * 0.2, r * 0.64, r * 0.1, r * 0.48);
      ctx.lineTo(0, r * 0.2);
      ctx.lineTo(-r * 0.1, r * 0.48);
      ctx.bezierCurveTo(-r * 0.2, r * 0.64, -r * 0.36, r * 0.34, -r * 0.42, -r * 0.12);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'lab-flask':
      ctx.beginPath();
      ctx.moveTo(-r * 0.18, -r * 0.56);
      ctx.lineTo(r * 0.18, -r * 0.56);
      ctx.moveTo(-r * 0.14, -r * 0.56);
      ctx.lineTo(-r * 0.14, -r * 0.14);
      ctx.lineTo(-r * 0.52, r * 0.52);
      ctx.lineTo(r * 0.52, r * 0.52);
      ctx.lineTo(r * 0.14, -r * 0.14);
      ctx.lineTo(r * 0.14, -r * 0.56);
      ctx.stroke();
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, r * 0.2);
      ctx.lineTo(r * 0.34, r * 0.2);
      ctx.lineTo(r * 0.44, r * 0.46);
      ctx.lineTo(-r * 0.44, r * 0.46);
      ctx.closePath();
      ctx.fill();
      break;
    case 'cosmetic-jar':
      roundRect(ctx, -r * 0.44, -r * 0.1, r * 0.88, r * 0.62, r * 0.14);
      ctx.stroke();
      roundRect(ctx, -r * 0.48, -r * 0.36, r * 0.96, r * 0.26, r * 0.08);
      ctx.fill();
      break;
    case 'travel-globe':
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.24, r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, 0);
      ctx.lineTo(r * 0.52, 0);
      ctx.stroke();
      break;
    case 'fitness-bell':
      ctx.beginPath();
      ctx.moveTo(-r * 0.46, 0);
      ctx.lineTo(r * 0.46, 0);
      ctx.stroke();
      roundRect(ctx, -r * 0.62, -r * 0.3, r * 0.22, r * 0.6, r * 0.06);
      ctx.fill();
      roundRect(ctx, r * 0.4, -r * 0.3, r * 0.22, r * 0.6, r * 0.06);
      ctx.fill();
      break;
    case 'auto-shine':
      ctx.beginPath();
      ctx.moveTo(-r * 0.58, r * 0.18);
      ctx.lineTo(-r * 0.42, -r * 0.24);
      ctx.lineTo(r * 0.42, -r * 0.24);
      ctx.lineTo(r * 0.58, r * 0.18);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-r * 0.34, r * 0.28, r * 0.14, 0, Math.PI * 2);
      ctx.arc(r * 0.34, r * 0.28, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'eyewear':
      ctx.beginPath();
      ctx.arc(-r * 0.32, 0, r * 0.24, 0, Math.PI * 2);
      ctx.arc(r * 0.32, 0, r * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.08, 0);
      ctx.lineTo(r * 0.08, 0);
      ctx.stroke();
      break;
    case 'home-key':
    case 'hotel-key':
      ctx.beginPath();
      ctx.moveTo(-r * 0.54, 0);
      ctx.lineTo(0, -r * 0.48);
      ctx.lineTo(r * 0.54, 0);
      ctx.stroke();
      roundRect(ctx, -r * 0.38, 0, r * 0.76, r * 0.5, r * 0.06);
      ctx.stroke();
      break;
    case 'flower-bloom':
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.28, r * 0.16, r * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'book-pen':
      roundRect(ctx, -r * 0.42, -r * 0.48, r * 0.84, r * 0.96, r * 0.08);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, -r * 0.48);
      ctx.lineTo(-r * 0.22, r * 0.48);
      ctx.stroke();
      break;
    case 'shopping-bag':
    case 'grocery-basket':
    case 'fashion-tag':
    default:
      roundRect(ctx, -r * 0.42, -r * 0.24, r * 0.84, r * 0.78, r * 0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.24, r * 0.22, Math.PI, 0);
      ctx.stroke();
      break;
  }

  ctx.restore();
}

/**
 * Render an Auto-Updating Trending Product Visual stage directly on canvas
 * matching the selected Business Category and Product Name.
 */
export function renderDynamicVisualCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  visual: DynamicVisualSpec,
  brandName: string,
  productName: string,
  displayFont: string,
  bodyFont: string,
  isRtl: boolean
) {
  ctx.save();
  const vp = visual.palette;
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, vp.bgStart);
  bg.addColorStop(1, vp.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // Directional studio spotlight
  const spotX =
    visual.lightingAngle === 'left'
      ? x + w * 0.26
      : visual.lightingAngle === 'right'
      ? x + w * 0.74
      : x + w * 0.5;
  const spot = ctx.createRadialGradient(spotX, y + h * 0.22, 12, spotX, y + h * 0.36, w * 0.72);
  spot.addColorStop(0, `${vp.accent}44`);
  spot.addColorStop(1, `${vp.accent}00`);
  ctx.fillStyle = spot;
  ctx.fillRect(x, y, w, h);

  // Stone studio pedestal base
  const pedY = y + h * 0.74;
  ctx.fillStyle = vp.pedestal;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, pedY + h * 0.08, w * 0.42, h * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, pedY + h * 0.055, w * 0.31, h * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();

  // Central packaging / product showcase card with emblem + printed brand label
  const cardW = w * 0.64;
  const cardH = h * 0.62;
  const cardX = x + (w - cardW) / 2;
  const cardY = y + h * 0.14;

  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = vp.labelBg;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = vp.accent;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner emblem badge
  const emblemR = Math.min(cardW, cardH) * 0.24;
  drawMotifEmblem(
    ctx,
    visual.motif,
    x + w / 2,
    cardY + cardH * 0.36,
    emblemR,
    vp.accent,
    `${vp.accent}66`
  );

  // Printed Brand & Product Label Area
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const brand = brandName.trim() || visual.styleName;
  const prod = productName.trim() || visual.labelSubtitle;

  const usableW = cardW * 0.84;
  const brandSize = fitText(ctx, brand.toUpperCase(), usableW, Math.min(28, cardH * 0.13), 12, 800, displayFont);
  ctx.font = `800 ${brandSize}px ${displayFont}`;
  ctx.fillStyle = vp.labelInk;
  ctx.fillText(brand.toUpperCase(), x + w / 2, cardY + cardH * 0.72, usableW);

  ctx.fillStyle = vp.accent;
  roundRect(ctx, x + w / 2 - 28, cardY + cardH * 0.80, 56, 3, 2);
  ctx.fill();

  const subSize = fitText(ctx, prod.toUpperCase(), usableW, Math.min(15, cardH * 0.08), 9, 700, bodyFont);
  ctx.font = `700 ${subSize}px ${bodyFont}`;
  ctx.fillStyle = vp.labelInk;
  ctx.globalAlpha = 0.72;
  ctx.fillText(prod.toUpperCase(), x + w / 2, cardY + cardH * 0.88, usableW);
  ctx.globalAlpha = 1;

  ctx.restore();
}
