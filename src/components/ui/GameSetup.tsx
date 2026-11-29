import { useState, useCallback, type ImgHTMLAttributes } from 'react';
import { Button } from '../design-system/Button';
import { useSplendorTitleDebugTap } from '../../hooks/useDebugEasterEgg';
import { PlayerColor, PLAYER_CREST_LABELS, assignPlayerColors } from '../../models/Player';
import { cn } from '../../utils/cn';
import { primeAudioFromUserGesture } from '../../audio/splendorSoundtrackPlayer';
import { trackEvent } from '../../services/analytics/posthogClient';
import { HelpModal } from './HelpModal';

interface GameSetupProps {
  onStart: (
    playerCount: 2 | 3 | 4,
    aiCount: number,
    colors: PlayerColor | PlayerColor[]
  ) => void;
  hasSavedGame?: boolean;
  onContinueSavedGame?: () => void;
}

/** React 18: runtime wants lowercase `fetchpriority`; @types/react only types `fetchPriority`. */
const splashFetchPriority = {
  fetchpriority: 'high',
} as ImgHTMLAttributes<HTMLImageElement>;

const colorChoice: { value: PlayerColor; swatch: string }[] = [
  { value: PlayerColor.RED, swatch: 'bg-player-red ring-player-red/60' },
  { value: PlayerColor.BLUE, swatch: 'bg-player-blue ring-player-blue/60' },
  { value: PlayerColor.GREEN, swatch: 'bg-player-green ring-player-green/60' },
  { value: PlayerColor.YELLOW, swatch: 'bg-player-yellow ring-player-yellow/60' },
];

function SwatchRow({
  selected,
  onPick,
}: {
  selected: PlayerColor;
  onPick: (c: PlayerColor) => void;
}) {
  return (
    <div className="flex flex-1 justify-end gap-1 sm:gap-1.5">
      {colorChoice.map(({ value, swatch }) => (
        <button
          key={value}
          type="button"
          aria-label={`${PLAYER_CREST_LABELS[value]} crest`}
          title={PLAYER_CREST_LABELS[value]}
          aria-pressed={selected === value}
          onClick={() => onPick(value)}
          className={cn(
            'h-7 w-7 sm:h-8 sm:w-8 shrink-0 rounded-full ring-2 ring-offset-1 ring-offset-bg/90 transition-transform touch-manipulation',
            swatch,
            selected === value
              ? 'ring-gilt-bright ring-offset-bg scale-105 shadow-md'
              : 'ring-transparent opacity-75 hover:opacity-100'
          )}
        />
      ))}
    </div>
  );
}

