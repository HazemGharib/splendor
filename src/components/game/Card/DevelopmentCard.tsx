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
  /**
   * Real compact layout (readable 11–12px cost numerals). Used on mobile
   * market rows instead of CSS scale transforms.
   */
  compact?: boolean;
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
  compact = false,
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
        'relative overflow-hidden touch-manipulation border-2',
        'shadow-lg shadow-black/40 ring-1 ring-fg/10',
        'transition-[transform,box-shadow,opacity] duration-base ease-out',
        levelFrameClasses[card.level],
        compact
          ? // Taller than 11/15 so 3-cost rows stay unclipped at ~80px width
            'aspect-[10/15] h-auto w-full min-h-[7.5rem] rounded-lg'
          : 'h-60 w-44 rounded-xl',
        isInteractive &&
          (compact
            ? 'cursor-pointer active:scale-[0.98]'
            : 'cursor-pointer hover:scale-[1.03] hover:-translate-y-1 hover:shadow-xl active:scale-[0.98] active:translate-y-0'),
        isInteractive && !compact && levelHoverGlow[card.level],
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
        className="absolute inset-0 h-full w-full object-cover"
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

      {showAffordableHint && !compact && <AffordableSeal />}

      <div
        className={cn('relative z-10 flex h-full flex-col', compact ? 'p-1' : 'p-3')}
      >
        <div
          className={cn(
            'flex shrink-0 items-start justify-between gap-1 bg-gradient-to-b from-black/70 to-transparent',
            compact && 'p-0.5'
          )}
        >
          <CardPrestige prestige={card.prestige} compact={compact} />
          <LevelBadge
            level={card.level}
            size="sm"
            showPips={!compact}
            className={compact ? 'mt-0' : 'mt-0.5'}
          />
        </div>

        <div
          className={cn(
            'flex min-h-0 flex-1 items-start justify-start',
            compact ? 'mt-0.5' : '-mt-1'
          )}
        >
          <CardBonus bonus={card.bonus} size={compact ? 'sm' : 'md'} />
        </div>

        <div
          className={cn(
            'shrink-0 bg-gradient-to-t from-black/85 to-transparent',
            compact ? 'mt-auto p-0.5 pt-1.5' : '-m-3 mt-0 p-2 pt-4'
          )}
        >
          {/* Reserve space for a wrapped 2-line cost row on compact cards */}
          <div className={cn('flex items-end', compact ? 'min-h-[2.25rem]' : 'min-h-[52px]')}>
            <CardCost cost={card.cost} compact={compact} />
          </div>

          {selected && selectedAction && (
            <p
              className={cn(
                'font-semibold uppercase tracking-wide text-gilt-bright',
                compact ? 'mt-0.5 text-[9px] leading-tight' : 'mt-1.5 text-[10px]'
              )}
            >
              {selectedAction === 'RESERVE' ? 'Reserved — End Turn' : 'Selected — End Turn'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
