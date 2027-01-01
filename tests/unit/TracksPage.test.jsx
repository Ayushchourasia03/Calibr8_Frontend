import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { TracksPage } from '@/features/tracks/TracksPage';

const guest = vi.hoisted(() => ({ value: false }));
vi.mock('@/components/layout/AppShell', () => ({ useIsGuest: () => guest.value }));

afterEach(() => {
  vi.unstubAllGlobals();
  guest.value = false;
});

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}{location.search}</output>;
}

describe('company details dialog', () => {
  it('closes from the close button and removes the company query', () => {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    });

    render(
      <MemoryRouter initialEntries={['/tracks?company=accenture']}>
        <Routes>
          <Route path="/tracks" element={<><TracksPage /><LocationProbe /></>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/tracks');
    expect(screen.getByTestId('location')).not.toHaveTextContent('company=');
  });

  it('asks a signed-out visitor to log in instead of showing company details', () => {
    guest.value = true;
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    });

    render(
      <MemoryRouter initialEntries={['/tracks?company=accenture']}>
        <Routes>
          <Route path="/tracks" element={<TracksPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('dialog', { name: /log in to continue/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
  });
});