export function GameSetup({
  onStart,
  hasSavedGame = false,
  onContinueSavedGame,
}: GameSetupProps) {
  const [selectedCount, setSelectedCount] = useState<2 | 3 | 4>(2);
  const [playAgainstAI, setPlayAgainstAI] = useState(true);
  const [yourColor, setYourColor] = useState<PlayerColor>(PlayerColor.RED);
  const [seatColors, setSeatColors] = useState<PlayerColor[]>(() =>
    assignPlayerColors(2, PlayerColor.RED)
  );
  const [showResumePrompt, setShowResumePrompt] = useState(hasSavedGame);
  const onSplendorTitleDebugTap = useSplendorTitleDebugTap();

  const setPlayerCount = useCallback((count: 2 | 3 | 4) => {
    setSelectedCount(count);
    setSeatColors((prev) => {
      if (playAgainstAI) return prev;
      if (prev.length === count) return prev;
      if (prev.length < count) {
        return assignPlayerColors(count, prev[0] ?? PlayerColor.RED);
      }
      return prev.slice(0, count);
    });
  }, [playAgainstAI]);

  const updateSeatColor = useCallback((seatIndex: number, color: PlayerColor) => {
    setSeatColors((prev) => {
      const next = [...prev];
      const otherIdx = next.findIndex((c, j) => c === color && j !== seatIndex);
      if (otherIdx >= 0) {
        next[otherIdx] = next[seatIndex];
      }
      next[seatIndex] = color;
      return next;
    });
  }, []);

  const togglePlayAgainstAI = () => {
    if (playAgainstAI) {
      setSeatColors(assignPlayerColors(selectedCount, yourColor));
      setPlayAgainstAI(false);
    } else {
      setYourColor(seatColors[0] ?? PlayerColor.RED);
      setPlayAgainstAI(true);
    }
  };

  const splashCompact = !playAgainstAI && selectedCount >= 3;

  return (
    <div className="min-h-dvh bg-bg">
      <div className="min-h-dvh flex flex-col lg:flex-row">
        <div
          className={cn(
            'relative w-full lg:w-[60%] flex-shrink-0 transition-[height] duration-300',
            splashCompact ? 'h-[20vh] sm:h-[24vh]' : 'h-[28vh] sm:h-[36vh]',
            'lg:h-screen'
          )}
        >
          <img
            src="/assets/splendor-splash.webp"
            alt="Splendor"
            className="w-full h-full object-cover"
            {...splashFetchPriority}
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-b lg:bg-gradient-to-r from-transparent via-gray-950/30 to-gray-950 lg:from-gray-950/60 lg:via-gray-950/0 lg:to-gray-950/95" />
        </div>

        <div className="flex-1 flex flex-col items-stretch lg:items-center justify-start lg:justify-center p-3 sm:p-4 lg:p-8 bg-bg pb-safe">
          <div className="w-full max-w-md mx-auto flex flex-col flex-1 lg:flex-none min-h-0">
            <div className="bg-fg/10 backdrop-blur-2xl p-4 sm:p-5 rounded-xl shadow-2xl border border-line/10 flex flex-col flex-1 lg:flex-none min-h-0">
              <div className="text-center mb-3 sm:mb-4">
                <h1
                  className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-1 select-none"
                  style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
                  onClick={onSplendorTitleDebugTap}
                >
                  Splendor
                </h1>
                <p className="text-fg-muted text-xs sm:text-sm">Craft Your Way to Nobility</p>
              </div>

              <div className="h-px bg-gradient-to-r from-transparent via-gray-600/50 to-transparent mb-3 sm:mb-4" />

              <div className="space-y-3 sm:space-y-4 flex-1 flex flex-col min-h-0">
                {showResumePrompt && (
                  <div className="rounded-lg border border-gilt/30 bg-gilt/10 p-3 space-y-3">
                    <div>
                      <div className="text-2xl font-semibold text-gilt-bright" style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}>Game in progress</div>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Button
                        onClick={() => {
                          trackEvent('setup_continue_clicked', { component_id: 'setup_screen' });
                          primeAudioFromUserGesture();
                          onContinueSavedGame?.();
                        }}
                        size="lg"
                        className="w-full text-lg bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white"
                        style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
                      >
                        Continue
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          trackEvent('setup_new_game_clicked', { component_id: 'setup_screen' });
                          setShowResumePrompt(false);
                        }}
                        size="lg"
                        className="w-full text-lg"
                        style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
                      >
                        New Game
                      </Button>
                    </div>
                  </div>
                )}

                {!showResumePrompt && (
                  <>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
                  <div className="flex-1 min-w-0">
                    <label className="block text-xs font-medium text-fg-muted mb-1.5">Players</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([2, 3, 4] as const).map((count) => (
                        <Button
                          key={count}
                          variant={selectedCount === count ? 'theme' : 'themeOutline'}
                          onClick={() => setPlayerCount(count)}
                          className={cn(
                            'py-2 rounded-lg text-sm font-semibold transition-colors touch-manipulation min-h-[44px]',
                            selectedCount === count
                              ? 'text-white shadow-md shadow-amber-600/40'
                              : 'text-fg hover:bg-fg/20 border border-line/10'
                          )}
                        >
                          {count}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0 sm:max-w-[200px]">
                    <label className="block text-xs font-medium text-fg-muted mb-1.5">Mode</label>
                    <Button
                      variant='theme'
                      onClick={togglePlayAgainstAI}
                      className={cn(
                        'w-full py-2 px-3 rounded-lg text-sm font-semibold transition-all touch-manipulation min-h-[44px] flex items-center justify-between gap-2',
                        playAgainstAI
                          ? 'text-white shadow-md shadow-amber-600/40'
                          : 'text-fg hover:bg-fg/20 border border-line/10'
                      )}
                    >
                      <span className="truncate">{playAgainstAI ? 'vs AI' : 'Pass & play'}</span>
                      <div
                        className={cn(
                          'w-10 h-5 shrink-0 rounded-full relative transition-colors',
                          playAgainstAI ? 'bg-gilt' : 'bg-white/30'
                        )}
                      >
                        <div
                          className={cn(
                            'absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform shadow-sm',
                            playAgainstAI ? 'translate-x-5' : 'translate-x-0.5'
                          )}
                        />
                      </div>
                    </Button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto">
                {playAgainstAI ? (
                  <div>
                    <label className="block text-xs font-medium text-fg-muted mb-1.5">Your color</label>
                    <SwatchRow selected={yourColor} onPick={setYourColor} />
                    <p className="text-[10px] text-fg-muted mt-1.5 leading-snug">
                      Seat 1 (you). AI uses the other colors.
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-fg-muted mb-1.5">
                      Player colors
                    </label>
                    <p className="text-[10px] text-fg-muted mb-2 leading-snug">
                      One color per seat (turn order 1→{selectedCount}). Tap another seat’s color to swap.
                    </p>
                    <div className="space-y-1.5">
                      {Array.from({ length: selectedCount }, (_, i) => (
                        <div key={i} className="flex items-center gap-2 min-h-[36px]">
                          <span className="w-auto shrink-0 text-center text-[11px] font-bold text-fg-muted tabular-nums">
                            {`Player ${i + 1}`}
                          </span>
                          <SwatchRow
                            selected={seatColors[i]!}
                            onPick={(c) => updateSeatColor(i, c)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                </div>

                <div className="sticky bottom-0 -mx-1 mt-auto space-y-2 bg-gradient-to-t from-gray-900/80 via-gray-900/60 to-transparent px-1 pt-2">
                <HelpModal
                  trigger={
                    <Button
                      type="button"
                      variant="themeOutline"
                      size="lg"
                      className="w-full min-h-[44px]"
                    >
                      How to Play
                    </Button>
                  }
                />
                <Button
                  onClick={() => {
                    trackEvent('setup_start_clicked', {
                      component_id: 'setup_screen',
                      player_count: selectedCount,
                      mode: playAgainstAI ? 'vs_ai' : 'pass_and_play',
                      ai_count: playAgainstAI ? selectedCount - 1 : 0,
                      human_color: playAgainstAI ? yourColor : undefined,
                      seat_colors: playAgainstAI ? undefined : seatColors,
                    });
                    primeAudioFromUserGesture();
                    onStart(
                      selectedCount,
                      playAgainstAI ? selectedCount - 1 : 0,
                      playAgainstAI ? yourColor : seatColors
                    );
                  }}
                  className="w-full shadow-lg"
                  variant="theme"
                  size="lg"
                >
                  Start Game
                </Button>
                </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
