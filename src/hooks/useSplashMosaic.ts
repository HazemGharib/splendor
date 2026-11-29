import { useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../utils/prefersReducedMotion';
import {
  EE_FADE_MS,
  EE_FLIP_MS,
  EE_HOLD_MS,
  EE_REVERSE_FLIP_MS,
  EE_REVERSE_STAGGER_MS,
  EE_SKIP_FLIP_MS,
  mosaicForwardDelay,
  mosaicLastForwardStart,
  mosaicReverseDelay,
} from '../utils/splashMosaic';

export type MosaicTileKey = `${number}-${number}`;

export interface SplashMosaicController {
  /** Effect is active (dim + flips in progress or held). */
  playing: boolean;
  /** Prefer crossfade (prefers-reduced-motion or forced). */
  reducedMotion: boolean;
  flipped: ReadonlySet<MosaicTileKey>;
  flipping: ReadonlySet<MosaicTileKey>;
  /** Per-tile transition override while reversing / skipping. */
  transitionMs: ReadonlyMap<MosaicTileKey, number>;
  /** Start the mosaic. No-ops if already playing. */
  play: () => void;
  /** Skip / return faces immediately. */
  skip: () => void;
  tileKey: (row: number, col: number) => MosaicTileKey;
}

function keyOf(row: number, col: number): MosaicTileKey {
  return `${row}-${col}`;
}

const ALL_TILES: Array<{ row: number; col: number }> = [];
for (let row = 0; row < 3; row++) {
  for (let col = 0; col < 4; col++) {
    ALL_TILES.push({ row, col });
  }
}

/**
 * Cosmetic splash-mosaic controller. Never touches game state.
 */
export function useSplashMosaic(): SplashMosaicController {
  const [playing, setPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion());
  const [flipped, setFlipped] = useState<ReadonlySet<MosaicTileKey>>(() => new Set());
  const [flipping, setFlipping] = useState<ReadonlySet<MosaicTileKey>>(() => new Set());
  const [transitionMs, setTransitionMs] = useState<ReadonlyMap<MosaicTileKey, number>>(
    () => new Map()
  );

  const timersRef = useRef<number[]>([]);
  const playingRef = useRef(false);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const teardown = useCallback(() => {
    clearTimers();
    playingRef.current = false;
    setPlaying(false);
    setFlipped(new Set());
    setFlipping(new Set());
    setTransitionMs(new Map());
    document.body.classList.remove('ee-on', 'ee-playing', 'ee-reduced');
  }, [clearTimers]);

  const skip = useCallback(() => {
    if (!playingRef.current) return;
    clearTimers();
    const reduced = prefersReducedMotion() || document.body.classList.contains('ee-reduced');

    if (reduced) {
      setFlipped(new Set());
      setFlipping(new Set());
      later(() => teardown(), EE_FADE_MS + 20);
      return;
    }

    const nextTransitions = new Map<MosaicTileKey, number>();
    ALL_TILES.forEach(({ row, col }) => {
      nextTransitions.set(keyOf(row, col), EE_SKIP_FLIP_MS);
    });
    setTransitionMs(nextTransitions);
    setFlipping(new Set(ALL_TILES.map(({ row, col }) => keyOf(row, col))));
    setFlipped(new Set());
    later(() => {
      setFlipping(new Set());
      teardown();
    }, EE_SKIP_FLIP_MS + 40);
  }, [clearTimers, later, teardown]);

  const play = useCallback(() => {
    if (playingRef.current) return;

    clearTimers();
    const reduced = prefersReducedMotion();
    setReducedMotion(reduced);
    playingRef.current = true;
    setPlaying(true);
    setFlipped(new Set());
    setFlipping(new Set());
    setTransitionMs(new Map());

    document.body.classList.add('ee-on', 'ee-playing');
    document.body.classList.toggle('ee-reduced', reduced);

    if (reduced) {
      later(() => {
        setFlipped(new Set(ALL_TILES.map(({ row, col }) => keyOf(row, col))));
      }, 30);
      later(() => {
        setFlipped(new Set());
      }, EE_FADE_MS + EE_HOLD_MS);
      later(() => teardown(), EE_FADE_MS + EE_HOLD_MS + EE_FADE_MS + 40);
      return;
    }

    ALL_TILES.forEach(({ row, col }) => {
      const k = keyOf(row, col);
      later(() => {
        setFlipping((prev) => new Set(prev).add(k));
        setFlipped((prev) => new Set(prev).add(k));
        later(() => {
          setFlipping((prev) => {
            const next = new Set(prev);
            next.delete(k);
            return next;
          });
        }, EE_FLIP_MS + 20);
      }, mosaicForwardDelay(row, col));
    });

    const lastLand = mosaicLastForwardStart() + EE_FLIP_MS;
    later(() => {
      ALL_TILES.forEach(({ row, col }) => {
        const k = keyOf(row, col);
        later(() => {
          setTransitionMs((prev) => {
            const next = new Map(prev);
            next.set(k, EE_REVERSE_FLIP_MS);
            return next;
          });
          setFlipping((prev) => new Set(prev).add(k));
          setFlipped((prev) => {
            const next = new Set(prev);
            next.delete(k);
            return next;
          });
          later(() => {
            setFlipping((prev) => {
              const next = new Set(prev);
              next.delete(k);
              return next;
            });
            setTransitionMs((prev) => {
              const next = new Map(prev);
              next.delete(k);
              return next;
            });
          }, EE_REVERSE_FLIP_MS + 20);
        }, mosaicReverseDelay(row, col));
      });
    }, lastLand + EE_HOLD_MS);

    later(
      () => teardown(),
      lastLand + EE_HOLD_MS + 5 * EE_REVERSE_STAGGER_MS + EE_REVERSE_FLIP_MS + 80
    );
  }, [clearTimers, later, teardown]);

  // Esc skip (capture) — must not also End Turn
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      skip();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [playing, skip]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', sync);
    return () => {
      mq.removeEventListener('change', sync);
      teardown();
    };
  }, [teardown]);

  return {
    playing,
    reducedMotion,
    flipped,
    flipping,
    transitionMs,
    play,
    skip,
    tileKey: keyOf,
  };
}
