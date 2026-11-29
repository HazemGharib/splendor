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
   * Compact mobile market layout (~71px at 360px viewport).
   * Prestige top-left; bonus medallion top-right; costs at bottom.
   */
  compact?: boolean;
}

const animationClasses: Record<CardAnimationType, string> = {
  purchase: 'card-purchase',
  reserve: 'card-reserve',
};

/**
 * Merchant's Ledger development card:
 * parchment frame (~6px) + 1px gilt edge; oil art as hero;
 * prestige (Cormorant) top-left; bonus gem medallion top-right;
 * cost pips at bottom; level I/II/III metal frame.
 */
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
      data-development-card
      className={cn(
        'relative touch-manipulation overflow-hidden',
        /* parchment frame (~6px) with 1px gilt edge */
        'border border-gilt bg-parch p-[6px]',
        showAffordableHint ? 'shadow-affordable' : 'shadow-lg shadow-black/40',
        'transition-[transform,box-shadow,opacity] duration-base ease-out',
        compact
          ? 'flex h-auto w-full min-h-[9.25rem] flex-col rounded-lg aspect-[10/16]'
          : 'h-60 w-44 rounded-xl',
        isInteractive &&
          (compact
            ? 'cursor-pointer active:scale-[0.98]'
            : 'cursor-pointer hover:scale-[1.03] hover:-translate-y-1 hover:shadow-xl active:scale-[0.98] active:translate-y-0'),
        showAffordableHint && 'card-affordable',
        selected && 'ring-2 ring-gilt-bright shadow-lg shadow-gilt/30 scale-[1.02]',
        /* Not heavily dimmed when unaffordable */
        !affordable && !selected && 'opacity-[0.92] saturate-[0.92]',
        disabled && !selected && 'opacity-50 cursor-not-allowed',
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
      {/* Inner metal-framed art window */}
      <div
        className={cn(
          'relative h-full w-full overflow-hidden rounded-[4px] border-2',
          levelFrameClasses[card.level]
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
            className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-br from-gilt-bright/10 via-transparent to-gilt/5"
            aria-hidden
          />
        )}

        {showAffordableHint && <AffordableSeal size={compact ? 'sm' : 'md'} />}

        {compact ? (
          <div className="relative z-10 flex h-full min-h-0 flex-col p-1">
            <div className="relative flex h-7 shrink-0 items-start justify-between gap-0.5">
              <div className="flex items-center gap-0.5">
                <CardPrestige prestige={card.prestige} compact />
                <LevelBadge level={card.level} size="sm" showPips={false} className="!h-5 !w-5" />
              </div>
              <CardBonus bonus={card.bonus} size="sm" />
            </div>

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
          <div className="relative z-10 flex h-full flex-col p-2.5">
            <div className="flex items-start justify-between gap-1">
              <div className="flex flex-col items-start gap-1">
                <CardPrestige prestige={card.prestige} />
                <LevelBadge level={card.level} size="sm" />
              </div>
              <CardBonus bonus={card.bonus} size="md" />
            </div>

            <div className="mt-auto -mx-2.5 -mb-2.5 bg-[linear-gradient(to_top,rgba(0,0,0,0.85)_0%,rgba(0,0,0,0.55)_30%,rgba(0,0,0,0)_60%)] px-2.5 pb-2.5 pt-8">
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
    </div>
  );
}
