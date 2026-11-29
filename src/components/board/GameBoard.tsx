import { lazy, Suspense, useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useGameStore } from '../../store/gameStore';
import { GamePhase } from '../../models/GameState';
import { CardMarket } from './CardMarket';
import { NobleMarket } from './NobleMarket';
import { PlayerArea } from '../game/Player/PlayerArea';
import { GameSetup } from '../ui/GameSetup';
import { SettingsModal } from '../ui/SettingsModal';
import { HelpModal } from '../ui/HelpModal';
import { GameMenuModal } from '../ui/GameMenuModal';
import { TurnIndicator } from '../ui/TurnIndicator';
import { ActionBar } from '../ui/ActionBar';
import { NobleVisitAnnouncement } from '../ui/NobleVisitAnnouncement';
import { NobleSelectionModal } from '../ui/NobleSelectionModal';
import { DiscardTokensModal } from '../ui/DiscardTokensModal';
import { AIService } from '../../services/AIService';
import { useSplendorTitleDebugTap } from '../../hooks/useDebugEasterEgg';
import { useKonamiEasterEgg } from '../../hooks/useKonamiEasterEgg';
import { useKonamiBoardSwipe } from '../../hooks/useKonamiBoardSwipe';
import { useSplashMosaic } from '../../hooks/useSplashMosaic';
import { useCardActionAnimation } from '../../hooks/useCardActionAnimation';
import { trackEvent } from '../../services/analytics/posthogClient';
import { PendingAction } from '../../models/PendingAction';
import { GAME_CONSTANTS } from '../../utils/constants';

/** Rare UI: only load when a winner exists / debug mode is opened. */
const WinnerModal = lazy(() =>
  import('../ui/WinnerModal').then((m) => ({ default: m.WinnerModal }))
);
const DebugPanel = lazy(() =>
  import('../debug/DebugPanel').then((m) => ({ default: m.DebugPanel }))
);

function capitalizeGem(color: string): string {
  return color.charAt(0).toUpperCase() + color.slice(1);
}

function pendingCardSummary(
  pending: PendingAction | null,
  findCard: (id: string) => { level: number; prestige: number; bonus: string } | undefined
): string | null {
  if (!pending) return null;
  if (pending.type === 'PURCHASE') {
    const card = findCard(pending.cardId);
    if (!card) return 'Purchase card';
    return `Buy Level ${card.level} · ${capitalizeGem(card.bonus)}${card.prestige ? ` · ${card.prestige} pts` : ''}${
      pending.fromReserved ? ' (reserved)' : ''
    }`;
  }
  if (pending.type === 'RESERVE') {
    const card = findCard(pending.cardId);
    if (!card) return 'Reserve card';
    return `Reserve Level ${card.level} · ${capitalizeGem(card.bonus)}`;
  }
  if (pending.type === 'RESERVE_DECK') {
    return `Reserve top of Level ${pending.level} deck (face-down)`;
  }
  return null;
}

