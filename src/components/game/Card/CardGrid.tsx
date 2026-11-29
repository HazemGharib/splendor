import { useCallback, useState, type ReactNode } from 'react';
import { DevelopmentCard } from '../../../models/Card';
import { DevelopmentCardComponent } from './DevelopmentCard';
import { MiniDeckPile } from './DeckPile';
import { LevelRowLabel } from './LevelBadge';
import { CardActionSheet } from './CardActionSheet';
import { SplashMosaicFlip } from '../EasterEgg/SplashMosaicFlip';
import { RuleEngine } from '../../../services/RuleEngine';
import { TokenSupply } from '../../../models/GameState';
import { GAME_CONSTANTS } from '../../../utils/constants';
import { cn } from '../../../utils/cn';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleHeader,
  CollapsibleToggle,
} from '../../ui/Collapsible';
import type { CardAnimationType } from '../../../hooks/useCardActionAnimation';
import {
  MOBILE_MARKET_ROW_CLASS,
  MOBILE_MARKET_SLOT_CLASS,
} from '../../../utils/marketTileMobileClasses';
import { mosaicRowForLevel } from '../../../utils/splashMosaic';
import type { MosaicTileKey } from '../../../hooks/useSplashMosaic';

interface CardGridProps {
  cards: DevelopmentCard[];
  /** Face-down cards remaining in this level's deck (not counting visible row). */
  deckCount?: number;
  onCardClick?: (cardId: string) => void;
  onReserve?: (cardId: string) => void;
  onReserveBlind?: () => void;
  /** Current player's reserved card count (for max-3 rule). */
  reservedCardCount?: number;
  playerTokens?: import('../../../models/Player').TokenInventory;
  playerBonuses?: import('../../../models/Player').BonusInventory;
  tokenSupply?: TokenSupply;
  disabled?: boolean;
  level: 1 | 2 | 3;
  selectedCardId?: string | null;
  pendingActionType?: 'PURCHASE' | 'RESERVE' | 'RESERVE_DECK' | null;
  pendingReserveDeckLevel?: 1 | 2 | 3 | null;
  animatingCardId?: string | null;
  animatingCardType?: CardAnimationType | null;
  /** Splash mosaic (cosmetic). */
  mosaicPlaying?: boolean;
  mosaicFlipped?: ReadonlySet<MosaicTileKey>;
  mosaicFlipping?: ReadonlySet<MosaicTileKey>;
  mosaicTransitionMs?: ReadonlyMap<MosaicTileKey, number>;
  mosaicTileKey?: (row: number, col: number) => MosaicTileKey;
}

