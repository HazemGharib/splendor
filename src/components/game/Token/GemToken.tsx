import { GemColor } from '../../../models/Card';
import { cn } from '../../../utils/cn';
import { useColorblindMode } from '../../../hooks/useColorblindMode';
import { GemIllustration, type GemKind } from '../Gem/GemIllustration';

interface GemTokenProps {
  color: GemColor;
  count?: number;
  onClick?: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  selected?: boolean;
  isCollecting?: boolean;
}

/** Rim / face gradients — original GemToken colors (unchanged). */
const colorClasses: Record<GemColor, string> = {
  [GemColor.EMERALD]:
    'bg-gradient-to-br from-emerald-400 via-emerald-600 to-emerald-800 border-emerald-500',
  [GemColor.DIAMOND]:
    'bg-gradient-to-br from-gray-100 via-gray-300 to-gray-500 border-gray-400',
  [GemColor.SAPPHIRE]:
    'bg-gradient-to-br from-blue-400 via-blue-600 to-blue-800 border-blue-500',
  [GemColor.ONYX]: 'bg-gradient-to-br from-gray-600 via-gray-800 to-black border-gray-700',
  [GemColor.RUBY]: 'bg-gradient-to-br from-red-400 via-red-600 to-red-800 border-red-500',
  [GemColor.GOLD]:
    'bg-gradient-to-br from-yellow-300 via-yellow-500 to-yellow-700 border-yellow-500',
};

const sizeClasses = {
  sm: 'w-8 h-8',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
};

const gemArtSize = {
  sm: 'xs' as const,
  md: 'sm' as const,
  lg: 'md' as const,
};

const gemNames: Record<GemColor, string> = {
  [GemColor.EMERALD]: 'Emerald',
  [GemColor.DIAMOND]: 'Diamond',
  [GemColor.SAPPHIRE]: 'Sapphire',
  [GemColor.ONYX]: 'Onyx',
  [GemColor.RUBY]: 'Ruby',
  [GemColor.GOLD]: 'Gold',
};

const gemLabels: Record<GemColor, string> = {
  [GemColor.EMERALD]: 'E',
  [GemColor.DIAMOND]: 'D',
  [GemColor.SAPPHIRE]: 'S',
  [GemColor.ONYX]: 'O',
  [GemColor.RUBY]: 'R',
  [GemColor.GOLD]: 'G',
};

const NOTCH_COUNT = 8;

/** Evenly spaced white rim notches (poker-chip edge spots). */
function ChipNotches() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 100 100"
      aria-hidden
    >
      {Array.from({ length: NOTCH_COUNT }, (_, i) => {
        const angle = (i / NOTCH_COUNT) * Math.PI * 2 - Math.PI / 2;
        const r = 43.5;
        const x = 50 + r * Math.cos(angle);
        const y = 50 + r * Math.sin(angle);
        const rot = (i / NOTCH_COUNT) * 360;
        return (
          <rect
            key={i}
            x={x - 2.2}
            y={y - 1.1}
            width={4.4}
            height={2.2}
            rx={1}
            fill="white"
            opacity={0.92}
            transform={`rotate(${rot} ${x} ${y})`}
          />
        );
      })}
    </svg>
  );
}

export function GemToken({
  color,
  count,
  onClick,
  disabled,
  size = 'md',
  selected = false,
  isCollecting = false,
}: GemTokenProps) {
  const { enabled: colorblindMode } = useColorblindMode();
  const isInteractive = Boolean(onClick && !disabled && count !== 0 && !isCollecting);
  const isGold = color === GemColor.GOLD;

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled || count === 0 || isCollecting}
        className={cn(
          'gem-token-btn relative flex items-center justify-center rounded-full border-[3px]',
          'transition-[transform,box-shadow] duration-200 ease-out touch-manipulation',
          colorClasses[color],
          sizeClasses[size],
          isInteractive &&
            'hover:scale-110 hover:-translate-y-0.5 cursor-pointer active:scale-95 active:translate-y-0',
          selected &&
            !isCollecting &&
            'ring-[3px] ring-yellow-300 ring-offset-2 ring-offset-gray-900 scale-105 token-selected-shimmer',
          isCollecting && 'token-collect',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
        style={{
          boxShadow: isInteractive
            ? '0 10px 20px rgba(0,0,0,0.45), 0 4px 8px rgba(0,0,0,0.35), inset 0 -3px 6px rgba(0,0,0,0.35), inset 0 3px 6px rgba(255,255,255,0.35)'
            : '0 6px 14px rgba(0,0,0,0.4), 0 2px 4px rgba(0,0,0,0.3), inset 0 -2px 5px rgba(0,0,0,0.3), inset 0 2px 5px rgba(255,255,255,0.3)',
        }}
        aria-label={`${color} token${count !== undefined ? `: ${count}` : ''}${selected ? ', selected' : ''}`}
        aria-pressed={selected || undefined}
      >
        {/* Soft face sheen */}
        <div
          className="pointer-events-none absolute inset-[2px] rounded-full bg-gradient-to-b from-white/35 via-transparent to-black/25"
          aria-hidden
        />

        <ChipNotches />

        {/* Inner ring */}
        <div
          className="pointer-events-none absolute inset-[22%] rounded-full border border-white/45 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.35)]"
          aria-hidden
        />

        {/* Center gem (shapes/colors unchanged) or gold disc */}
        <span className="relative z-10 flex items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
          {isGold ? (
            <span
              className={cn(
                'rounded-full border border-yellow-200/70 bg-gradient-to-br from-yellow-200 via-yellow-400 to-yellow-700',
                size === 'sm' && 'h-3 w-3',
                size === 'md' && 'h-4 w-4',
                size === 'lg' && 'h-6 w-6'
              )}
              aria-hidden
            />
          ) : (
            <GemIllustration kind={color as GemKind} size={gemArtSize[size]} />
          )}
          {colorblindMode && (
            <span className="absolute inset-0 flex items-center justify-center text-[9px] font-extrabold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {gemLabels[color]}
            </span>
          )}
        </span>

        {count !== undefined && (
          <span
            className={cn(
              'absolute -bottom-0.5 -right-0.5 z-20 flex items-center justify-center rounded-full',
              'border border-white/40 bg-ink/90 font-extrabold tabular-nums text-parch',
              'shadow-md shadow-black/50',
              size === 'sm' && 'h-4 min-w-4 px-0.5 text-[9px]',
              size === 'md' && 'h-5 min-w-5 px-0.5 text-[10px]',
              size === 'lg' && 'h-6 min-w-6 px-1 text-xs'
            )}
          >
            {count}
          </span>
        )}
      </button>
      {colorblindMode && (
        <span className="text-xs font-medium text-white">{gemNames[color]}</span>
      )}
    </div>
  );
}
