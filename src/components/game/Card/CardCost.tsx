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
  diamond: 'text-parch',
  sapphire: 'text-gem-sapphire',
  onyx: 'text-parch',
  ruby: 'text-gem-ruby',
};

/**
 * Cost chips sit over the card art + soft bottom gradient (no dark plate box).
 * Readability comes from text shadow + the card’s rising gradient.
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
            className={cn(
              'flex items-center rounded-sm bg-black/50 px-0.5 py-[1px] font-extrabold tabular-nums',
              'drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
              gemColors[color],
              compact
                ? 'min-w-0 gap-0.5 text-[12px] leading-none'
                : 'gap-0.5 text-sm leading-none md:gap-1'
            )}
            style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95), 0 0 6px rgba(0,0,0,0.55)' }}
          >
            <span className="shrink-0">{finalCost}</span>
            {showDiscount && discountAmount > 0 && (
              <span className="text-[9px] font-semibold line-through opacity-60 md:text-xs">
                {amount}
              </span>
            )}
            <GemIllustration
              kind={color as GemKind}
              size="xs"
              className={cn(
                'z-10 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
                compact && '!h-2.5 !w-2.5'
              )}
            />
          </div>
        );
      })}
    </div>
  );
}
