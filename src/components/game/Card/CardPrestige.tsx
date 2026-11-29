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
        'flex items-center justify-center rounded-full',
        'bg-gradient-to-b from-amber-100 to-amber-300 font-bold text-ink',
        'shadow-md shadow-black/40 ring-1 ring-parch/50',
        compact
          ? 'relative h-5 w-5 text-[11px]'
          : 'absolute right-2 top-2 h-6 w-6 text-sm'
      )}
    >
      {prestige}
    </div>
  );
}
