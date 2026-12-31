import { useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import { sendFeedback } from '../lib/feedback';
import { useStore } from '../store/store';

interface InfoDialogProps {
  dialog: RefObject<HTMLDialogElement>;
  title: string;
  children: ReactNode;
}

/** A native modal: the browser traps focus, closes on Escape and returns focus. */
function InfoDialog({ dialog, title, children }: Readonly<InfoDialogProps>) {
  return (
    <dialog ref={dialog} className="dialog blueprint info-dialog" aria-label={title}>
      <i className="corner tl" />
      <i className="corner tr" />
      <i className="corner bl" />
      <i className="corner br" />
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}

/** The About and Send feedback items, with their dialogs. */
export function AppInfo({ send = sendFeedback }: Readonly<{ send?: typeof sendFeedback }>) {
  const about = useRef<HTMLDialogElement>(null);
  const feedback = useRef<HTMLDialogElement>(null);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState('');
  const say = useStore((s) => s.say);

  // The form stays mounted while closed, so a draft survives until it is sent.
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = new FormData(form);
    const message = (fields.get('message') as string).trim();
    if (!message) {
      setProblem('Write a message first.');
      return;
    }
    setProblem('');
    setSending(true);
    try {
      await send(message, (fields.get('email') as string).trim());
      form.reset();
      feedback.current?.close();
      say('Feedback sent — thank you');
    } catch {
      setProblem("Your feedback couldn't be sent. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button className="status-link" onClick={() => about.current?.showModal()}>
        About
      </button>
      <button className="status-link" onClick={() => feedback.current?.showModal()}>
        Send feedback…
      </button>

      <InfoDialog dialog={about} title="About RSS Reader">
        <dl className="about-list">
          <dt>Version</dt>
          <dd>{__APP_VERSION__}</dd>
          <dt>Build</dt>
          <dd>{__APP_BUILD__}</dd>
        </dl>
        <a href="https://github.com/prule/rss-reader" target="_blank" rel="noreferrer">
          Source on GitHub
        </a>
        <form method="dialog" className="dialog-actions">
          <button type="submit" className="btn btn-primary">
            Close
          </button>
        </form>
      </InfoDialog>

      <InfoDialog dialog={feedback} title="Send feedback">
        <form onSubmit={(e) => void submit(e)}>
          <p className="discover-intro">
            Goes to the developer through Google Forms, with the app’s version and build.
          </p>
          <div className="form-grid">
            <label className="form-label">
              <span>Message</span>
              <textarea name="message" rows={5} />
            </label>
            <label className="form-label">
              <span>Email (optional)</span>
              <input name="email" type="email" autoComplete="email" />
            </label>
          </div>
          {problem && (
            <p className="form-problem" role="alert">
              {problem}
            </p>
          )}
          <div className="dialog-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => feedback.current?.close()}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={sending}>
              {sending ? 'Sending…' : 'Send'}
            </button>
          </div>
        </form>
      </InfoDialog>
    </>
  );
}
