import { useCallback, useEffect, useRef } from 'react';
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

export interface UseKonamiEasterEggOptions {
  /** Fires once when the full code completes (ignored while `isPlaying` is true). */
  onKonami?: () => void;
  /** When true, a second match is ignored until the effect finishes. */
  isPlaying?: boolean;
}

export interface UseKonamiEasterEggResult {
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
 * Konami easter-egg detection: keyboard, swipes, and deck taps.
 * On success, invokes `onKonami` — no game-state changes.
 */
export function useKonamiEasterEgg(
  options: UseKonamiEasterEggOptions = {}
): UseKonamiEasterEggResult {
  const onKonamiRef = useRef(options.onKonami);
  const isPlayingRef = useRef(Boolean(options.isPlaying));
  useEffect(() => {
    onKonamiRef.current = options.onKonami;
  }, [options.onKonami]);
  useEffect(() => {
    isPlayingRef.current = Boolean(options.isPlaying);
  }, [options.isPlaying]);

  const stateRef = useRef<KonamiState>(initialKonamiState());
  const timeoutRef = useRef<number | null>(null);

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
        stateRef.current = initialKonamiState();
        timeoutRef.current = null;
      }, remaining);
    },
    [clearSequenceTimeout]
  );

  const fireKonami = useCallback(() => {
    if (isPlayingRef.current) return;
    onKonamiRef.current?.();
  }, []);

  const feedInput = useCallback(
    (input: KonamiInput, now: number = Date.now()) => {
      if (isPlayingRef.current) return;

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
      if (isPlayingRef.current) return true;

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
    };
  }, [clearSequenceTimeout]);

  return {
    feedInput,
    handleDeckTap,
    shouldBlockDeckReserve,
    getState,
  };
}
