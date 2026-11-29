import { useState } from 'react';
import { PlayerState, PlayerColor, playerDisplayName } from '../../../models/Player';
import { PlayerTokens } from './PlayerTokens';
import { PlayerCards } from './PlayerCards';
import { PlayerScore } from './PlayerScore';
import { PlayerBonuses } from './PlayerBonuses';
import { ReservedCards } from './ReservedCards';
import { RuleEngine } from '../../../services/RuleEngine';
import { cn } from '../../../utils/cn';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleHeader,
  CollapsibleToggle,
} from '../../ui/Collapsible';

interface PlayerAreaProps {
  player: PlayerState;
  isCurrentPlayer?: boolean;
  onPurchaseReserved?: (cardId: string) => void;
  hasPerformedAction?: boolean;
  animatingCardId?: string | null;
  animatingCardType?: import('../../../hooks/useCardActionAnimation').CardAnimationType | null;
  /** Collapsed by default (used for opponents); user can still expand. */
  compact?: boolean;
}

/* Crest ring colors — teal / copper / violet / sand (not gem hues). */
const playerColorClasses: Record<PlayerColor, string> = {
  [PlayerColor.RED]: 'bg-player-red/15 border-player-red/40',
  [PlayerColor.BLUE]: 'bg-player-blue/15 border-player-blue/40',
  [PlayerColor.GREEN]: 'bg-player-green/15 border-player-green/40',
  [PlayerColor.YELLOW]: 'bg-player-yellow/15 border-player-yellow/40',
};

const playerAccentClasses: Record<PlayerColor, string> = {
  [PlayerColor.RED]: 'from-player-red/25 to-player-red/5',
  [PlayerColor.BLUE]: 'from-player-blue/25 to-player-blue/5',
  [PlayerColor.GREEN]: 'from-player-green/25 to-player-green/5',
  [PlayerColor.YELLOW]: 'from-player-yellow/25 to-player-yellow/5',
};

export function PlayerDetails({
  player,
  isCurrentPlayer,
  onPurchaseReserved,
  hasPerformedAction,
  animatingCardId,
  animatingCardType,
}: {
  player: PlayerState;
  isCurrentPlayer?: boolean;
  onPurchaseReserved?: (cardId: string) => void;
  hasPerformedAction?: boolean;
  animatingCardId?: string | null;
  animatingCardType?: import('../../../hooks/useCardActionAnimation').CardAnimationType | null;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
        <div>
          <div className="mb-1 text-xs font-medium text-fg">Tokens</div>
          <PlayerTokens tokens={player.tokens} />
        </div>
        <div>
          <div className="mb-1 text-xs font-medium text-fg">Bonuses</div>
          <PlayerBonuses bonuses={player.bonuses} />
        </div>
      </div>

      <div>
        <div className="mb-1 text-xs font-medium text-fg">Cards ({player.cards.length})</div>
        <PlayerCards cards={player.cards} />
      </div>

      {isCurrentPlayer && !player.isAI ? (
        <ReservedCards
          cards={player.reservedCards}
          playerTokens={player.tokens}
          playerBonuses={player.bonuses}
          onPurchase={onPurchaseReserved}
          disabled={hasPerformedAction}
          animatingCardId={animatingCardId}
          animatingCardType={animatingCardType}
        />
      ) : (
        player.reservedCards.length > 0 && (
          <ReservedCards
            cards={player.reservedCards}
            playerTokens={player.tokens}
            playerBonuses={player.bonuses}
            faceDown
          />
        )
      )}

      {player.nobles.length > 0 && (
        <div>
          <div className="mb-1 text-xs font-medium text-fg">
            Nobles ({player.nobles.length})
          </div>
          <div className="text-xs font-medium text-gilt-bright sm:text-sm">
            {player.nobles.map((n) => n.name).join(', ')}
          </div>
        </div>
      )}
    </>
  );
}

export function PlayerArea({
  player,
  isCurrentPlayer,
  onPurchaseReserved,
  hasPerformedAction,
  animatingCardId,
  animatingCardType,
  compact = false,
}: PlayerAreaProps) {
  const [expanded, setExpanded] = useState(!compact);
  const [prevCompact, setPrevCompact] = useState(compact);

  // Reset to the default when the turn moves (current player opens, others close),
  // while still letting the user toggle any panel manually during a turn.
  if (prevCompact !== compact) {
    setPrevCompact(compact);
    setExpanded(!compact);
  }

  const totalTokens = RuleEngine.getTotalTokenCount(player.tokens);
  const totalBonuses = Object.values(player.bonuses).reduce((sum, n) => sum + n, 0);

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border backdrop-blur-md',
        'bg-gradient-to-br shadow-lg shadow-black/30 transition-shadow duration-300',
        'p-2.5 sm:p-4',
        playerColorClasses[player.color],
        isCurrentPlayer && 'ring-2 ring-gilt-bright/90 shadow-lg shadow-gilt/15 turn-pulse'
      )}
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-0 bg-gradient-to-br opacity-30',
          playerAccentClasses[player.color]
        )}
      />

      <div className="relative z-10">
        <Collapsible
          expanded={expanded}
          onExpandedChange={setExpanded}
          label={`${playerDisplayName(player.color, player.isAI)} details`}
        >
          <CollapsibleHeader className="items-start">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span
                  className={cn(
                    'inline-block h-3 w-3 shrink-0 rounded-sm',
                    player.color === 'red' && 'bg-player-red',
                    player.color === 'blue' && 'bg-player-blue',
                    player.color === 'green' && 'bg-player-green',
                    player.color === 'yellow' && 'bg-player-yellow'
                  )}
                  aria-hidden
                  title="Player crest"
                />
                <h3 className="truncate text-sm font-bold text-fg drop-shadow-lg sm:text-lg">
                  {playerDisplayName(player.color, player.isAI)}
                </h3>
                {player.isAI && (
                  <span className="rounded bg-velvet px-1.5 py-0.5 text-[10px] font-semibold text-parch shadow-md ring-1 ring-gilt/40 sm:px-2 sm:text-xs">
                    AI
                  </span>
                )}
              </div>
              {isCurrentPlayer && (
                <span className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-gilt-bright drop-shadow sm:text-xs">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-gilt-bright animate-pulse" aria-hidden />
                  Current Turn
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <PlayerScore prestige={player.prestige} compact={!expanded && !isCurrentPlayer} />
              <CollapsibleToggle />
            </div>
          </CollapsibleHeader>

          {/* Collapsed summary */}
          {!expanded && (
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg">
              <span>
                <span className="text-fg-muted">Gems</span> {totalTokens}
              </span>
              <span>
                <span className="text-fg-muted">Bonuses</span> {totalBonuses}
              </span>
              <span>
                <span className="text-fg-muted">Cards</span> {player.cards.length}
              </span>
              {player.reservedCards.length > 0 && (
                <span>
                  <span className="text-fg-muted">Reserved</span> {player.reservedCards.length}
                </span>
              )}
              {player.nobles.length > 0 && (
                <span>
                  <span className="text-fg-muted">Nobles</span> {player.nobles.length}
                </span>
              )}
            </div>
          )}

          <CollapsibleContent>
            <div className="space-y-2 pt-2 sm:space-y-3 sm:pt-3">
              <PlayerDetails
                player={player}
                isCurrentPlayer={isCurrentPlayer}
                onPurchaseReserved={onPurchaseReserved}
                hasPerformedAction={hasPerformedAction}
                animatingCardId={animatingCardId}
                animatingCardType={animatingCardType}
              />
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
}
