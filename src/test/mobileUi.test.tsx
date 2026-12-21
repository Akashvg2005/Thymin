import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Home, Sparkles, Settings } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { BottomNav } from '../components/BottomNav';
import { AuthProvider } from '../contexts/AuthContext';
import { ThemeProvider } from '../contexts/ThemeContext';
import { AuthPage } from '../pages/AuthPage';

describe('Mobile-first BottomNav & interactive AuthPage', () => {
  it('marks the active tab with aria-current="page" inside BottomNav', () => {
    render(
      <MemoryRouter initialEntries={['/mind']}>
        <BottomNav
          items={[
            { to: '/', label: 'Today', icon: Home, end: true },
            { to: '/mind', label: 'Mind', icon: Sparkles },
            { to: '/settings', label: 'Settings', icon: Settings },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Mind' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Today' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('toggles password visibility, shows strength meter, and switches auth tabs', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <AuthProvider>
          <AuthPage />
        </AuthProvider>
      </ThemeProvider>,
    );

    const pwInput = screen.getByLabelText('Password');
    expect(pwInput).toHaveAttribute('type', 'password');

    await user.type(pwInput, 'CalmStrong99!');
    expect(screen.getByText(/Very strong/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Show password/i }));
    expect(pwInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('tab', { name: /Log in/i }));
    expect(
      screen.getByRole('heading', { name: /Welcome back/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Continue with Google/i }),
    ).toBeInTheDocument();
  });
});
