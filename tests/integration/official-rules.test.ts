import { describe, it, expect, beforeEach } from 'vitest';
import { useGameStore } from '../../src/store/gameStore';
import { GemColor } from '../../src/models/Card';
import { GamePhase } from '../../src/models/GameState';
import { RuleEngine } from '../../src/services/RuleEngine';
import { GameEngine } from '../../src/services/GameEngine';
import { Noble } from '../../src/models/Noble';

describe('Official Splendor rules', () => {
  beforeEach(() => {
    useGameStore.getState().initGame(2);
  });

  describe('deck reserve (blind)', () => {
    it('reserves the top deck card, takes gold if available, max 3', () => {
      const before = useGameStore.getState();
      const top = before.cardMarket.level1.deck[0];
      const goldBefore = before.tokenSupply.gold;
      expect(top).toBeDefined();

      useGameStore.getState().setPendingAction({ type: 'RESERVE_DECK', level: 1 });
      expect(useGameStore.getState().players[0].reservedCards).toHaveLength(0);
      expect(useGameStore.getState().cardMarket.level1.deck[0]?.id).toBe(top.id);

      useGameStore.getState().commitAndEndTurn();

      const after = useGameStore.getState();
      expect(after.players[0].reservedCards.some((c) => c.id === top.id)).toBe(true);
      expect(after.cardMarket.level1.deck[0]?.id).not.toBe(top.id);
      expect(after.players[0].tokens.gold).toBe(1);
      expect(after.tokenSupply.gold).toBe(goldBefore - 1);
      expect(after.currentPlayerIndex).toBe(1);
    });

    it('rejects a fourth reserved card', () => {
      useGameStore.setState((s) => {
        const deck = s.cardMarket.level2.deck;
        s.players[0].reservedCards = [deck[0], deck[1], deck[2]];
        s.cardMarket.level2.deck = deck.slice(3);
      });

      const ok = useGameStore.getState().reserveFromDeck(2);
      expect(ok).toBe(false);
      expect(useGameStore.getState().players[0].reservedCards).toHaveLength(3);
      expect(useGameStore.getState().hasPerformedAction).toBe(false);
    });

    it('still reserves when gold supply is empty (no gold taken)', () => {
      useGameStore.setState((s) => {
        s.tokenSupply.gold = 0;
      });
      const top = useGameStore.getState().cardMarket.level3.deck[0];
      useGameStore.getState().reserveFromDeck(3);
      const state = useGameStore.getState();
      expect(state.players[0].reservedCards[0].id).toBe(top.id);
      expect(state.players[0].tokens.gold).toBe(0);
    });
  });

  describe('buy from reserve', () => {
    it('purchases a reserved card with fromReserved', () => {
      useGameStore.setState((s) => {
        const card = s.cardMarket.level1.visible[0];
        s.cardMarket.level1.visible.splice(0, 1);
        s.players[0].reservedCards = [card];
        s.players[0].tokens = {
          emerald: 5,
          diamond: 5,
          sapphire: 5,
          onyx: 5,
          ruby: 5,
          gold: 5,
        };
      });

      const cardId = useGameStore.getState().players[0].reservedCards[0].id;
      useGameStore.getState().setPendingAction({
        type: 'PURCHASE',
        cardId,
        fromReserved: true,
      });
      useGameStore.getState().commitAndEndTurn();

      const after = useGameStore.getState();
      expect(after.players[0].reservedCards).toHaveLength(0);
      expect(after.players[0].cards.some((c) => c.id === cardId)).toBe(true);
    });
  });

  describe('token discard to 10', () => {
    it('allows taking past 10 and pauses for discard before advancing', () => {
      useGameStore.setState((s) => {
        s.players[0].tokens = {
          emerald: 2,
          diamond: 2,
          sapphire: 2,
          onyx: 2,
          ruby: 2,
          gold: 0,
        };
      });

      useGameStore.getState().setPendingAction({
        type: 'TAKE_THREE',
        colors: [GemColor.EMERALD, GemColor.DIAMOND, GemColor.SAPPHIRE],
      });
      useGameStore.getState().commitAndEndTurn();

      const mid = useGameStore.getState();
      expect(RuleEngine.getTotalTokenCount(mid.players[0].tokens)).toBe(13);
      expect(mid.awaitingTokenDiscard).toBe(true);
      expect(mid.currentPlayerIndex).toBe(0);

      // Return 3 tokens
      useGameStore.getState().discardToken(GemColor.EMERALD);
      useGameStore.getState().discardToken(GemColor.DIAMOND);
      useGameStore.getState().discardToken(GemColor.SAPPHIRE);
      expect(RuleEngine.getTotalTokenCount(useGameStore.getState().players[0].tokens)).toBe(10);

      useGameStore.getState().confirmTokenDiscard();

      const after = useGameStore.getState();
      expect(after.awaitingTokenDiscard).toBe(false);
      expect(after.currentPlayerIndex).toBe(1);
      expect(RuleEngine.getTotalTokenCount(after.players[0].tokens)).toBe(10);
    });

    it('AI auto-discards to 10 on endTurn', () => {
      useGameStore.getState().initGame(2, 1);
      useGameStore.setState((s) => {
        s.currentPlayerIndex = 1;
        s.players[1].tokens = {
          emerald: 3,
          diamond: 3,
          sapphire: 2,
          onyx: 2,
          ruby: 2,
          gold: 0,
        };
        s.hasPerformedAction = true;
      });

      useGameStore.getState().endTurn();

      const after = useGameStore.getState();
      expect(RuleEngine.getTotalTokenCount(after.players[1].tokens)).toBe(10);
      expect(after.awaitingTokenDiscard).toBe(false);
      expect(after.currentPlayerIndex).toBe(0);
    });
  });

  describe('noble selection', () => {
    const makeNoble = (id: string, requirements: Noble['requirements']): Noble => ({
      id,
      name: id,
      prestige: 3,
      requirements,
    });

    it('auto-awards a single eligible noble', () => {
      const noble = makeNoble('N-solo', { emerald: 1, diamond: 0, sapphire: 0, onyx: 0, ruby: 0 });
      useGameStore.setState((s) => {
        s.nobles = [noble];
        s.players[0].bonuses.emerald = 1;
        s.hasPerformedAction = true;
      });

      useGameStore.getState().endTurn();

      const after = useGameStore.getState();
      expect(after.players[0].nobles.some((n) => n.id === 'N-solo')).toBe(true);
      expect(after.players[0].prestige).toBe(3);
      expect(after.pendingNobleChoices).toBeNull();
      expect(after.currentPlayerIndex).toBe(1);
    });

    it('pauses for human choice when multiple nobles qualify', () => {
      const a = makeNoble('N-a', { emerald: 1 });
      const b = makeNoble('N-b', { diamond: 1 });
      useGameStore.setState((s) => {
        s.nobles = [a, b];
        s.players[0].bonuses.emerald = 1;
        s.players[0].bonuses.diamond = 1;
        s.hasPerformedAction = true;
      });

      useGameStore.getState().endTurn();

      const mid = useGameStore.getState();
      expect(mid.pendingNobleChoices?.map((n) => n.id).sort()).toEqual(['N-a', 'N-b']);
      expect(mid.currentPlayerIndex).toBe(0);
      expect(mid.players[0].nobles).toHaveLength(0);

      useGameStore.getState().selectNoble('N-b');

      const after = useGameStore.getState();
      expect(after.players[0].nobles.map((n) => n.id)).toEqual(['N-b']);
      expect(after.pendingNobleChoices).toBeNull();
      expect(after.currentPlayerIndex).toBe(1);
      expect(after.nobles.map((n) => n.id)).toEqual(['N-a']);
    });

    it('AI auto-picks among multiple nobles', () => {
      useGameStore.getState().initGame(2, 1);
      const a = makeNoble('N-a', { emerald: 1 });
      const b = makeNoble('N-b', { diamond: 1 });
      useGameStore.setState((s) => {
        s.currentPlayerIndex = 1;
        s.nobles = [a, b];
        s.players[1].bonuses.emerald = 1;
        s.players[1].bonuses.diamond = 1;
        s.hasPerformedAction = true;
      });

      useGameStore.getState().endTurn();

      const after = useGameStore.getState();
      expect(after.players[1].nobles).toHaveLength(1);
      expect(after.pendingNobleChoices).toBeNull();
      expect(after.currentPlayerIndex).toBe(0);
    });
  });

  describe('last round and scoring', () => {
    it('marks lastRound when prestige hits 15 and continues the round', () => {
      useGameStore.getState().initGame(3);
      useGameStore.setState((s) => {
        s.players[0].prestige = 15;
        s.hasPerformedAction = true;
      });

      useGameStore.getState().endTurn();

      const mid = useGameStore.getState();
      expect(mid.lastRound).toBe(true);
      expect(mid.phase).toBe(GamePhase.PLAYING);
      expect(mid.currentPlayerIndex).toBe(1);
      expect(mid.winner).toBeNull();
    });

    it('ends the game when the round wraps after lastRound', () => {
      useGameStore.getState().initGame(2);
      useGameStore.setState((s) => {
        s.players[0].prestige = 16;
        s.players[0].cards = [{ id: 'c1' } as never, { id: 'c2' } as never];
        s.players[1].prestige = 15;
        s.players[1].cards = [{ id: 'c3' } as never];
        s.lastRound = true;
        s.currentPlayerIndex = 1;
        s.hasPerformedAction = true;
      });

      useGameStore.getState().endTurn();

      const after = useGameStore.getState();
      expect(after.phase).toBe(GamePhase.GAME_OVER);
      expect(after.winner?.id).toBe('p1'); // higher prestige
    });

    it('tie-breaks by fewest development cards', () => {
      const state = {
        players: [
          {
            id: 'a',
            prestige: 15,
            cards: [{}, {}, {}],
          },
          {
            id: 'b',
            prestige: 15,
            cards: [{}],
          },
        ],
        lastRound: true,
      } as never;

      const winner = GameEngine.checkGameEnd(state);
      expect(winner?.id).toBe('b');
    });
  });

  describe('taking gems', () => {
    it('rejects gold as a direct take', () => {
      const result = RuleEngine.validateTakeThreeTokens(
        [GemColor.GOLD, GemColor.EMERALD, GemColor.DIAMOND],
        useGameStore.getState().tokenSupply
      );
      expect(result.valid).toBe(false);
    });

    it('requires 4+ in supply for take-two', () => {
      useGameStore.setState((s) => {
        s.tokenSupply.ruby = 3;
      });
      const bad = RuleEngine.validateTakeTwoTokens(
        GemColor.RUBY,
        useGameStore.getState().tokenSupply
      );
      expect(bad.valid).toBe(false);

      useGameStore.setState((s) => {
        s.tokenSupply.ruby = 4;
      });
      const good = RuleEngine.validateTakeTwoTokens(
        GemColor.RUBY,
        useGameStore.getState().tokenSupply
      );
      expect(good.valid).toBe(true);
    });

    it('allows fewer than 3 when bank has fewer colors', () => {
      useGameStore.setState((s) => {
        s.tokenSupply = {
          emerald: 1,
          diamond: 0,
          sapphire: 0,
          onyx: 0,
          ruby: 1,
          gold: 5,
        };
      });
      const required = RuleEngine.getRequiredDifferentTokenCount(
        useGameStore.getState().tokenSupply
      );
      expect(required).toBe(2);
      const result = RuleEngine.validateTakeThreeTokens(
        [GemColor.EMERALD, GemColor.RUBY],
        useGameStore.getState().tokenSupply
      );
      expect(result.valid).toBe(true);
    });
  });
});
