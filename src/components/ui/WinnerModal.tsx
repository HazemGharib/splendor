import { useEffect, useMemo } from 'react';
import { PlayerState } from '../../models/Player';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalFooter,
  ModalDescription,
} from '../design-system/Modal';
import { Button } from '../design-system/Button';
import { trackEvent } from '../../services/analytics/posthogClient';
import { fireWinnerConfetti } from '../../utils/winnerConfetti';
import { cn } from '../../utils/cn';

interface WinnerModalProps {
  winner: PlayerState;
  players: PlayerState[];
  /** Return to main/setup menu (replaces unreliable window.close). */
  onExit?: () => void;
}

function rankPlayers(players: PlayerState[]): PlayerState[] {
  return [...players].sort((a, b) => {
    if (b.prestige !== a.prestige) return b.prestige - a.prestige;
    return a.cards.length - b.cards.length;
  });
}

export function WinnerModal({ winner, players, onExit }: WinnerModalProps) {
  useEffect(() => {
    return fireWinnerConfetti(winner.color);
  }, [winner.color]);

  const ranked = useMemo(() => rankPlayers(players), [players]);

  const handleRestart = () => {
    trackEvent('play_again_clicked', {
      component_id: 'winner_modal',
      winner_color: winner.color,
      winner_is_ai: winner.isAI,
    });
    window.location.reload();
  };

  const handleExit = () => {
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    const standalone =
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(display-mode: standalone)').matches) ||
      Boolean((nav as Navigator & { standalone?: boolean })?.standalone);

    trackEvent('winner_exit_clicked', {
      component_id: 'winner_modal',
      winner_color: winner.color,
      winner_is_ai: winner.isAI,
      display_mode: standalone ? 'standalone' : 'browser',
    });

    if (onExit) {
      onExit();
      return;
    }
    window.location.reload();
  };

  const tiedOnPrestige =
    ranked.filter((p) => p.prestige === winner.prestige).length > 1;

  return (
    <Modal open={true}>
      <ModalContent className="max-h-[90vh] max-w-sm overflow-y-auto rounded-xl lg:max-w-2xl">
        <ModalHeader>
          <ModalTitle
            className="text-center text-4xl text-white sm:text-5xl"
            style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
          >
            <span className="capitalize font-bold text-white">{winner.color}</span> Wins
          </ModalTitle>
          <ModalDescription className="text-center text-gray-300">
            {tiedOnPrestige
              ? 'Tie on prestige — fewest development cards wins'
              : 'Highest prestige after the final round'}
          </ModalDescription>
        </ModalHeader>

        <div className="space-y-3 py-2">
          <div className="overflow-x-auto rounded-lg border border-white/10">
            <table className="w-full min-w-[280px] text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase tracking-wide text-gray-400">
                <tr>
                  <th className="px-3 py-2 font-medium">#</th>
                  <th className="px-3 py-2 font-medium">Player</th>
                  <th className="px-3 py-2 font-medium tabular-nums">Prestige</th>
                  <th className="px-3 py-2 font-medium tabular-nums">Cards</th>
                  <th className="px-3 py-2 font-medium tabular-nums">Nobles</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((player, index) => {
                  const isWinner = player.id === winner.id;
                  return (
                    <tr
                      key={player.id}
                      className={cn(
                        'border-t border-white/5',
                        isWinner && 'bg-amber-500/15'
                      )}
                    >
                      <td className="px-3 py-2 tabular-nums text-gray-400">{index + 1}</td>
                      <td className="px-3 py-2 capitalize text-white">
                        {player.color}
                        {player.isAI ? ' AI' : ''}
                        {isWinner && (
                          <span className="ml-1.5 text-[10px] font-bold uppercase text-amber-300">
                            Winner
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-amber-100">{player.prestige}</td>
                      <td className="px-3 py-2 tabular-nums text-gray-200">
                        {player.cards.length}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-gray-200">
                        {player.nobles.length}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <ModalFooter className="flex w-full flex-row gap-1 sm:flex-row sm:justify-stretch">
          <Button
            onClick={handleRestart}
            variant="theme"
            className="w-full px-2 text-2xl"
            style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
            size="lg"
          >
            Play Again
          </Button>
          <Button
            type="button"
            variant="themeOutline"
            onClick={handleExit}
            className="w-full px-2 text-2xl"
            style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
            size="lg"
          >
            Main Menu
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
