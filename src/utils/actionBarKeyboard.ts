/**
 * Action-bar global shortcuts. Sheet/popover Escape handlers must call
 * preventDefault (capture phase) so pending Undo is not triggered.
 */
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
