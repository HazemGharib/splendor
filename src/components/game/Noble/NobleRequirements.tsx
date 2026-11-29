import { NobleRequirements as NobleRequirementsType } from '../../../models/Noble';
import { GemIllustration, type GemKind } from '../Gem/GemIllustration';
import { cn } from '../../../utils/cn';

interface NobleRequirementsProps {
  requirements: NobleRequirementsType;
}

/**
 * Requirements as small card-columns: count above GemIllustration shape.
 */
export function NobleRequirements({ requirements }: NobleRequirementsProps) {
  return (
    <div className="flex flex-row flex-wrap items-end justify-center gap-1">
      {Object.entries(requirements).map(([color, amount]) => {
        if (!amount) return null;

        return (
          <div
            key={color}
            className={cn(
              'flex min-w-[1.35rem] flex-col items-center gap-0.5 rounded-sm',
              'border border-gilt/30 bg-table-raised/80 px-1 py-0.5'
            )}
            title={`${amount} ${color} bonus${amount === 1 ? '' : 'es'}`}
          >
            <span className="font-sans text-[10px] font-bold tabular-nums leading-none text-parch">
              {amount}
            </span>
            <GemIllustration kind={color as GemKind} size="xs" />
          </div>
        );
      })}
    </div>
  );
}
