import type { KonamiInput } from './konamiMachine';

/** Minimum pointer travel (px) before a gesture counts as a swipe. */
export const KONAMI_SWIPE_MIN_DISTANCE = 40;

/** Dominant axis must exceed the other by this factor. */
export const KONAMI_SWIPE_AXIS_RATIO = 1.35;

export interface PointerPoint {
  x: number;
  y: number;
}

/**
 * Classify a drag as a Konami arrow, or null if below threshold / diagonal.
 */
export function konamiSwipeFromDelta(dx: number, dy: number): KonamiInput | null {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (absX < KONAMI_SWIPE_MIN_DISTANCE && absY < KONAMI_SWIPE_MIN_DISTANCE) {
    return null;
  }
  if (absY >= absX * KONAMI_SWIPE_AXIS_RATIO) {
    return dy < 0 ? 'up' : 'down';
  }
  if (absX >= absY * KONAMI_SWIPE_AXIS_RATIO) {
    return dx < 0 ? 'left' : 'right';
  }
  return null;
}

/**
 * True when a pointerdown target is on a market card or deck pile
 * (swipe must start on empty board area only). Deck *taps* for the mobile
 * B/A ending are handled separately via the Konami hook.
 */
export function isKonamiSwipeBlockedTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof Element)) return false;
  return Boolean(target.closest('[data-development-card], [data-deck-pile]'));
}
