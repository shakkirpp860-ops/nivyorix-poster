import { PenLine, RefreshCw, Zap } from 'lucide-react';
import type { BusinessIdea } from '../types';

interface BusinessIdeasPanelProps {
  categoryLabel: string;
  ideas: BusinessIdea[];
  loading: boolean;
  error: string | null;
  disabled: boolean;
  onRefresh: () => void;
  onFillText: (idea: BusinessIdea) => void;
  onOneTapCreate: (idea: BusinessIdea) => void;
}

export function BusinessIdeasPanel({
  categoryLabel,
  ideas,
  loading,
  error,
  disabled,
  onRefresh,
  onFillText,
  onOneTapCreate,
}: BusinessIdeasPanelProps) {
  return (
    <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900">
            Instant Ad Ideas · {categoryLabel}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Fill into your form or tap 1-Tap Create to build a complete poster immediately.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Ideas</span>
        </button>
      </div>

      {error && (
        <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </p>
      )}

      {loading && ideas.length === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {ideas.map((idea) => (
            <article
              key={idea.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 transition-colors hover:border-slate-300"
            >
              <div>
                <p
                  className="text-[11px] font-bold"
                  style={{ color: idea.accentColor }}
                >
                  {idea.tag}
                </p>
                <h4 className="mt-0.5 text-sm font-bold text-slate-900">
                  {idea.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  &ldquo;{idea.dialogue}&rdquo;
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onFillText(idea)}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-100"
                >
                  <PenLine className="h-3.5 w-3.5 shrink-0" />
                  <span>Fill Text</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOneTapCreate(idea)}
                  disabled={disabled}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-2.5 text-xs font-bold text-white whitespace-nowrap transition-colors hover:bg-rose-700 disabled:opacity-60"
                >
                  <Zap className="h-3.5 w-3.5 shrink-0" />
                  <span>1-Tap Create</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
