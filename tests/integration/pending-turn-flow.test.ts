import { describe, it, expect, beforeEach } from 'vitest';
import { useGameStore } from '../../src/store/gameStore';
import { GemColor } from '../../src/models/Card';
import { GamePhase } from '../../src/models/GameState';

describe('Pending turn flow (undo / end turn)', () => {
  beforeEach(() => {
    useGameStore.getState().initGame(2);
  });

  it('stores a pending take without mutating supply or player tokens', () => {
    const before = useGameStore.getState();
    const emeraldBefore = before.tokenSupply.emerald;
    const playerEmeraldBefore = before.players[0].tokens.emerald;

    useGameStore.getState().setPendingAction({
      type: 'TAKE_THREE',
      colors: [GemColor.EMERALD, GemColor.DIAMOND, GemColor.SAPPHIRE],
    });

    const mid = useGameStore.getState();
    expect(mid.pendingAction?.type).toBe('TAKE_THREE');
    expect(mid.hasPerformedAction).toBe(false);
    expect(mid.tokenSupply.emerald).toBe(emeraldBefore);
    expect(mid.players[0].tokens.emerald).toBe(playerEmeraldBefore);
  });

  it('undo clears pending action without committing', () => {
    useGameStore.getState().setPendingAction({
      type: 'TAKE_TWO',
      color: GemColor.EMERALD,
    });
    expect(useGameStore.getState().pendingAction).not.toBeNull();

    useGameStore.getState().clearPendingAction();

    const state = useGameStore.getState();
    expect(state.pendingAction).toBeNull();
    expect(state.hasPerformedAction).toBe(false);
    expect(state.tokenSupply.emerald).toBe(4);
    expect(state.currentPlayerIndex).toBe(0);
  });

  it('commitAndEndTurn applies take gems and advances the turn', () => {
    useGameStore.getState().setPendingAction({
      type: 'TAKE_THREE',
      colors: [GemColor.EMERALD, GemColor.DIAMOND, GemColor.SAPPHIRE],
    });

    useGameStore.getState().commitAndEndTurn();

    const state = useGameStore.getState();
    expect(state.pendingAction).toBeNull();
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.hasPerformedAction).toBe(false);
    expect(state.players[0].tokens.emerald).toBe(1);
    expect(state.tokenSupply.emerald).toBe(3);
  });

  it('does not reveal a replacement card until End Turn on reserve', () => {
    const { cardMarket } = useGameStore.getState();
    const card = cardMarket.level1.visible[0];
    const nextInDeck = cardMarket.level1.deck[0];
    expect(card).toBeDefined();
    expect(nextInDeck).toBeDefined();

    const visibleIdsBefore = cardMarket.level1.visible.map((c) => c.id);

    useGameStore.getState().setPendingAction({ type: 'RESERVE', cardId: card.id });

    const pendingState = useGameStore.getState();
    expect(pendingState.cardMarket.level1.visible.map((c) => c.id)).toEqual(visibleIdsBefore);
    expect(pendingState.players[0].reservedCards).toHaveLength(0);
    expect(pendingState.hasPerformedAction).toBe(false);

    useGameStore.getState().commitAndEndTurn();

    const after = useGameStore.getState();
    expect(after.players[0].reservedCards.some((c) => c.id === card.id)).toBe(true);
    expect(after.cardMarket.level1.visible.some((c) => c.id === card.id)).toBe(false);
    expect(after.cardMarket.level1.visible.some((c) => c.id === nextInDeck.id)).toBe(true);
    expect(after.currentPlayerIndex).toBe(1);
  });

  it('does not reveal a replacement card until End Turn on purchase', () => {
    const card = useGameStore.getState().cardMarket.level1.visible[0];
    const nextInDeck = useGameStore.getState().cardMarket.level1.deck[0];
    const visibleBefore = useGameStore.getState().cardMarket.level1.visible.map((c) => c.id);

    // Exact cost tokens so the buy always succeeds and stays under the 10-token cap.
    useGameStore.setState((s) => {
      s.players[0].tokens = {
        emerald: card.cost.emerald ?? 0,
        diamond: card.cost.diamond ?? 0,
        sapphire: card.cost.sapphire ?? 0,
        onyx: card.cost.onyx ?? 0,
        ruby: card.cost.ruby ?? 0,
        gold: 0,
      };
    });

    useGameStore.getState().setPendingAction({
      type: 'PURCHASE',
      cardId: card.id,
      fromReserved: false,
    });

    expect(useGameStore.getState().cardMarket.level1.visible.map((c) => c.id)).toEqual(
      visibleBefore
    );
    expect(useGameStore.getState().players[0].cards).toHaveLength(0);

    useGameStore.getState().commitAndEndTurn();

    const after = useGameStore.getState();
    expect(after.players[0].cards.some((c) => c.id === card.id)).toBe(true);
    expect(after.cardMarket.level1.visible.some((c) => c.id === nextInDeck.id)).toBe(true);
    if (!after.pendingNobleChoices) {
      expect(after.currentPlayerIndex).toBe(1);
    }
    expect(after.awaitingTokenDiscard).toBe(false);
  });

  it('enforces one pending action — commit blocks a second action the same turn', () => {
    useGameStore.getState().setPendingAction({
      type: 'TAKE_THREE',
      colors: [GemColor.EMERALD, GemColor.DIAMOND, GemColor.SAPPHIRE],
    });
    useGameStore.getState().commitPendingAction();
    expect(useGameStore.getState().hasPerformedAction).toBe(true);

    const emerald = useGameStore.getState().players[0].tokens.emerald;
    useGameStore.getState().setPendingAction({
      type: 'TAKE_TWO',
      color: GemColor.RUBY,
    });
    // setPendingAction ignored while hasPerformedAction
    expect(useGameStore.getState().pendingAction).toBeNull();

    useGameStore.getState().takeTwoTokens(GemColor.RUBY);
    expect(useGameStore.getState().players[0].tokens.emerald).toBe(emerald);
    expect(useGameStore.getState().players[0].tokens.ruby).toBe(0);
  });

  it('returnToSetup resets phase to setup', () => {
    useGameStore.getState().returnToSetup();
    const state = useGameStore.getState();
    expect(state.phase).toBe(GamePhase.SETUP);
    expect(state.players).toHaveLength(0);
    expect(state.pendingAction).toBeNull();
    expect(state.winner).toBeNull();
  });

  it('allows taking fewer than 3 gems when fewer colors remain in the bank', () => {
    useGameStore.setState((s) => {
      s.tokenSupply = {
        emerald: 2,
        diamond: 0,
        sapphire: 0,
        onyx: 0,
        ruby: 1,
        gold: 5,
      };
    });

    useGameStore.getState().setPendingAction({
      type: 'TAKE_THREE',
      colors: [GemColor.EMERALD, GemColor.RUBY],
    });
    useGameStore.getState().commitAndEndTurn();

    const state = useGameStore.getState();
    expect(state.players[0].tokens.emerald).toBe(1);
    expect(state.players[0].tokens.ruby).toBe(1);
    expect(state.currentPlayerIndex).toBe(1);
  });
});
