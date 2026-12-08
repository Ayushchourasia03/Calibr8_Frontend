import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { TracksPage } from '@/features/tracks/TracksPage';

afterEach(() => vi.unstubAllGlobals());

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
});
