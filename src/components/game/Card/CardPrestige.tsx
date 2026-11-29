import { cn } from '../../../utils/cn';

interface CardPrestigeProps {
  prestige: number;
  compact?: boolean;
}

export function CardPrestige({ prestige, compact = false }: CardPrestigeProps) {
  if (prestige === 0) return null;

  return (
    <div
      className={cn(
        'absolute flex items-center justify-center rounded-full',
        'bg-gradient-to-b from-amber-100 to-amber-300 font-bold text-ink',
        'shadow-md shadow-black/40 ring-1 ring-parch/50',
        compact
          ? 'right-1.5 top-1.5 h-5 w-5 text-[11px]'
          : 'right-1.5 top-1.5 h-5 w-5 text-[11px] md:right-2 md:top-2 md:h-6 md:w-6 md:text-sm'
      )}
    >
      {prestige}
    </div>
  );
}
