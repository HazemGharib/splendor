import { CardCost as CardCostType, GemColor } from '../../../models/Card';
import { GemIllustration, type GemKind } from '../Gem/GemIllustration';
import { cn } from '../../../utils/cn';

interface CardCostProps {
  cost: CardCostType;
  showDiscount?: boolean;
  discount?: Partial<Record<GemColor, number>>;
}

const gemColors: Record<string, string> = {
  emerald: 'text-gem-emerald',
  diamond: 'text-fg',
  sapphire: 'text-gem-sapphire',
  onyx: 'text-fg-muted',
  ruby: 'text-gem-ruby',
};

export function CardCost({ cost, showDiscount, discount }: CardCostProps) {
  
  return (
    <div className="flex gap-0.5 flex-wrap">
      {Object.entries(cost).map(([color, amount]) => {
        if (!amount) return null;
        
        const discountAmount = showDiscount && discount ? discount[color as GemColor] || 0 : 0;
        const finalCost = Math.max(0, amount - discountAmount);
        
        return (
          <div
            key={color}
            className={cn(
              'flex items-center gap-1 px-1.5 py-1 rounded text-sm font-bold tabular-nums',
              'bg-raised border border-line/20 shadow-sm ring-1 ring-black/40',
              gemColors[color]
            )}
          >
            <span>{finalCost}</span>
            {showDiscount && discountAmount > 0 && (
              <span className="line-through opacity-50 text-xs">{amount}</span>
            )}
            <GemIllustration kind={color as GemKind} size="xs" className="z-10" />
          </div>
        );
      })}
    </div>
  );
}
