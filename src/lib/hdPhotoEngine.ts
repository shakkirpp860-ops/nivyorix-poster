import { loadImageCached, preloadImagesInParallel } from './imagePerformance';

const CATEGORY_PHOTO_PROMPTS: Record<string, string> = {
  'perfume-oud':
    'luxury arabic crystal perfume oud bottle on warm marble pedestal, soft golden sunlight, natural rich photography, ultra sharp, clean background, no text, no watermark',
  'jewelry-gold':
    'gleaming 22k gold necklace and diamond ring jewelry showcase on deep velvet display, studio macro lighting, natural vibrant colors, editorial luxury photography, no text',
  'mobile-accessories':
    'sleek modern flagship smartphone with wireless earbuds and minimalist accessories on stone desk, crisp natural daylight photography, clean composition, no text',
  'electronics-computer':
    'modern ultra thin laptop headphones and smart gadgets on contemporary wooden desk, clean natural daylight studio photography, sharp focus, no text',
  'tea-cafe':
    'artisan iced latte coffee and warm golden spiced chai tea cups on sunlit wooden cafe table with fresh coffee beans, natural vibrant food photography, no text',
  'restaurant-dining':
    'gourmet restaurant signature grilled platter with fresh herbs and vibrant spices on rustic ceramic plate, warm natural dining light, appetizing photography, no text',
  'hotel-catering':
    'luxury boutique hotel infinity pool overlooking scenic sunset skyline and palm trees, resort hospitality editorial photography, natural vibrant colors, no text',
  'bakery-sweets':
    'fresh artisan bakery chocolate cake flaky golden croissants and gourmet pastries on marble counter, warm morning sunlight photography, vibrant natural colors, no text',
  'supermarket-grocery':
    'colorful fresh organic fruits vegetables herbs and grocery basket in bright sunlit modern market, vibrant crisp natural colors, editorial photography, no text',
  'pharmacy-medical':
    'clean bright modern wellness pharmacy apothecary glass bottles natural vitamins and botanical leaves on white marble, crisp natural daylight photography, no text',
  'dental-clinic':
    'bright modern luxury dental clinic interior clean minimalist smile care aesthetic with soft daylight, fresh inviting healthcare photography, no text',
  'diagnostic-lab':
    'clean bright modern medical diagnostic laboratory glass vials precision equipment soft cyan daylight, crisp trustworthy healthcare photography, no text',
  'herbal-cosmetics':
    'natural botanical herbal hair oil amber glass dropper bottle handmade organic soap bar green rosemary leaves on travertine stone, natural daylight photography, no text',
  'beauty-salon':
    'serene luxury beauty salon and spa aesthetic with rolled towels scented candles botanical serum bottles and warm sunlight, editorial photography, no text',
  'stationery-books':
    'aesthetic curated hardcover notebooks fountain pens pastel stationery neatly arranged on sunlit desk, crisp vibrant flatlay photography, no text',
  'fashion-abaya':
    'elegant luxury fashion boutique flowing silk and black embroidered abaya textiles on minimalist brass rack, warm natural daylight editorial photography, no text',
  'travel-tourism':
    'scenic aerial view of passenger airplane gliding above crystal turquoise alpine river mountains and lush valley, bright sunny travel magazine photography, vivid natural colors, no text',
  'auto-care':
    'glossy freshly detailed luxury dark sports car reflecting bright clean studio showroom lights water droplets beading on paint, crisp automotive photography, no text',
  'gym-fitness':
    'modern sunlit boutique gym fitness studio sleek black dumbbells clean athletic aesthetic warm dramatic daylight, crisp sports photography, no text',
  'online-home-business':
    'aesthetic small business gift box packaging satin ribbon tissue paper dried flowers on bright sunlit wooden table, crisp lifestyle photography, no text',
  'flowers-gifts':
    'lush vibrant fresh bouquet of garden roses eucalyptus and luxury wrapped gift hamper in bright natural daylight, editorial florist photography, no text',
  'optical-eyewear':
    'designer sunglasses and sleek optical eyeglasses displayed on minimalist warm travertine podium with crisp sunlit shadows, editorial product photography, no text',
  'real-estate':
    'luxury contemporary architectural villa living room with floor to ceiling glass windows pool view and golden afternoon sunlight, real estate photography, no text',
  'other-custom':
    'modern bright minimalist boutique storefront workspace with warm wood accents indoor green plants and sunlit interior, crisp editorial photography, no text',
};

export const STUDIO_FALLBACK_POOL: ReadonlyArray<string> = [
  '/src/assets/images/sample_perfume_product_1798634426635.jpg',
  '/src/assets/images/sample_coffee_cup_1798634426240.jpg',
  '/src/assets/images/mockup_hair_oil_1798878115608.jpg',
  '/src/assets/images/mockup_cream_jar_1798878116905.jpg',
  '/src/assets/images/mockup_shampoo_1798878117114.jpg',
  '/src/assets/images/mockup_honey_jar_1798878117892.jpg',
  '/src/assets/images/mockup_soap_bar_1798878117656.jpg',
  '/src/assets/images/mockup_coffee_pouch_1798878119048.jpg',
];

