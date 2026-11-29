import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { KonamiInput } from '../utils/konamiMachine';
import {
  isKonamiSwipeBlockedTarget,
  konamiSwipeFromDelta,
} from '../utils/konamiSwipe';

type Tracking = {
  pointerId: number;
  startX: number;
  startY: number;
  emitted: boolean;
  capturing: boolean;
};

/**
 * Pointer swipe detection for Konami arrows on empty board area.
 * - Never starts on a market card / deck pile
 * - Prevents scroll only after a swipe is recognized (non-passive touchmove)
 * - Does not block scrolling outside the gesture zone
 */
export function useKonamiBoardSwipe(onSwipe: (input: KonamiInput) => void) {
  const [zoneNode, setZoneNode] = useState<HTMLElement | null>(null);
  const trackingRef = useRef<Tracking | null>(null);
  const onSwipeRef = useRef(onSwipe);
  useEffect(() => {
    onSwipeRef.current = onSwipe;
  }, [onSwipe]);

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    if (isKonamiSwipeBlockedTarget(e.target)) return;
    trackingRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      emitted: false,
      capturing: false,
    };
  }, []);

  const finishIfRecognized = useCallback((clientX: number, clientY: number, pointerId: number) => {
    const tracking = trackingRef.current;
    if (!tracking || tracking.pointerId !== pointerId || tracking.emitted) return null;

    const input = konamiSwipeFromDelta(clientX - tracking.startX, clientY - tracking.startY);
    if (!input) return null;

    tracking.emitted = true;
    onSwipeRef.current(input);
    return input;
  }, []);

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const tracking = trackingRef.current;
      if (!tracking || tracking.pointerId !== e.pointerId || tracking.emitted) return;

      const input = finishIfRecognized(e.clientX, e.clientY, e.pointerId);
      if (!input) return;

      if (!tracking.capturing) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* ignore capture failures */
        }
        tracking.capturing = true;
      }
      e.preventDefault();
    },
    [finishIfRecognized]
  );

  const endTracking = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    const tracking = trackingRef.current;
    if (!tracking || tracking.pointerId !== e.pointerId) return;
    if (tracking.capturing) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    trackingRef.current = null;
  }, []);

  // Non-passive touchmove so we can preventDefault once a swipe is recognized
  useEffect(() => {
    if (!zoneNode) return;

    const onTouchMove = (e: TouchEvent) => {
      const tracking = trackingRef.current;
      if (!tracking) return;
      if (tracking.emitted) {
        e.preventDefault();
        return;
      }
      const touch = e.touches[0];
      if (!touch) return;
      const input = finishIfRecognized(touch.clientX, touch.clientY, tracking.pointerId);
      if (input) {
        e.preventDefault();
      }
    };

    zoneNode.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => zoneNode.removeEventListener('touchmove', onTouchMove);
  }, [zoneNode, finishIfRecognized]);

  return {
    setZoneRef: setZoneNode,
    onPointerDown,
    onPointerMove,
    onPointerUp: endTracking,
    onPointerCancel: endTracking,
  };
}
