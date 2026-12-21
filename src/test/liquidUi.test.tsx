import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LiquidRing } from '../components/LiquidRing';
import { LiquidBackdrop } from '../components/LiquidBackdrop';
import { UiStyleSwitcher } from '../components/UiStyleSwitcher';

describe('Liquid UI components', () => {
  it('exposes the gauge value as an accessible image label', () => {
    render(<LiquidRing value={4} max={5} label="Mood" />);
    const gauge = screen.getByRole('img', { name: 'Mood: 4 of 5' });
    expect(gauge).toBeInTheDocument();
    expect(gauge).toHaveTextContent('4');
  });

  it('clamps out-of-range values so the fill never overflows the ring', () => {
    const { container } = render(<LiquidRing value={9} max={5} label="Energy" />);
    const fillGroup = container.querySelector('g[style*="translateY"]');
    expect(fillGroup).not.toBeNull();
    expect(fillGroup?.getAttribute('style')).toContain('translateY(0px)');
  });

  it('hides the decorative backdrop from assistive technology', () => {
    const { container } = render(
      <MemoryRouter>
        <LiquidBackdrop />
      </MemoryRouter>,
    );
    const root = container.firstElementChild;
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).toHaveClass('pointer-events-none');
  });

  it('switches between Liquid Glass and Classic UI styles accessibly', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<UiStyleSwitcher value="liquid" onChange={onChange} />);

    expect(screen.getByRole('radio', { name: /Liquid Glass/i })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.click(screen.getByRole('radio', { name: /Classic/i }));
    expect(onChange).toHaveBeenCalledWith('classic');
  });
});