export function GameBoard() {
  const state = useGameStore();
  const {
    phase,
    players,
    currentPlayerIndex,
    cardMarket,
    tokenSupply,
    nobles,
    winner,
    hasPerformedAction,
    pendingAction,
    debugMode,
    lastRound,
    awaitingTokenDiscard,
    pendingNobleChoices,
  } = state;
  const {
    purchaseCard,
    reserveCard,
    reserveFromDeck,
    initGame,
    takeThreeTokens,
    takeTwoTokens,
    endTurn,
    resumeSavedGame,
    hasSavedGame,
    setPendingAction,
    clearPendingAction,
    commitAndEndTurn,
    returnToSetup,
    discardToken,
    confirmTokenDiscard,
    selectNoble,
  } = useGameStore();

  const [isAIThinking, setIsAIThinking] = useState(false);
  const [titleBlessingActive, setTitleBlessingActive] = useState(false);
  const { animatingCard, runWithAnimation } = useCardActionAnimation();
  const aiTurnInProgressRef = useRef(false);
  const titleTapTimesRef = useRef<number[]>([]);
  const titleBlessingTimeoutRef = useRef<number | null>(null);
  const currentPlayer = players[currentPlayerIndex];
  const onSplendorTitleDebugTap = useSplendorTitleDebugTap();

  const {
    playing: mosaicPlaying,
    flipped: mosaicFlipped,
    flipping: mosaicFlipping,
    transitionMs: mosaicTransitionMs,
    play: playMosaic,
    skip: skipMosaic,
    tileKey: mosaicTileKey,
  } = useSplashMosaic();
  const onKonami = useCallback(() => {
    playMosaic();
  }, [playMosaic]);
  const { feedInput, handleDeckTap } = useKonamiEasterEgg({
    onKonami,
    isPlaying: mosaicPlaying,
  });
  const onKonamiSwipe = useCallback(
    (input: Parameters<typeof feedInput>[0]) => {
      feedInput(input);
    },
    [feedInput]
  );
  const {
    setZoneRef: setKonamiSwipeZoneRef,
    onPointerDown: onKonamiPointerDown,
    onPointerMove: onKonamiPointerMove,
    onPointerUp: onKonamiPointerUp,
    onPointerCancel: onKonamiPointerCancel,
  } = useKonamiBoardSwipe(onKonamiSwipe);

  const TITLE_BLESSING_WINDOW_MS = 5000;
  const TITLE_BLESSING_TAPS_REQUIRED = 5;
  const TITLE_BLESSING_DURATION_MS = 10000;

  const handleSplendorTitleTap = () => {
    onSplendorTitleDebugTap();

    const now = Date.now();
    titleTapTimesRef.current = titleTapTimesRef.current.filter(
      (t) => now - t < TITLE_BLESSING_WINDOW_MS
    );
    titleTapTimesRef.current.push(now);

    if (titleTapTimesRef.current.length >= TITLE_BLESSING_TAPS_REQUIRED) {
      titleTapTimesRef.current = [];
      setTitleBlessingActive(true);
      if (titleBlessingTimeoutRef.current) {
        window.clearTimeout(titleBlessingTimeoutRef.current);
      }
      titleBlessingTimeoutRef.current = window.setTimeout(() => {
        setTitleBlessingActive(false);
        titleBlessingTimeoutRef.current = null;
      }, TITLE_BLESSING_DURATION_MS);
    }
  };

  useEffect(() => {
    return () => {
      if (titleBlessingTimeoutRef.current) {
        window.clearTimeout(titleBlessingTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!winner) return;
    trackEvent('game_won', {
      component_id: 'game_board',
      winner_color: winner.color,
      winner_is_ai: winner.isAI,
      winner_prestige: winner.prestige,
      player_count: players.length,
      turn_count: state.turnCount,
    });
  }, [winner, players.length, state.turnCount]);

  // AI turn logic — AI mutates immediately then ends turn (store auto-handles discard/nobles)
  useEffect(() => {
    const shouldTriggerAI =
      phase === GamePhase.PLAYING &&
      currentPlayer?.isAI &&
      !hasPerformedAction &&
      !awaitingTokenDiscard &&
      !pendingNobleChoices &&
      !aiTurnInProgressRef.current;

    if (!shouldTriggerAI) {
      if (aiTurnInProgressRef.current && !currentPlayer?.isAI) {
        aiTurnInProgressRef.current = false;
        Promise.resolve().then(() => {
          setIsAIThinking(false);
        });
      }
      return;
    }

    aiTurnInProgressRef.current = true;

    Promise.resolve().then(() => {
      setIsAIThinking(true);
    });

    const thinkingTime = 1000 + Math.random() * 500;

    const timeoutId = setTimeout(async () => {
      const move = await AIService.makeMove(useGameStore.getState());

      if (move) {
        switch (move.type) {
          case 'TAKE_TWO':
            if (move.colors && move.colors[0]) {
              takeTwoTokens(move.colors[0]);
            }
            break;
          case 'TAKE_THREE':
            if (move.colors) {
              takeThreeTokens(move.colors);
            }
            break;
          case 'PURCHASE':
            if (move.cardId) {
              purchaseCard(move.cardId, move.isReserved);
            }
            break;
          case 'RESERVE':
            if (move.cardId) {
              reserveCard(move.cardId);
            }
            break;
          case 'RESERVE_DECK':
            if (move.level) {
              reserveFromDeck(move.level);
            }
            break;
        }
      }

      setIsAIThinking(false);
      aiTurnInProgressRef.current = false;

      setTimeout(() => {
        endTurn();
      }, 500);
    }, thinkingTime);

    return () => clearTimeout(timeoutId);
  }, [
    phase,
    currentPlayer,
    hasPerformedAction,
    awaitingTokenDiscard,
    pendingNobleChoices,
    takeThreeTokens,
    takeTwoTokens,
    purchaseCard,
    reserveCard,
    reserveFromDeck,
    endTurn,
  ]);

  const findCard = useMemo(() => {
    return (cardId: string) => {
      for (const level of ['level1', 'level2', 'level3'] as const) {
        const fromMarket = cardMarket[level].visible.find((c) => c.id === cardId);
        if (fromMarket) return fromMarket;
      }
      return currentPlayer?.reservedCards.find((c) => c.id === cardId);
    };
  }, [cardMarket, currentPlayer?.reservedCards]);

  const handleSelectPurchase = (cardId: string, fromReserved?: boolean) => {
    if (hasPerformedAction || awaitingTokenDiscard || pendingNobleChoices) return;
    trackEvent('purchase_card_clicked', {
      component_id: fromReserved ? 'reserved_cards' : 'card_market',
      card_id: cardId,
      from_reserved: Boolean(fromReserved),
    });
    setPendingAction({ type: 'PURCHASE', cardId, fromReserved });
  };

  const handleSelectReserve = (cardId: string) => {
    if (hasPerformedAction || awaitingTokenDiscard || pendingNobleChoices) return;
    trackEvent('reserve_card_clicked', {
      component_id: 'card_market',
      card_id: cardId,
    });
    setPendingAction({ type: 'RESERVE', cardId });
  };

  /** Switch a pending market purchase to reserve (ActionBar — not card face). */
  const handleReserveInstead = () => {
    const pending = useGameStore.getState().pendingAction;
    if (!pending || pending.type !== 'PURCHASE' || pending.fromReserved) return;
    handleSelectReserve(pending.cardId);
  };

  const handleSelectReserveBlind = (level: 1 | 2 | 3) => {
    // Mobile Konami ending: Level III then Level I taps must not reserve
    if (handleDeckTap(level)) return;

    // Deck stays tappable for Konami while locked; only then gate real reserves
    if (
      hasPerformedAction ||
      awaitingTokenDiscard ||
      pendingNobleChoices ||
      phase === GamePhase.GAME_OVER ||
      currentPlayer?.isAI ||
      pendingAction?.type === 'TAKE_TWO' ||
      pendingAction?.type === 'TAKE_THREE'
    ) {
      return;
    }
    const levelKey = `level${level}` as const;
    if (cardMarket[levelKey].deck.length === 0) return;
    if ((currentPlayer?.reservedCards.length ?? 0) >= GAME_CONSTANTS.PLAYER.MAX_RESERVED_CARDS) {
      return;
    }
    trackEvent('reserve_deck_clicked', {
      component_id: 'card_market',
      level,
    });
    setPendingAction({ type: 'RESERVE_DECK', level });
  };

  const handlePurchaseReserved = (cardId: string) => {
    handleSelectPurchase(cardId, true);
  };

  const handleUndo = () => {
    clearPendingAction();
  };

  const handleEndTurn = () => {
    const pending = useGameStore.getState().pendingAction;
    if (!pending) return;

    if (pending.type === 'PURCHASE' || pending.type === 'RESERVE') {
      runWithAnimation(pending.cardId, pending.type === 'PURCHASE' ? 'purchase' : 'reserve', () => {
        commitAndEndTurn();
      });
      return;
    }

    if (pending.type === 'RESERVE_DECK') {
      commitAndEndTurn();
      return;
    }

    commitAndEndTurn();
  };

  const handlePendingTakeChange = (action: PendingAction | null) => {
    setPendingAction(action);
  };

  if (phase === GamePhase.SETUP) {
    return (
      <GameSetup
        onStart={initGame}
        hasSavedGame={hasSavedGame()}
        onContinueSavedGame={resumeSavedGame}
      />
    );
  }

  const isCurrentPlayerAI = currentPlayer?.isAI || false;
  const humanActionsLocked =
    phase === GamePhase.GAME_OVER ||
    hasPerformedAction ||
    isCurrentPlayerAI ||
    awaitingTokenDiscard ||
    Boolean(pendingNobleChoices);
  const cardActionPending =
    pendingAction?.type === 'PURCHASE' ||
    pendingAction?.type === 'RESERVE' ||
    pendingAction?.type === 'RESERVE_DECK';
  const selectedCardId =
    pendingAction?.type === 'PURCHASE' || pendingAction?.type === 'RESERVE'
      ? pendingAction.cardId
      : null;
  const cardsDisabled =
    humanActionsLocked ||
    pendingAction?.type === 'TAKE_TWO' ||
    pendingAction?.type === 'TAKE_THREE';

  const otherPlayerEntries = players
    .map((player, index) => ({ player, index }))
    .filter(({ index }) => !currentPlayer || index !== currentPlayerIndex);

  const cardSummary = pendingCardSummary(pendingAction, findCard);

  return (
    <div className="app-bg min-h-dvh pt-safe">
      <div className="mx-auto max-w-[2000px] px-safe p-2 sm:p-4 lg:p-6">
        <header data-ee-dim className="mb-2 flex items-center justify-between gap-2 sm:mb-3">
          <h1
            className={`select-none font-brand text-xl font-bold transition-all duration-1000 sm:text-3xl lg:text-4xl ${
              titleBlessingActive
                ? 'animate-[pulse_2.8s_ease-in-out_infinite] text-gilt-bright drop-shadow-[0_0_14px_rgba(232,198,106,0.55)]'
                : 'bg-gradient-to-b from-parch via-gilt-bright to-gilt bg-clip-text text-transparent'
            }`}
            onClick={handleSplendorTitleTap}
          >
            Splendor
          </h1>
          <div className="flex shrink-0 gap-1.5 sm:gap-2">
            <HelpModal />
            <SettingsModal />
            <GameMenuModal onNewGame={returnToSetup} />
          </div>
        </header>

        {lastRound && phase === GamePhase.PLAYING && (
          <div
            className="mb-2 rounded-lg border border-gilt/40 bg-gilt/10 px-3 py-2 text-center text-sm font-semibold text-parch"
            role="status"
            aria-live="polite"
          >
            Last round — finish so every player has an equal number of turns
          </div>
        )}

      </div>

      {currentPlayer && (
        <section
          id="top-turn-bar"
          data-ee-dim
          className="tool-bar-glass tool-bar-glass-top sticky top-0 z-30 w-full border-y pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]"
          role="region"
          aria-label="Current turn bar"
        >
          <div className="mx-auto max-w-[2000px] px-2 py-1.5 sm:hidden">
            <TurnIndicator
              compact
              currentPlayer={currentPlayer}
              hasPerformedAction={hasPerformedAction}
              pendingAction={pendingAction}
              isAIThinking={isAIThinking}
              lastRound={lastRound}
              onPurchaseReserved={handlePurchaseReserved}
              animatingCardId={animatingCard?.id ?? null}
              animatingCardType={animatingCard?.type ?? null}
            />
          </div>
          <div className="mx-auto hidden max-w-[2000px] px-4 py-2 sm:block lg:px-6">
            <TurnIndicator
              currentPlayer={currentPlayer}
              hasPerformedAction={hasPerformedAction}
              pendingAction={pendingAction}
              isAIThinking={isAIThinking}
              lastRound={lastRound}
              onPurchaseReserved={handlePurchaseReserved}
              animatingCardId={animatingCard?.id ?? null}
              animatingCardType={animatingCard?.type ?? null}
            />
          </div>
        </section>
      )}

      <div className="mx-auto max-w-[2000px] px-safe p-2 pb-[calc(var(--action-bar-height,9.5rem)+3rem)] sm:p-4 sm:pb-[calc(var(--action-bar-height,9.5rem)+3rem)] lg:p-6 lg:pb-[calc(var(--action-bar-height,9.5rem)+3rem)]">
        <div className="mb-2" data-ee-dim>
          <NobleMarket
            nobles={nobles}
            disabled={phase === GamePhase.GAME_OVER || isCurrentPlayerAI}
          />
        </div>

        <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_min(100%,22.5rem)] lg:gap-4">
          <aside data-ee-dim className="order-2 flex flex-col gap-3 lg:order-2">
            {otherPlayerEntries.map(({ player }) => (
              <PlayerArea
                key={player.id}
                player={player}
                isCurrentPlayer={false}
                onPurchaseReserved={handlePurchaseReserved}
                hasPerformedAction={hasPerformedAction || Boolean(pendingAction)}
                animatingCardId={animatingCard?.id ?? null}
                animatingCardType={animatingCard?.type ?? null}
                compact
              />
            ))}
          </aside>

          <main
            ref={setKonamiSwipeZoneRef}
            className="order-1 min-w-0 lg:order-1"
            onPointerDown={onKonamiPointerDown}
            onPointerMove={onKonamiPointerMove}
            onPointerUp={onKonamiPointerUp}
            onPointerCancel={onKonamiPointerCancel}
          >
            <CardMarket
              market={cardMarket}
              onCardClick={handleSelectPurchase}
              onReserve={handleSelectReserve}
              onReserveBlind={handleSelectReserveBlind}
              reservedCardCount={currentPlayer?.reservedCards.length ?? 0}
              playerTokens={currentPlayer?.tokens}
              playerBonuses={currentPlayer?.bonuses}
              tokenSupply={tokenSupply}
              disabled={cardsDisabled}
              selectedCardId={selectedCardId}
              pendingActionType={
                pendingAction?.type === 'PURCHASE' ||
                pendingAction?.type === 'RESERVE' ||
                pendingAction?.type === 'RESERVE_DECK'
                  ? pendingAction.type
                  : null
              }
              pendingReserveDeckLevel={
                pendingAction?.type === 'RESERVE_DECK' ? pendingAction.level : null
              }
              animatingCardId={animatingCard?.id ?? null}
              animatingCardType={animatingCard?.type ?? null}
              mosaicPlaying={mosaicPlaying}
              mosaicFlipped={mosaicFlipped}
              mosaicFlipping={mosaicFlipping}
              mosaicTransitionMs={mosaicTransitionMs}
              mosaicTileKey={mosaicTileKey}
              onMosaicSkip={skipMosaic}
            />
          </main>
        </div>
      </div>

      {!isCurrentPlayerAI &&
        phase === GamePhase.PLAYING &&
        !awaitingTokenDiscard &&
        !pendingNobleChoices && (
          <ActionBar
            supply={tokenSupply}
            playerTokens={
              currentPlayer?.tokens || {
                emerald: 0,
                diamond: 0,
                sapphire: 0,
                onyx: 0,
                ruby: 0,
                gold: 0,
              }
            }
            pendingAction={pendingAction}
            disabled={humanActionsLocked}
            cardActionPending={cardActionPending}
            turnKey={`${currentPlayerIndex}-${state.turnCount}`}
            onPendingTakeChange={handlePendingTakeChange}
            onUndo={handleUndo}
            onEndTurn={handleEndTurn}
            pendingSummary={cardSummary}
            onReserveInstead={handleReserveInstead}
            canReserveInstead={
              (currentPlayer?.reservedCards.length ?? 0) <
              GAME_CONSTANTS.PLAYER.MAX_RESERVED_CARDS
            }
          />
        )}

      {awaitingTokenDiscard && currentPlayer && !currentPlayer.isAI && (
        <DiscardTokensModal
          tokens={currentPlayer.tokens}
          onDiscard={discardToken}
          onConfirm={confirmTokenDiscard}
        />
      )}

      {pendingNobleChoices && pendingNobleChoices.length > 1 && (
        <NobleSelectionModal nobles={pendingNobleChoices} onSelect={selectNoble} />
      )}

      <Suspense fallback={null}>
        {winner && (
          <WinnerModal winner={winner} players={players} onExit={returnToSetup} />
        )}
        {debugMode && <DebugPanel />}
      </Suspense>
      <NobleVisitAnnouncement />
    </div>
  );
}
