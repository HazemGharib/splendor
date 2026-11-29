import { DevelopmentCard } from '../../../models/Card';
import { DevelopmentCardComponent } from '../Card/DevelopmentCard';
import { MiniCardBackArt } from '../Card/DeckPile';
import { TokenInventory, BonusInventory } from '../../../models/Player';
import { RuleEngine } from '../../../services/RuleEngine';
import type { CardAnimationType } from '../../../hooks/useCardActionAnimation';
import { cn } from '../../../utils/cn';

const levelColors = {
  1: 'border-green-700 bg-green-900',
  2: 'border-blue-700 bg-blue-900',
  3: 'border-purple-700 bg-purple-900',
} as const;

interface ReservedCardsProps {
  cards: DevelopmentCard[];
  playerTokens: TokenInventory;
  playerBonuses: BonusInventory;
  onPurchase?: (cardId: string) => void;
  disabled?: boolean;
  animatingCardId?: string | null;
  animatingCardType?: CardAnimationType | null;
  /** When true, show face-down backs (other players / AI). Owner sees face-up. */
  faceDown?: boolean;
}

function FaceDownReservedCard({ level }: { level: 1 | 2 | 3 }) {
  return (
    <div
      className={cn(
        'relative flex h-[72px] w-[52px] items-center justify-center rounded-md border-2 shadow-md sm:h-[88px] sm:w-[64px]',
        levelColors[level]
      )}
      title={`Reserved Level ${level} card (face-down)`}
      aria-label={`Reserved Level ${level} card, face-down`}
    >
      <MiniCardBackArt level={level} />
    </div>
  );
}

export function ReservedCards({
  cards,
  playerTokens,
  playerBonuses,
  onPurchase,
  disabled,
  animatingCardId,
  animatingCardType,
  faceDown = false,
}: ReservedCardsProps) {
  if (cards.length === 0) return null;

  if (faceDown) {
    return (
      <div>
        <div className="mb-2 text-xs font-medium text-gray-200">
          Reserved Cards ({cards.length}/3)
        </div>
        <div className="-mx-2 flex gap-1.5 overflow-x-auto px-2 pb-2 pt-1.5">
          {cards.map((card) => (
            <div key={card.id} className="flex-shrink-0 p-0.5">
              <FaceDownReservedCard level={card.level} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 text-xs font-medium text-gray-200">
        Reserved Cards ({cards.length}/3)
      </div>
      <div className="-mx-2 flex gap-1 overflow-x-auto px-2 pb-2 pt-1.5">
        {cards.map((card) => {
          const canAfford = RuleEngine.canAffordCard(card.cost, playerTokens, playerBonuses);
          const isAnimating = animatingCardId === card.id;

          return (
            <div key={card.id} className="flex-shrink-0 p-0.5">
              <DevelopmentCardComponent
                card={card}
                affordable={canAfford}
                onClick={canAfford && onPurchase ? () => onPurchase(card.id) : undefined}
                disabled={disabled || isAnimating}
                isAnimating={isAnimating}
                animationType={isAnimating ? animatingCardType : null}
                isNew={!isAnimating}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
