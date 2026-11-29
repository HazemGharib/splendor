import { GameState, GamePhase } from '../models/GameState';
import { PlayerState } from '../models/Player';
import { GAME_CONSTANTS } from '../utils/constants';

export class GameEngine {
  static advanceTurn(state: GameState): void {
    state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
    
    if (state.currentPlayerIndex === 0) {
      state.turnCount += 1;
    }
  }

  /**
   * After the final round completes: highest prestige wins;
   * prestige ties break to fewest purchased development cards.
   */
  static checkGameEnd(state: GameState): PlayerState | null {
    if (state.players.length === 0) return null;

    const anyoneTriggered = state.players.some(
      (p) => p.prestige >= GAME_CONSTANTS.VICTORY.PRESTIGE_TARGET
    );
    if (!anyoneTriggered && !state.lastRound) {
      return null;
    }

    return state.players.reduce((best, current) => {
      if (current.prestige > best.prestige) return current;
      if (current.prestige === best.prestige) {
        return current.cards.length < best.cards.length ? current : best;
      }
      return best;
    });
  }

  static transitionPhase(state: GameState, newPhase: GamePhase): void {
    state.phase = newPhase;
  }

  static getCurrentPlayer(state: GameState): PlayerState {
    return state.players[state.currentPlayerIndex];
  }
}
