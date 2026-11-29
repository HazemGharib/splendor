/** Level presentation: Roman numerals + metal frames (not gem colors). */

export type CardLevel = 1 | 2 | 3;

export const LEVEL_ROMAN: Record<CardLevel, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
};

/** Frame / border classes for face-up cards and deck backs. */
export const levelFrameClasses: Record<CardLevel, string> = {
  1: 'border-bronze bg-bronze-deep/80',
  2: 'border-silver bg-silver-deep/80',
  3: 'border-goldm bg-goldm-deep/80',
};

/** Softer deck-stub frames (compact mini piles). */
export const levelDeckClasses: Record<CardLevel, string> = {
  1: 'border-bronze bg-bronze-deep',
  2: 'border-silver bg-silver-deep',
  3: 'border-goldm bg-goldm-deep',
};

/** Dot / pip fill for level indicators in headers. */
export const levelMetalText: Record<CardLevel, string> = {
  1: 'text-bronze',
  2: 'text-silver',
  3: 'text-goldm',
};

export const levelMetalBg: Record<CardLevel, string> = {
  1: 'bg-bronze',
  2: 'bg-silver',
  3: 'bg-goldm',
};

export const levelMetalBorder: Record<CardLevel, string> = {
  1: 'border-bronze',
  2: 'border-silver',
  3: 'border-goldm',
};
