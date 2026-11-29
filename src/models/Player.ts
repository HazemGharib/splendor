import { DevelopmentCard } from './Card';
import { Noble } from './Noble';

export enum PlayerColor {
  RED = 'red',
  BLUE = 'blue',
  GREEN = 'green',
  YELLOW = 'yellow',
}

/**
 * Crest display names — seat keys stay red/blue/green/yellow for saves,
 * but the UI shows Teal / Copper / Plum / Sand (walnut theme, not gem hues).
 */
export const PLAYER_CREST_LABELS: Record<PlayerColor, string> = {
  [PlayerColor.RED]: 'Teal',
  [PlayerColor.BLUE]: 'Copper',
  [PlayerColor.GREEN]: 'Plum',
  [PlayerColor.YELLOW]: 'Sand',
};

export function playerDisplayName(color: PlayerColor, isAI: boolean): string {
  const crest = PLAYER_CREST_LABELS[color];
  return isAI ? `${crest} AI` : `${crest} Player`;
}

const ALL_PLAYER_COLORS: PlayerColor[] = [
  PlayerColor.RED,
  PlayerColor.BLUE,
  PlayerColor.GREEN,
  PlayerColor.YELLOW,
];

/** Human is always seat 0; others get the remaining colors in stable order. */
export function assignPlayerColors(playerCount: number, humanColor: PlayerColor): PlayerColor[] {
  const others = ALL_PLAYER_COLORS.filter((c) => c !== humanColor);
  return [humanColor, ...others.slice(0, playerCount - 1)];
}

/** Pass-and-play: one unique color per seat, length must equal player count. */
export function isValidSeatColorAssignment(
  colors: PlayerColor[],
  playerCount: number
): boolean {
  if (colors.length !== playerCount) return false;
  if (new Set(colors).size !== colors.length) return false;
  return colors.every((c) => ALL_PLAYER_COLORS.includes(c));
}

export interface TokenInventory {
  emerald: number;
  diamond: number;
  sapphire: number;
  onyx: number;
  ruby: number;
  gold: number;
}

export interface BonusInventory {
  emerald: number;
  diamond: number;
  sapphire: number;
  onyx: number;
  ruby: number;
}

export interface PlayerState {
  id: string;
  color: PlayerColor;
  isAI: boolean;
  tokens: TokenInventory;
  bonuses: BonusInventory;
  cards: DevelopmentCard[];
  nobles: Noble[];
  reservedCards: DevelopmentCard[];
  prestige: number;
}
