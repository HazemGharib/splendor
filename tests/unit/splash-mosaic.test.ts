import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeSplashTileStyle,
  EE_FLIP_MS,
  mosaicForwardDelay,
  mosaicRowForLevel,
  SPLASH_PAD_TOP,
  SPLASH_SRC,
} from '../../src/utils/splashMosaic';

describe('splash mosaic layout', () => {
  it('maps levels III/II/I to rows 0/1/2', () => {
    expect(mosaicRowForLevel(3)).toBe(0);
    expect(mosaicRowForLevel(2)).toBe(1);
    expect(mosaicRowForLevel(1)).toBe(2);
  });

  it('staggers the diagonal wave by (row+col)*60ms', () => {
    expect(mosaicForwardDelay(0, 0)).toBe(0);
    expect(mosaicForwardDelay(2, 3)).toBe(300);
  });

  it('cover-crops with virtual ceiling pad and windows each tile', () => {
    const tileW = 140;
    const tileH = 200;
    const midFace = computeSplashTileStyle(1, 2, tileW, tileH);
    const topLeft = computeSplashTileStyle(0, 0, tileW, tileH);

    expect(midFace.backgroundImage).toContain(SPLASH_SRC);
    expect(midFace.backgroundColor).toBe('#140a06');
    expect(midFace.backgroundSize).toMatch(/px/);
    expect(topLeft.backgroundPosition).not.toEqual(midFace.backgroundPosition);

    // Pad is accounted for: image top offset differs from a zero-pad crop
    expect(SPLASH_PAD_TOP).toBe(90);
    const [x0, y0] = topLeft.backgroundPosition.split(' ').map((v) => parseFloat(v));
    const [x1, y1] = midFace.backgroundPosition.split(' ').map((v) => parseFloat(v));
    expect(x1).toBeLessThan(x0); // further right tile → more negative X
    expect(y1).toBeLessThan(y0); // middle row → more negative Y
  });
});

function mockMatchMedia(reduced = false) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: reduced && query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  });
}

describe('useSplashMosaic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.className = '';
    mockMatchMedia(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.className = '';
  });

  it('mounts overlay classes on play and tears down after the sequence', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    const { useSplashMosaic } = await import('../../src/hooks/useSplashMosaic');

    const { result } = renderHook(() => useSplashMosaic());

    act(() => {
      result.current.play();
    });
    expect(result.current.playing).toBe(true);
    expect(document.body.classList.contains('ee-on')).toBe(true);
    expect(document.body.classList.contains('ee-playing')).toBe(true);

    // Ignore a second trigger
    act(() => {
      result.current.play();
    });
    expect(result.current.playing).toBe(true);

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(result.current.playing).toBe(false);
    expect(document.body.classList.contains('ee-on')).toBe(false);
    expect(document.body.classList.contains('ee-playing')).toBe(false);
    expect(result.current.flipped.size).toBe(0);
  });

  it('Esc skip tears down overlay classes', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    const { useSplashMosaic } = await import('../../src/hooks/useSplashMosaic');

    const { result } = renderHook(() => useSplashMosaic());
    act(() => {
      result.current.play();
    });
    expect(result.current.playing).toBe(true);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(result.current.playing).toBe(false);
    expect(document.body.classList.contains('ee-on')).toBe(false);
    expect(result.current.flipped.size).toBe(0);
  });

  it('skip() via click path tears down', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    const { useSplashMosaic } = await import('../../src/hooks/useSplashMosaic');

    const { result } = renderHook(() => useSplashMosaic());
    act(() => {
      result.current.play();
    });
    act(() => {
      result.current.skip();
    });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(result.current.playing).toBe(false);
    expect(document.body.classList.contains('ee-playing')).toBe(false);
  });

  it('reduced-motion path never applies rotateY transforms', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    mockMatchMedia(true);

    const { useSplashMosaic } = await import('../../src/hooks/useSplashMosaic');
    const { result } = renderHook(() => useSplashMosaic());

    act(() => {
      result.current.play();
    });
    expect(result.current.reducedMotion).toBe(true);
    expect(document.body.classList.contains('ee-reduced')).toBe(true);

    act(() => {
      vi.advanceTimersByTime(50);
    });
    // All tiles flipped via opacity class only — no transitionMs rotate overrides
    expect(result.current.flipped.size).toBe(12);
    expect(result.current.transitionMs.size).toBe(0);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.playing).toBe(false);
  });
});

describe('Konami + mosaic: no game state mutation', () => {
  it('completing the code does not change the zustand store', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    const { useGameStore } = await import('../../src/store/gameStore');
    const { useKonamiEasterEgg } = await import('../../src/hooks/useKonamiEasterEgg');
    const { useSplashMosaic } = await import('../../src/hooks/useSplashMosaic');

    const before = useGameStore.getState();
    const snapshot = {
      phase: before.phase,
      turnCount: before.turnCount,
      pendingAction: before.pendingAction,
      hasPerformedAction: before.hasPerformedAction,
      cardMarket: before.cardMarket,
    };

    mockMatchMedia(false);
    const { result: mosaic } = renderHook(() => useSplashMosaic());
    const onKonami = vi.fn(() => {
      mosaic.current.play();
    });
    renderHook(() =>
      useKonamiEasterEgg({ onKonami, isPlaying: mosaic.current.playing })
    );

    act(() => {
      for (const key of [
        'ArrowUp',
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
    expect(mosaic.current.playing).toBe(true);

    const after = useGameStore.getState();
    expect(after.phase).toBe(snapshot.phase);
    expect(after.turnCount).toBe(snapshot.turnCount);
    expect(after.pendingAction).toBe(snapshot.pendingAction);
    expect(after.hasPerformedAction).toBe(snapshot.hasPerformedAction);
    expect(after.cardMarket).toBe(snapshot.cardMarket);

    // forward flip duration constant still exported for CSS sync
    expect(EE_FLIP_MS).toBe(520);
  });
});
