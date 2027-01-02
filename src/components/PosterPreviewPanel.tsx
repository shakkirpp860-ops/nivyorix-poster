import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  MessageCircle,
  RefreshCw,
  SunMedium,
  Youtube,
} from 'lucide-react';
import { YOUTUBE_CORNER_BADGES } from '../types';
import type {
  DynamicVisualSpec,
  GeneratedPoster,
  MockupId,
  PosterFormat,
  PriceTagInfo,
  TemplateId,
  YouTubeCornerBadge,
  YouTubeMeta,
} from '../types';
import {
  canvasToPngBlob,
  exportPosterPngBlob,
  getTrendingTextStyleName,
  renderPosterToCanvas,
} from '../lib/posterCanvas';
import { POSTER_TEMPLATES } from '../lib/templates';
import type { UIStrings } from '../lib/i18n';

interface PosterPreviewPanelProps {
  poster: GeneratedPoster | null;
  format: PosterFormat;
  onFormatChange: (format: PosterFormat) => void;
  photoUrl: string | null;
  photoUrls?: string[];
  photoLabels?: Record<string, string>;
  mockupId: MockupId | null;
  dynamicVisual: DynamicVisualSpec | null;
  priceTag: PriceTagInfo;
  logoUrl: string | null;
  isPro: boolean;
  isRedesigning: boolean;
  onNewDesign: () => void;
  onSelectTemplate: (templateId: TemplateId) => void;
  onYoutubeSeoUpdated: (meta: YouTubeMeta) => void;
  t: UIStrings;
}

