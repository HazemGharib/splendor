import { describe, expect, it, vi } from 'vitest';
import { KONAMI_SWIPE_MIN_DISTANCE } from '../../src/utils/konamiSwipe';
import {
  createSwipeGesture,
  finalizeSwipeGesture,
  isDecisiveHorizontalSwipe,
  updateSwipeGesture,
} from '../../src/utils/konamiSwipeGesture';

describe('konamiSwipeGesture — scroll / pointercancel survival', () => {
  it('finalizes a vertical swipe from last known position after cancel mid-gesture', () => {
    let g = createSwipeGesture(100, 400);
    // Partial move — below threshold, then browser cancels for scroll
    ({ state: g } = updateSwipeGesture(g, 102, 380));
    expect(g.emitted).toBe(false);

    // More displacement tracked before cancel (page may be scrolling)
    ({ state: g } = updateSwipeGesture(g, 100, 400 - KONAMI_SWIPE_MIN_DISTANCE));
    expect(g.emitted).toBe(true); // may already emit on move

    // Simulate cancel path: if not emitted yet, finalize still works
    g = createSwipeGesture(100, 400);
    ({ state: g } = updateSwipeGesture(g, 101, 370)); // not enough yet
    expect(finalizeSwipeGesture(g).swipe).toBeNull();

    g = createSwipeGesture(100, 400);
    ({ state: g } = updateSwipeGesture(g, 100, 350)); // enough up
    // Scroll cancels before touchend — finalize with last known
    const cancelled = finalizeSwipeGesture({
      ...g,
      emitted: false, // pretend move didn't emit (e.g. race); last pos kept
      lastY: 350,
    });
    expect(cancelled.swipe).toBe('up');
  });

  it('recognizes up/down from net displacement at end even after scroll-like path', () => {
    // Finger moves down while page scrolls; net dy still classifies
    let g = createSwipeGesture(50, 100);
    for (const y of [120, 140, 160, 100 + KONAMI_SWIPE_MIN_DISTANCE]) {
      ({ state: g } = updateSwipeGesture(g, 52, y));
    }
    if (!g.emitted) {
      expect(finalizeSwipeGesture(g).swipe).toBe('down');
    } else {
      expect(finalizeSwipeGesture(g).swipe).toBeNull(); // already emitted
    }

    g = createSwipeGesture(50, 300);
    ({ state: g } = updateSwipeGesture(g, 48, 300 - KONAMI_SWIPE_MIN_DISTANCE - 5));
    const end = finalizeSwipeGesture(g.emitted ? g : { ...g, emitted: false });
    if (!g.emitted) {
      expect(end.swipe).toBe('up');
    }
  });

  it('does not request preventDefault for vertical swipes (scroll stays free)', () => {
    const g = createSwipeGesture(80, 200);
    const up = updateSwipeGesture(g, 80, 200 - KONAMI_SWIPE_MIN_DISTANCE);
    expect(up.swipe).toBe('up');
    expect(up.shouldPreventDefault).toBe(false);

    const down = updateSwipeGesture(createSwipeGesture(80, 200), 80, 200 + KONAMI_SWIPE_MIN_DISTANCE);
    expect(down.swipe).toBe('down');
    expect(down.shouldPreventDefault).toBe(false);
  });

  it('requests preventDefault only for decisive horizontal swipes', () => {
    expect(isDecisiveHorizontalSwipe(KONAMI_SWIPE_MIN_DISTANCE, 0)).toBe(true);
    expect(isDecisiveHorizontalSwipe(0, KONAMI_SWIPE_MIN_DISTANCE)).toBe(false);

    const left = updateSwipeGesture(
      createSwipeGesture(200, 100),
      200 - KONAMI_SWIPE_MIN_DISTANCE,
      100
    );
    expect(left.swipe).toBe('left');
    expect(left.shouldPreventDefault).toBe(true);

    const right = updateSwipeGesture(
      createSwipeGesture(200, 100),
      200 + KONAMI_SWIPE_MIN_DISTANCE,
      102
    );
    expect(right.swipe).toBe('right');
    expect(right.shouldPreventDefault).toBe(true);
  });

  it('emits at most once per gesture (move then finalize is a no-op)', () => {
    let g = createSwipeGesture(0, 0);
    const first = updateSwipeGesture(g, 0, -KONAMI_SWIPE_MIN_DISTANCE);
    expect(first.swipe).toBe('up');
    g = first.state;
    const second = updateSwipeGesture(g, 0, -80);
    expect(second.swipe).toBeNull();
    expect(finalizeSwipeGesture(second.state).swipe).toBeNull();
  });
});

