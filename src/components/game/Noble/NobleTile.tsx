import { Noble } from '../../../models/Noble';
import { NobleRequirements } from './NobleRequirements';
import { cn } from '../../../utils/cn';
import { getNoblePortrait } from '../../../utils/noblePortraits';

interface NobleTileProps {
  noble: Noble;
  onClick?: () => void;
  disabled?: boolean;
  isMarket?: boolean;
}

/**
 * Noble as a medallion: portrait in a round gold frame,
 * prestige on a velvet ribbon, requirements as gem columns.
 */
export function NobleTile({ noble, onClick, disabled, isMarket }: NobleTileProps) {
  const portraitUrl = getNoblePortrait(noble.id);

  return (
    <div
      className={cn(
        'relative flex flex-col items-center touch-manipulation',
        'w-[7.5rem] sm:w-36',
        isMarket && 'max-[640px]:w-[6.5rem] max-[320px]:w-[5.75rem]',
        onClick && !disabled && 'cursor-pointer',
        disabled && 'opacity-50 cursor-not-allowed'
      )}
      onClick={!disabled ? onClick : undefined}
      role={onClick && !disabled ? 'button' : undefined}
      tabIndex={onClick && !disabled ? 0 : undefined}
      aria-label={`${noble.name}, ${noble.prestige} prestige`}
      onKeyDown={
        onClick && !disabled
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {/* Round gold frame + portrait */}
      <div
        className={cn(
          'relative aspect-square w-full overflow-hidden rounded-full',
          'border-[3px] border-gilt bg-velvet-deep',
          'shadow-[0_4px_14px_rgba(0,0,0,0.5),inset_0_0_0_1px_rgba(232,198,106,0.45)]',
          'ring-1 ring-gilt-bright/35',
          onClick && !disabled && 'transition-transform hover:scale-[0.97] active:scale-100'
        )}
      >
        <img
          src={portraitUrl}
          alt=""
          className="h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
        <div
          className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/15 via-transparent to-black/35"
          aria-hidden
        />
      </div>

      {/* Velvet ribbon with prestige */}
      <div
        className={cn(
          'relative z-10 -mt-3 flex min-w-[2.75rem] items-center justify-center',
          'rounded-sm border border-gilt/50 bg-gradient-to-b from-velvet to-velvet-deep',
          'px-2.5 py-0.5 shadow-md'
        )}
      >
        <span className="font-display text-base font-semibold tabular-nums text-gilt-bright drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
          {noble.prestige}
        </span>
      </div>

      {/* Requirements as small card-columns */}
      <div className="mt-1.5 w-full">
        <NobleRequirements requirements={noble.requirements} />
      </div>

      <p className="mt-1 max-w-full truncate text-center font-display text-[11px] font-semibold leading-tight text-parch sm:text-xs">
        {noble.name}
      </p>
    </div>
  );
}
