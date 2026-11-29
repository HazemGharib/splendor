import { useRef } from 'react';
import { CardMarket as CardMarketType } from '../../models/GameState';
import { TokenSupply } from '../../models/GameState';
import { CardGrid } from '../game/Card/CardGrid';
import { SplashMosaicSkipLayer } from '../game/EasterEgg/SplashMosaicSkipLayer';
import { GamePanel } from '../ui/GamePanel';
import { CardStackIcon } from '../ui/PanelIcons';
import type { CardAnimationType } from '../../hooks/useCardActionAnimation';
import type { MosaicTileKey } from '../../hooks/useSplashMosaic';

interface CardMarketProps {
  market: CardMarketType;
  onCardClick?: (cardId: string) => void;
  onReserve?: (cardId: string) => void;
  onReserveBlind?: (level: 1 | 2 | 3) => void;
  reservedCardCount?: number;
  playerTokens?: import('../../models/Player').TokenInventory;
  playerBonuses?: import('../../models/Player').BonusInventory;
  tokenSupply?: TokenSupply;
  disabled?: boolean;
  selectedCardId?: string | null;
  pendingActionType?: 'PURCHASE' | 'RESERVE' | 'RESERVE_DECK' | null;
  pendingReserveDeckLevel?: 1 | 2 | 3 | null;
  animatingCardId?: string | null;
  animatingCardType?: CardAnimationType | null;
  mosaicPlaying?: boolean;
  mosaicFlipped?: ReadonlySet<MosaicTileKey>;
  mosaicFlipping?: ReadonlySet<MosaicTileKey>;
  mosaicTransitionMs?: ReadonlyMap<MosaicTileKey, number>;
  mosaicTileKey?: (row: number, col: number) => MosaicTileKey;
  onMosaicSkip?: () => void;
}

export function CardMarket({
  market,
  onCardClick,
  onReserve,
  onReserveBlind,
  reservedCardCount,
  playerTokens,
  playerBonuses,
  tokenSupply,
  disabled,
  selectedCardId,
  pendingActionType,
  pendingReserveDeckLevel,
  animatingCardId,
  animatingCardType,
  mosaicPlaying,
  mosaicFlipped,
  mosaicFlipping,
  mosaicTransitionMs,
  mosaicTileKey,
  onMosaicSkip,
}: CardMarketProps) {
  const marketRootRef = useRef<HTMLDivElement>(null);

  const gridProps = {
    onCardClick,
    onReserve,
    reservedCardCount,
    playerTokens,
    playerBonuses,
    tokenSupply,
    disabled,
    selectedCardId,
    pendingActionType,
    pendingReserveDeckLevel,
    animatingCardId,
    animatingCardType,
    mosaicPlaying,
    mosaicFlipped,
    mosaicFlipping,
    mosaicTransitionMs,
    mosaicTileKey,
  };

  return (
    <GamePanel
      title="Card Market"
      icon={<CardStackIcon className="h-4 w-4 text-gilt" />}
      className="min-w-0"
    >
      <div ref={marketRootRef} data-ee-market className="relative space-y-3 sm:space-y-4">
        <CardGrid
          cards={market.level3.visible}
          deckCount={market.level3.deck.length}
          level={3}
          onReserveBlind={onReserveBlind ? () => onReserveBlind(3) : undefined}
          {...gridProps}
        />
        <CardGrid
          cards={market.level2.visible}
          deckCount={market.level2.deck.length}
          level={2}
          onReserveBlind={onReserveBlind ? () => onReserveBlind(2) : undefined}
          {...gridProps}
        />
        <CardGrid
          cards={market.level1.visible}
          deckCount={market.level1.deck.length}
          level={1}
          onReserveBlind={onReserveBlind ? () => onReserveBlind(1) : undefined}
          {...gridProps}
        />
        {onMosaicSkip && (
          <SplashMosaicSkipLayer
            marketRef={marketRootRef}
            playing={Boolean(mosaicPlaying)}
            onSkip={onMosaicSkip}
          />
        )}
        <div className="ee-sr" aria-live="polite">
          {mosaicPlaying ? 'Splendor' : ''}
        </div>
      </div>
    </GamePanel>
  );
}
