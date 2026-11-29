export interface PopoverBox {
  left: number;
  top: number;
}

const DEFAULT_POP_W = 320;
/** Prefer a generous height so short estimates never clamp into the card. */
const DEFAULT_POP_H = 300;
const GAP = 8;
const EDGE = 8;

/**
 * Place a fixed popover relative to an anchor so it never overlaps the
 * anchor rect: prefer below, then above, then beside.
 */
export function placePopoverAroundAnchor(
  anchor: DOMRect,
  opts: {
    width?: number;
    height?: number;
    gap?: number;
    viewport?: { width: number; height: number };
  } = {}
): PopoverBox {
  const popW = opts.width ?? DEFAULT_POP_W;
  const popH = opts.height ?? DEFAULT_POP_H;
  const gap = opts.gap ?? GAP;
  const vw = opts.viewport?.width ?? (typeof window !== 'undefined' ? window.innerWidth : 1440);
  const vh = opts.viewport?.height ?? (typeof window !== 'undefined' ? window.innerHeight : 900);

  const clampLeft = (left: number) =>
    Math.min(Math.max(EDGE, left), Math.max(EDGE, vw - popW - EDGE));
  const clampTop = (top: number) =>
    Math.min(Math.max(EDGE, top), Math.max(EDGE, vh - popH - EDGE));

  const centeredLeft = clampLeft(anchor.left + anchor.width / 2 - popW / 2);
  const spaceBelow = vh - EDGE - (anchor.bottom + gap);
  const spaceAbove = anchor.top - gap - EDGE;

  if (spaceBelow >= popH) {
    return { left: centeredLeft, top: anchor.bottom + gap };
  }

  if (spaceAbove >= popH) {
    return { left: centeredLeft, top: anchor.top - gap - popH };
  }

  const spaceRight = vw - EDGE - (anchor.right + gap);
  const spaceLeft = anchor.left - gap - EDGE;
  const sideTop = clampTop(anchor.top);

  if (spaceRight >= popW) {
    return { left: anchor.right + gap, top: sideTop };
  }
  if (spaceLeft >= popW) {
    return { left: anchor.left - gap - popW, top: sideTop };
  }

  // Cramped: fully above if that leaves more room; never clamp into the card.
  if (spaceAbove >= spaceBelow) {
    return { left: centeredLeft, top: Math.max(EDGE, anchor.top - gap - popH) };
  }
  return { left: centeredLeft, top: anchor.bottom + gap };
}

/** True if the popover box intersects the interior of the anchor (cost overlap). */
export function popoverOverlapsAnchor(
  box: PopoverBox,
  anchor: DOMRect,
  size: { width: number; height: number }
): boolean {
  const right = box.left + size.width;
  const bottom = box.top + size.height;
  return (
    box.left < anchor.right &&
    right > anchor.left &&
    box.top < anchor.bottom &&
    bottom > anchor.top
  );
}
