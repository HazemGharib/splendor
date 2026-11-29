import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GemColor } from '../../models/Card';
import { TokenSupply } from '../../models/GameState';
import { TokenInventory } from '../../models/Player';
import { PendingAction } from '../../models/PendingAction';
import { RuleEngine } from '../../services/RuleEngine';
import { GAME_CONSTANTS } from '../../utils/constants';
import { GemToken } from '../game/Token/GemToken';
import { GemIllustration, type GemKind } from '../game/Gem/GemIllustration';
import { Button } from '../design-system/Button';
import { cn } from '../../utils/cn';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';
import { handleActionBarKeydown } from '../../utils/actionBarKeyboard';

interface ActionBarProps {
  supply: TokenSupply;
  playerTokens: TokenInventory;
  pendingAction: PendingAction | null;
  disabled?: boolean;
  /** True when a non-token pending action is set (buy/reserve) — bank picking locked. */
  cardActionPending?: boolean;
  /** Changes when the active seat changes — resets local gem pick. */
  turnKey?: string | number;
  onPendingTakeChange: (action: PendingAction | null) => void;
  onUndo: () => void;
  onEndTurn: () => void;
  pendingSummary?: string | null;
  /**
   * Switch a pending purchase to reserve (Reserve lives in the action bar,
   * not on the card face).
   */
  onReserveInstead?: () => void;
  /** False when reserved slots are full. */
  canReserveInstead?: boolean;
}

const gemOrder: GemColor[] = [
  GemColor.EMERALD,
  GemColor.DIAMOND,
  GemColor.SAPPHIRE,
  GemColor.ONYX,
  GemColor.RUBY,
  GemColor.GOLD,
];

function WarningIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 9V13M12 17H12.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function capitalizeGem(color: string): string {
  return color.charAt(0).toUpperCase() + color.slice(1);
}

function describeSelection(selected: GemColor[], isTwoSame: boolean): string {
  if (selected.length === 0) return '';
  if (isTwoSame) return `Take 2 ${capitalizeGem(selected[0])}`;
  return `Take ${selected.map(capitalizeGem).join(', ')}`;
}