const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  'perfume-oud': STUDIO_FALLBACK_POOL[0],
  'tea-cafe': STUDIO_FALLBACK_POOL[1],
  'restaurant-dining': STUDIO_FALLBACK_POOL[1],
  'bakery-sweets': STUDIO_FALLBACK_POOL[5],
  'hotel-catering': STUDIO_FALLBACK_POOL[1],
  'herbal-cosmetics': STUDIO_FALLBACK_POOL[2],
  'beauty-salon': STUDIO_FALLBACK_POOL[3],
  'pharmacy-medical': STUDIO_FALLBACK_POOL[4],
  'dental-clinic': STUDIO_FALLBACK_POOL[4],
  'diagnostic-lab': STUDIO_FALLBACK_POOL[4],
  'supermarket-grocery': STUDIO_FALLBACK_POOL[5],
  'online-home-business': STUDIO_FALLBACK_POOL[6],
  'flowers-gifts': STUDIO_FALLBACK_POOL[0],
  'jewelry-gold': STUDIO_FALLBACK_POOL[0],
  'fashion-abaya': STUDIO_FALLBACK_POOL[0],
  'other-custom': STUDIO_FALLBACK_POOL[7],
};

export function buildCategoryPhotoPrompt(
  categoryId: string,
  categoryLabel: string,
  productName: string
): string {
  const base =
    CATEGORY_PHOTO_PROMPTS[categoryId] ||
    `${categoryLabel} showcase, vibrant natural daylight editorial photography, sharp focus, clean background, no text, no watermark`;
  const cleanProd = productName.trim().replace(/\s+/g, ' ').slice(0, 60);
  if (!cleanProd) return base;
  return `${cleanProd} for ${categoryLabel}, ${base}`;
}

export function buildPollinationsPhotoUrl(
  categoryId: string,
  categoryLabel: string,
  productName: string,
  seed: number
): string {
  const prompt = buildCategoryPhotoPrompt(categoryId, categoryLabel, productName);
  const encoded = encodeURIComponent(prompt);
  const safeSeed = Math.abs(Math.floor(seed)) % 999999;
  return `https://image.pollinations.ai/prompt/${encoded}?width=1080&height=1080&nologo=true&seed=${safeSeed}`;
}

const SEARCH_ANGLE_STYLES = [
  'hero studio close up on clean marble pedestal, bright natural daylight, vibrant true colors, ultra sharp commercial product photography, no text, no watermark',
  'editorial lifestyle shot with natural props and warm sunlight, rich true colors, shallow depth of field, high resolution photography, no text, no watermark',
  'overhead flatlay composition on textured stone table, crisp natural studio lighting, vivid true colors, sharp commercial photography, no text, no watermark',
  'dramatic showcase angle with soft sunlit shadows, premium boutique display, natural vibrant colors, ultra crisp photography, no text, no watermark',
];

/**
 * Generates 4 distinct HD visual search results for an optional product search query
 * (e.g., "Gold Bangle", "Chicken Biryani", "Flight Ticket", "Herbal Shampoo").
 */
export function buildProductSearchPhotoUrls(
  query: string,
  categoryLabel: string,
  baseSeed: number
): string[] {
  const cleanQuery = query.trim().replace(/\s+/g, ' ').slice(0, 70);
  if (!cleanQuery) return [];
  return SEARCH_ANGLE_STYLES.map((angle, idx) => {
    const prompt = `${cleanQuery} ${categoryLabel ? `(${categoryLabel})` : ''}, ${angle}`;
    const seed = Math.abs(Math.floor(baseSeed + idx * 7919)) % 999999;
    return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1080&height=1080&nologo=true&seed=${seed}`;
  });
}

export function getCategoryFallbackImage(categoryId: string): string {
  return CATEGORY_FALLBACK_IMAGES[categoryId] ?? STUDIO_FALLBACK_POOL[0];
}

export function getSearchFallbackImage(index: number, seed = 0): string {
  const safeIdx = Math.abs(Math.floor(index + seed)) % STUDIO_FALLBACK_POOL.length;
  return STUDIO_FALLBACK_POOL[safeIdx];
}

/**
 * Loads a remote HD photo using the shared HTMLImageElement cache with a fast 3s timeout
 * so the canvas stays un-tainted and mobile users never wait on slow networks.
 */
export async function probeCorsImage(url: string, timeoutMs = 3000): Promise<boolean> {
  const img = await loadImageCached(url, timeoutMs);
  return Boolean(img);
}

/**
 * Preloads searched photo URLs in parallel with a fast 3-second timeout,
 * falling back to crisp instant local studio images for any slot that times out or fails.
 */
export async function preloadSearchPhotosWithFallback(
  urls: string[],
  timeoutMs = 3000,
  seed = 0
): Promise<string[]> {
  const results = await preloadImagesInParallel(urls, timeoutMs);
  return results.map((res, idx) =>
    res.ok ? res.url : getSearchFallbackImage(idx, seed)
  );
}
