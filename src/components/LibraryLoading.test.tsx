import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LibraryLoading } from './LibraryLoading';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('suggests closing other windows only once loading is slow', () => {
  render(<LibraryLoading />);
  act(() => vi.advanceTimersByTime(4999));
  expect(screen.getByRole('status')).toHaveTextContent(/^Loading your library…$/);

  act(() => vi.advanceTimersByTime(1));
  expect(screen.getByRole('status')).toHaveTextContent(/close any other RSS Reader windows/i);
});
