import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Tabs } from '@/components/ui';
import { QuickCheck } from '@/features/attempts/QuickCheck';

describe('Tabs without a value (BUG-016)', () => {
  it('switches on its own', () => {
    render(<Tabs label="Demo" tabs={[{ id: 'a', label: 'One', content: 'first panel' }, { id: 'b', label: 'Two', content: 'second panel' }]} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Two' }));
    expect(screen.getByText('second panel')).toBeVisible();
  });
});

describe('strict quick check (UX-026)', () => {
  it('asks about a line of the code that was submitted', () => {
    const code = 'def solve(a):\n    # note\n    for price in prices:\n        pass\n';
    const { baseElement } = render(<QueryClientProvider client={new QueryClient()}><QuickCheck attemptId="strict:two-sum" code={code} onSkip={() => {}} onPassed={() => {}} /></QueryClientProvider>);
    expect(baseElement.textContent).toContain('for price in prices:');
  });
});
