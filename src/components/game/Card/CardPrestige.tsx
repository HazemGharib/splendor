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
        'flex items-center justify-center font-display font-semibold tabular-nums text-ink',
        'drop-shadow-[0_1px_1px_rgba(239,227,200,0.55)]',
        compact ? 'h-5 min-w-5 text-[15px] leading-none' : 'h-7 min-w-7 text-[22px] leading-none'
      )}
      aria-label={`${prestige} prestige`}
    >
      {prestige}
    </div>
  );
}
