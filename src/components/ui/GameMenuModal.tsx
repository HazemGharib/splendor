import { useState } from 'react';
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
} from '../design-system/Modal';
import { Button } from '../design-system/Button';
import { trackEvent } from '../../services/analytics/posthogClient';

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 7h16M4 12h16M4 17h16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface GameMenuModalProps {
  onNewGame: () => void;
}

export function GameMenuModal({ onNewGame }: GameMenuModalProps) {
  const [open, setOpen] = useState(false);
  const [confirmNewGame, setConfirmNewGame] = useState(false);

  const handleConfirmNewGame = () => {
    trackEvent('new_game_confirmed', { component_id: 'game_menu' });
    setConfirmNewGame(false);
    setOpen(false);
    onNewGame();
  };

  return (
    <>
      <Modal
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setConfirmNewGame(false);
        }}
      >
        <ModalTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Menu"
            onClick={() => trackEvent('game_menu_opened', { component_id: 'game_menu' })}
          >
            <MenuIcon className="h-5 w-5" />
          </Button>
        </ModalTrigger>
        <ModalContent className="max-w-sm rounded-xl lg:max-w-md">
          <ModalHeader>
            <ModalTitle
              className="text-3xl font-bold bg-gradient-to-r from-gilt-bright to-orange-400 text-transparent bg-clip-text"
              style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
            >
              Menu
            </ModalTitle>
          </ModalHeader>

          <div className="flex flex-col gap-2 py-2">
            <ModalClose asChild>
              <Button variant="secondary" className="w-full" size="lg">
                Resume
              </Button>
            </ModalClose>

            <Button
              variant="destructive"
              className="w-full"
              size="lg"
              onClick={() => setConfirmNewGame(true)}
            >
              New Game
            </Button>
          </div>
        </ModalContent>
      </Modal>

      <Modal open={confirmNewGame} onOpenChange={setConfirmNewGame}>
        <ModalContent className="max-w-sm rounded-xl">
          <ModalHeader>
            <ModalTitle
              className="text-2xl font-bold text-white"
              style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
            >
              Start a new game?
            </ModalTitle>
          </ModalHeader>
          <p className="text-sm text-fg-muted">
            The current game will be lost. This cannot be undone.
          </p>
          <ModalFooter className="mt-4 flex flex-row gap-2 sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              className="flex-1 sm:flex-none"
              onClick={() => setConfirmNewGame(false)}
              autoFocus
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="flex-1 sm:flex-none"
              onClick={handleConfirmNewGame}
            >
              New Game
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
}
