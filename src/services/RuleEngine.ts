import { GemColor, CardCost } from '../models/Card';
import { TokenInventory, BonusInventory } from '../models/Player';
import { TokenSupply } from '../models/GameState';
import { GAME_CONSTANTS } from '../utils/constants';
import { Noble } from '../models/Noble';
import { PlayerState } from '../models/Player';

export class RuleEngine {
  static getTotalTokenCount(tokens: TokenInventory): number {
    return Object.values(tokens).reduce((sum, val) => sum + val, 0);
  }

  /** Gem colors (excluding gold) with at least one token in the bank. */
  static getAvailableGemColors(tokenSupply: TokenSupply): GemColor[] {
    const gemColors = [
      GemColor.EMERALD,
      GemColor.DIAMOND,
      GemColor.SAPPHIRE,
      GemColor.ONYX,
      GemColor.RUBY,
    ];
    return gemColors.filter((color) => tokenSupply[color] > 0);
  }

  /**
   * How many different gems a player must take when choosing "different colors".
   * Normally 3; when fewer than 3 colors remain in the bank, they may take all remaining.
   */
  static getRequiredDifferentTokenCount(tokenSupply: TokenSupply): number {
    return Math.min(3, this.getAvailableGemColors(tokenSupply).length);
  }

  static validateTakeThreeTokens(
    colors: GemColor[],
    tokenSupply: TokenSupply,
    _playerTokens?: TokenInventory
  ): { valid: boolean; error?: string } {
    const required = this.getRequiredDifferentTokenCount(tokenSupply);

    if (required === 0) {
      return { valid: false, error: 'No gem tokens available in the bank' };
    }

    // Official rules allow taking past 10; excess must be returned at end of turn.
    if (colors.length !== required) {
      return {
        valid: false,
        error:
          required < 3
            ? `Only ${required} gem color${required === 1 ? '' : 's'} left — take ${required}`
            : 'Must select exactly 3 tokens',
      };
    }

    const uniqueColors = new Set(colors);
    if (uniqueColors.size !== colors.length) {
      return { valid: false, error: 'All selected gems must be different colors' };
    }

    if (colors.includes(GemColor.GOLD)) {
      return { valid: false, error: 'Cannot take gold tokens this way' };
    }

    for (const color of colors) {
      if (tokenSupply[color] <= 0) {
        return { valid: false, error: `Insufficient ${color} tokens in supply` };
      }
    }

    return { valid: true };
  }

  static validateTakeTwoTokens(
    color: GemColor,
    tokenSupply: TokenSupply,
    _playerTokens?: TokenInventory
  ): { valid: boolean; error?: string } {
    // Official rules allow taking past 10; excess must be returned at end of turn.
    if (color === GemColor.GOLD) {
      return { valid: false, error: 'Cannot take gold tokens this way' };
    }

    if (tokenSupply[color] < 4) {
      return { valid: false, error: `Must have at least 4 ${color} tokens in supply` };
    }

    return { valid: true };
  }

  static validatePurchase(
    cost: CardCost,
    playerTokens: TokenInventory,
    playerBonuses: BonusInventory
  ): { valid: boolean; error?: string; tokensNeeded: CardCost } {
    const tokensNeeded: CardCost = {};
    
    for (const [color, required] of Object.entries(cost)) {
      if (!required) continue;
      
      const gemColor = color as keyof BonusInventory;
      const bonus = playerBonuses[gemColor] || 0;
      const tokensRequired = Math.max(0, required - bonus);
      
      if (tokensRequired > 0) {
        tokensNeeded[gemColor] = tokensRequired;
      }
    }

    for (const [color, needed] of Object.entries(tokensNeeded)) {
      const gemColor = color as keyof TokenInventory;
      if (playerTokens[gemColor] < needed) {
        return { valid: false, error: `Insufficient ${color} tokens`, tokensNeeded };
      }
    }

    return { valid: true, tokensNeeded };
  }