export function PosterPreviewPanel({
  poster,
  format,
  onFormatChange,
  photoUrl,
  photoUrls,
  photoLabels,
  mockupId,
  dynamicVisual,
  priceTag,
  logoUrl,
  isPro,
  isRedesigning,
  onNewDesign,
  onSelectTemplate,
  onYoutubeSeoUpdated,
  t,
}: PosterPreviewPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const renderReadyRef = useRef(false);
  const renderSeqRef = useRef(0);
  const [captionTab, setCaptionTab] = useState<'instagram' | 'whatsapp' | 'tiktok'>('instagram');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [generatingSeo, setGeneratingSeo] = useState(false);
  const [seoError, setSeoError] = useState<string | null>(null);
  const [whatsappToast, setWhatsappToast] = useState<string | null>(null);
  const [ytCornerBadge, setYtCornerBadge] = useState<YouTubeCornerBadge>('');
  const [ytSpotlightGlow, setYtSpotlightGlow] = useState(true);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!poster || !canvasRef.current) {
      renderReadyRef.current = false;
      return;
    }
    const seq = ++renderSeqRef.current;
    renderReadyRef.current = false;
    void renderPosterToCanvas(canvasRef.current, {
      poster,
      format,
      photoUrl,
      photoUrls,
      photoLabels,
      logoUrl,
      isPro,
      mockupId,
      dynamicVisual,
      priceTag,
      ytCornerBadge,
      ytSpotlightGlow,
    }).then(() => {
      if (seq === renderSeqRef.current) {
        renderReadyRef.current = true;
      }
    });
  }, [
    poster,
    format,
    photoUrl,
    photoUrls,
    photoLabels,
    logoUrl,
    isPro,
    mockupId,
    dynamicVisual,
    priceTag,
    ytCornerBadge,
    ytSpotlightGlow,
  ]);

  const showWhatsappToast = (msg: string) => {
    setWhatsappToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setWhatsappToast(null);
      toastTimerRef.current = null;
    }, 4500);
  };

  const triggerBlobDownload = (blob: Blob, targetFormat: PosterFormat, themeName: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug =
      themeName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 24) || 'poster';
    const dims =
      targetFormat === 'youtube'
        ? '1280x720'
        : targetFormat === 'story'
        ? '1080x1920'
        : '1080x1080';
    a.href = url;
    a.download = `ai-poster-studio-${slug}-${dims}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownload = async (targetFormat: PosterFormat) => {
    if (!poster) return;
    setDownloading(targetFormat);
    try {
      const blob =
        targetFormat === format && renderReadyRef.current && canvasRef.current
          ? await canvasToPngBlob(canvasRef.current)
          : await exportPosterPngBlob({
              poster,
              format: targetFormat,
              photoUrl,
              photoUrls,
              photoLabels,
              logoUrl,
              isPro,
              mockupId,
              dynamicVisual,
              priceTag,
              ytCornerBadge,
              ytSpotlightGlow,
            });
      if (!blob) return;
      triggerBlobDownload(blob, targetFormat, poster.design.themeName);
    } finally {
      setDownloading(null);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyAndOpenYouTubeStudio = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey('yt-studio');
      setTimeout(() => setCopiedKey(null), 2600);
    } catch {
      // Continue opening YouTube Studio even if clipboard permission is blocked
    }
    const link = document.createElement('a');
    link.href = 'https://studio.youtube.com';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleGenerateYoutubeSeo = async () => {
    if (!poster) return;
    setGeneratingSeo(true);
    setSeoError(null);
    try {
      const res = await fetch('/api/youtube-seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerText: poster.offerInput,
          headline: poster.poster.headline,
          shopName: poster.shopName,
          phone: poster.phone,
          location: poster.location || '',
          language: poster.language,
        }),
      });
      const data = (await res.json()) as { youtube?: YouTubeMeta; error?: string };
      if (!res.ok || !data.youtube) {
        setSeoError(data.error || 'Could not generate YouTube SEO.');
      } else {
        onYoutubeSeoUpdated(data.youtube);
      }
    } catch {
      setSeoError('Network error while generating YouTube SEO.');
    } finally {
      setGeneratingSeo(false);
    }
  };

  const handleWhatsAppShare = async () => {
    if (!poster) return;
    const shareText = poster.captions.whatsapp || poster.poster.headline;
    let blob: Blob | null = null;

    try {
      blob =
        renderReadyRef.current && canvasRef.current
          ? await canvasToPngBlob(canvasRef.current)
          : await exportPosterPngBlob({
              poster,
              format,
              photoUrl,
              photoUrls,
              photoLabels,
              logoUrl,
              isPro,
              mockupId,
              dynamicVisual,
              priceTag,
              ytCornerBadge,
              ytSpotlightGlow,
            });
    } catch {
      blob = null;
    }

    if (blob && typeof navigator !== 'undefined' && navigator.share) {
      const file = new File([blob], 'poster.png', { type: 'image/png' });
      try {
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: poster.poster.headline,
            text: shareText,
            files: [file],
          });
          return;
        }
      } catch (err) {
        // Silently abort if the user dismissed the native share sheet
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Otherwise fall through to automatic download + copy + WhatsApp link
      }
    }

    if (blob) {
      triggerBlobDownload(blob, format, poster.design.themeName);
    }
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      // ignore clipboard errors on fallback
    }
    const encoded = encodeURIComponent(shareText);
    const waUrl = `https://wa.me/?text=${encoded}`;
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    showWhatsappToast(t.whatsappFallbackToast);
  };

  if (!poster) {
    return (
      <div className="space-y-4">
        {/* Format selector available even before creating so users can pick YouTube Thumbnail first */}
        <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
          {(
            [
              { id: 'post', label: t.postFormat },
              { id: 'story', label: t.storyFormat },
              { id: 'youtube', label: t.youtubeFormat },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onFormatChange(item.id)}
              className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                format === item.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {item.id === 'youtube' && <Youtube className="h-3.5 w-3.5 shrink-0" />}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="flex min-h-[340px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/80 p-8 text-center lg:min-h-[480px]">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            {format === 'youtube' ? (
              <Youtube className="h-8 w-8" />
            ) : (
              <ImageIcon className="h-8 w-8" />
            )}
          </div>
          <h3 className="mt-5 text-lg font-bold text-slate-900">{t.previewPlaceholderTitle}</h3>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-500">
            {t.previewPlaceholderSub}
          </p>
        </div>
      </div>
    );
  }

  const activeCaption = poster.captions[captionTab] || '';
  const dimsLabel =
    format === 'youtube' ? '1280×720' : format === 'story' ? '1080×1920' : '1080×1080';
  const yt = poster.youtube;
  const ytHashtagsLine = yt?.hashtags?.join(' ') || '';

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        {/* Format Toggle + New Design */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: 'post', label: t.postFormat },
                { id: 'story', label: t.storyFormat },
                { id: 'youtube', label: t.youtubeFormat },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onFormatChange(item.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                  format === item.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.id === 'youtube' && (
                  <Youtube className={`h-3.5 w-3.5 shrink-0 ${format === 'youtube' ? 'text-rose-600' : ''}`} />
                )}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onNewDesign}
            disabled={isRedesigning}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-colors disabled:opacity-60 ${
              format === 'youtube'
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRedesigning ? 'animate-spin' : ''}`} />
            <span>
              {isRedesigning
                ? t.redesigning
                : format === 'youtube'
                ? t.autoRefreshDesign
                : t.newDesign}
            </span>
          </button>
        </div>

        {/* Live HD Canvas */}
        <div className="relative mx-auto overflow-hidden rounded-2xl bg-slate-100">
          <canvas
            ref={canvasRef}
            className={`mx-auto block w-full object-contain ${
              format === 'youtube'
                ? 'aspect-video'
                : format === 'story'
                ? 'max-h-[560px]'
                : 'aspect-square max-h-[520px]'
            }`}
          />
          {isRedesigning && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/65 backdrop-blur-xs">
              <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>{t.redesigning}</span>
              </div>
            </div>
          )}
        </div>

        {/* Quiet theme caption */}
        <p className="mt-3 text-center text-xs text-slate-500">
          {t.designLabel}: <span className="font-semibold text-slate-700">{poster.design.themeName}</span>
          {!photoUrl && (!photoUrls || photoUrls.length === 0) && !mockupId && !dynamicVisual && (
            <>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-semibold text-rose-600">
                {getTrendingTextStyleName(poster.id, poster.design.themeName)}
              </span>
            </>
          )}
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span className="tabular-nums">{dimsLabel}</span>
        </p>

        {/* One-Tap 6-Template Switcher directly on the preview */}
        <div className="mt-4">
          <p className="mb-2 text-[11px] font-semibold text-slate-500">
            One-tap template style switcher
          </p>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {POSTER_TEMPLATES.map((tpl) => {
              const active = poster.templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onSelectTemplate(tpl.id)}
                  className={`flex min-h-[42px] flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-[11px] font-semibold transition-all ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <span
                    className="h-2.5 w-6 rounded-full"
                    style={{ backgroundColor: tpl.swatch }}
                    aria-hidden="true"
                  />
                  <span className="truncate w-full text-center">{tpl.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* YouTube Creator Kit — Corner Badge & Subject Spotlight Glow */}
        {format === 'youtube' && (
          <div className="mt-4 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800">
                YouTube Thumbnail Corner Badge
              </span>
              <button
                type="button"
                onClick={() => setYtSpotlightGlow((prev) => !prev)}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  ytSpotlightGlow
                    ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                <SunMedium className="h-3.5 w-3.5 shrink-0" />
                <span>Spotlight Glow {ytSpotlightGlow ? 'On' : 'Off'}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setYtCornerBadge('')}
                className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  ytCornerBadge === ''
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                None
              </button>
              {YOUTUBE_CORNER_BADGES.map((badge) => (
                <button
                  key={badge}
                  type="button"
                  onClick={() => setYtCornerBadge(badge)}
                  className={`min-h-[34px] rounded-lg px-2.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    ytCornerBadge === badge
                      ? 'bg-rose-600 text-white'
                      : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {badge}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Primary Export Actions */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleDownload(format)}
            disabled={downloading !== null}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>{t.downloadHd}</span>
          </button>
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>{t.shareWhatsapp}</span>
          </button>
        </div>

        {/* Quick alternate size downloads */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
          <button
            type="button"
            onClick={() => handleDownload('post')}
            disabled={downloading !== null}
            className="font-semibold text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline whitespace-nowrap"
          >
            {t.downloadPost}
          </button>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => handleDownload('story')}
            disabled={downloading !== null}
            className="font-semibold text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline whitespace-nowrap"
          >
            {t.downloadStory}
          </button>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => handleDownload('youtube')}
            disabled={downloading !== null}
            className="font-semibold text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline whitespace-nowrap"
          >
            {t.downloadYoutube}
          </button>
        </div>

        {whatsappToast && (
          <div
            role="status"
            className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-center text-xs font-semibold text-emerald-800"
          >
            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{whatsappToast}</span>
          </div>
        )}
      </div>

      {/* Dedicated YouTube SEO Package when YouTube Thumbnail is selected */}
      {format === 'youtube' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Youtube className="h-5 w-5 shrink-0 text-rose-600" />
              <h3 className="text-base font-bold text-slate-900">{t.youtubeSeoTitle}</h3>
            </div>
            {yt && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'yt-all',
                      `${yt.title}\n\n${yt.description}\n\n${ytHashtagsLine}`
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 whitespace-nowrap hover:bg-slate-50"
                >
                  {copiedKey === 'yt-all' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="text-emerald-700">{t.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{t.copyAllYoutube}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleCopyAndOpenYouTubeStudio(
                      `${yt.title}\n\n${yt.description}\n\n${ytHashtagsLine}`
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-bold text-white whitespace-nowrap transition-colors hover:bg-rose-700"
                >
                  {copiedKey === 'yt-studio' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-white" />
                      <span>{t.youtubeStudioOpened}</span>
                    </>
                  ) : (
                    <>
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>{t.copyAllOpenYoutube}</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {!yt ? (
            <div className="mt-4 space-y-3">
              {seoError && (
                <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {seoError}
                </p>
              )}
              <button
                type="button"
                onClick={handleGenerateYoutubeSeo}
                disabled={generatingSeo}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${generatingSeo ? 'animate-spin' : ''}`} />
                <span>{generatingSeo ? t.generatingYoutubeSeo : t.generateYoutubeSeo}</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {/* 3 High-CTR YouTube Title Variations */}
              <div className="rounded-2xl bg-slate-50 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">
                    {t.youtubeTitleLabel}s · High-CTR Variations
                  </span>
                </div>
                {(yt.titleVariations && yt.titleVariations.length > 0
                  ? yt.titleVariations
                  : [yt.title]
                ).map((titleOption, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200/70"
                  >
                    <p className="text-sm font-bold leading-snug text-slate-900">
                      <span className="me-1.5 text-xs font-semibold text-slate-400 tabular-nums">
                        {idx + 1}.
                      </span>
                      {titleOption}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopy(`yt-title-${idx}`, titleOption)}
                      className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                    >
                      {copiedKey === `yt-title-${idx}` ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-700">{t.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>{t.copyCaption}</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>

              {/* Description */}
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">{t.youtubeDescLabel}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('yt-desc', yt.description)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-rose-600"
                  >
                    {copiedKey === 'yt-desc' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">{t.copied}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>{t.copyCaption}</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                  {yt.description}
                </p>
              </div>

              {/* Hashtags */}
              {ytHashtagsLine && (
                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">{t.youtubeHashtagsLabel}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy('yt-tags', ytHashtagsLine)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-rose-600"
                    >
                      {copiedKey === 'yt-tags' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-700">{t.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>{t.copyCaption}</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-rose-700">
                    {ytHashtagsLine}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Multi-Platform Captions Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">{t.captionsTitle}</h3>
          <div className="flex rounded-xl bg-slate-100 p-1">
            {(['instagram', 'whatsapp', 'tiktok'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCaptionTab(tab)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                  captionTab === tab
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'instagram'
                  ? t.instagram
                  : tab === 'whatsapp'
                  ? t.whatsappStatus
                  : t.tiktok}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-slate-50 p-4">
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">
            {activeCaption}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleCopy(captionTab, activeCaption)}
          className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
        >
          {copiedKey === captionTab ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" />
              <span className="text-emerald-700">{t.copied}</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              <span>{t.copyCaption}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
