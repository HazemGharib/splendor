import { useId } from 'react';
import { cn } from '../../../utils/cn';
import {
  LEVEL_ROMAN,
  levelDeckClasses,
  levelMetalText,
  type CardLevel,
} from '../../../utils/levelStyles';

/**
 * Renaissance-style card back: engraved frame with corner flourishes,
 * a central jeweled medallion holding a Florentine fleur-de-lis (giglio),
 * scrollwork above and below, and level pips along the bottom.
 * Drawn in white at varying opacities so it works on every metal frame.
 */
function MiniCardBackArt({ level }: { level: CardLevel }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '') || '0';
  const shineId = `gemGradL${level}_${uid}`;
  const shineFillUrl = `url('#${shineId}')`;

  const pipOffsets = { 1: [0], 2: [-2.7, 2.7], 3: [-5.4, 0, 5.4] }[level];

  return (
    <svg
      viewBox="0 0 44 62"
      className="pointer-events-none h-[calc(100%-6px)] w-[calc(100%-6px)] select-none"
      aria-hidden
    >
      <defs>
        <linearGradient
          id={shineId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="44"
          y2="62"
        >
          <stop offset="0%" stopColor="#fff" stopOpacity={`${level * 0.15}`} />
          <stop offset="45%" stopColor="#fff" stopOpacity={`${level * 0.1}`} />
          <stop offset="100%" stopColor="#fff" stopOpacity={`${level * 0.05}`} />
        </linearGradient>
      </defs>

      {/* Base and double frame */}
      <rect
        x="0"
        y="0"
        width="44"
        height="62"
        rx="2.4"
        fill={shineFillUrl}
        stroke="white"
        strokeOpacity={0.32}
        strokeWidth="0.9"
      />
      <rect
        x="3.2"
        y="3.2"
        width="37.6"
        height="55.6"
        rx="1.6"
        fill="none"
        stroke="white"
        strokeOpacity={0.16}
        strokeWidth="0.55"
      />

      {/* Corner flourishes with set dots */}
      <path
        d="M6.5 13V9.5Q6.5 6.5 9.5 6.5H13M31 6.5H34.5Q37.5 6.5 37.5 9.5V13M37.5 49V52.5Q37.5 55.5 34.5 55.5H31M13 55.5H9.5Q6.5 55.5 6.5 52.5V49"
        stroke="white"
        strokeOpacity={0.3}
        strokeWidth="0.6"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="9.3" cy="9.3" r="0.9" fill="white" fillOpacity={0.22} />
      <circle cx="34.7" cy="9.3" r="0.9" fill="white" fillOpacity={0.22} />
      <circle cx="34.7" cy="52.7" r="0.9" fill="white" fillOpacity={0.22} />
      <circle cx="9.3" cy="52.7" r="0.9" fill="white" fillOpacity={0.22} />

      {/* Scrollwork flourishes */}
      <path
        d="M14 13.5C17 11 19.5 11 22 12.6C24.5 11 27 11 30 13.5"
        stroke="white"
        strokeOpacity={0.2}
        strokeWidth="0.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M14 48.5C17 51 19.5 51 22 49.4C24.5 51 27 51 30 48.5"
        stroke="white"
        strokeOpacity={0.2}
        strokeWidth="0.5"
        fill="none"
        strokeLinecap="round"
      />

      {/* Medallion: double ring with gems set at the compass points */}
      <circle cx="22" cy="31" r="13.5" fill="none" stroke="white" strokeOpacity={0.3} strokeWidth="0.65" />
      <circle cx="22" cy="31" r="11.4" fill="none" stroke="white" strokeOpacity={0.14} strokeWidth="0.45" />
      <circle cx="22" cy="17.5" r="1" fill="white" fillOpacity={0.28} />
      <circle cx="22" cy="44.5" r="1" fill="white" fillOpacity={0.28} />
      <circle cx="8.5" cy="31" r="1" fill="white" fillOpacity={0.28} />
      <circle cx="35.5" cy="31" r="1" fill="white" fillOpacity={0.28} />

      {/* Central Roman numeral */}
      <text
        x="22"
        y="34.5"
        textAnchor="middle"
        fill="white"
        fillOpacity={0.42}
        fontSize="11"
        fontFamily="Cinzel, Georgia, serif"
        fontWeight="700"
      >
        {LEVEL_ROMAN[level]}
      </text>

      {/* Level pips */}
      {pipOffsets.map((dx) => (
        <path
          key={dx}
          d={`M${22 + dx} 51.9L${23.5 + dx} 53.7L${22 + dx} 55.5L${20.5 + dx} 53.7Z`}
          fill="white"
          fillOpacity={0.32}
        />
      ))}
    </svg>
  );
}

