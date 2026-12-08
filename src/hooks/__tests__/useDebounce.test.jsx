import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebounce } from '../useDebounce';

describe('useDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('delays updating the debounced value until the timer elapses', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 350), {
      initialProps: { value: '' },
    });

    expect(result.current).toBe('');

    rerender({ value: 'key' });
    expect(result.current).toBe('');

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(result.current).toBe('');

    rerender({ value: 'keyboard' });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(result.current).toBe('');

    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(result.current).toBe('keyboard');
  });
});
