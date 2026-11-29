import type { KonamiInput } from './konamiMachine';
import {
  KONAMI_SWIPE_AXIS_RATIO,
  KONAMI_SWIPE_MIN_DISTANCE,
  konamiSwipeFromDelta,
} from './konamiSwipe';

/**
 * Pure gesture tracker for Konami board swipes.
 *
 * Vertical swipes must survive browser scroll (pointercancel): we keep the
 * partial gesture and finalize from net displacement at end/cancel.
 * Horizontal swipes may call for preventDefault so the page does not pan.
 */

export interface SwipeGestureState {
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  emitted: boolean;
}

export function createSwipeGesture(x: number, y: number): SwipeGestureState {
  return { startX: x, startY: y, lastX: x, lastY: y, emitted: false };
}

export function swipeDelta(state: SwipeGestureState): { dx: number; dy: number } {
  return { dx: state.lastX - state.startX, dy: state.lastY - state.startY };
}

/** True when the move is clearly horizontal — safe to preventDefault. */
export function isDecisiveHorizontalSwipe(dx: number, dy: number): boolean {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  return absX >= KONAMI_SWIPE_MIN_DISTANCE && absX >= absY * KONAMI_SWIPE_AXIS_RATIO;
}

export interface SwipeGestureUpdate {
  state: SwipeGestureState;
  /** Newly recognized swipe (once per gesture). */
  swipe: KonamiInput | null;
  /** Call preventDefault on the move event when true (horizontal only). */
  shouldPreventDefault: boolean;
}

/**
 * Update last position; emit as soon as a swipe is classifiable.
 * Vertical emits do not request preventDefault (page may keep scrolling).
 */
export function updateSwipeGesture(
  state: SwipeGestureState,
  x: number,
  y: number
): SwipeGestureUpdate {
  const next: SwipeGestureState = {
    ...state,
    lastX: x,
    lastY: y,
  };
  const { dx, dy } = swipeDelta(next);
  const horizontal = isDecisiveHorizontalSwipe(dx, dy);

  if (next.emitted) {
    return { state: next, swipe: null, shouldPreventDefault: horizontal };
  }

  const swipe = konamiSwipeFromDelta(dx, dy);
  if (!swipe) {
    return { state: next, swipe: null, shouldPreventDefault: horizontal };
  }

  return {
    state: { ...next, emitted: true },
    swipe,
    shouldPreventDefault: swipe === 'left' || swipe === 'right',
  };
}

/**
 * Finalize after touchend / touchcancel / pointercancel.
 * Uses last known position so a scroll-cancelled vertical gesture still counts.
 */
export function finalizeSwipeGesture(state: SwipeGestureState): {
  state: SwipeGestureState;
  swipe: KonamiInput | null;
} {
  if (state.emitted) {
    return { state, swipe: null };
  }
  const { dx, dy } = swipeDelta(state);
  const swipe = konamiSwipeFromDelta(dx, dy);
  if (!swipe) {
    return { state, swipe: null };
  }
  return { state: { ...state, emitted: true }, swipe };
}
