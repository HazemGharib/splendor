/**
 * Market card sizing.
 * Desktop: full w-44 × h-60.
 * Mobile: one compact horizontal row per level — ~4 cards fit on 390px
 * (scale ≈ 0.52 → ~91px wide), with gentle horizontal scroll if needed.
 */
export const MOBILE_MARKET_SLOT_CLASS =
  'flex flex-shrink-0 justify-center items-start max-md:w-[calc((100vw-2.75rem)/4)] md:min-h-[15rem] md:overflow-visible lg:min-h-0';

/** 176px card → ~88px on 390px (4-up). Negative margin collapses unused scaled space. */
export const MOBILE_MARKET_SCALE_CLASS =
  'origin-top max-md:scale-[0.48] max-md:mb-[-7.8rem] md:scale-100 md:mb-0';

/** Row wrapper: horizontal strip on mobile, grid/flex on larger breakpoints. */
export const MOBILE_MARKET_ROW_CLASS =
  'w-full min-w-0 pt-1 sm:pt-2 max-md:flex max-md:flex-row max-md:gap-1.5 max-md:overflow-x-auto max-md:pb-1 max-md:px-0.5 md:flex md:flex-row md:gap-2 md:overflow-x-auto md:pb-2 md:px-4 xl:grid xl:grid-cols-4 xl:grid-rows-1 xl:overflow-visible xl:gap-2 xl:pb-0 xl:px-0';
