/**
 * Splash mosaic layout + timing for the Konami easter egg.
 * Pure helpers — no React, no game state.
 */

export const SPLASH_SRC = '/assets/splendor-splash.webp';
export const SPLASH_SRC_W = 1536;
export const SPLASH_SRC_H = 1024;
/** Dark ceiling pad (virtual folio) so the merchant face lands in one tile. */
export const SPLASH_PAD_TOP = 90;

/** Design gutters relative to a 140×200 card. */
export const EE_GAP_X = 16 / 140;
export const EE_GAP_Y = 10 / 200;

export const EE_FLIP_MS = 520;
export const EE_STAGGER_MS = 60;
export const EE_HOLD_MS = 3000;
export const EE_REVERSE_FLIP_MS = 400;
export const EE_REVERSE_STAGGER_MS = 40;
export const EE_SKIP_FLIP_MS = 280;
export const EE_FADE_MS = 400;
export const EE_DIM_MS = 220;
export const EE_EASE = 'cubic-bezier(0.4, 0.05, 0.2, 1)';

/** Level III → row 0, II → 1, I → 2. */
export function mosaicRowForLevel(level: 1 | 2 | 3): number {
  return 3 - level;
}

export function mosaicForwardDelay(row: number, col: number): number {
  return (row + col) * EE_STAGGER_MS;
}

export function mosaicReverseDelay(row: number, col: number): number {
  return (5 - (row + col)) * EE_REVERSE_STAGGER_MS;
}

export function mosaicLastForwardStart(): number {
  return 5 * EE_STAGGER_MS;
}

export interface SplashTileStyle {
  backgroundColor: string;
  backgroundImage: string;
  backgroundRepeat: string;
  backgroundSize: string;
  backgroundPosition: string;
}

/**
 * Cover-crop the splash (with virtual 90px ceiling) onto the 4×3 mosaic
 * including gutters, then window each tile to its slice.
 */
export function computeSplashTileStyle(
  row: number,
  col: number,
  tileW: number,
  tileH: number
): SplashTileStyle {
  const gapX = tileW * EE_GAP_X;
  const gapY = tileH * EE_GAP_Y;
  const mosaicW = 4 * tileW + 3 * gapX;
  const mosaicH = 3 * tileH + 2 * gapY;

  const virtH = SPLASH_SRC_H + SPLASH_PAD_TOP;
  const scale = Math.max(mosaicW / SPLASH_SRC_W, mosaicH / virtH);
  const drawW = SPLASH_SRC_W * scale;
  const drawH = virtH * scale;
  // Horizontal focal 0.50 (centred); vertical centred on the virtual canvas
  const originX = (mosaicW - drawW) / 2;
  const originY = (mosaicH - drawH) / 2;

  const imgW = drawW;
  const imgH = SPLASH_SRC_H * scale;
  const imgLeft = originX;
  const imgTop = originY + SPLASH_PAD_TOP * scale;

  const winX = col * (tileW + gapX);
  const winY = row * (tileH + gapY);

  return {
    backgroundColor: '#140a06',
    backgroundImage: `url(${SPLASH_SRC})`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: `${imgW}px ${imgH}px`,
    backgroundPosition: `${imgLeft - winX}px ${imgTop - winY}px`,
  };
}
