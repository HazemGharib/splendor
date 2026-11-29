import { DevelopmentCard } from '../../../models/Card';
import { CardCost } from './CardCost';
import { CardPrestige } from './CardPrestige';
import { CardBonus } from './CardBonus';
import { LevelBadge } from './LevelBadge';
import { AffordableSeal } from './AffordableSeal';
import { cn } from '../../../utils/cn';
import { getCardBackground } from '../../../utils/cardBackgrounds';
import { levelFrameClasses } from '../../../utils/levelStyles';
import type { CardAnimationType } from '../../../hooks/useCardActionAnimation';

interface DevelopmentCardProps {
  card: DevelopmentCard;
  onClick?: () => void;
  /** Opens Buy/Reserve menu; preferred over bare onClick for market cards. */
  onOpenMenu?: (anchor: HTMLElement) => void;
  disabled?: boolean;
  affordable?: boolean;
  /** Pending selection awaiting End Turn. */
  selected?: boolean;
  selectedAction?: 'PURCHASE' | 'RESERVE';
  animationType?: CardAnimationType | null;
  isAnimating?: boolean;
  isNew?: boolean;
}

const levelHoverGlow = {
  1: 'hover:shadow-bronze/25',
  2: 'hover:shadow-silver/25',
  3: 'hover:shadow-goldm/25',
} as const;

const animationClasses: Record<CardAnimationType, string> = {
  purchase: 'card-purchase',
  reserve: 'card-reserve',
};

export function DevelopmentCardComponent({
  card,
  onClick,
  onOpenMenu,
  disabled,
  affordable = true,
  selected = false,
  selectedAction,
  animationType,
  isAnimating = false,
  isNew = false,
}: DevelopmentCardProps) {
  const backgroundUrl = getCardBackground(card.level, card.bonus);
  const isInteractive = Boolean((onOpenMenu || onClick) && !disabled && !isAnimating);
  const showAffordableHint = isInteractive && affordable && !selected;

  const activate = (el: HTMLElement) => {
    if (onOpenMenu) onOpenMenu(el);
    else onClick?.();
  };

  return (
    <div
      className={cn(
        'relative w-44 h-60 rounded-xl border-2 overflow-hidden touch-manipulation',
        'shadow-lg shadow-black/40 ring-1 ring-fg/10',
        'transition-[transform,box-shadow,opacity] duration-base ease-out',
        levelFrameClasses[card.level],
        isInteractive &&
          'cursor-pointer hover:scale-[1.03] hover:-translate-y-1 hover:shadow-xl active:scale-[0.98] active:translate-y-0',
        isInteractive && levelHoverGlow[card.level],
        showAffordableHint && 'card-affordable shadow-affordable',
        selected && 'ring-2 ring-gilt-bright shadow-lg shadow-gilt/30 scale-[1.02]',
        !affordable && !isInteractive && !disabled && 'opacity-75 saturate-[0.85]',
        disabled && !selected && 'opacity-50 cursor-not-allowed',
        !isInteractive && !disabled && !selected && 'opacity-90',
        isNew && !isAnimating && 'card-enter',
        isAnimating && animationType && animationClasses[animationType]
      )}
      onClick={
        isInteractive
          ? (e) => {
              activate(e.currentTarget);
            }
          : undefined
      }
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      aria-haspopup={onOpenMenu ? 'dialog' : undefined}
      aria-label={
        isInteractive
          ? `Level ${card.level} card, ${card.prestige} prestige, ${card.bonus} bonus — open Buy or Reserve`
          : !affordable
            ? `Level ${card.level} card — cannot afford`
            : undefined
      }
      onKeyDown={
        isInteractive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                activate(e.currentTarget);
              }
            }
          : undefined
      }
    >
      <img
        src={backgroundUrl}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
        draggable={false}
        loading="lazy"
        decoding="async"
      />

      {showAffordableHint && (
        <div
          className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-br from-gilt-bright/15 via-transparent to-gilt/10"
          aria-hidden
        />
      )}

      {showAffordableHint && <AffordableSeal />}

      <div className="relative z-10 p-3 flex flex-col h-full">
        <div className="flex items-start justify-between gap-1 bg-gradient-to-b from-black/70 to-transparent">
          <CardPrestige prestige={card.prestige} />
          <LevelBadge level={card.level} size="sm" className="mt-0.5" />
        </div>

        <div className="flex-1 flex items-start justify-start -mt-1">
          <CardBonus bonus={card.bonus} size="md" />
        </div>

        <div className="bg-gradient-to-t from-black/80 to-transparent pt-4 -m-3 mt-0 p-2">
          <div className="min-h-[52px] flex items-end">
            <CardCost cost={card.cost} />
          </div>

          {selected && selectedAction && (
            <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-gilt-bright">
              {selectedAction === 'RESERVE' ? 'Reserved — End Turn' : 'Selected — End Turn'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
