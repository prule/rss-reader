import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UpdatePrompt } from './UpdatePrompt';

describe('UpdatePrompt', () => {
  const reload = vi.fn();
  const dismiss = vi.fn();

  beforeEach(() => {
    reload.mockClear();
    dismiss.mockClear();
  });

  it('stays out of the way when no update is waiting', () => {
    render(<UpdatePrompt updateReady={false} reload={reload} dismiss={dismiss} />);
    expect(screen.queryByRole('button', { name: 'Reload' })).not.toBeInTheDocument();
  });

  it('prompts to reload once a new version is waiting', async () => {
    render(<UpdatePrompt updateReady reload={reload} dismiss={dismiss} />);
    expect(screen.getByText(/new version/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('can be dismissed without reloading', async () => {
    render(<UpdatePrompt updateReady reload={reload} dismiss={dismiss} />);

    await userEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(dismiss).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
  });
});
