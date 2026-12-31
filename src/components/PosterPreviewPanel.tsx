import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  MessageCircle,
  RefreshCw,
  Youtube,
} from 'lucide-react';
import type { GeneratedPoster, PosterFormat, YouTubeMeta } from '../types';
import { exportPosterPngBlob, renderPosterToCanvas } from '../lib/posterCanvas';
import type { UIStrings } from '../lib/i18n';

interface PosterPreviewPanelProps {
  poster: GeneratedPoster | null;
  format: PosterFormat;
  onFormatChange: (format: PosterFormat) => void;
  photoUrl: string | null;
  logoUrl: string | null;
  isPro: boolean;
  isRedesigning: boolean;
  onNewDesign: () => void;
  onYoutubeSeoUpdated: (meta: YouTubeMeta) => void;
  t: UIStrings;
}

export function PosterPreviewPanel({
  poster,
  format,
  onFormatChange,
  photoUrl,
  logoUrl,
  isPro,
  isRedesigning,
  onNewDesign,
  onYoutubeSeoUpdated,
  t,
}: PosterPreviewPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [captionTab, setCaptionTab] = useState<'instagram' | 'whatsapp' | 'tiktok'>('instagram');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [generatingSeo, setGeneratingSeo] = useState(false);
  const [seoError, setSeoError] = useState<string | null>(null);

  useEffect(() => {
    if (!poster || !canvasRef.current) return;
    renderPosterToCanvas(canvasRef.current, {
      poster,
      format,
      photoUrl,
      logoUrl,
      isPro,
    });
  }, [poster, format, photoUrl, logoUrl, isPro]);

  const handleDownload = async (targetFormat: PosterFormat) => {
    if (!poster) return;
    setDownloading(targetFormat);
    try {
      const blob = await exportPosterPngBlob({
        poster,
        format: targetFormat,
        photoUrl,
        logoUrl,
        isPro,
      });
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug =
        poster.design.themeName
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
    } finally {
      setDownloading(null);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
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
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        const blob = await exportPosterPngBlob({
          poster,
          format,
          photoUrl,
          logoUrl,
          isPro,
        });
        if (blob) {
          const file = new File([blob], 'poster.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ text: shareText, files: [file] });
            return;
          }
        }
      } catch {
        // Fallback to wa.me URL below
      }
    }
    const encoded = encodeURIComponent(shareText);
    const waUrl = `https://wa.me/?text=${encoded}`;
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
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
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span className="tabular-nums">{dimsLabel}</span>
        </p>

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
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    'yt-all',
                    `${yt.title}\n\n${yt.description}\n\n${ytHashtagsLine}`
                  )
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white whitespace-nowrap hover:bg-slate-800"
              >
                {copiedKey === 'yt-all' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{t.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>{t.copyAllYoutube}</span>
                  </>
                )}
              </button>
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
              {/* Video Title */}
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">
                    {t.youtubeTitleLabel} · <span className="tabular-nums">{yt.title.length}/100</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('yt-title', yt.title)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-rose-600"
                  >
                    {copiedKey === 'yt-title' ? (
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
                <p className="mt-1.5 text-sm font-bold leading-snug text-slate-900">
                  {yt.title}
                </p>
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
