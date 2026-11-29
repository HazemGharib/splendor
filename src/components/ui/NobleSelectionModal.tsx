import { Noble } from '../../models/Noble';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
} from '../design-system/Modal';
import { NobleTile } from '../game/Noble/NobleTile';

interface NobleSelectionModalProps {
  nobles: Noble[];
  onSelect: (nobleId: string) => void;
}

export function NobleSelectionModal({ nobles, onSelect }: NobleSelectionModalProps) {
  return (
    <Modal open={nobles.length > 1}>
      <ModalContent
        className="max-h-[90vh] max-w-lg overflow-y-auto rounded-xl"
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <ModalHeader>
          <ModalTitle className="text-xl text-white">Choose a Noble</ModalTitle>
          <ModalDescription>
            You qualify for multiple nobles. Select one to visit this turn (only one noble per turn).
          </ModalDescription>
        </ModalHeader>

        <div className="flex flex-wrap justify-center gap-4 py-4">
          {nobles.map((noble) => (
            <NobleTile key={noble.id} noble={noble} onClick={() => onSelect(noble.id)} />
          ))}
        </div>
      </ModalContent>
    </Modal>
  );
}