function EmptySlotFace({ compact }: { compact: boolean }) {
  if (compact) {
    return (
      <div className="flex aspect-[10/16] min-h-[9.25rem] w-full items-center justify-center rounded-lg border-2 border-dashed border-line/10 bg-fg/[0.02]">
        <svg className="h-6 w-6 text-fg/10" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M12 2L20 8.5V15.5L12 22L4 15.5V8.5L12 2Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex h-60 w-44 flex-shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-line/10 bg-fg/[0.02]">
      <svg className="h-10 w-10 text-fg/10" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M12 2L20 8.5V15.5L12 22L4 15.5V8.5L12 2Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function CardGrid({
  cards,
  deckCount = 0,
  onCardClick,
  onReserve,
  onReserveBlind,
  reservedCardCount = 0,
  playerTokens,
  playerBonuses,
  tokenSupply: _tokenSupply,
  disabled,
  level,
  selectedCardId,
  pendingActionType,
  pendingReserveDeckLevel,
  animatingCardId,
  animatingCardType,
  mosaicPlaying = false,
  mosaicFlipped,
  mosaicFlipping,
  mosaicTransitionMs,
  mosaicTileKey,
}: CardGridProps) {
  const [expanded, setExpanded] = useState(true);
  const [menuCardId, setMenuCardId] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const isMdUp = useMediaQuery('(min-width: 768px)');
  const useCompactCards = !isMdUp;

  // Force-expand during mosaic; close any open sheet by ignoring menu state
  const rowExpanded = mosaicPlaying ? true : expanded;
  const activeMenuCardId = mosaicPlaying ? null : menuCardId;

  const reservedSlotsFull =
    reservedCardCount >= GAME_CONSTANTS.PLAYER.MAX_RESERVED_CARDS;
  const canReserveBlind = Boolean(onReserveBlind) && !reservedSlotsFull && !disabled;

  const menuCard = activeMenuCardId
    ? cards.find((c) => c.id === activeMenuCardId)
    : undefined;
  const row = mosaicRowForLevel(level);

  const closeMenu = useCallback(() => {
    setMenuCardId(null);
    setMenuAnchor(null);
  }, []);

  const openMenu = useCallback(
    (cardId: string, el: HTMLElement | null) => {
      if (disabled || mosaicPlaying) return;
      setMenuCardId(cardId);
      setMenuAnchor(el);
    },
    [disabled, mosaicPlaying]
  );

  const tileKey = mosaicTileKey ?? ((r: number, c: number) => `${r}-${c}` as MosaicTileKey);

  const slots: Array<{ key: string; col: number; node: ReactNode }> = [];

  cards.forEach((card, index) => {
    const canAfford =
      playerTokens && playerBonuses
        ? RuleEngine.canAffordCard(card.cost, playerTokens, playerBonuses)
        : true;

    const isAnimating = animatingCardId === card.id;
    const isNew = !isAnimating;
    const isMenuOpen = activeMenuCardId === card.id;
    const col = index;
    const k = tileKey(row, col);

    slots.push({
      key: card.id,
      col,
      node: (
        <SplashMosaicFlip
          row={row}
          col={col}
          level={level}
          compact={useCompactCards}
          flipped={Boolean(mosaicFlipped?.has(k))}
          flipping={Boolean(mosaicFlipping?.has(k))}
          transitionMs={mosaicTransitionMs?.get(k) ?? null}
        >
          <DevelopmentCardComponent
            card={card}
            compact={useCompactCards}
            affordable={canAfford}
                    suppressUnaffordableDim={mosaicPlaying}
            onOpenMenu={
              !disabled && !isAnimating && !mosaicPlaying && playerTokens && playerBonuses
                ? (el) => openMenu(card.id, el)
                : undefined
            }
            disabled={disabled || isAnimating || mosaicPlaying}
            selected={selectedCardId === card.id || isMenuOpen}
            selectedAction={
              selectedCardId === card.id &&
              (pendingActionType === 'PURCHASE' || pendingActionType === 'RESERVE')
                ? pendingActionType
                : undefined
            }
            isAnimating={isAnimating}
            animationType={isAnimating ? animatingCardType : null}
            isNew={isNew}
          />
        </SplashMosaicFlip>
      ),
    });
  });

  Array.from({ length: 4 - cards.length }).forEach((_, i) => {
    const col = cards.length + i;
    const k = tileKey(row, col);
    slots.push({
      key: `empty-${level}-${i}`,
      col,
      node: (
        <SplashMosaicFlip
          row={row}
          col={col}
          level={level}
          compact={useCompactCards}
          flipped={Boolean(mosaicFlipped?.has(k))}
          flipping={Boolean(mosaicFlipping?.has(k))}
          transitionMs={mosaicTransitionMs?.get(k) ?? null}
        >
          <EmptySlotFace compact={useCompactCards} />
        </SplashMosaicFlip>
      ),
    });
  });

  return (
    <div>
      <Collapsible
        expanded={rowExpanded}
        onExpandedChange={mosaicPlaying ? () => undefined : setExpanded}
        label={`level ${level} card row`}
      >
        <CollapsibleHeader>
          <div className="flex items-center gap-1.5">
            <LevelRowLabel level={level} />
            {!rowExpanded && (
              <span className="ml-1 normal-case tracking-normal text-fg-muted text-xs sm:text-sm">
                · {cards.length} card{cards.length === 1 ? '' : 's'} shown
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div
              className={cn(
                pendingActionType === 'RESERVE_DECK' && pendingReserveDeckLevel === level
                  ? 'rounded-md ring-2 ring-gilt-bright'
                  : undefined
              )}
            >
              <MiniDeckPile
                level={level}
                count={deckCount}
                // Always pass the handler so Konami Level III / I taps work while
                // reserve is locked; MiniDeckPile only shows Reserve when allowed.
                onReserveBlind={onReserveBlind}
                disabled={disabled || reservedSlotsFull || !canReserveBlind}
              />
            </div>
            <CollapsibleToggle />
          </div>
        </CollapsibleHeader>

        <CollapsibleContent className="md:-mx-4 xl:mx-0">
          <div className={MOBILE_MARKET_ROW_CLASS}>
            {slots.map((slot) => (
              <div
                key={slot.key}
                className={cn(
                  MOBILE_MARKET_SLOT_CLASS,
                  'max-md:w-full lg:min-h-[15rem] xl:min-h-0'
                )}
              >
                {slot.node}
              </div>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {menuCard && playerTokens && playerBonuses && !mosaicPlaying && (
        <CardActionSheet
          card={menuCard}
          open
          onClose={closeMenu}
          anchorEl={menuAnchor}
          canAfford={RuleEngine.canAffordCard(
            menuCard.cost,
            playerTokens,
            playerBonuses
          )}
          shortfall={RuleEngine.getAffordabilityShortfall(
            menuCard.cost,
            playerTokens,
            playerBonuses
          )}
          canReserve={Boolean(onReserve) && !reservedSlotsFull && !disabled}
          reserveDisabledReason={
            reservedSlotsFull
              ? '3 cards already reserved'
              : !onReserve
                ? 'Reserve unavailable'
                : disabled
                  ? 'Actions locked'
                  : undefined
          }
          onBuy={() => onCardClick?.(menuCard.id)}
          onReserve={() => onReserve?.(menuCard.id)}
        />
      )}
    </div>
  );
}
