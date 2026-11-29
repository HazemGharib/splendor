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
  /** Disable unaffordable dimming while visual easter eggs are active. */
  suppressUnaffordableDim?: boolean;
  /**
   * Compact mobile market layout (~71px at 360px viewport).
   * Bonus sits top-left; costs use a reserved 2-col plate — no overlap/clip.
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
  suppressUnaffordableDim = false,
  compact = false,
}: DevelopmentCardProps) {
  const backgroundUrl = getCardBackground(card.level, card.bonus);
  const isInteractive = Boolean((onOpenMenu || onClick) && !disabled && !isAnimating);
  const showAffordableHint = isInteractive && affordable && !selected;
  const showUnaffordableDim = !affordable && !selected && !suppressUnaffordableDim;

  const activate = (el: HTMLElement) => {
    if (onOpenMenu) onOpenMenu(el);
    else onClick?.();
  };

  return (
    <div
      data-development-card
      className={cn(
        'relative overflow-hidden touch-manipulation border-2',
        'shadow-lg shadow-black/40 ring-1 ring-fg/10',
        'transition-[transform,box-shadow,opacity] duration-base ease-out',
        levelFrameClasses[card.level],
        compact
          ? // Tall enough for a 3-row / 2-col cost plate at ~71px width
            'flex h-auto w-full min-h-[9.25rem] flex-col rounded-lg aspect-[10/16]'
          : 'h-60 w-44 rounded-xl',
        isInteractive &&
          (compact
            ? 'cursor-pointer active:scale-[0.98]'
            : 'cursor-pointer hover:scale-[1.03] hover:-translate-y-1 hover:shadow-xl active:scale-[0.98] active:translate-y-0'),
        isInteractive && !compact && levelHoverGlow[card.level],
        showAffordableHint && 'card-affordable shadow-affordable',
        selected && 'ring-2 ring-gilt-bright shadow-lg shadow-gilt/30 scale-[1.02]',
        showUnaffordableDim && 'card-unaffordable-dim',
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
      <div
        data-card-art-layer
        className={cn(
          'absolute inset-0',
          showUnaffordableDim &&
            'opacity-[0.55] saturate-[0.6] transition-[opacity,filter] duration-200 motion-reduce:transition-none'
        )}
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
      </div>

      {showAffordableHint && !compact && <AffordableSeal />}

      {compact ? (
        <div className="relative z-10 flex h-full min-h-0 flex-col p-1">
          {/* Header: bonus top-left, level + prestige top-right — clear of cost plate */}
          <div className="relative flex h-6 shrink-0 items-start justify-between gap-0.5">
            {/* Level lives in the row header; keep face chrome to bonus + prestige only */}
            <CardBonus bonus={card.bonus} size="sm" />
            <CardPrestige prestige={card.prestige} compact />
          </div>

          {/* Soft bottom gradient — costs sit at the bottom inside the dark band */}
          <div className="mt-auto flex min-h-[45%] flex-col justify-end bg-[linear-gradient(to_top,rgba(0,0,0,0.85)_0%,rgba(0,0,0,0.62)_28%,rgba(0,0,0,0)_55%)] px-0.5 pb-0.5 pt-4">
            <CardCost cost={card.cost} compact />
            {selected && selectedAction && (
              <p className="mt-0.5 text-[10px] font-semibold uppercase leading-tight tracking-wide text-gilt-bright drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                {selectedAction === 'RESERVE' ? 'Reserved — End Turn' : 'Selected — End Turn'}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex h-full flex-col p-3">
          <div className="flex items-start justify-between gap-1 bg-gradient-to-b from-black/70 to-transparent">
            <CardPrestige prestige={card.prestige} />
            <LevelBadge level={card.level} size="sm" className="mt-0.5" />
          </div>

          <div className="-mt-1 flex flex-1 items-start justify-start">
            <CardBonus bonus={card.bonus} size="md" />
          </div>

          <div className="-m-3 mt-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-2 pt-6">
            <div className="flex min-h-[52px] items-end">
              <CardCost cost={card.cost} />
            </div>

            {selected && selectedAction && (
              <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-gilt-bright drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                {selectedAction === 'RESERVE' ? 'Reserved — End Turn' : 'Selected — End Turn'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
