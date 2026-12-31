import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppInfo } from './AppInfo';
import type { sendFeedback } from '../lib/feedback';
import { useStore } from '../store/store';

const send = vi.fn<typeof sendFeedback>();
const messageField = () => screen.getByLabelText('Message');

async function openFeedback() {
  render(<AppInfo send={send} />);
  await userEvent.click(screen.getByRole('button', { name: 'Send feedback…' }));
}

beforeEach(() => {
  send.mockReset().mockResolvedValue();
  useStore.setState({ toast: '' });
});

describe('About', () => {
  it('shows the version, the build and a link to the source', async () => {
    render(<AppInfo />);
    await userEvent.click(screen.getByRole('button', { name: 'About' }));
    const about = within(screen.getByRole('dialog', { name: 'About RSS Reader' }));
    expect(about.getByText(__APP_VERSION__)).toBeInTheDocument();
    expect(about.getByText(__APP_BUILD__)).toBeInTheDocument();
    expect(about.getByRole('link')).toHaveAttribute('href', 'https://github.com/prule/rss-reader');
  });
});

describe('Send feedback', () => {
  it('sends the message, closes and says so', async () => {
    await openFeedback();
    await userEvent.type(messageField(), '  Love it ');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(send).toHaveBeenCalledExactlyOnceWith('Love it', '');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(useStore.getState().toast).toBe('Feedback sent — thank you');
    expect(messageField()).toHaveValue('');
  });

  it('asks for a message when it is blank', async () => {
    await openFeedback();
    await userEvent.type(messageField(), '   ');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Write a message first');
  });

  it('keeps the text when it could not be sent', async () => {
    send.mockRejectedValue(new TypeError('Failed to fetch'));
    await openFeedback();
    await userEvent.type(messageField(), 'Love it');
    await userEvent.type(screen.getByLabelText('Email (optional)'), 'me@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("couldn't be sent");
    expect(screen.getByRole('dialog', { name: 'Send feedback' })).toBeInTheDocument();
    expect(messageField()).toHaveValue('Love it');
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
  });
});
