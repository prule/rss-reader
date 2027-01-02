import { useEffect, useRef, type ReactNode } from 'react';
import { InfoDialog } from './InfoDialog';

interface ConfirmDialogProps {
  title: string;
  /** The label of the button that goes ahead. */
  action: string;
  /** False until the question can say what will be lost. */
  ready: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** Asks before something that can't be undone. Mount it to open it. */
export function ConfirmDialog(props: Readonly<ConfirmDialogProps>) {
  const { title, action, ready, onConfirm, onClose, children } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    cancel.current?.focus();
  }, []);

  return (
    <InfoDialog dialog={dialog} title={title} onClose={onClose}>
      <p className="confirm-detail">{ready && children}</p>
      {/* The action is on the left: on a phone this can open under a finger on the right. */}
      <div className="dialog-actions confirm-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!ready}
          onClick={() => {
            onConfirm();
            dialog.current?.close();
          }}
        >
          {action}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          ref={cancel}
          onClick={() => dialog.current?.close()}
        >
          Cancel
        </button>
      </div>
    </InfoDialog>
  );
}
