import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DevelopmentCardComponent } from '../../../src/components/game/Card/DevelopmentCard';
import type { DevelopmentCard } from '../../../src/models/Card';

const card: DevelopmentCard = {
  id: 'dim-card-1',
  level: 1,
  prestige: 1,
  bonus: 'ruby',
  cost: { emerald: 2, sapphire: 1 },
};

describe('unaffordable card dimming', () => {
  it('applies dim style only to unaffordable cards and keeps click interaction', async () => {
    const onOpenMenu = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(
      <DevelopmentCardComponent card={card} affordable={false} onOpenMenu={onOpenMenu} />
    );

    const unaffordable = screen.getByRole('button', {
      name: /Level 1 card, 1 prestige, ruby bonus — open Buy or Reserve/i,
    });
    expect(unaffordable).toHaveClass('card-unaffordable-dim');
    const artLayer = unaffordable.querySelector('[data-card-art-layer]');
    expect(artLayer).toHaveClass('opacity-[0.55]');
    expect(artLayer).toHaveClass('saturate-[0.6]');
    await user.click(unaffordable);
    expect(onOpenMenu).toHaveBeenCalledTimes(1);

    const onOpenMenu2 = vi.fn();
    rerender(
      <DevelopmentCardComponent card={card} affordable onOpenMenu={onOpenMenu2} />
    );
    const affordable = screen.getByRole('button', {
      name: /Level 1 card, 1 prestige, ruby bonus — open Buy or Reserve/i,
    });
    expect(affordable).not.toHaveClass('card-unaffordable-dim');
    const affordableArtLayer = affordable.querySelector('[data-card-art-layer]');
    expect(affordableArtLayer).not.toHaveClass('opacity-[0.55]');
    expect(affordableArtLayer).not.toHaveClass('saturate-[0.6]');
    await user.click(affordable);
    expect(onOpenMenu2).toHaveBeenCalledTimes(1);

    rerender(
      <DevelopmentCardComponent
        card={card}
        affordable={false}
        suppressUnaffordableDim
        onOpenMenu={onOpenMenu2}
      />
    );
    const suppressed = screen.getByRole('button', {
      name: /Level 1 card, 1 prestige, ruby bonus — open Buy or Reserve/i,
    });
    expect(suppressed).not.toHaveClass('card-unaffordable-dim');
  });
});
