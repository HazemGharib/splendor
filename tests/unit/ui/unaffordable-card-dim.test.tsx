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
  it('applies grayscale to unaffordable art layer only and keeps interaction', async () => {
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
    expect(artLayer).toHaveClass('grayscale');
    expect(artLayer?.querySelector('.gem-illu')).toBeNull();
    const costGem = unaffordable.querySelector('.cost-gem');
    expect(costGem).toBeTruthy();
    expect(artLayer?.contains(costGem ?? null)).toBe(false);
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
    expect(affordableArtLayer).not.toHaveClass('grayscale');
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
    const suppressedArtLayer = suppressed.querySelector('[data-card-art-layer]');
    expect(suppressedArtLayer).not.toHaveClass('grayscale');
  });
});
