import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../../../utils/cn';
import {
  computeSplashTileStyle,
  type SplashTileStyle,
} from '../../../utils/splashMosaic';

interface SplashMosaicFlipProps {
  row: number;
  col: number;
  level: 1 | 2 | 3;
  compact?: boolean;
  flipped: boolean;
  flipping: boolean;
  /** Reverse / skip duration override (ms); empty restores default CSS. */
  transitionMs?: number | null;
  children: ReactNode;
}

const emptyStyle: SplashTileStyle = {
  backgroundColor: '#140a06',
  backgroundImage: 'none',
  backgroundRepeat: 'no-repeat',
  backgroundSize: 'auto',
  backgroundPosition: '0 0',
};

/**
 * Flip wrapper for one market slot. Front = live card; back = splash window.
 */
export function SplashMosaicFlip({
  row,
  col,
  level,
  compact,
  flipped,
  flipping,
  transitionMs,
  children,
}: SplashMosaicFlipProps) {
  const artRef = useRef<HTMLDivElement>(null);
  const [artStyle, setArtStyle] = useState<SplashTileStyle>(emptyStyle);

  useLayoutEffect(() => {
    const el = artRef.current;
    if (!el) return;

    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width < 2 || height < 2) return;
      setArtStyle(computeSplashTileStyle(row, col, width, height));
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [row, col]);

  const innerStyle =
    transitionMs != null
      ? { transition: `transform ${transitionMs}ms var(--ee-ease)` }
      : undefined;

  return (
    <div
      className={cn(
        'ee-flip',
        compact ? 'ee-flip--compact' : 'h-60 w-44',
        flipping && 'is-flipping',
        flipped && 'is-flipped'
      )}
      data-ee-flip
      data-ee-row={row}
      data-ee-col={col}
      data-ee-level={level}
    >
      <div className="ee-inner" style={innerStyle}>
        <div className="ee-face">{children}</div>
        <div className="ee-back" aria-hidden="true">
          <div ref={artRef} className="ee-art-wrap" style={artStyle} role="img" />
        </div>
      </div>
    </div>
  );
}
