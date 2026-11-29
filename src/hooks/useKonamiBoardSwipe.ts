import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { KonamiInput } from '../utils/konamiMachine';
import { isKonamiSwipeBlockedTarget } from '../utils/konamiSwipe';
import {
  createSwipeGesture,
  finalizeSwipeGesture,
  updateSwipeGesture,
  type SwipeGestureState,
} from '../utils/konamiSwipeGesture';

type Tracking = {
  /** Pointer id when started via pointer events (mouse); -1 for touch-only. */
  pointerId: number;
  gesture: SwipeGestureState;
  /** True when this gesture is owned by touch listeners (preferred on mobile). */
  viaTouch: boolean;
};

/**
 * Konami arrow swipes on empty board area.
 *
 * Touch-first so vertical gestures survive scroll-driven pointercancel:
 * - touchstart / touchmove({passive:false}) / touchend / touchcancel
 * - preventDefault only for decisive horizontal swipes (normal vertical scroll works)
 * - on cancel/end: finalize from net displacement using last known position
 * Pointer events still cover desktop mouse drags.
 */
export function useKonamiBoardSwipe(onSwipe: (input: KonamiInput) => void) {
  const [zoneNode, setZoneNode] = useState<HTMLElement | null>(null);
  const trackingRef = useRef<Tracking | null>(null);
  const onSwipeRef = useRef(onSwipe);
  useEffect(() => {
    onSwipeRef.current = onSwipe;
  }, [onSwipe]);

  const emit = useCallback((swipe: KonamiInput | null) => {
    if (swipe) onSwipeRef.current(swipe);
  }, []);

  // ── Touch listeners (non-passive move) ─────────────────────────────
  useEffect(() => {
    if (!zoneNode) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (!touch || isKonamiSwipeBlockedTarget(e.target)) return;
      trackingRef.current = {
        pointerId: -1,
        gesture: createSwipeGesture(touch.clientX, touch.clientY),
        viaTouch: true,
      };
    };

    const onTouchMove = (e: TouchEvent) => {
      const tracking = trackingRef.current;
      if (!tracking?.viaTouch) return;
      const touch = e.touches[0];
      if (!touch) return;

      const { state, swipe, shouldPreventDefault } = updateSwipeGesture(
        tracking.gesture,
        touch.clientX,
        touch.clientY
      );
      tracking.gesture = state;
      if (swipe) emit(swipe);
      if (shouldPreventDefault) {
        e.preventDefault();
      }
    };

    const endTouch = (e: TouchEvent) => {
      const tracking = trackingRef.current;
      if (!tracking?.viaTouch) return;

      // Prefer changedTouches on end/cancel for the final sample
      const touch = e.changedTouches[0];
      if (touch) {
        tracking.gesture = {
          ...tracking.gesture,
          lastX: touch.clientX,
          lastY: touch.clientY,
        };
      }

      const { swipe } = finalizeSwipeGesture(tracking.gesture);
      emit(swipe);
      trackingRef.current = null;
    };

    zoneNode.addEventListener('touchstart', onTouchStart, { passive: true });
    zoneNode.addEventListener('touchmove', onTouchMove, { passive: false });
    zoneNode.addEventListener('touchend', endTouch, { passive: true });
    zoneNode.addEventListener('touchcancel', endTouch, { passive: true });

    return () => {
      zoneNode.removeEventListener('touchstart', onTouchStart);
      zoneNode.removeEventListener('touchmove', onTouchMove);
      zoneNode.removeEventListener('touchend', endTouch);
      zoneNode.removeEventListener('touchcancel', endTouch);
    };
  }, [zoneNode, emit]);

  // ── Pointer (mouse / pen) ──────────────────────────────────────────
  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return; // touch path owns these
    if (e.button !== 0) return;
    if (isKonamiSwipeBlockedTarget(e.target)) return;
    trackingRef.current = {
      pointerId: e.pointerId,
      gesture: createSwipeGesture(e.clientX, e.clientY),
      viaTouch: false,
    };
  }, []);

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const tracking = trackingRef.current;
      if (!tracking || tracking.viaTouch) return;
      if (tracking.pointerId !== e.pointerId) return;

      const { state, swipe, shouldPreventDefault } = updateSwipeGesture(
        tracking.gesture,
        e.clientX,
        e.clientY
      );
      tracking.gesture = state;
      if (swipe) emit(swipe);
      if (shouldPreventDefault) {
        e.preventDefault();
      }
    },
    [emit]
  );

  const endPointer = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const tracking = trackingRef.current;
      if (!tracking || tracking.viaTouch) return;
      if (tracking.pointerId !== e.pointerId) return;

      // Keep last known position on cancel (browser may not send a final move)
      if (e.type !== 'pointercancel') {
        tracking.gesture = {
          ...tracking.gesture,
          lastX: e.clientX,
          lastY: e.clientY,
        };
      }

      const { swipe } = finalizeSwipeGesture(tracking.gesture);
      emit(swipe);
      trackingRef.current = null;
    },
    [emit]
  );

  return {
    setZoneRef: setZoneNode,
    onPointerDown,
    onPointerMove,
    onPointerUp: endPointer,
    onPointerCancel: endPointer,
  };
}
