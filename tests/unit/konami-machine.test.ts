import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  initialKonamiState,
  isKonamiKeyboardIgnored,
  konamiInputFromKey,
  KONAMI_TIMEOUT_MS,
  reduceKonami,
  shouldSuppressDeckReserve,
  type KonamiInput,
  type KonamiState,
} from '../../src/utils/konamiMachine';
import {
  isKonamiSwipeBlockedTarget,
  KONAMI_SWIPE_MIN_DISTANCE,
  konamiSwipeFromDelta,
} from '../../src/utils/konamiSwipe';

const DESKTOP_CODE: KonamiInput[] = [
  'up',
  'up',
  'down',
  'down',
  'left',
  'right',
  'left',
  'right',
  'b',
  'a',
];

const MOBILE_CODE: KonamiInput[] = [
  'up',
  'up',
  'down',
  'down',
  'left',
  'right',
  'left',
  'right',
  'deck3',
  'deck1',
];

function feedAll(
  inputs: KonamiInput[],
  start = 1_000,
  stepMs = 100
): { state: KonamiState; completed: boolean } {
  let state = initialKonamiState();
  let completed = false;
  inputs.forEach((input, i) => {
    const result = reduceKonami(state, input, start + i * stepMs);
    state = result.state;
    completed = result.completed;
  });
  return { state, completed };
}

describe('reduceKonami — correct sequences', () => {
  it('completes the desktop keyboard sequence', () => {
    const { state, completed } = feedAll(DESKTOP_CODE);
    expect(completed).toBe(true);
    expect(state).toEqual(initialKonamiState());
  });

  it('completes the mobile swipe + deck variant', () => {
    const { state, completed } = feedAll(MOBILE_CODE);
    expect(completed).toBe(true);
    expect(state).toEqual(initialKonamiState());
  });

  it('does not complete when mixing key and deck endings', () => {
    const mixed: KonamiInput[] = [
      'up',
      'up',
      'down',
      'down',
      'left',
      'right',
      'left',
      'right',
      'b',
      'deck1',
    ];
    const { completed, state } = feedAll(mixed);
    expect(completed).toBe(false);
    expect(state.step).toBe(0);
  });
});

describe('reduceKonami — wrong input resets', () => {
  it('silently resets on a wrong arrow mid-sequence', () => {
    let state = initialKonamiState();
    state = reduceKonami(state, 'up', 1000).state;
    state = reduceKonami(state, 'up', 1100).state;
    expect(state.step).toBe(2);

    const { state: next, completed } = reduceKonami(state, 'left', 1200);
    expect(completed).toBe(false);
    expect(next).toEqual(initialKonamiState());
  });

  it('restarts when a wrong input is itself the first arrow', () => {
    let state = initialKonamiState();
    state = reduceKonami(state, 'up', 1000).state;
    state = reduceKonami(state, 'down', 1100).state; // wrong (expect up)
    // down resets; not an up, so idle
    expect(state.step).toBe(0);

    state = reduceKonami(state, 'up', 1000).state;
    state = reduceKonami(state, 'up', 1100).state;
    const restarted = reduceKonami(state, 'up', 1200); // wrong (expect down) but is up → restart
    expect(restarted.completed).toBe(false);
    expect(restarted.state.step).toBe(1);
    expect(restarted.state.startedAt).toBe(1200);
  });
});

describe('reduceKonami — 10s timeout', () => {
  it('resets when the next input arrives after the window', () => {
    let state = initialKonamiState();
    const t0 = 5_000;
    for (const input of DESKTOP_CODE.slice(0, 4)) {
      state = reduceKonami(state, input, t0).state;
    }
    expect(state.step).toBe(4);

    const late = reduceKonami(state, 'left', t0 + KONAMI_TIMEOUT_MS + 1);
    // Timed out → idle, then 'left' is wrong for a fresh start → still idle
    expect(late.completed).toBe(false);
    expect(late.state.step).toBe(0);
  });

  it('allows completion when finished just inside the window', () => {
    const t0 = 2_000;
    const { completed } = feedAll(DESKTOP_CODE, t0, 900);
    // 9 * 900 = 8100ms < 10000
    expect(completed).toBe(true);
  });
});

describe('shouldSuppressDeckReserve', () => {
  it('suppresses Level III after eight arrows and Level I on the decks ending', () => {
    let state = initialKonamiState();
    const t0 = 1000;
    for (const input of MOBILE_CODE.slice(0, 8)) {
      state = reduceKonami(state, input, t0).state;
    }
    expect(state.step).toBe(8);
    expect(shouldSuppressDeckReserve(state, 3, t0)).toBe(true);
    expect(shouldSuppressDeckReserve(state, 1, t0)).toBe(false);
    expect(shouldSuppressDeckReserve(state, 2, t0)).toBe(false);

    state = reduceKonami(state, 'deck3', t0 + 100).state;
    expect(state.step).toBe(9);
    expect(state.ending).toBe('decks');
    expect(shouldSuppressDeckReserve(state, 1, t0 + 100)).toBe(true);
    expect(shouldSuppressDeckReserve(state, 3, t0 + 100)).toBe(false);
  });

  it('does not suppress decks while idle or mid-arrows (normal reserve works)', () => {
    expect(shouldSuppressDeckReserve(initialKonamiState(), 3, 0)).toBe(false);

    let state = initialKonamiState();
    state = reduceKonami(state, 'up', 1000).state;
    expect(shouldSuppressDeckReserve(state, 3, 1000)).toBe(false);
    expect(shouldSuppressDeckReserve(state, 1, 1000)).toBe(false);
  });
});

