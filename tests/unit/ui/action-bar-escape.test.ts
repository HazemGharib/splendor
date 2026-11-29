import { describe, expect, it, vi } from 'vitest';
import { handleActionBarKeydown } from '../../../src/utils/actionBarKeyboard';
import { placePopoverAroundAnchor } from '../../../src/utils/popoverPosition';

function keyEvent(
  key: string,
  init: Partial<KeyboardEvent> & { defaultPrevented?: boolean } = {}
): KeyboardEvent {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  if (init.defaultPrevented) {
    e.preventDefault();
  }
  if (init.metaKey || init.ctrlKey) {
    return new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      metaKey: Boolean(init.metaKey),
      ctrlKey: Boolean(init.ctrlKey),
    });
  }
  return e;
}

describe('handleActionBarKeydown Esc vs sheet', () => {
  it('does not undo when Escape was already preventDefaulted by a sheet', () => {
    const onUndo = vi.fn();
    const onEndTurn = vi.fn();
    const e = keyEvent('Escape');
    e.preventDefault(); // sheet closed the popover

    const handled = handleActionBarKeydown(e, {
      canEndTurn: false,
      canUndo: true,
      disabled: false,
      onEndTurn,
      onUndo,
    });

    expect(handled).toBe(false);
    expect(onUndo).not.toHaveBeenCalled();
  });

  it('undos on Escape when no sheet consumed the event', () => {
    const onUndo = vi.fn();
    const e = keyEvent('Escape');

    const handled = handleActionBarKeydown(e, {
      canEndTurn: false,
      canUndo: true,
      disabled: false,
      onEndTurn: vi.fn(),
      onUndo,
    });

    expect(handled).toBe(true);
    expect(onUndo).toHaveBeenCalledOnce();
    expect(e.defaultPrevented).toBe(true);
  });

  it('ignores Escape when undo is unavailable', () => {
    const onUndo = vi.fn();
    handleActionBarKeydown(keyEvent('Escape'), {
      canEndTurn: false,
      canUndo: false,
      disabled: false,
      onEndTurn: vi.fn(),
      onUndo,
    });
    expect(onUndo).not.toHaveBeenCalled();
  });
});

describe('placePopoverAroundAnchor', () => {
  const viewport = { width: 1440, height: 900 };

  it('places below when there is room', () => {
    const anchor = new DOMRect(400, 100, 176, 240);
    const pos = placePopoverAroundAnchor(anchor, { viewport, height: 260 });
    expect(pos.top).toBe(anchor.bottom + 8);
    expect(pos.top).toBeGreaterThanOrEqual(anchor.bottom);
  });

  it('places above when below would overlap the card', () => {
    // Card bottom near viewport bottom — old Math.min clamp put popover over costs
    const anchor = new DOMRect(400, 405, 176, 240); // bottom = 645
    const pos = placePopoverAroundAnchor(anchor, { viewport, height: 260 });
    expect(pos.top + 260).toBeLessThanOrEqual(anchor.top);
    expect(pos.top).toBeLessThan(anchor.top);
  });

  it('never starts the popover inside the card bounds when cramped', () => {
    const anchor = new DOMRect(400, 500, 176, 240); // bottom 740
    const pos = placePopoverAroundAnchor(anchor, { viewport, height: 260 });
    const overlapsCard =
      pos.top < anchor.bottom && pos.top + 260 > anchor.top &&
      pos.left < anchor.right && pos.left + 320 > anchor.left;
    // Above placement: top + height <= anchor.top
    const fullyAbove = pos.top + 260 <= anchor.top + 0.5;
    const fullyBelow = pos.top >= anchor.bottom - 0.5;
    const fullyBeside =
      pos.left >= anchor.right - 0.5 || pos.left + 320 <= anchor.left + 0.5;
    expect(fullyAbove || fullyBelow || fullyBeside).toBe(true);
    expect(overlapsCard && !(fullyAbove || fullyBelow || fullyBeside)).toBe(false);
  });
});
