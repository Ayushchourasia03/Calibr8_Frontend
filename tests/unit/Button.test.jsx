import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Banner, Status } from '@/components/ui';

describe('ui', () => {
  it('topic status is never colour alone', () => {
    render(<Status health="weak" />);
    expect(screen.getByText('Weak')).toBeInTheDocument();
  });
  it('danger banners are announced', () => {
    render(<Banner tone="danger">Payment failed</Banner>);
    expect(screen.getByRole('alert')).toHaveTextContent('Payment failed');
  });
});
