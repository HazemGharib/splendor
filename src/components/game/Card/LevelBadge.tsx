import { cn } from '../../../utils/cn';
import {
  LEVEL_ROMAN,
  levelMetalBg,
  levelMetalBorder,
  levelMetalText,
  type CardLevel,
} from '../../../utils/levelStyles';

interface LevelBadgeProps {
  level: CardLevel;
  /** Compact for mobile market / mini cards. */
  size?: 'sm' | 'md';
  className?: string;
  /** Show metal pips under the Roman numeral (◯ / ◯◯ / ◯◯◯). */
  showPips?: boolean;
}

/**
 * Level mark: Roman I / II / III inside a bronze / silver / gold frame.
 * Intentionally does not reuse gem colors.
 */
export function LevelBadge({
  level,
  size = 'md',
  className,
  showPips = true,
}: LevelBadgeProps) {
  const roman = LEVEL_ROMAN[level];

  return (
    <div
      className={cn(
        'pointer-events-none flex flex-col items-center justify-center rounded-full border',
        'bg-bg/70 shadow-sm backdrop-blur-[2px]',
        levelMetalBorder[level],
        size === 'md' ? 'h-9 w-9' : 'h-7 w-7',
        className
      )}
      aria-hidden
    >
      <span
        className={cn(
          'font-display font-semibold leading-none tracking-wide',
          levelMetalText[level],
          size === 'md' ? 'text-sm' : 'text-[10px]'
        )}
      >
        {roman}
      </span>
      {showPips && (
        <span className="mt-0.5 flex items-center gap-0.5" aria-hidden>
          {Array.from({ length: level }).map((_, i) => (
            <span
              key={i}
              className={cn(
                'rounded-full',
                levelMetalBg[level],
                size === 'md' ? 'h-1 w-1' : 'h-0.5 w-0.5'
              )}
            />
          ))}
        </span>
      )}
    </div>
  );
}

interface LevelRowLabelProps {
  level: CardLevel;
  className?: string;
}

/** Header label for a market row: metal pip + "Level I/II/III". */
export function LevelRowLabel({ level, className }: LevelRowLabelProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide sm:text-sm',
        'text-fg-muted',
        className
      )}
    >
      <span
        className={cn(
          'flex h-5 min-w-5 items-center justify-center rounded-full border px-1 font-display text-[10px] font-semibold',
          levelMetalBorder[level],
          levelMetalText[level]
        )}
        aria-hidden
      >
        {LEVEL_ROMAN[level]}
      </span>
      <span>
        Level <span className={levelMetalText[level]}>{LEVEL_ROMAN[level]}</span>
      </span>
    </div>
  );
}