export { MiniCardBackArt };

/** Face-down deck stub with remaining count (cards still in the level deck, not face-up). */
export function MiniDeckPile({
  level,
  count,
  onReserveBlind,
  disabled,
}: {
  level: CardLevel;
  count: number;
  onReserveBlind?: () => void;
  disabled?: boolean;
}) {
  const canReserve = Boolean(onReserveBlind) && !disabled && count > 0;
  // Keep the pile tappable whenever a handler exists so Konami deck taps still
  // work while reserve is locked; the handler decides whether to reserve.
  const isTappable = Boolean(onReserveBlind);
  const title = canReserve
    ? `Reserve top Level ${level} card (face-down)`
    : `${count} card${count === 1 ? '' : 's'} face-down in level ${level} deck`;

  const inner = (
    <>
      <div
        className={cn(
          'absolute inset-0 translate-x-1 translate-y-1 rounded-md border-2 opacity-35',
          levelDeckClasses[level]
        )}
        aria-hidden
      />
      <div
        className={cn(
          'relative flex h-full w-full items-center justify-center rounded-md border-2 shadow-md',
          levelDeckClasses[level]
        )}
      >
        <MiniCardBackArt level={level} />
      </div>
      <span
        className="absolute -bottom-1 -right-1 min-w-[1.35rem] rounded-full border border-line-strong/35 bg-bg px-1 py-0.5 text-center text-[10px] font-bold tabular-nums text-fg shadow-sm"
        aria-label={`${count} in deck`}
      >
        {count}
      </span>
      {canReserve && (
        <span className="absolute -left-1 -top-1 rounded bg-gilt px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide text-ink shadow">
          Reserve
        </span>
      )}
    </>
  );

  if (isTappable) {
    return (
      <button
        type="button"
        data-deck-pile
        data-deck-level={level}
        onClick={(e) => {
          e.stopPropagation();
          onReserveBlind?.();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.stopPropagation();
          }
        }}
        title={title}
        aria-label={title}
        className={cn(
          'relative flex h-[72px] w-[52px] flex-shrink-0 touch-manipulation rounded-md',
          canReserve &&
            'ring-offset-2 ring-offset-bg transition hover:ring-2 hover:ring-gilt-bright/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gilt-bright'
        )}
      >
        {inner}
      </button>
    );
  }

  return (
    <div
      data-deck-pile
      data-deck-level={level}
      className="relative flex h-[72px] w-[52px] flex-shrink-0 touch-manipulation"
      title={title}
    >
      {inner}
    </div>
  );
}

interface DeckPileProps {
  level: CardLevel;
  count: number;
  onReserveBlind?: () => void;
  disabled?: boolean;
}

export function DeckPile({ level, count, onReserveBlind, disabled }: DeckPileProps) {
  return (
    <div
      className={cn(
        'w-32 h-44 rounded-lg border-4 p-3 flex flex-col items-center justify-center',
        'transition-transform',
        levelDeckClasses[level],
        onReserveBlind && !disabled && count > 0 && 'hover:scale-105 cursor-pointer',
        (disabled || count === 0) && 'opacity-50 cursor-not-allowed'
      )}
      onClick={!disabled && onReserveBlind && count > 0 ? onReserveBlind : undefined}
    >
      <div className={cn('mb-1 font-label text-3xl font-bold', levelMetalText[level])}>
        {LEVEL_ROMAN[level]}
      </div>
      <div className="text-4xl font-bold text-fg mb-2 tabular-nums">{count}</div>
      <div className="text-xs text-fg-muted">Level {LEVEL_ROMAN[level]} Deck</div>
      {onReserveBlind && count > 0 && !disabled && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onReserveBlind();
          }}
          className="mt-2 text-xs bg-raised hover:bg-surface-2 px-2 py-1 rounded text-fg"
        >
          Reserve
        </button>
      )}
    </div>
  );
}
