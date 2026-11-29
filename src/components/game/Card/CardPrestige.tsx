import { cn } from '../../../utils/cn';

interface CardPrestigeProps {
  prestige: number;
  compact?: boolean;
}

/** Prestige points — Cormorant display numeral, top-left of the card face. */
export function CardPrestige({ prestige, compact = false }: CardPrestigeProps) {
  if (prestige === 0) return null;

  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-full px-1 font-display font-semibold tabular-nums text-[#120e0b]',
        'bg-parch ring-1 ring-gilt/70 shadow-[0_1px_2px_rgba(0,0,0,0.55)]',
        compact ? 'h-5 min-w-5 text-[12px] leading-none' : 'h-7 min-w-7 text-[16px] leading-none'
      )}
      style={{ textShadow: '0 1px 1px rgba(255,255,255,0.3)' }}
      aria-label={`${prestige} prestige`}
    >
      {prestige}
    </div>
  );
}
