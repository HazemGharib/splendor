import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { playerDisplayName } from '../../models/Player';
import { NobleTile } from '../game/Noble/NobleTile';

const DISPLAY_MS = 5000;

export function NobleVisitAnnouncement() {
  const nobleVisitAnnouncement = useGameStore((s) => s.nobleVisitAnnouncement);
  const dismissNobleVisitAnnouncement = useGameStore((s) => s.dismissNobleVisitAnnouncement);

  useEffect(() => {
    if (!nobleVisitAnnouncement) return;
    const t = window.setTimeout(() => dismissNobleVisitAnnouncement(), DISPLAY_MS);
    return () => window.clearTimeout(t);
  }, [nobleVisitAnnouncement, dismissNobleVisitAnnouncement]);

  if (!nobleVisitAnnouncement) return null;

  const { noble, playerColor, isAI, at } = nobleVisitAnnouncement;
  const who = playerDisplayName(playerColor, isAI);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 pointer-events-none"
      role="status"
      aria-live="polite"
    >
      <div className="absolute inset-0 bg-black/80 noble-visit-backdrop-enter" aria-hidden />
      <div
        key={at}
        className="relative z-[1] flex flex-col items-center gap-4 max-w-[min(100%,22rem)] noble-visit-announcement-enter"
      >
        <div className="text-center">
          <p className="mb-1 font-display text-xs font-semibold tracking-[0.2em] text-gilt-bright/95 sm:text-sm">
            Noble visit
          </p>
          <p className="font-display text-lg font-semibold text-parch drop-shadow-lg sm:text-xl">{who}</p>
        </div>
        <div className="rounded-full shadow-2xl shadow-velvet/70 ring-2 ring-gilt-bright/40 ring-offset-4 ring-offset-transparent">
          <NobleTile noble={noble} />
        </div>
      </div>
    </div>
  );
}
