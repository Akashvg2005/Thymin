import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { CrisisBanner } from '../components/CrisisBanner';

describe('Accessible core components', () => {
  it('switches themes via accessible radio buttons', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ThemeSwitcher value="calm" onChange={onChange} />);

    const nightRadio = screen.getByRole('radio', { name: /Night/i });
    const emberRadio = screen.getByRole('radio', { name: /Ember/i });
    expect(screen.getByRole('radio', { name: /Calm/i })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    await user.click(nightRadio);
    expect(onChange).toHaveBeenCalledWith('night');

    await user.click(emberRadio);
    expect(onChange).toHaveBeenCalledWith('ember');
  });

  it('shows regional crisis helplines inside CrisisBanner dialog', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <CrisisBanner
        open
        onClose={onClose}
        countryCode="IN"
        triggeredByNote
      />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Tele-MANAS/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Region/i), 'US');
    expect(screen.getByText(/988 Suicide/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Return to app/i }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
