import { GemColor } from './Card';

/** Chosen action waiting for End Turn — does not mutate committed game state. */
export type PendingAction =
  | { type: 'TAKE_THREE'; colors: GemColor[] }
  | { type: 'TAKE_TWO'; color: GemColor }
  | { type: 'PURCHASE'; cardId: string; fromReserved?: boolean }
  | { type: 'RESERVE'; cardId: string }
  | { type: 'RESERVE_DECK'; level: 1 | 2 | 3 };