describe('keyboard focus guards', () => {
  it('maps arrow and B/A keys', () => {
    expect(konamiInputFromKey('ArrowUp')).toBe('up');
    expect(konamiInputFromKey('ArrowDown')).toBe('down');
    expect(konamiInputFromKey('ArrowLeft')).toBe('left');
    expect(konamiInputFromKey('ArrowRight')).toBe('right');
    expect(konamiInputFromKey('b')).toBe('b');
    expect(konamiInputFromKey('B')).toBe('b');
    expect(konamiInputFromKey('a')).toBe('a');
    expect(konamiInputFromKey('A')).toBe('a');
    expect(konamiInputFromKey('Enter')).toBeNull();
  });

  it('ignores input/textarea/contenteditable and role=dialog', () => {
    const input = document.createElement('input');
    document.body.appendChild(input);
    expect(isKonamiKeyboardIgnored(input)).toBe(true);

    const textarea = document.createElement('textarea');
    document.body.appendChild(textarea);
    expect(isKonamiKeyboardIgnored(textarea)).toBe(true);

    const editable = document.createElement('div');
    editable.setAttribute('contenteditable', 'true');
    document.body.appendChild(editable);
    expect(isKonamiKeyboardIgnored(editable)).toBe(true);

    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    const inside = document.createElement('button');
    dialog.appendChild(inside);
    document.body.appendChild(dialog);
    expect(isKonamiKeyboardIgnored(inside)).toBe(true);

    expect(isKonamiKeyboardIgnored(document.body)).toBe(false);

    input.remove();
    textarea.remove();
    editable.remove();
    dialog.remove();
  });
});

describe('konami swipe helpers', () => {
  it('classifies dominant-axis swipes and rejects short/diagonal moves', () => {
    expect(konamiSwipeFromDelta(0, -KONAMI_SWIPE_MIN_DISTANCE)).toBe('up');
    expect(konamiSwipeFromDelta(0, KONAMI_SWIPE_MIN_DISTANCE)).toBe('down');
    expect(konamiSwipeFromDelta(-KONAMI_SWIPE_MIN_DISTANCE, 0)).toBe('left');
    expect(konamiSwipeFromDelta(KONAMI_SWIPE_MIN_DISTANCE, 0)).toBe('right');
    expect(konamiSwipeFromDelta(10, -10)).toBeNull();
    expect(konamiSwipeFromDelta(50, 50)).toBeNull();
  });

  it('blocks swipe starts on cards and deck piles', () => {
    const card = document.createElement('div');
    card.setAttribute('data-development-card', '');
    const cardChild = document.createElement('span');
    card.appendChild(cardChild);
    document.body.appendChild(card);
    expect(isKonamiSwipeBlockedTarget(cardChild)).toBe(true);

    const deck = document.createElement('button');
    deck.setAttribute('data-deck-pile', '');
    document.body.appendChild(deck);
    expect(isKonamiSwipeBlockedTarget(deck)).toBe(true);

    expect(isKonamiSwipeBlockedTarget(document.body)).toBe(false);

    card.remove();
    deck.remove();
  });
});

describe('useKonamiEasterEgg integration (keyboard + timeout + mobile)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('fires onKonami for the desktop sequence and ignores focus in an input', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    const { useKonamiEasterEgg } = await import('../../src/hooks/useKonamiEasterEgg');

    const onKonami = vi.fn();
    const { result } = renderHook(() => useKonamiEasterEgg({ onKonami }));

    const input = document.createElement('input');
    document.body.appendChild(input);

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })
      );
    });
    // Focus-in-input should be ignored
    act(() => {
      const ev = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true });
      Object.defineProperty(ev, 'target', { value: input });
      window.dispatchEvent(ev);
    });
    expect(result.current.getState().step).toBe(1);

    act(() => {
      for (const key of [
        'ArrowUp',
        'ArrowDown',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'ArrowLeft',
        'ArrowRight',
        'b',
        'a',
      ]) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      }
    });

    expect(onKonami).toHaveBeenCalledOnce();
    expect(result.current.konamiTriggered).toBe(true);
    input.remove();
  });

  it('silently resets progress after the 10s window (fake timers)', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    const { useKonamiEasterEgg } = await import('../../src/hooks/useKonamiEasterEgg');

    const onKonami = vi.fn();
    const { result } = renderHook(() => useKonamiEasterEgg({ onKonami }));

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    });
    expect(result.current.getState().step).toBe(2);

    act(() => {
      vi.advanceTimersByTime(KONAMI_TIMEOUT_MS + 1);
    });
    expect(result.current.getState().step).toBe(0);
    expect(onKonami).not.toHaveBeenCalled();
  });

  it('completes the mobile deck ending without treating taps as reserve-blocking after reset', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    const { useKonamiEasterEgg } = await import('../../src/hooks/useKonamiEasterEgg');

    const onKonami = vi.fn();
    const { result } = renderHook(() => useKonamiEasterEgg({ onKonami }));

    act(() => {
      for (const input of MOBILE_CODE.slice(0, 8)) {
        result.current.feedInput(input);
      }
    });
    expect(result.current.shouldBlockDeckReserve(3)).toBe(true);

    let blocked = false;
    act(() => {
      blocked = result.current.handleDeckTap(3);
    });
    expect(blocked).toBe(true);

    act(() => {
      blocked = result.current.handleDeckTap(1);
    });
    expect(blocked).toBe(true);
    expect(onKonami).toHaveBeenCalledOnce();

    // After completion, normal deck interaction is not blocked
    expect(result.current.shouldBlockDeckReserve(3)).toBe(false);
    expect(result.current.shouldBlockDeckReserve(1)).toBe(false);
  });
});
