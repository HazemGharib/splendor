import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
} from '../design-system/Modal';
import { Button } from '../design-system/Button';
import { DevelopmentCardComponent } from '../game/Card/DevelopmentCard';
import { DevelopmentCard, GemColor } from '../../models/Card';
import { NobleTile } from '../game/Noble/NobleTile';
import { Noble } from '../../models/Noble';
import { cn } from '../../utils/cn';
import { trackEvent } from '../../services/analytics/posthogClient';

function QuestionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M9.5 9.3a2.5 2.5 0 114.1 1.9c-.7.6-1.6 1.1-1.6 2.05v.25"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="12" cy="16.8" r="0.9" fill="currentColor" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

/** Dev cards & nobles are built as w-44 × h-60 (11∶15). Scale uniformly inside a fixed-aspect frame. */
function HelpModalTileFrame({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'shrink-0 overflow-hidden rounded-lg shadow-md ring-1 ring-fg/10',
        'h-[149px] w-[109px] sm:h-[188px] sm:w-[137px]',
        className
      )}
    >
      <div className="origin-top-left scale-[0.62] h-60 w-44 sm:scale-[0.779]">{children}</div>
    </div>
  );
}

interface HelpModalProps {
  /** Optional custom trigger (e.g. text button on setup). Default: icon button. */
  trigger?: ReactNode;
  /** Controlled open (optional). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function HelpModal({ trigger, open: controlledOpen, onOpenChange }: HelpModalProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;

  const [cardGlowActive, setCardGlowActive] = useState(false);
  const [nobleGlowActive, setNobleGlowActive] = useState(false);
  const cardTapCountRef = useRef(0);
  const nobleTapCountRef = useRef(0);
  const cardGlowTimeoutRef = useRef<number | null>(null);
  const nobleGlowTimeoutRef = useRef<number | null>(null);

  const TAPS_REQUIRED = 4;
  const GLOW_DURATION_MS = 5000;

  const activateCardGlow = () => {
    setCardGlowActive(true);
    if (cardGlowTimeoutRef.current) {
      window.clearTimeout(cardGlowTimeoutRef.current);
    }
    cardGlowTimeoutRef.current = window.setTimeout(() => {
      setCardGlowActive(false);
      cardGlowTimeoutRef.current = null;
    }, GLOW_DURATION_MS);
  };

  const activateNobleGlow = () => {
    setNobleGlowActive(true);
    if (nobleGlowTimeoutRef.current) {
      window.clearTimeout(nobleGlowTimeoutRef.current);
    }
    nobleGlowTimeoutRef.current = window.setTimeout(() => {
      setNobleGlowActive(false);
      nobleGlowTimeoutRef.current = null;
    }, GLOW_DURATION_MS);
  };

  const handleCardTap = () => {
    cardTapCountRef.current += 1;
    if (cardTapCountRef.current >= TAPS_REQUIRED) {
      cardTapCountRef.current = 0;
      activateCardGlow();
    }
  };

  const handleNobleTap = () => {
    nobleTapCountRef.current += 1;
    if (nobleTapCountRef.current >= TAPS_REQUIRED) {
      nobleTapCountRef.current = 0;
      activateNobleGlow();
    }
  };

  useEffect(() => {
    return () => {
      if (cardGlowTimeoutRef.current) {
        window.clearTimeout(cardGlowTimeoutRef.current);
      }
      if (nobleGlowTimeoutRef.current) {
        window.clearTimeout(nobleGlowTimeoutRef.current);
      }
    };
  }, []);

  const exampleCard: DevelopmentCard = {
    bonus: GemColor.EMERALD,
    cost: {
      emerald: 1,
      diamond: 1,
      sapphire: 0,
      onyx: 1,
      ruby: 1,
    },
    prestige: 1,
    level: 1,
    id: '1',
  };
  const exampleNoble: Noble = {
    id: 'N-001',
    name: 'Mary Stuart',
    requirements: {
      emerald: 3,
      diamond: 3,
      sapphire: 3,
    },
    prestige: 3,
  };

  const handleOpenTrack = () => {
    trackEvent('help_opened', {
      component_id: trigger ? 'help_modal_setup' : 'help_modal',
    });
  };

  const defaultTrigger = (
    <Button variant="ghost" size="icon" aria-label="Help" onClick={handleOpenTrack}>
      <QuestionIcon className="h-5 w-5" />
    </Button>
  );

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (next) handleOpenTrack();
        setOpen(next);
      }}
    >
      <ModalTrigger asChild>{trigger ?? defaultTrigger}</ModalTrigger>
      <ModalContent className="max-h-[min(92dvh,40rem)] max-w-sm overflow-y-auto overscroll-contain rounded-xl pb-safe sm:max-h-[86vh] lg:max-h-[88vh] lg:max-w-2xl">
        <ModalClose asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close help"
            className="absolute right-2 top-2 text-fg-muted hover:text-white"
          >
            <CloseIcon className="h-5 w-5" />
          </Button>
        </ModalClose>
        <ModalHeader>
          <ModalTitle
            className={cn(
              'pr-10 text-2xl font-bold text-white transition-all duration-700',
              cardGlowActive && 'text-emerald-200 drop-shadow-[0_0_10px_rgba(16,185,129,0.45)]',
              nobleGlowActive && 'text-violet-200 drop-shadow-[0_0_10px_rgba(139,92,246,0.45)]'
            )}
          >
            How to Play{' '}
            <span
              className={cn(
                'inline-block select-none bg-gradient-to-r from-gilt-bright to-orange-400 bg-clip-text text-3xl font-bold text-transparent transition-all duration-700 sm:text-4xl lg:text-5xl',
                cardGlowActive && 'from-emerald-200 via-green-300 to-emerald-400',
                nobleGlowActive && 'from-violet-200 via-purple-300 to-violet-400'
              )}
              style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
            >
              Splendor
            </span>
          </ModalTitle>
          <ModalDescription className="text-fg-muted">
            Official rules summary — one action per turn, then End Turn.
          </ModalDescription>
        </ModalHeader>

        <div className="space-y-4 pb-4 text-sm leading-relaxed">
          <section>
            <h3
              className="mb-2 text-lg font-semibold text-white"
              style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
            >
              Goal
            </h3>
            <p className="text-fg-muted">
              Reach 15 prestige points. When anyone does, finish the current round so every player
              has the same number of turns. Highest prestige wins; ties go to fewest purchased
              development cards.
            </p>
          </section>

          <section>
            <h3
              className="mb-2 text-lg font-semibold text-white"
              style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
            >
              Actions (one per turn)
            </h3>
            <ul className="list-disc space-y-1.5 pl-5 text-fg-muted">
              <li>
                Take 3 different gem tokens (if fewer than 3 colors remain in the bank, take all
                remaining colors).
              </li>
              <li>Take 2 tokens of the same color — only if that pile has 4 or more.</li>
              <li>
                Reserve a face-up market card <em>or</em> the top card of a level deck (face-down),
                and take 1 gold if any remain. Max 3 reserved.
              </li>
              <li>Purchase a card from the market or from your reserved cards.</li>
            </ul>
            <p className="mt-2 text-fg-muted">
              Choose an action, then press <strong className="text-gilt-bright">End Turn</strong>. Use{' '}
              <strong className="text-gilt-bright">Undo</strong> to clear your choice before ending.
            </p>
          </section>

          <section>
            <h3
              className="mb-2 text-lg font-semibold text-white"
              style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
            >
              Gold
            </h3>
            <p className="text-fg-muted">
              Gold is a wild token. You cannot take it from the bank directly — only by reserving a
              card. When buying, gold fills any shortfall after bonuses.
            </p>
          </section>

          <section className="flex flex-row items-start gap-3 sm:gap-6">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <h3
                className="mb-2 text-lg font-semibold text-white"
                style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
              >
                Cards &amp; bonuses
              </h3>
              <p className="text-fg-muted">
                Each purchased card gives a permanent bonus that reduces future costs of that gem,
                and may grant prestige.
              </p>
              <p className="text-fg-muted">
                Cost owed = printed cost minus your bonuses; pay the rest with tokens (gold as wild).
              </p>
            </div>
            <div className="shrink-0 self-start pt-0.5 sm:pt-1" onClick={handleCardTap}>
              <HelpModalTileFrame
                className={cn(
                  'transition-all duration-500',
                  cardGlowActive &&
                    'ring-2 ring-emerald-400 shadow-[0_0_22px_rgba(16,185,129,0.45)]'
                )}
              >
                <DevelopmentCardComponent card={exampleCard} />
              </HelpModalTileFrame>
            </div>
          </section>

          <section className="flex flex-row items-start gap-3 sm:gap-6">
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <section>
                <h3
                  className="mb-2 text-lg font-semibold text-white"
                  style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
                >
                  Nobles
                </h3>
                <p className="text-fg-muted">
                  At the end of your turn, if your bonuses meet a noble&apos;s requirements, that
                  noble visits (+3 prestige). If several qualify, you choose one. Only one noble per
                  turn.
                </p>
              </section>

              <section>
                <h3
                  className="mb-2 text-lg font-semibold text-white"
                  style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
                >
                  Token limit
                </h3>
                <p className="text-fg-muted">
                  You may hold at most 10 tokens. You can take gems that go over 10; after End Turn
                  you must return tokens down to 10 before the next player.
                </p>
              </section>

              <section>
                <h3
                  className="mb-2 text-lg font-semibold text-white"
                  style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
                >
                  Reserved cards
                </h3>
                <p className="text-fg-muted">
                  You see your reserved cards face-up and may buy them on your turn. Other players
                  see them face-down (level still visible). Deck-reserved cards are secret until you
                  buy them.
                </p>
              </section>
            </div>
            <div className="shrink-0 self-start pt-0.5 sm:pt-1" onClick={handleNobleTap}>
              <HelpModalTileFrame
                className={cn(
                  'transition-all duration-500',
                  nobleGlowActive &&
                    'ring-2 ring-violet-400 shadow-[0_0_22px_rgba(139,92,246,0.45)]'
                )}
              >
                <NobleTile noble={exampleNoble} />
              </HelpModalTileFrame>
            </div>
          </section>
        </div>
      </ModalContent>
    </Modal>
  );
}
