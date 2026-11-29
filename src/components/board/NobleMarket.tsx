import { useState } from 'react';
import { Noble } from '../../models/Noble';
import { NobleTile } from '../game/Noble/NobleTile';
import { NobleRequirements } from '../game/Noble/NobleRequirements';
import { CrownIcon } from '../ui/PanelIcons';
import { cn } from '../../utils/cn';
import {
  MOBILE_MARKET_SCALE_CLASS,
  MOBILE_MARKET_SLOT_CLASS,
} from '../../utils/marketTileMobileClasses';
import { getNoblePortrait } from '../../utils/noblePortraits';

interface NobleMarketProps {
  nobles: Noble[];
  disabled?: boolean;
}

/** Compact chip for the collapsed nobles strip. */
function NobleChip({ noble }: { noble: Noble }) {
  const portraitUrl = getNoblePortrait(noble.id);
  return (
    <div
      className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-gilt/35 bg-velvet/80 px-1.5 pr-2"
      title={`${noble.name} · ${noble.prestige} pts`}
    >
      <img
        src={portraitUrl}
        alt=""
        className="h-7 w-7 rounded-full border border-gilt/60 object-cover"
        loading="eager"
        decoding="async"
      />
      <span className="flex h-5 min-w-5 items-center justify-center rounded-sm border border-gilt/40 bg-velvet px-1 font-display text-[11px] font-semibold tabular-nums text-gilt-bright">
        {noble.prestige}
      </span>
      <div className="scale-75 origin-left">
        <NobleRequirements requirements={noble.requirements} />
      </div>
    </div>
  );
}

export function NobleMarket({ nobles, disabled }: NobleMarketProps) {
  // Collapsed by default so the market fits above the fold
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      className={cn(
        'rounded-xl border border-line-strong/35 bg-velvet/40 px-2 py-1.5 sm:px-3',
        expanded && 'pb-2'
      )}
      aria-label="Nobles"
    >
      <button
        type="button"
        className="flex w-full items-center gap-2 text-left touch-manipulation"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
      >
        <CrownIcon className="h-4 w-4 shrink-0 text-gilt" />
        <span className="font-display text-sm font-semibold tracking-[0.08em] text-fg">
          Nobles
        </span>
        <span className="text-xs text-fg-muted">({nobles.length})</span>
        {!expanded && (
          <div className="ml-1 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
            {nobles.map((noble) => (
              <NobleChip key={noble.id} noble={noble} />
            ))}
          </div>
        )}
        <span className="ml-auto shrink-0 text-fg-muted" aria-hidden>
          {expanded ? '▴' : '▾'}
        </span>
      </button>

      {expanded && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 sm:gap-3">
          {nobles.map((noble) => (
            <div key={noble.id} className={MOBILE_MARKET_SLOT_CLASS}>
              <div className={MOBILE_MARKET_SCALE_CLASS}>
                <NobleTile noble={noble} disabled={disabled} isMarket />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
