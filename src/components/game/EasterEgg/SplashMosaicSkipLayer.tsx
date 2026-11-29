import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

interface SplashMosaicSkipLayerProps {
  /** Market root that contains the 12 `.ee-flip` tiles. */
  marketRef: RefObject<HTMLElement | null>;
  playing: boolean;
  onSkip: () => void;
}

/**
 * Transparent catcher over the 12-card bounding box. Click/tap skips the mosaic.
 */
export function SplashMosaicSkipLayer({
  marketRef,
  playing,
  onSkip,
}: SplashMosaicSkipLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ left: 0, top: 0, width: 0, height: 0 });

  useLayoutEffect(() => {
    const market = marketRef.current;
    if (!market) return;

    const update = () => {
      const flips = market.querySelectorAll<HTMLElement>('[data-ee-flip]');
      if (!flips.length) return;
      const m = market.getBoundingClientRect();
      let left = Infinity;
      let top = Infinity;
      let right = -Infinity;
      let bottom = -Infinity;
      flips.forEach((node) => {
        const r = node.getBoundingClientRect();
        left = Math.min(left, r.left);
        top = Math.min(top, r.top);
        right = Math.max(right, r.right);
        bottom = Math.max(bottom, r.bottom);
      });
      setBox({
        left: left - m.left,
        top: top - m.top,
        width: right - left,
        height: bottom - top,
      });
    };

    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [marketRef, playing]);

  if (!playing || box.width < 2) return null;

  return (
    <div
      ref={layerRef}
      className="ee-layer"
      style={{
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
      }}
    >
      <div
        className="ee-skip"
        title="Skip"
        role="button"
        tabIndex={-1}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onSkip();
        }}
      />
    </div>
  );
}