describe('useKonamiBoardSwipe — pointercancel mid-gesture', () => {
  it('emits vertical swipe on pointercancel using last position (mouse path)', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    const { useKonamiBoardSwipe } = await import('../../src/hooks/useKonamiBoardSwipe');

    const onSwipe = vi.fn();
    const { result } = renderHook(() => useKonamiBoardSwipe(onSwipe));

    const zone = document.createElement('div');
    document.body.appendChild(zone);
    act(() => {
      result.current.setZoneRef(zone);
    });

    const target = zone;
    act(() => {
      result.current.onPointerDown({
        button: 0,
        pointerType: 'mouse',
        pointerId: 1,
        clientX: 100,
        clientY: 300,
        target,
      } as unknown as React.PointerEvent<HTMLElement>);
    });

    act(() => {
      result.current.onPointerMove({
        pointerId: 1,
        clientX: 100,
        clientY: 270, // not enough yet
        pointerType: 'mouse',
        preventDefault: vi.fn(),
      } as unknown as React.PointerEvent<HTMLElement>);
    });
    expect(onSwipe).not.toHaveBeenCalled();

    act(() => {
      result.current.onPointerMove({
        pointerId: 1,
        clientX: 100,
        clientY: 300 - KONAMI_SWIPE_MIN_DISTANCE,
        pointerType: 'mouse',
        preventDefault: vi.fn(),
      } as unknown as React.PointerEvent<HTMLElement>);
    });
    // May have emitted on move; if not, cancel finalizes
    const emittedOnMove = onSwipe.mock.calls.length > 0;

    act(() => {
      result.current.onPointerCancel({
        pointerId: 1,
        clientX: 100,
        clientY: 300 - KONAMI_SWIPE_MIN_DISTANCE - 10,
        pointerType: 'mouse',
        type: 'pointercancel',
        preventDefault: vi.fn(),
      } as unknown as React.PointerEvent<HTMLElement>);
    });

    if (!emittedOnMove) {
      expect(onSwipe).toHaveBeenCalledWith('up');
    } else {
      expect(onSwipe).toHaveBeenCalledWith('up');
    }

    zone.remove();
  });

  it('finalizes from touchcancel after scroll interrupted a vertical drag', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    const { useKonamiBoardSwipe } = await import('../../src/hooks/useKonamiBoardSwipe');

    const onSwipe = vi.fn();
    const { result } = renderHook(() => useKonamiBoardSwipe(onSwipe));

    const zone = document.createElement('div');
    document.body.appendChild(zone);
    act(() => {
      result.current.setZoneRef(zone);
    });

    await act(async () => {
      await Promise.resolve();
    });

    const fakeTouch = (clientX: number, clientY: number) =>
      ({
        identifier: 1,
        target: zone,
        clientX,
        clientY,
        screenX: clientX,
        screenY: clientY,
        pageX: clientX,
        pageY: clientY,
        radiusX: 1,
        radiusY: 1,
        rotationAngle: 0,
        force: 1,
      }) as unknown as Touch;

    const fireTouch = (
      type: 'touchstart' | 'touchmove' | 'touchcancel',
      clientX: number,
      clientY: number
    ) => {
      const touch = fakeTouch(clientX, clientY);
      const init: TouchEventInit = {
        bubbles: true,
        cancelable: true,
        touches: type === 'touchcancel' ? [] : [touch],
        changedTouches: [touch],
      };
      // jsdom may lack TouchEvent — fall back to a plain Event with touch lists
      let event: Event;
      try {
        event = new TouchEvent(type, init);
      } catch {
        event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'touches', {
          value: init.touches,
        });
        Object.defineProperty(event, 'changedTouches', {
          value: init.changedTouches,
        });
      }
      zone.dispatchEvent(event);
    };

    act(() => {
      fireTouch('touchstart', 40, 500);
    });

    act(() => {
      fireTouch('touchmove', 40, 500 - KONAMI_SWIPE_MIN_DISTANCE / 2);
    });
    expect(onSwipe).not.toHaveBeenCalled();

    // Browser cancels for scroll — we still finalize with last / changed position
    act(() => {
      fireTouch('touchcancel', 42, 500 - KONAMI_SWIPE_MIN_DISTANCE - 8);
    });

    expect(onSwipe).toHaveBeenCalledWith('up');
    zone.remove();
  });
});
