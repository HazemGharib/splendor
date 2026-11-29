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

/**
 * Cost numerals are white for contrast; gem icons carry the color.
 * No dark box — readability from text-shadow + the card’s bottom gradient.
 */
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
            data-cost-item
            className={cn(
              'flex items-center font-extrabold tabular-nums text-white',
              compact
                ? 'min-w-0 gap-0.5 text-[12px] leading-none'
                : 'gap-0.5 text-sm leading-none md:gap-1'
            )}
            style={{
              textShadow:
                '0 1px 2px rgba(0,0,0,1), 0 0 4px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.7)',
            }}
          >
            <span className="cost-number shrink-0">{finalCost}</span>
            {showDiscount && discountAmount > 0 && (
              <span className="text-[9px] font-semibold text-white/70 line-through md:text-xs">
                {amount}
              </span>
            )}
            <GemIllustration
              kind={color as GemKind}
              size="xs"
              className={cn(
                'cost-gem z-10 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
                compact && '!h-2.5 !w-2.5'
              )}
            />
          </div>
        );
      })}
    </div>
  );
}
