import { ArrowUpRight, RefreshCw } from 'lucide-react';
import type { DailyIdea } from '../types';
import type { UIStrings } from '../lib/i18n';

interface DailyIdeasStripProps {
  ideas: DailyIdea[];
  loading: boolean;
  error: string | null;
  t: UIStrings;
  onSelectIdea: (idea: DailyIdea) => void;
  onRefresh: () => void;
  compact?: boolean;
}

export function DailyIdeasStrip({
  ideas,
  loading,
  error,
  t,
  onSelectIdea,
  onRefresh,
  compact = false,
}: DailyIdeasStripProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            {t.dailyIdeasTitle}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">{t.dailyIdeasSub}</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
          <span>{t.refreshIdeas}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading && ideas.length === 0 ? (
        <div className={`grid gap-3 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="h-3 w-20 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-3/4 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-full rounded bg-slate-100" />
              <div className="mt-1.5 h-3 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : (
        <div className={`grid gap-3 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
          {ideas.map((idea) => (
            <button
              key={idea.id}
              type="button"
              onClick={() => onSelectIdea(idea)}
              className="group flex min-h-[118px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-start transition-all duration-150 hover:border-slate-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 active:scale-[0.99]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs font-semibold"
                    style={{ color: idea.accentColor }}
                  >
                    {idea.category}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-900" />
                </div>
                <h3 className="mt-1.5 text-base font-bold leading-snug text-slate-900">
                  {idea.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                  {idea.hook}
                </p>
              </div>
              <span className="mt-3 text-xs font-semibold text-slate-700 group-hover:text-rose-600">
                {t.useIdea}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
