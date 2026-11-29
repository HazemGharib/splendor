import { CardCost as CardCostType, GemColor } from '../../../models/Card';
import { GemIllustration, type GemKind } from '../Gem/GemIllustration';
import { cn } from '../../../utils/cn';

interface CardCostProps {
  cost: CardCostType;
  showDiscount?: boolean;
  discount?: Partial<Record<GemColor, number>>;
  /** Force compact numerals (also applied via max-md on market cards). */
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
    <div className="flex flex-wrap gap-0.5">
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
                ? 'gap-0.5 px-0.5 py-0.5 text-[12px] leading-none'
                : 'gap-0.5 px-1 py-0.5 text-[11px] leading-none md:gap-1 md:px-1.5 md:py-1 md:text-sm'
            )}
          >
            <span>{finalCost}</span>
            {showDiscount && discountAmount > 0 && (
              <span className="text-[9px] line-through opacity-50 md:text-xs">{amount}</span>
            )}
            <GemIllustration kind={color as GemKind} size="xs" className="z-10" />
          </div>
        );
      })}
    </div>
  );
}