export function ActionBar({
  supply,
  playerTokens,
  pendingAction,
  disabled = false,
  cardActionPending = false,
  turnKey,
  onPendingTakeChange,
  onUndo,
  onEndTurn,
  pendingSummary,
  onReserveInstead,
  canReserveInstead = true,
}: ActionBarProps) {
  const actionBarRef = useRef<HTMLDivElement | null>(null);
  const [selectedTokens, setSelectedTokens] = useState<GemColor[]>([]);
  const [justSelected, setJustSelected] = useState<GemColor | null>(null);

  const totalPlayerTokens = RuleEngine.getTotalTokenCount(playerTokens);
  const requiredDifferent = RuleEngine.getRequiredDifferentTokenCount(supply);
  const bankLocked = disabled || cardActionPending;

  useEffect(() => {
    setSelectedTokens([]);
    setJustSelected(null);
  }, [turnKey]);

  useEffect(() => {
    if (pendingAction?.type === 'TAKE_TWO') {
      setSelectedTokens([pendingAction.color]);
    } else if (pendingAction?.type === 'TAKE_THREE') {
      setSelectedTokens([...pendingAction.colors]);
    } else if (
      pendingAction?.type === 'PURCHASE' ||
      pendingAction?.type === 'RESERVE' ||
      pendingAction?.type === 'RESERVE_DECK'
    ) {
      setSelectedTokens([]);
    }
  }, [pendingAction]);

  const canTakeTwoSame = useCallback(() => {
    if (selectedTokens.length !== 1) return false;
    const color = selectedTokens[0];
    return supply[color] >= 4;
  }, [selectedTokens, supply]);

  const canTakeDifferent = useCallback(() => {
    if (requiredDifferent === 0) return false;
    if (selectedTokens.length !== requiredDifferent) return false;
    const uniqueColors = new Set(selectedTokens);
    if (uniqueColors.size !== selectedTokens.length) return false;
    return selectedTokens.every((color) => supply[color] > 0);
  }, [requiredDifferent, selectedTokens, supply]);

  const publishTakePending = useCallback(
    (tokens: GemColor[]) => {
      if (cardActionPending || disabled) return;

      if (
        tokens.length === requiredDifferent &&
        requiredDifferent > 0 &&
        new Set(tokens).size === tokens.length &&
        tokens.every((c) => supply[c] > 0)
      ) {
        onPendingTakeChange({ type: 'TAKE_THREE', colors: [...tokens] });
        return;
      }

      if (tokens.length === 1 && supply[tokens[0]] >= 4) {
        onPendingTakeChange({ type: 'TAKE_TWO', color: tokens[0] });
        return;
      }

      onPendingTakeChange(null);
    },
    [cardActionPending, disabled, onPendingTakeChange, requiredDifferent, supply]
  );

  const handleTokenClick = (color: GemColor) => {
    if (bankLocked || color === GemColor.GOLD || supply[color] <= 0) return;

    let next: GemColor[];
    if (selectedTokens.includes(color)) {
      next = selectedTokens.filter((c) => c !== color);
    } else {
      if (selectedTokens.length >= 3) return;
      next = [...selectedTokens, color];
      if (!prefersReducedMotion()) {
        setJustSelected(color);
        window.setTimeout(() => setJustSelected(null), 250);
      }
    }

    setSelectedTokens(next);
    publishTakePending(next);
  };

  const getValidationError = (): string | null => {
    if (cardActionPending) return null;
    if (selectedTokens.length === 0) return null;

    if (selectedTokens.length === 1) {
      if (supply[selectedTokens[0]] < 4) {
        if (requiredDifferent === 1) {
          return null;
        }
        return 'Need 4+ in supply to take 2 of the same, or pick more colors';
      }
      return null;
    }

    if (selectedTokens.length < requiredDifferent) {
      const left = requiredDifferent - selectedTokens.length;
      return requiredDifferent < 3
        ? `Select ${left} more available gem${left === 1 ? '' : 's'} (only ${requiredDifferent} color${requiredDifferent === 1 ? '' : 's'} left)`
        : `Select ${left} more different gem${left === 1 ? '' : 's'}`;
    }

    if (selectedTokens.length === requiredDifferent) {
      const uniqueColors = new Set(selectedTokens);
      if (uniqueColors.size !== selectedTokens.length) {
        return 'All selected gems must be different colors';
      }
    }

    return null;
  };

  const takeValid = canTakeTwoSame() || canTakeDifferent();
  const hasPending =
    pendingAction !== null &&
    (pendingAction.type === 'PURCHASE' ||
      pendingAction.type === 'RESERVE' ||
      pendingAction.type === 'RESERVE_DECK' ||
      pendingAction.type === 'TAKE_TWO' ||
      pendingAction.type === 'TAKE_THREE');

  const canEndTurn = Boolean(
    pendingAction &&
      (pendingAction.type === 'PURCHASE' ||
        pendingAction.type === 'RESERVE' ||
        pendingAction.type === 'RESERVE_DECK' ||
        (pendingAction.type === 'TAKE_TWO' && takeValid) ||
        (pendingAction.type === 'TAKE_THREE' && takeValid))
  );

  const canUndo = hasPending || selectedTokens.length > 0;

  const handleUndo = () => {
    setSelectedTokens([]);
    onUndo();
  };

  const projectedTokens = useMemo(() => {
    if (pendingAction?.type === 'TAKE_TWO') return totalPlayerTokens + 2;
    if (pendingAction?.type === 'TAKE_THREE') {
      return totalPlayerTokens + pendingAction.colors.length;
    }
    if (pendingAction?.type === 'RESERVE' || pendingAction?.type === 'RESERVE_DECK') {
      const willGetGold =
        supply.gold > 0 && playerTokens.gold < GAME_CONSTANTS.TOKENS.GOLD_TOKENS;
      return totalPlayerTokens + (willGetGold ? 1 : 0);
    }
    return totalPlayerTokens;
  }, [pendingAction, totalPlayerTokens, supply.gold, playerTokens.gold]);

  const excessAfter = Math.max(0, projectedTokens - GAME_CONSTANTS.PLAYER.MAX_TOKENS);

  const summaryText =
    pendingSummary ||
    (pendingAction?.type === 'TAKE_TWO' || pendingAction?.type === 'TAKE_THREE'
      ? describeSelection(
          pendingAction.type === 'TAKE_TWO' ? [pendingAction.color] : pendingAction.colors,
          pendingAction.type === 'TAKE_TWO'
        )
      : selectedTokens.length > 0
        ? describeSelection(selectedTokens, selectedTokens.length === 1)
        : null);

  const validationError = getValidationError();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      handleActionBarKeydown(e, {
        canEndTurn,
        canUndo,
        disabled,
        onEndTurn,
        onUndo: handleUndo,
      });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handleUndo closes over latest selection
  }, [canEndTurn, canUndo, disabled, onEndTurn]);

  useEffect(() => {
    const bar = actionBarRef.current;
    if (!bar) return;

    const publishHeight = () => {
      const height = Math.ceil(bar.getBoundingClientRect().height);
      document.documentElement.style.setProperty('--action-bar-height', `${height}px`);
    };

    publishHeight();

    const observer = new ResizeObserver(publishHeight);
    observer.observe(bar);
    window.addEventListener('resize', publishHeight);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', publishHeight);
      document.documentElement.style.removeProperty('--action-bar-height');
    };
  }, []);

  const showReserveInstead =
    pendingAction?.type === 'PURCHASE' &&
    !pendingAction.fromReserved &&
    Boolean(onReserveInstead);

  return (
    <div
      ref={actionBarRef}
      id="action-bar"
      data-ee-dim
      className="tool-bar-glass fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]"
      role="region"
      aria-label="Action bar"
    >
      <div className="mx-auto flex max-w-[2000px] flex-col gap-1.5 px-2 py-2 sm:px-4 sm:py-2.5 lg:flex-row lg:items-center lg:gap-3 lg:px-6">
        <div className="flex min-w-0 items-end gap-1.5 overflow-visible py-0.5 sm:gap-2">
          <span className="mb-1 shrink-0 text-[10px] font-bold uppercase tracking-wider text-fg-muted sm:text-xs">
            Bank
          </span>
          <div className="flex items-end gap-1 overflow-visible sm:gap-1.5">
            {gemOrder.map((color) => {
              const isSelected = selectedTokens.includes(color);
              const count = supply[color];
              const isGold = color === GemColor.GOLD;

              return (
                <button
                  key={color}
                  type="button"
                  disabled={bankLocked}
                  onClick={() => handleTokenClick(color)}
                  title={
                    isGold ? 'Gold tokens can only be obtained by reserving cards' : undefined
                  }
                  aria-pressed={isSelected}
                  aria-label={`${color} gems in supply: ${count}${isSelected ? ', selected' : ''}`}
                  className={cn(
                    // ≥56px tall so 40px chip + count below never clips
                    'relative flex h-14 min-h-[3.5rem] w-[2.75rem] shrink-0 flex-col items-center justify-end overflow-visible rounded-xl py-0.5 touch-manipulation transition-all',
                    isSelected && 'bg-gilt/15 ring-2 ring-gilt-bright/80',
                    justSelected === color && 'token-select-pop',
                    bankLocked
                      ? 'cursor-not-allowed opacity-40'
                      : isGold
                        ? 'cursor-default'
                        : 'cursor-pointer hover:bg-fg/5 active:bg-fg/10'
                  )}
                >
                  <GemToken color={color} count={count} size="sm" selected={isSelected} />
                  {isSelected && (
                    <span className="absolute -right-0.5 top-0 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-gilt-bright to-gilt text-[10px] font-bold text-ink shadow">
                      {selectedTokens.length === 1 && supply[color] >= 4
                        ? 2
                        : selectedTokens.filter((c) => c === color).length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <div className="min-w-0 flex-1 text-left lg:text-right">
            {summaryText ? (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-parch sm:text-sm lg:justify-end">
                <p className="truncate">{summaryText}</p>
                {selectedTokens.length > 0 &&
                  !(
                    pendingAction?.type === 'PURCHASE' ||
                    pendingAction?.type === 'RESERVE' ||
                    pendingAction?.type === 'RESERVE_DECK'
                  ) &&
                  selectedTokens.map((color, i) =>
                    color === GemColor.GOLD ? null : (
                      <span
                        key={`${color}-${i}`}
                        className="inline-flex items-center gap-0.5 rounded bg-raised px-1 py-0.5"
                        title={capitalizeGem(color)}
                      >
                        <GemIllustration kind={color as GemKind} size="xs" />
                        <span className="text-[10px] font-semibold">{capitalizeGem(color)}</span>
                      </span>
                    )
                  )}
              </div>
            ) : (
              <p className="truncate text-[11px] text-fg-muted sm:text-xs">
                {requiredDifferent < 3 && requiredDifferent > 0
                  ? `Pick ${requiredDifferent} available gem${requiredDifferent === 1 ? '' : 's'}, or 2 of one (4+ stock)`
                  : 'Pick 3 gems, or 1 with 4+ stock for ×2'}
              </p>
            )}
            {(pendingAction?.type === 'TAKE_TWO' ||
              pendingAction?.type === 'TAKE_THREE' ||
              pendingAction?.type === 'RESERVE' ||
              pendingAction?.type === 'RESERVE_DECK') && (
              <p
                className={cn(
                  'text-[11px] tabular-nums',
                  projectedTokens > 10 ? 'text-gilt-bright' : 'text-fg-muted'
                )}
              >
                Tokens {totalPlayerTokens} → {projectedTokens}/10
                {excessAfter > 0 ? ` — return ${excessAfter} after End Turn` : ''}
              </p>
            )}
            {validationError && (
              <p className="flex items-center gap-1 text-[11px] text-warning lg:justify-end">
                <WarningIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{validationError}</span>
              </p>
            )}
            {showReserveInstead && !canReserveInstead && (
              <p className="text-[11px] text-fg-muted lg:text-right">Can&apos;t reserve (3/3)</p>
            )}
          </div>

          <div className="flex shrink-0 gap-2" data-ee-actions>
            {showReserveInstead && (
              <Button
                type="button"
                variant="themeOutline"
                size="sm"
                disabled={disabled || !canReserveInstead}
                onClick={onReserveInstead}
                className="min-w-[5.5rem] font-semibold"
              >
                Reserve
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={disabled || !canUndo}
              onClick={handleUndo}
              className="min-w-[4.5rem] font-semibold"
            >
              Undo
            </Button>
            <Button
              type="button"
              variant="theme"
              size="sm"
              disabled={disabled || !canEndTurn}
              onClick={onEndTurn}
              className="min-w-[6.5rem] font-semibold"
            >
              End Turn
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
