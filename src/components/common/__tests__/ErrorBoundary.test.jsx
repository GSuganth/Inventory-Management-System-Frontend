import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../ErrorBoundary';

function ExplodingComponent({ shouldThrow }) {
  if (shouldThrow) {
    throw new Error('Boom render failure');
  }
  return <div>Healthy content</div>;
}

describe('ErrorBoundary', () => {
  it('catches rendering errors and displays fallback UI with reset handler', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onReset = vi.fn();

    render(
      <ErrorBoundary onReset={onReset}>
        <ExplodingComponent shouldThrow />
      </ErrorBoundary>
    );

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText('Boom render failure')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Return to Dashboard' }));
    expect(onReset).toHaveBeenCalledTimes(1);

    consoleSpy.mockRestore();
  });
});
