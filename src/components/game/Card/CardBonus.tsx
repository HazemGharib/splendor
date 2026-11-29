import { CardBonus as CardBonusType } from '../../../models/Card';
import { GemIllustration } from '../Gem/GemIllustration';
import { useColorblindMode } from '../../../hooks/useColorblindMode';
import { cn } from '../../../utils/cn';

interface CardBonusProps {
  bonus: CardBonusType;
  size?: 'sm' | 'md' | 'lg';
}

const gemLabels: Record<CardBonusType, string> = {
  emerald: 'E',
  diamond: 'D',
  sapphire: 'S',
  onyx: 'O',
  ruby: 'R',
};

/** Bonus gem on a small gilt medallion (top-right of the card face). */
export function CardBonus({ bonus, size = 'md' }: CardBonusProps) {
  const { enabled: colorblindMode } = useColorblindMode();
  const gemSize = size === 'lg' ? 'md' : size === 'md' ? 'sm' : 'xs';

  return (
    <div
      className={cn(
        'gem-bonus relative inline-flex items-center justify-center rounded-full',
        'bg-gradient-to-b from-gilt-bright/90 via-gilt to-goldm-deep',
        'shadow-[0_1px_2px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.45)]',
        'ring-1 ring-parch/55',
        size === 'sm' && 'h-6 w-6 p-0.5',
        size === 'md' && 'h-8 w-8 p-1',
        size === 'lg' && 'h-10 w-10 p-1.5'
      )}
      title={`${bonus} bonus`}
    >
      <GemIllustration kind={bonus} size={gemSize} />
      {colorblindMode && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-[10px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            {gemLabels[bonus]}
          </span>
        </div>
      )}
    </div>
  );
}
