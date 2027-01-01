import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

function ThemeValue() {
  const { theme } = useTheme();
  return <output>{theme}</output>;
}

describe('theme defaults', () => {
  beforeEach(() => {
    localStorage.removeItem('calibr8.theme');
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is light on every page until the user picks a theme', () => {
    render(<ThemeProvider><ThemeValue /></ThemeProvider>);
    expect(screen.getByText('light')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('can be given another default', () => {
    render(<ThemeProvider defaultTheme="dark"><ThemeValue /></ThemeProvider>);
    expect(screen.getByText('dark')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('keeps an explicitly saved theme over the default', () => {
    localStorage.setItem('calibr8.theme', 'dark');
    render(<ThemeProvider defaultTheme="light"><ThemeValue /></ThemeProvider>);
    expect(screen.getByText('dark')).toBeInTheDocument();
  });
});
