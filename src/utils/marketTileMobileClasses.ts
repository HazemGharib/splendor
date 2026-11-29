/**
 * Market card sizing.
 * Desktop: full w-44 × h-60.
 * Mobile: one compact horizontal row per level — 4 equal columns from the
 * container (not 100vw), so panel padding cannot clip the 4th card.
 */
export const MOBILE_MARKET_SLOT_CLASS =
  'flex min-w-0 justify-center items-start max-md:w-auto md:flex-shrink-0 md:min-h-[15rem] md:overflow-visible lg:min-h-0';

/**
 * @deprecated Prefer the `compact` card variant. Kept for NobleTile scale on mobile.
 */
export const MOBILE_MARKET_SCALE_CLASS =
  'origin-top max-md:scale-[0.72] max-md:mb-[-2.5rem] md:scale-100 md:mb-0';

/** Row wrapper: 4-up grid on mobile (no horizontal scroll), flex/grid on larger. */
export const MOBILE_MARKET_ROW_CLASS =
  'w-full min-w-0 pt-1 sm:pt-2 max-md:grid max-md:grid-cols-4 max-md:gap-1.5 max-md:overflow-visible max-md:pb-1 md:flex md:flex-row md:gap-2 md:overflow-x-auto md:pb-2 md:px-4 xl:grid xl:grid-cols-4 xl:grid-rows-1 xl:overflow-visible xl:gap-2 xl:pb-0 xl:px-0';