  static validateTokenLimit(
    currentTokens: TokenInventory
  ): { valid: boolean; excess: number } {
    const total = Object.values(currentTokens).reduce((sum, val) => sum + val, 0);
    const excess = Math.max(0, total - GAME_CONSTANTS.PLAYER.MAX_TOKENS);
    
    return {
      valid: total <= GAME_CONSTANTS.PLAYER.MAX_TOKENS,
      excess,
    };
  }

  static checkWinCondition(prestige: number): boolean {
    return prestige >= GAME_CONSTANTS.VICTORY.PRESTIGE_TARGET;
  }

  static calculateRequiredTokens(cost: CardCost, bonuses: BonusInventory): CardCost {
    const tokensNeeded: CardCost = {};
    
    for (const [color, required] of Object.entries(cost)) {
      if (!required) continue;
      
      const gemColor = color as keyof BonusInventory;
      const bonus = bonuses[gemColor] || 0;
      const tokensRequired = Math.max(0, required - bonus);
      
      if (tokensRequired > 0) {
        tokensNeeded[gemColor] = tokensRequired;
      }
    }
    
    return tokensNeeded;
  }

  static canAffordCard(
    cost: CardCost,
    playerTokens: TokenInventory,
    playerBonuses: BonusInventory
  ): boolean {
    const tokensNeeded = this.calculateRequiredTokens(cost, playerBonuses);
    
    let goldNeeded = 0;
    for (const [color, needed] of Object.entries(tokensNeeded)) {
      const gemColor = color as keyof TokenInventory;
      const available = playerTokens[gemColor];
      
      if (available < needed) {
        goldNeeded += needed - available;
      }
    }
    
    return goldNeeded <= playerTokens.gold;
  }

  /**
   * Remaining gems after bonuses, owned tokens, and gold wildcards.
   * Empty array means the card is affordable.
   */
  static getAffordabilityShortfall(
    cost: CardCost,
    playerTokens: TokenInventory,
    playerBonuses: BonusInventory
  ): { color: keyof BonusInventory; need: number }[] {
    const tokensNeeded = this.calculateRequiredTokens(cost, playerBonuses);
    let goldLeft = playerTokens.gold;
    const shortfall: { color: keyof BonusInventory; need: number }[] = [];

    for (const [color, needed] of Object.entries(tokensNeeded)) {
      const gemColor = color as keyof BonusInventory;
      const available = playerTokens[gemColor as keyof TokenInventory] as number;
      let missing = needed - available;
      if (missing <= 0) continue;
      const useGold = Math.min(missing, goldLeft);
      goldLeft -= useGold;
      missing -= useGold;
      if (missing > 0) {
        shortfall.push({ color: gemColor, need: missing });
      }
    }

    return shortfall;
  }

  static checkNobleVisit(player: PlayerState, noble: Noble): boolean {
    return Object.entries(noble.requirements).every(([color, required]) => {
      if (!required) return true;
      const bonus = player.bonuses[color as keyof BonusInventory] || 0;
      return bonus >= required;
    });
  }

  static getEligibleNobles(player: PlayerState, availableNobles: Noble[]): Noble[] {
    return availableNobles.filter((noble) => this.checkNobleVisit(player, noble));
  }

  static validateReservation(
    reservedCardsCount: number
  ): { valid: boolean; error?: string } {
    if (reservedCardsCount >= GAME_CONSTANTS.PLAYER.MAX_RESERVED_CARDS) {
      return { valid: false, error: 'Already have 3 reserved cards' };
    }
    
    return { valid: true };
  }

  static validatePlayerCount(
    playerCount: number
  ): { valid: boolean; error?: string } {
    if (playerCount < GAME_CONSTANTS.PLAYER.MIN_COUNT || playerCount > GAME_CONSTANTS.PLAYER.MAX_COUNT) {
      return { valid: false, error: `Player count must be between ${GAME_CONSTANTS.PLAYER.MIN_COUNT} and ${GAME_CONSTANTS.PLAYER.MAX_COUNT}` };
    }
    
    return { valid: true };
  }
}
