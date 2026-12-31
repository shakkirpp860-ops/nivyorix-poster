import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { UIStrings } from '../lib/i18n';

interface OfflineBannerProps {
  t: UIStrings;
}

export function OfflineBanner({ t }: OfflineBannerProps) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-lg lg:bottom-6"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
      <span>{t.offlineBanner}</span>
    </div>
  );
}
