import { describe, expect, it, vi } from 'vitest';
import {
  handleActionBarKeydown,
  isKeydownInsideDialog,
} from '../../../src/utils/actionBarKeyboard';
import { placePopoverAroundAnchor } from '../../../src/utils/popoverPosition';

function keyEvent(
  key: string,
  init: Partial<KeyboardEvent> & { defaultPrevented?: boolean; target?: EventTarget | null } = {}
): KeyboardEvent {
  const e = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    metaKey: Boolean(init.metaKey),
    ctrlKey: Boolean(init.ctrlKey),
  });
  if (init.defaultPrevented) {
    e.preventDefault();
  }
  if (init.target !== undefined) {
    Object.defineProperty(e, 'target', { value: init.target, enumerable: true });
  }
  return e;
}

describe('handleActionBarKeydown Esc vs sheet', () => {
  it('does not undo when Escape was already preventDefaulted by a sheet', () => {
    const onUndo = vi.fn();
    const e = keyEvent('Escape');
    e.preventDefault();

    const handled = handleActionBarKeydown(e, {
      canEndTurn: false,
      canUndo: true,
      disabled: false,
      onEndTurn: vi.fn(),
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

describe('handleActionBarKeydown Enter vs dialog', () => {
  it('does not End Turn when Enter target is inside role=dialog', () => {
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    const btn = document.createElement('button');
    dialog.appendChild(btn);
    document.body.appendChild(dialog);

    const onEndTurn = vi.fn();
    const e = keyEvent('Enter', { target: btn });

    const handled = handleActionBarKeydown(e, {
      canEndTurn: true,
      canUndo: true,
      disabled: false,
      onEndTurn,
      onUndo: vi.fn(),
    });

    expect(isKeydownInsideDialog(btn)).toBe(true);
    expect(handled).toBe(false);
    expect(onEndTurn).not.toHaveBeenCalled();

    dialog.remove();
  });

  it('does not End Turn when Enter was preventDefaulted by the sheet', () => {
    const onEndTurn = vi.fn();
    const e = keyEvent('Enter');
    e.preventDefault();

    expect(
      handleActionBarKeydown(e, {
        canEndTurn: true,
        canUndo: false,
        disabled: false,
        onEndTurn,
        onUndo: vi.fn(),
      })
    ).toBe(false);
    expect(onEndTurn).not.toHaveBeenCalled();
  });

  it('Ends Turn on Enter when focus is outside a dialog', () => {
    const onEndTurn = vi.fn();
    const e = keyEvent('Enter', { target: document.body });

    const handled = handleActionBarKeydown(e, {
      canEndTurn: true,
      canUndo: false,
      disabled: false,
      onEndTurn,
      onUndo: vi.fn(),
    });

    expect(handled).toBe(true);
    expect(onEndTurn).toHaveBeenCalledOnce();
  });
});

describe('placePopoverAroundAnchor', () => {
  const viewport = { width: 1440, height: 900 };

  it('places below when there is room', () => {
    const anchor = new DOMRect(400, 100, 176, 240);
    const pos = placePopoverAroundAnchor(anchor, { viewport, height: 260 });
    expect(pos.top).toBe(anchor.bottom + 8);
  });

  it('places above when below would overlap the card', () => {
    const anchor = new DOMRect(400, 405, 176, 240);
    const pos = placePopoverAroundAnchor(anchor, { viewport, height: 300 });
    expect(pos.top + 300).toBeLessThanOrEqual(anchor.top);
  });

  it('never starts the popover inside the card bounds when cramped', () => {
    const anchor = new DOMRect(400, 500, 176, 240);
    const h = 300;
    const pos = placePopoverAroundAnchor(anchor, { viewport, height: h });
    const fullyAbove = pos.top + h <= anchor.top + 0.5;
    const fullyBelow = pos.top >= anchor.bottom - 0.5;
    const fullyBeside =
      pos.left >= anchor.right - 0.5 || pos.left + 320 <= anchor.left + 0.5;
    expect(fullyAbove || fullyBelow || fullyBeside).toBe(true);
  });
});
