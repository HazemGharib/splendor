import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { DevelopmentCard } from '../../../models/Card';
import type { BonusInventory } from '../../../models/Player';
import { GemIllustration, type GemKind } from '../Gem/GemIllustration';
import { Button } from '../../design-system/Button';
import { cn } from '../../../utils/cn';
import { LEVEL_ROMAN } from '../../../utils/levelStyles';

export interface GemShortfall {
  color: keyof BonusInventory;
  need: number;
}

interface CardActionSheetProps {
  card: DevelopmentCard;
  open: boolean;
  onClose: () => void;
  canAfford: boolean;
  shortfall: GemShortfall[];
  canReserve: boolean;
  reserveDisabledReason?: string;
  onBuy: () => void;
  onReserve: () => void;
  /** Desktop: position near this element. Mobile uses a bottom sheet. */
  anchorEl?: HTMLElement | null;
}

function capitalizeGem(color: string): string {
  return color.charAt(0).toUpperCase() + color.slice(1);
}

/**
 * Market card action picker — popover on desktop, bottom sheet on mobile.
 * Portaled to document.body so `position: fixed` is not trapped by
 * transformed / backdrop-filtered ancestors (card scale, glass panels).
 */
export function CardActionSheet({
  card,
  open,
  onClose,
  canAfford,
  shortfall,
  canReserve,
  reserveDisabledReason,
  onBuy,
  onReserve,
  anchorEl,
}: CardActionSheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const buyRef = useRef<HTMLButtonElement>(null);
  const totalNeed = shortfall.reduce((sum, s) => sum + s.need, 0);

  useEffect(() => {
    if (!open) return;
    const focusTarget = canAfford
      ? buyRef.current
      : panelRef.current?.querySelector<HTMLElement>('button:not([disabled])');
    focusTarget?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, canAfford, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const shortfallLine =
    totalNeed > 0 ? (
      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-fg-muted">
        <span>Need {totalNeed} more</span>
        {shortfall.map(({ color, need }) => (
          <span
            key={color}
            className="inline-flex items-center gap-0.5 rounded bg-raised px-1 py-0.5 font-semibold tabular-nums text-fg"
          >
            {need}
            <GemIllustration kind={color as GemKind} size="xs" />
            <span className="sr-only">{capitalizeGem(String(color))}</span>
          </span>
        ))}
      </p>
    ) : null;

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className={cn(
        'flex w-full flex-col gap-3 border border-gilt/35 bg-raised/95 p-4 shadow-lg backdrop-blur-md',
        'md:max-w-xs md:rounded-xl',
        'max-md:rounded-t-2xl max-md:border-b-0 max-md:pb-safe'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id={titleId} className="font-display text-lg font-bold text-parch">
            Level {LEVEL_ROMAN[card.level]} · {capitalizeGem(card.bonus)}
          </h2>
          {card.prestige > 0 && (
            <p className="text-xs text-gilt-bright tabular-nums">{card.prestige} prestige</p>
          )}
          {!canAfford && shortfallLine}
          {canAfford && <p className="mt-1 text-sm text-hint">You can afford this card</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-2 py-1 text-sm text-fg-muted hover:bg-fg/10 hover:text-fg"
          aria-label="Close"
        >
          ✕
        </button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          ref={buyRef}
          type="button"
          variant="theme"
          size="sm"
          disabled={!canAfford}
          onClick={() => {
            onBuy();
            onClose();
          }}
          className="flex-1 font-semibold"
          aria-describedby={!canAfford ? `${titleId}-short` : undefined}
        >
          Buy
        </Button>
        <Button
          type="button"
          variant="themeOutline"
          size="sm"
          disabled={!canReserve}
          onClick={() => {
            onReserve();
            onClose();
          }}
          className="flex-1 font-semibold"
          title={!canReserve ? reserveDisabledReason : undefined}
        >
          Reserve
        </Button>
      </div>

      {!canReserve && reserveDisabledReason && (
        <p className="text-xs text-fg-muted" role="status">
          {reserveDisabledReason}
        </p>
      )}
      {!canAfford && (
        <p id={`${titleId}-short`} className="sr-only">
          Cannot buy — need {totalNeed} more gem{totalNeed === 1 ? '' : 's'}
        </p>
      )}
    </div>
  );

  const overlay = (
    <>
      {/* Mobile bottom sheet — covers action bar (z-50 > z-40) */}
      <div className="fixed inset-0 z-[60] md:hidden" role="presentation">
        <button
          type="button"
          className="absolute inset-0 bg-scrim/70"
          aria-label="Dismiss"
          onClick={onClose}
        />
        <div className="absolute inset-x-0 bottom-0 animate-[card-enter_220ms_ease-out]">
          {panel}
        </div>
      </div>

      {/* Desktop popover */}
      <div className="fixed inset-0 z-[60] hidden md:block" role="presentation">
        <button
          type="button"
          className="absolute inset-0 bg-transparent"
          aria-label="Dismiss"
          onClick={onClose}
        />
        <div
          className="absolute z-10 w-80"
          style={
            anchorEl
              ? (() => {
                  const r = anchorEl.getBoundingClientRect();
                  const left = Math.min(
                    Math.max(8, r.left + r.width / 2 - 160),
                    window.innerWidth - 328
                  );
                  const top = Math.min(r.bottom + 8, window.innerHeight - 280);
                  return { left, top };
                })()
              : { left: '50%', top: '40%', transform: 'translate(-50%, -50%)' }
          }
        >
          {panel}
        </div>
      </div>
    </>
  );

  return createPortal(overlay, document.body);
}
