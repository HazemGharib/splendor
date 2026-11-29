import { NobleRequirements as NobleRequirementsType } from '../../../models/Noble';
import { GemIllustration, type GemKind } from '../Gem/GemIllustration';
import { cn } from '../../../utils/cn';

interface NobleRequirementsProps {
  requirements: NobleRequirementsType;
}

export function NobleRequirements({ requirements }: NobleRequirementsProps) {
  return (
    <div className="flex flex-row flex-wrap gap-1 text-xs">
      {Object.entries(requirements).map(([color, amount]) => {
        if (!amount) return null;

        return (
          <div
            key={color}
            className={cn(
              'flex items-center gap-1 rounded-md border border-parch/25 bg-black/30 px-1.5 py-0.5',
              'min-h-7'
            )}
            title={`${amount} ${color} bonus${amount === 1 ? '' : 'es'}`}
          >
            <span className="font-bold tabular-nums text-parch">{amount}</span>
            <GemIllustration kind={color as GemKind} size="xs" />
          </div>
        );
      })}
    </div>
  );
}
