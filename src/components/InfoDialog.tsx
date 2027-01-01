import type { ReactNode, RefObject } from 'react';

interface InfoDialogProps {
  dialog: RefObject<HTMLDialogElement>;
  title: string;
  onClose?: () => void;
  children: ReactNode;
}

/** A native modal: the browser traps focus, closes on Escape and returns focus. */
export function InfoDialog({ dialog, title, onClose, children }: Readonly<InfoDialogProps>) {
  return (
    <dialog
      ref={dialog}
      className="dialog blueprint info-dialog"
      aria-label={title}
      onClose={onClose}
    >
      <i className="corner tl" />
      <i className="corner tr" />
      <i className="corner bl" />
      <i className="corner br" />
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
