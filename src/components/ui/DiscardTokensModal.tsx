import { GemColor } from '../../models/Card';
import { TokenInventory } from '../../models/Player';
import { RuleEngine } from '../../services/RuleEngine';
import { GAME_CONSTANTS } from '../../utils/constants';
import { GemToken } from '../game/Token/GemToken';
import { Button } from '../design-system/Button';
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from '../design-system/Modal';

const gemOrder: GemColor[] = [
  GemColor.EMERALD,
  GemColor.DIAMOND,
  GemColor.SAPPHIRE,
  GemColor.ONYX,
  GemColor.RUBY,
  GemColor.GOLD,
];

interface DiscardTokensModalProps {
  tokens: TokenInventory;
  onDiscard: (color: GemColor) => void;
  onConfirm: () => void;
}

export function DiscardTokensModal({ tokens, onDiscard, onConfirm }: DiscardTokensModalProps) {
  const total = RuleEngine.getTotalTokenCount(tokens);
  const excess = Math.max(0, total - GAME_CONSTANTS.PLAYER.MAX_TOKENS);
  const atLimit = total === GAME_CONSTANTS.PLAYER.MAX_TOKENS;

  return (
    <Modal open={true}>
      <ModalContent className="max-w-md rounded-xl" onPointerDownOutside={(e) => e.preventDefault()}>
        <ModalHeader>
          <ModalTitle className="text-xl text-white">Return tokens</ModalTitle>
          <ModalDescription>
            You have {total} tokens. Return {excess} to the bank to reach the limit of{' '}
            {GAME_CONSTANTS.PLAYER.MAX_TOKENS}.
          </ModalDescription>
        </ModalHeader>

        <div className="space-y-3 py-2">
          <p className="text-center text-sm tabular-nums text-amber-200">
            {total}/{GAME_CONSTANTS.PLAYER.MAX_TOKENS}
            {excess > 0 ? ` — return ${excess} more` : ' — ready'}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {gemOrder.map((color) => {
              const count = tokens[color];
              if (count <= 0) return null;
              return (
                <button
                  key={color}
                  type="button"
                  disabled={atLimit}
                  onClick={() => onDiscard(color)}
                  aria-label={`Return one ${color} token (${count} held)`}
                  className="flex min-h-[48px] min-w-[48px] flex-col items-center gap-1 rounded-xl bg-white/5 px-2 py-2 ring-1 ring-white/10 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <GemToken color={color} count={count} size="sm" />
                  <span className="text-[10px] capitalize text-gray-400">Return</span>
                </button>
              );
            })}
          </div>
        </div>

        <ModalFooter>
          <Button
            type="button"
            variant="theme"
            size="lg"
            className="w-full"
            disabled={!atLimit}
            onClick={onConfirm}
          >
            Confirm
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
