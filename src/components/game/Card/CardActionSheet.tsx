import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DevelopmentCard } from '../../../models/Card';
import type { BonusInventory } from '../../../models/Player';
import { GemIllustration, type GemKind } from '../Gem/GemIllustration';
import { Button } from '../../design-system/Button';
import { cn } from '../../../utils/cn';
import { LEVEL_ROMAN } from '../../../utils/levelStyles';
import { placePopoverAroundAnchor } from '../../../utils/popoverPosition';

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

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function capitalizeGem(color: string): string {
  return color.charAt(0).toUpperCase() + color.slice(1);
}

/**
 * Market card action picker — popover on desktop, bottom sheet on mobile.
 * Single DOM instance (matchMedia). Portaled to document.body.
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
  const popoverWrapRef = useRef<HTMLDivElement>(null);
  const buyRef = useRef<HTMLButtonElement>(null);
  const reserveRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const totalNeed = shortfall.reduce((sum, s) => sum + s.need, 0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [desktopPos, setDesktopPos] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Position desktop popover from measured panel size so it never covers the card.
  useEffect(() => {
    if (!open || isMobile || !anchorEl) return;

    let cancelled = false;
    const place = () => {
      if (cancelled || !anchorEl) return;
      const anchor = anchorEl.getBoundingClientRect();
      const measured = panelRef.current?.getBoundingClientRect();
      const width = measured?.width || 320;
      const height = Math.max(measured?.height || 0, 220);
      const next = placePopoverAroundAnchor(anchor, { width, height });
      setDesktopPos((prev) =>
        prev && prev.left === next.left && prev.top === next.top ? prev : next
      );
    };
    const t = window.setTimeout(place, 0);
    window.addEventListener('resize', place);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
      window.removeEventListener('resize', place);
    };
  }, [open, isMobile, anchorEl, card.id, canAfford, canReserve, shortfall.length]);

  useEffect(() => {
    if (!open) return;

    const toRestore = anchorEl ?? (document.activeElement as HTMLElement | null);

    const focusInitial = () => {
      const target = canAfford
        ? buyRef.current
        : canReserve
          ? reserveRef.current
          : closeRef.current;
      target?.focus();
    };
    // Defer so portal + refs are mounted
    const t = window.setTimeout(focusInitial, 0);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
        return;
      }
      // Capture Enter so ActionBar cannot End Turn; activate the focused control.
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const active = document.activeElement;
        if (
          active instanceof HTMLElement &&
          panelRef.current?.contains(active) &&
          active !== closeRef.current
        ) {
          active.click();
        } else if (
          active instanceof HTMLElement &&
          panelRef.current?.contains(active) &&
          active === closeRef.current
        ) {
          onClose();
        }
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const nodes = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    // Capture so ActionBar's bubble Undo never sees Escape first
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey, true);
      toRestore?.focus?.();
    };
  }, [open, canAfford, canReserve, onClose, anchorEl]);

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
        isMobile ? 'rounded-t-2xl border-b-0 pb-safe' : 'max-w-xs rounded-xl'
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
          ref={closeRef}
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
          ref={reserveRef}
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

  const overlay = isMobile ? (
    <div className="fixed inset-0 z-[60]" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-scrim/70"
        aria-label="Dismiss"
        onClick={onClose}
      />
      <div className="absolute inset-x-0 bottom-0 animate-[card-enter_220ms_ease-out]">{panel}</div>
    </div>
  ) : (
    <div className="fixed inset-0 z-[60]" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-transparent"
        aria-label="Dismiss"
        onClick={onClose}
      />
      <div
        ref={popoverWrapRef}
        className="absolute z-10 w-80"
        style={
          desktopPos
            ? { left: desktopPos.left, top: desktopPos.top }
            : anchorEl
              ? placePopoverAroundAnchor(anchorEl.getBoundingClientRect())
              : { left: '50%', top: '40%', transform: 'translate(-50%, -50%)' }
        }
      >
        {panel}
      </div>
    </div>
  );

  return createPortal(overlay, document.body);
}
