import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CardGrid } from '../../../src/components/game/Card/CardGrid';
import type { DevelopmentCard } from '../../../src/models/Card';

const matchMediaMock = (matches: boolean) =>
  vi.fn().mockImplementation(() => ({
    matches,
    media: '(min-width: 768px)',
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));

const levelOneCard: DevelopmentCard = {
  id: 'card-l1-1',
  level: 1,
  cost: { emerald: 1, diamond: 2 },
  prestige: 0,
  bonus: 'emerald',
};

describe('CardGrid deck interactions', () => {
  it('reserving from the deck does not collapse the level row', async () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: matchMediaMock(false),
    });

    const user = userEvent.setup();
    const onReserveBlind = vi.fn();

    render(
      <CardGrid
        cards={[levelOneCard]}
        deckCount={5}
        level={1}
        onReserveBlind={onReserveBlind}
      />
    );

    const rowToggle = screen.getByRole('button', { name: /collapse level 1 card row/i });
    expect(rowToggle).toHaveAttribute('aria-expanded', 'true');

    const deckButton = screen.getByRole('button', {
      name: /reserve top level 1 card \(face-down\)/i,
    });
    await user.click(deckButton);

    expect(onReserveBlind).toHaveBeenCalledTimes(1);
    expect(rowToggle).toHaveAttribute('aria-expanded', 'true');
  });
});
