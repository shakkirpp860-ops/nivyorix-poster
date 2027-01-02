import { useEffect } from 'react';
import { HelpCircle, Image as ImageIcon, Share2, Sparkles, X } from 'lucide-react';
import type { UIStrings } from '../lib/i18n';

interface QuickGuideModalProps {
  open: boolean;
  onClose: () => void;
  t: UIStrings;
}

export function QuickGuideModal({ open, onClose, t }: QuickGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const steps = [
    {
      num: '1',
      icon: Sparkles,
      title: t.guideStep1Title,
      desc: t.guideStep1Desc,
      tint: 'bg-rose-50 text-rose-600 ring-rose-200/70',
    },
    {
      num: '2',
      icon: ImageIcon,
      title: t.guideStep2Title,
      desc: t.guideStep2Desc,
      tint: 'bg-amber-50 text-amber-600 ring-amber-200/70',
    },
    {
      num: '3',
      icon: Share2,
      title: t.guideStep3Title,
      desc: t.guideStep3Desc,
      tint: 'bg-emerald-50 text-emerald-600 ring-emerald-200/70',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-guide-title"
        dir={t.dir}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <HelpCircle className="h-5 w-5" />
            </span>
            <div>
              <h2 id="quick-guide-title" className="font-display text-lg font-extrabold text-slate-900">
                {t.guideTitle}
              </h2>
              <p className="text-xs text-slate-500">{t.guideSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 ${step.tint}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-extrabold text-slate-400 tabular-nums">
                      0{step.num}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{step.title}</h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 rounded-2xl bg-slate-900 px-4 py-3 text-xs leading-relaxed text-slate-200">
          {t.guideTip}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-rose-600 px-4 text-sm font-bold text-white transition-colors hover:bg-rose-700"
        >
          {t.guideGotIt}
        </button>
      </div>
    </div>
  );
}
