import { useCallback, useEffect, useMemo, useState } from 'react';
import { GemColor } from '../../models/Card';
import { TokenSupply } from '../../models/GameState';
import { TokenInventory } from '../../models/Player';
import { PendingAction } from '../../models/PendingAction';
import { RuleEngine } from '../../services/RuleEngine';
import { GemToken } from '../game/Token/GemToken';
import { Button } from '../design-system/Button';
import { cn } from '../../utils/cn';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';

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

function describeSelection(selected: GemColor[], isTwoSame: boolean): string {
  if (selected.length === 0) return '';
  if (isTwoSame) return `Take 2 ${selected[0]}`;
  return `Take ${selected.join(', ')}`;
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
}: ActionBarProps) {
  const [selectedTokens, setSelectedTokens] = useState<GemColor[]>([]);
  const [justSelected, setJustSelected] = useState<GemColor | null>(null);

  const totalPlayerTokens = RuleEngine.getTotalTokenCount(playerTokens);
  const hasMaxTokens = totalPlayerTokens >= 10;
  const requiredDifferent = RuleEngine.getRequiredDifferentTokenCount(supply);
  const bankLocked = disabled || hasMaxTokens || cardActionPending;

  useEffect(() => {
    setSelectedTokens([]);
    setJustSelected(null);
  }, [turnKey]);

  // Sync bank UI from external pending changes (card select / undo handled locally).
  // Do NOT clear selection when pending becomes null due to an incomplete gem pick —
  // that would wipe colors mid-selection after the first take-two shortcut.
  useEffect(() => {
    if (pendingAction?.type === 'TAKE_TWO') {
      setSelectedTokens([pendingAction.color]);
    } else if (pendingAction?.type === 'TAKE_THREE') {
      setSelectedTokens([...pendingAction.colors]);
    } else if (pendingAction?.type === 'PURCHASE' || pendingAction?.type === 'RESERVE') {
      setSelectedTokens([]);
    }
  }, [pendingAction]);

  const canTakeTwoSame = useCallback(() => {
    if (selectedTokens.length !== 1) return false;
    const color = selectedTokens[0];
    if (supply[color] < 4) return false;
    return totalPlayerTokens + 2 <= 10;
  }, [selectedTokens, supply, totalPlayerTokens]);

  const canTakeDifferent = useCallback(() => {
    if (requiredDifferent === 0) return false;
    if (selectedTokens.length !== requiredDifferent) return false;
    const uniqueColors = new Set(selectedTokens);
    if (uniqueColors.size !== selectedTokens.length) return false;
    if (!selectedTokens.every((color) => supply[color] > 0)) return false;
    return totalPlayerTokens + selectedTokens.length <= 10;
  }, [requiredDifferent, selectedTokens, supply, totalPlayerTokens]);

  const publishTakePending = useCallback(
    (tokens: GemColor[]) => {
      if (cardActionPending || disabled || hasMaxTokens) return;

      // Prefer completing a different-color take when the pick is full.
      if (
        tokens.length === requiredDifferent &&
        requiredDifferent > 0 &&
        new Set(tokens).size === tokens.length &&
        tokens.every((c) => supply[c] > 0) &&
        totalPlayerTokens + tokens.length <= 10
      ) {
        onPendingTakeChange({ type: 'TAKE_THREE', colors: [...tokens] });
        return;
      }

      // Single gem with 4+ in supply → take two of the same (only while still one selected)
      if (tokens.length === 1 && supply[tokens[0]] >= 4 && totalPlayerTokens + 2 <= 10) {
        onPendingTakeChange({ type: 'TAKE_TWO', color: tokens[0] });
        return;
      }

      // Incomplete or invalid — clear pending but keep local selection (caller owns that)
      onPendingTakeChange(null);
    },
    [
      cardActionPending,
      disabled,
      hasMaxTokens,
      onPendingTakeChange,
      requiredDifferent,
      supply,
      totalPlayerTokens,
    ]
  );

  const handleTokenClick = (color: GemColor) => {
    if (bankLocked || color === GemColor.GOLD || supply[color] <= 0) return;

    let next: GemColor[];
    if (selectedTokens.includes(color)) {
      next = selectedTokens.filter((c) => c !== color);
    } else {
      // Cap at 3 different colors. Allow building toward a 3-color take even if
      // the first click briefly armed the take-two shortcut.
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
          return totalPlayerTokens + 1 > 10
            ? `Would exceed 10 tokens (have ${totalPlayerTokens})`
            : null; // single available color — valid as take-one via TAKE_THREE
        }
        return 'Need 4+ in supply to take 2 of the same, or pick more colors';
      }
      if (totalPlayerTokens + 2 > 10) {
        return `Would exceed 10 tokens (have ${totalPlayerTokens})`;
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
      if (totalPlayerTokens + selectedTokens.length > 10) {
        return `Would exceed 10 tokens (have ${totalPlayerTokens})`;
      }
    }

    return null;
  };

  const takeValid = canTakeTwoSame() || canTakeDifferent();
  const hasPending =
    pendingAction !== null &&
    (pendingAction.type === 'PURCHASE' ||
      pendingAction.type === 'RESERVE' ||
      pendingAction.type === 'TAKE_TWO' ||
      pendingAction.type === 'TAKE_THREE');

  const canEndTurn = Boolean(
    pendingAction &&
      (pendingAction.type === 'PURCHASE' ||
        pendingAction.type === 'RESERVE' ||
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
    return totalPlayerTokens;
  }, [pendingAction, totalPlayerTokens]);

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
      if (e.key === 'Enter' && canEndTurn && !disabled) {
        e.preventDefault();
        onEndTurn();
      } else if ((e.key === 'Escape' || e.key === 'z' || e.key === 'Z') && canUndo && !disabled) {
        if (e.key === 'z' && (e.metaKey || e.ctrlKey)) return;
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handleUndo closes over latest selection
  }, [canEndTurn, canUndo, disabled, onEndTurn]);

  return (
    <div
      id="action-bar"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#070a12]/95 backdrop-blur-md pb-safe"
      role="region"
      aria-label="Action bar"
    >
      <div className="mx-auto flex max-w-[2000px] flex-col gap-1.5 px-2 py-2 sm:px-4 sm:py-2.5 lg:flex-row lg:items-center lg:gap-3 lg:px-6">
        {/* Bank gems — own row so buttons never overlap on narrow screens */}
        <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto sm:gap-2">
          <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-gray-500 sm:text-xs">
            Bank
          </span>
          <div className="flex items-center gap-1 sm:gap-1.5">
            {gemOrder.map((color) => {
              const isSelected = selectedTokens.includes(color);
              const count = supply[color];
              const isGold = color === GemColor.GOLD;

              return (
                <button
                  key={color}
                  type="button"
                  disabled={bankLocked || isGold}
                  onClick={() => handleTokenClick(color)}
                  title={
                    isGold ? 'Gold tokens can only be obtained by reserving cards' : undefined
                  }
                  aria-pressed={isSelected}
                  aria-label={`${color} gems in supply: ${count}${isSelected ? ', selected' : ''}`}
                  className={cn(
                    'relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl touch-manipulation transition-all sm:h-11 sm:w-11',
                    isSelected && 'bg-yellow-500/15 ring-2 ring-yellow-400/80',
                    justSelected === color && 'token-select-pop',
                    bankLocked || isGold
                      ? 'cursor-not-allowed opacity-40'
                      : 'cursor-pointer hover:bg-white/5 active:bg-white/10'
                  )}
                >
                  <GemToken color={color} count={count} size="sm" selected={isSelected} />
                  {isSelected && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-yellow-300 to-yellow-500 text-[10px] font-bold text-gray-900 shadow">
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
              <p className="truncate text-xs text-amber-100 sm:text-sm">{summaryText}</p>
            ) : (
              <p className="truncate text-[11px] text-gray-500 sm:text-xs">
                {hasMaxTokens
                  ? 'At 10 tokens — purchase a card'
                  : requiredDifferent < 3 && requiredDifferent > 0
                    ? `Pick ${requiredDifferent} available gem${requiredDifferent === 1 ? '' : 's'}, or 2 of one (4+ stock)`
                    : 'Pick 3 gems, or 1 with 4+ stock for ×2'}
              </p>
            )}
            {(pendingAction?.type === 'TAKE_TWO' || pendingAction?.type === 'TAKE_THREE') && (
              <p
                className={cn(
                  'text-[11px] tabular-nums',
                  projectedTokens > 10 ? 'text-yellow-300' : 'text-gray-400'
                )}
              >
                Tokens {totalPlayerTokens} → {projectedTokens}/10
              </p>
            )}
            {validationError && (
              <p className="flex items-center gap-1 text-[11px] text-yellow-200 lg:justify-end">
                <WarningIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{validationError}</span>
              </p>
            )}
          </div>

          <div className="flex shrink-0 gap-2">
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
