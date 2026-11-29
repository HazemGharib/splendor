/**
 * Action-bar global shortcuts. Dialog/sheet handlers must call
 * preventDefault (capture) so Enter/Esc do not End Turn / Undo.
 */
export function isKeydownInsideDialog(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('[role="dialog"]'));
}

export function handleActionBarKeydown(
  e: KeyboardEvent,
  opts: {
    canEndTurn: boolean;
    canUndo: boolean;
    disabled: boolean;
    onEndTurn: () => void;
    onUndo: () => void;
  }
): boolean {
  if (e.defaultPrevented) return false;
  if (isKeydownInsideDialog(e.target)) return false;

  if (e.key === 'Enter' && opts.canEndTurn && !opts.disabled) {
    e.preventDefault();
    opts.onEndTurn();
    return true;
  }

  if ((e.key === 'Escape' || e.key === 'z' || e.key === 'Z') && opts.canUndo && !opts.disabled) {
    if (e.key === 'z' && (e.metaKey || e.ctrlKey)) return false;
    e.preventDefault();
    opts.onUndo();
    return true;
  }

  return false;
}
