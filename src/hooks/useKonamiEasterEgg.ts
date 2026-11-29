import { useCallback, useEffect, useRef, useState } from 'react';
import {
  initialKonamiState,
  isKonamiKeyboardIgnored,
  konamiInputFromKey,
  KONAMI_TIMEOUT_MS,
  reduceKonami,
  shouldSuppressDeckReserve,
  type KonamiInput,
  type KonamiState,
} from '../utils/konamiMachine';

/** Brief flash for the temporary success placeholder (easy to remove later). */
export const KONAMI_PLACEHOLDER_MS = 2400;

export interface UseKonamiEasterEggOptions {
  /**
   * Fires once when the full code completes.
   * TODO(konami-visual): swap the temporary placeholder for the approved merchant reveal.
   */
  onKonami?: () => void;
}

export interface UseKonamiEasterEggResult {
  /**
   * Temporary UI flag after a successful code.
   * TODO(konami-visual): replace placeholder consumers with the real effect.
   */
  konamiTriggered: boolean;
  /** Feed swipe / synthetic inputs into the machine. */
  feedInput: (input: KonamiInput, now?: number) => void;
  /**
   * Handle a Level I / III deck tap for the mobile ending.
   * Returns true when the caller must NOT reserve (tap was part of the code).
   */
  handleDeckTap: (level: 1 | 2 | 3, now?: number) => boolean;
  /** True when a Level III / I deck tap should not reserve. */
  shouldBlockDeckReserve: (level: 1 | 2 | 3, now?: number) => boolean;
  /** Latest machine snapshot (tests / debugging). */
  getState: () => KonamiState;
}

function isTimedOut(state: KonamiState, now: number): boolean {
  return state.startedAt !== null && now - state.startedAt > KONAMI_TIMEOUT_MS;
}

/**
 * Konami easter-egg detection only: keyboard, swipes, and deck taps.
 * On success, invokes `onKonami` and briefly sets `konamiTriggered` for a
 * replaceable placeholder — no game-state changes.
 */
export function useKonamiEasterEgg(
  options: UseKonamiEasterEggOptions = {}
): UseKonamiEasterEggResult {
  const onKonamiRef = useRef(options.onKonami);
  useEffect(() => {
    onKonamiRef.current = options.onKonami;
  }, [options.onKonami]);

  const stateRef = useRef<KonamiState>(initialKonamiState());
  const timeoutRef = useRef<number | null>(null);
  const placeholderTimeoutRef = useRef<number | null>(null);
  const [konamiTriggered, setKonamiTriggered] = useState(false);

  const clearSequenceTimeout = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const scheduleSequenceTimeout = useCallback(
    (startedAt: number) => {
      clearSequenceTimeout();
      const remaining = KONAMI_TIMEOUT_MS - (Date.now() - startedAt);
      if (remaining <= 0) {
        stateRef.current = initialKonamiState();
        return;
      }
      timeoutRef.current = window.setTimeout(() => {
        // Silent reset — no toast, sound, or gameplay effect
        stateRef.current = initialKonamiState();
        timeoutRef.current = null;
      }, remaining);
    },
    [clearSequenceTimeout]
  );

  const fireKonami = useCallback(() => {
    // TODO(konami-visual): remove console + placeholder once the approved effect ships
    console.info('[konami] code completed — visual effect pending design approval');
    onKonamiRef.current?.();
    setKonamiTriggered(true);
    if (placeholderTimeoutRef.current !== null) {
      window.clearTimeout(placeholderTimeoutRef.current);
    }
    placeholderTimeoutRef.current = window.setTimeout(() => {
      setKonamiTriggered(false);
      placeholderTimeoutRef.current = null;
    }, KONAMI_PLACEHOLDER_MS);
  }, []);

  const feedInput = useCallback(
    (input: KonamiInput, now: number = Date.now()) => {
      const { state, completed } = reduceKonami(stateRef.current, input, now);
      stateRef.current = state;

      if (completed) {
        clearSequenceTimeout();
        fireKonami();
        return;
      }

      if (state.startedAt !== null && state.step > 0) {
        scheduleSequenceTimeout(state.startedAt);
        return;
      }

      clearSequenceTimeout();
    },
    [clearSequenceTimeout, fireKonami, scheduleSequenceTimeout]
  );

  const shouldBlockDeckReserve = useCallback((level: 1 | 2 | 3, now: number = Date.now()) => {
    return shouldSuppressDeckReserve(stateRef.current, level, now);
  }, []);

  const handleDeckTap = useCallback(
    (level: 1 | 2 | 3, now: number = Date.now()): boolean => {
      if (level !== 1 && level !== 3) return false;

      const before = stateRef.current;
      const suppress = shouldSuppressDeckReserve(before, level, now);
      const inEndingWindow =
        before.startedAt !== null && !isTimedOut(before, now) && before.step >= 8;

      if (suppress || inEndingWindow) {
        feedInput(level === 3 ? 'deck3' : 'deck1', now);
      }

      return suppress;
    },
    [feedInput]
  );

  const getState = useCallback(() => stateRef.current, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isKonamiKeyboardIgnored(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const input = konamiInputFromKey(e.key);
      if (!input) return;
      feedInput(input);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [feedInput]);

  useEffect(() => {
    return () => {
      clearSequenceTimeout();
      if (placeholderTimeoutRef.current !== null) {
        window.clearTimeout(placeholderTimeoutRef.current);
      }
    };
  }, [clearSequenceTimeout]);

  return {
    konamiTriggered,
    feedInput,
    handleDeckTap,
    shouldBlockDeckReserve,
    getState,
  };
}
