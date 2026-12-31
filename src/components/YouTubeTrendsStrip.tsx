import { ArrowUpRight, RefreshCw, Youtube } from 'lucide-react';
import type { YouTubeTrendIdea } from '../types';
import type { UIStrings } from '../lib/i18n';

interface YouTubeTrendsStripProps {
  trends: YouTubeTrendIdea[];
  loading: boolean;
  error: string | null;
  activeTrendId: string | null;
  t: UIStrings;
  onSelectTrend: (trend: YouTubeTrendIdea) => void;
  onRefresh: () => void;
}

export function YouTubeTrendsStrip({
  trends,
  loading,
  error,
  activeTrendId,
  t,
  onSelectTrend,
  onRefresh,
}: YouTubeTrendsStripProps) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Youtube className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              {t.youtubeTrendsTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{t.youtubeTrendsSub}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
          <span>{t.refreshYoutubeTrends}</span>
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {loading && trends.length === 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="h-3 w-20 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-3/4 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {trends.map((trend) => {
            const isSelected = activeTrendId === trend.id;
            return (
              <button
                key={trend.id}
                type="button"
                onClick={() => onSelectTrend(trend)}
                className={`group flex min-h-[120px] flex-col justify-between rounded-2xl border p-4 text-start transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 active:scale-[0.99] ${
                  isSelected
                    ? 'border-rose-500 bg-rose-50/40 shadow-sm'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white hover:shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-semibold truncate"
                      style={{ color: trend.accentColor }}
                    >
                      {trend.styleTag}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-900" />
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold leading-snug text-slate-900">
                    {trend.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {trend.hook}
                  </p>
                </div>
                <span className="mt-2.5 text-xs font-semibold text-slate-700 group-hover:text-rose-600">
                  {t.useYoutubeTrend}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
