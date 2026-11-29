import { useCallback, useState } from 'react';
import { DevelopmentCard } from '../../../models/Card';
import { DevelopmentCardComponent } from './DevelopmentCard';
import { MiniDeckPile } from './DeckPile';
import { LevelRowLabel } from './LevelBadge';
import { CardActionSheet } from './CardActionSheet';
import { RuleEngine } from '../../../services/RuleEngine';
import { TokenSupply } from '../../../models/GameState';
import { GAME_CONSTANTS } from '../../../utils/constants';
import { cn } from '../../../utils/cn';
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
}: CardGridProps) {
  const [expanded, setExpanded] = useState(true);
  const [menuCardId, setMenuCardId] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  const reservedSlotsFull =
    reservedCardCount >= GAME_CONSTANTS.PLAYER.MAX_RESERVED_CARDS;
  const canReserveBlind = Boolean(onReserveBlind) && !reservedSlotsFull && !disabled;

  const menuCard = menuCardId ? cards.find((c) => c.id === menuCardId) : undefined;

  const closeMenu = useCallback(() => {
    setMenuCardId(null);
    setMenuAnchor(null);
  }, []);

  const openMenu = useCallback(
    (cardId: string, el: HTMLElement | null) => {
      if (disabled) return;
      setMenuCardId(cardId);
      setMenuAnchor(el);
    },
    [disabled]
  );

  return (
    <div>
      <Collapsible
        expanded={expanded}
        onExpandedChange={setExpanded}
        label={`level ${level} card row`}
      >
        <CollapsibleHeader>
          <div className="flex items-center gap-1.5">
            <LevelRowLabel level={level} />
            {!expanded && (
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
                onReserveBlind={canReserveBlind ? onReserveBlind : undefined}
                disabled={disabled || reservedSlotsFull}
              />
            </div>
            <CollapsibleToggle />
          </div>
        </CollapsibleHeader>

        <CollapsibleContent className="md:-mx-4 xl:mx-0">
          <div className={MOBILE_MARKET_ROW_CLASS}>
            {cards.map((card) => {
              const canAfford =
                playerTokens && playerBonuses
                  ? RuleEngine.canAffordCard(card.cost, playerTokens, playerBonuses)
                  : true;

              const isAnimating = animatingCardId === card.id;
              const isNew = !isAnimating;
              const isMenuOpen = menuCardId === card.id;

              return (
                <div
                  key={card.id}
                  className={cn(
                    MOBILE_MARKET_SLOT_CLASS,
                    'max-md:w-full lg:min-h-[15rem] xl:min-h-0'
                  )}
                >
                  {/* Compact on mobile (md:hidden), full size from md up */}
                  <div className="w-full md:hidden">
                    <DevelopmentCardComponent
                      card={card}
                      compact
                      affordable={canAfford}
                      onOpenMenu={
                        !disabled && !isAnimating && playerTokens && playerBonuses
                          ? (el) => openMenu(card.id, el)
                          : undefined
                      }
                      disabled={disabled || isAnimating}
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
                  </div>
                  <div className="hidden md:block">
                    <DevelopmentCardComponent
                      card={card}
                      affordable={canAfford}
                      onOpenMenu={
                        !disabled && !isAnimating && playerTokens && playerBonuses
                          ? (el) => openMenu(card.id, el)
                          : undefined
                      }
                      disabled={disabled || isAnimating}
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
                  </div>
                </div>
              );
            })}
            {Array.from({ length: 4 - cards.length }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className={cn(
                  MOBILE_MARKET_SLOT_CLASS,
                  'max-md:w-full lg:min-h-[15rem] xl:min-h-0'
                )}
              >
                <div className="flex aspect-[11/15] w-full items-center justify-center rounded-lg border-2 border-dashed border-line/10 bg-fg/[0.02] md:hidden">
                  <svg className="h-6 w-6 text-fg/10" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      d="M12 2L20 8.5V15.5L12 22L4 15.5V8.5L12 2Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="hidden h-60 w-44 flex-shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-line/10 bg-fg/[0.02] md:flex">
                  <svg className="h-10 w-10 text-fg/10" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      d="M12 2L20 8.5V15.5L12 22L4 15.5V8.5L12 2Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {menuCard && playerTokens && playerBonuses && (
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
