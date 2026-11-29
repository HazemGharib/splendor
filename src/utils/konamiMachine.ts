/**
 * Pure Konami-code state machine for the market easter egg.
 *
 * Desktop: ↑ ↑ ↓ ↓ ← → ← → B A
 * Mobile:  same 8 arrows (as swipes), then Level III deck tap, then Level I deck tap
 *
 * The whole sequence must finish within {@link KONAMI_TIMEOUT_MS} of the first input.
 * Wrong inputs and timeouts silently reset — no side effects here.
 */

export const KONAMI_TIMEOUT_MS = 10_000;

export type KonamiInput =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'b'
  | 'a'
  | 'deck3'
  | 'deck1';

export type KonamiEnding = 'keys' | 'decks';

export interface KonamiState {
  /** Number of correct inputs accepted so far (0–9). */
  step: number;
  /** Timestamp of the first input in the current attempt, or null when idle. */
  startedAt: number | null;
  /** Chosen ending modality after the eight arrows (null until then). */
  ending: KonamiEnding | null;
}

export const initialKonamiState = (): KonamiState => ({
  step: 0,
  startedAt: null,
  ending: null,
});

const ARROW_SEQUENCE: readonly KonamiInput[] = [
  'up',
  'up',
  'down',
  'down',
  'left',
  'right',
  'left',
  'right',
] as const;

export function isKonamiActive(state: KonamiState, now: number): boolean {
  if (state.startedAt === null || state.step === 0) return false;
  return now - state.startedAt <= KONAMI_TIMEOUT_MS;
}

function timedOut(state: KonamiState, now: number): boolean {
  return state.startedAt !== null && now - state.startedAt > KONAMI_TIMEOUT_MS;
}

function restartWithUp(now: number): KonamiState {
  return { step: 1, startedAt: now, ending: null };
}

/**
 * Advance the machine with one input at `now`.
 * Returns the next state and whether the full code just completed.
 */
export function reduceKonami(
  state: KonamiState,
  input: KonamiInput,
  now: number
): { state: KonamiState; completed: boolean } {
  const current = timedOut(state, now) ? initialKonamiState() : state;

  if (current.step < 8) {
    const expected = ARROW_SEQUENCE[current.step];
    if (input !== expected) {
      if (input === 'up') {
        return { state: restartWithUp(now), completed: false };
      }
      return { state: initialKonamiState(), completed: false };
    }
    return {
      state: {
        step: current.step + 1,
        startedAt: current.startedAt ?? now,
        ending: null,
      },
      completed: false,
    };
  }

  // After eight arrows: desktop B / mobile Level III deck
  if (current.step === 8) {
    if (input === 'b') {
      return {
        state: { step: 9, startedAt: current.startedAt ?? now, ending: 'keys' },
        completed: false,
      };
    }
    if (input === 'deck3') {
      return {
        state: { step: 9, startedAt: current.startedAt ?? now, ending: 'decks' },
        completed: false,
      };
    }
    if (input === 'up') {
      return { state: restartWithUp(now), completed: false };
    }
    return { state: initialKonamiState(), completed: false };
  }

  // Final step: A (keys) or Level I deck (decks)
  if (current.step === 9) {
    if (current.ending === 'keys' && input === 'a') {
      return { state: initialKonamiState(), completed: true };
    }
    if (current.ending === 'decks' && input === 'deck1') {
      return { state: initialKonamiState(), completed: true };
    }
    if (input === 'up') {
      return { state: restartWithUp(now), completed: false };
    }
    return { state: initialKonamiState(), completed: false };
  }

  return { state: initialKonamiState(), completed: false };
}

/**
 * Whether a Level III / Level I deck tap should skip reserve while the
 * mobile ending of the code is in progress (so the easter-egg taps are harmless).
 * Normal play is unaffected when the machine is idle or still on arrow steps.
 */
export function shouldSuppressDeckReserve(
  state: KonamiState,
  level: 1 | 2 | 3,
  now: number
): boolean {
  if (state.startedAt === null || timedOut(state, now)) return false;

  // After arrows: next may be Level III deck — suppress that tap only
  if (state.step === 8 && level === 3) return true;

  // Mobile ending: expecting Level I after Level III
  if (state.step === 9 && state.ending === 'decks' && level === 1) return true;

  return false;
}

/** Map a KeyboardEvent key to a Konami input, or null if unrelated. */
export function konamiInputFromKey(key: string): KonamiInput | null {
  switch (key) {
    case 'ArrowUp':
      return 'up';
    case 'ArrowDown':
      return 'down';
    case 'ArrowLeft':
      return 'left';
    case 'ArrowRight':
      return 'right';
    case 'b':
    case 'B':
      return 'b';
    case 'a':
    case 'A':
      return 'a';
    default:
      return null;
  }
}

/** True when keyboard easter-egg detection should ignore the event. */
export function isKonamiKeyboardIgnored(target: EventTarget | null): boolean {
  if (!target || !(target instanceof Element)) return false;
  if (target.closest('[role="dialog"]')) return true;
  const el = target instanceof HTMLElement ? target : null;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  // Attribute check covers jsdom / non-HTMLElement edge cases
  return Boolean(el.closest('[contenteditable=""], [contenteditable="true"]'));
}
