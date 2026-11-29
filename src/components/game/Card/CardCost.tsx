import { CardCost as CardCostType, GemColor } from '../../../models/Card';
import { GemIllustration, type GemKind } from '../Gem/GemIllustration';
import { cn } from '../../../utils/cn';

interface CardCostProps {
  cost: CardCostType;
  showDiscount?: boolean;
  discount?: Partial<Record<GemColor, number>>;
  /** Compact market card — 2-col grid so 4–5 costs fit at ~71px width. */
  compact?: boolean;
}

const gemColors: Record<string, string> = {
  emerald: 'text-gem-emerald',
  diamond: 'text-fg',
  sapphire: 'text-gem-sapphire',
  onyx: 'text-fg-muted',
  ruby: 'text-gem-ruby',
};

export function CardCost({ cost, showDiscount, discount, compact = false }: CardCostProps) {
  return (
    <div
      className={cn(
        compact ? 'grid w-full grid-cols-2 gap-0.5' : 'flex flex-wrap gap-0.5'
      )}
    >
      {Object.entries(cost).map(([color, amount]) => {
        if (!amount) return null;

        const discountAmount = showDiscount && discount ? discount[color as GemColor] || 0 : 0;
        const finalCost = Math.max(0, amount - discountAmount);

        return (
          <div
            key={color}
            className={cn(
              'flex items-center rounded font-bold tabular-nums',
              'bg-raised border border-line/20 shadow-sm ring-1 ring-black/40',
              gemColors[color],
              compact
                ? 'min-w-0 gap-0.5 px-0.5 py-0.5 text-[11px] leading-none'
                : 'gap-0.5 px-1 py-0.5 text-[11px] leading-none md:gap-1 md:px-1.5 md:py-1 md:text-sm'
            )}
          >
            <span className="shrink-0">{finalCost}</span>
            {showDiscount && discountAmount > 0 && (
              <span className="text-[9px] line-through opacity-50 md:text-xs">{amount}</span>
            )}
            <GemIllustration
              kind={color as GemKind}
              size="xs"
              className={cn('z-10 shrink-0', compact && '!h-2.5 !w-2.5')}
            />
          </div>
        );
      })}
    </div>
  );
}
