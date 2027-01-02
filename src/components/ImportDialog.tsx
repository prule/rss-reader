import { useEffect, useRef } from 'react';
import { useLibrarySize } from '../hooks/useLibrary';
import { entries, feeds } from '../lib/counts';
import type { ChosenFile } from '../lib/importers';
import { feedCount } from '../store/selectors';
import type { LibraryData } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { IncludingBookmarks } from './IncludingBookmarks';
import { InfoDialog } from './InfoDialog';

interface ImportDialogProps {
  file: ChosenFile;
  onConfirm: (data: LibraryData) => void;
  onClose: () => void;
}

/** Asks before a file replaces the library, or says why it can't. Mount it to open it. */
export function ImportDialog({ file, onConfirm, onClose }: Readonly<ImportDialogProps>) {
  const held = useLibrarySize();

  if ('reason' in file) return <Refusal name={file.name} reason={file.reason} onClose={onClose} />;

  const { name, data } = file;
  return (
    <ConfirmDialog
      title="Replace your library?"
      action="Replace library"
      ready={held !== undefined}
      onConfirm={() => onConfirm(data)}
      onClose={onClose}
    >
      {held && (
        <>
          Importing <strong>{name}</strong> deletes your {feeds(held.feeds)} and{' '}
          {entries(held.entries)}
          <IncludingBookmarks marked={held.marked} />. The file has {feeds(feedCount(data.nodes))}{' '}
          and {entries(data.entries.length)} to put in their place. It can’t be undone.
        </>
      )}
    </ConfirmDialog>
  );
}

interface RefusalProps {
  name: string;
  reason: string;
  onClose: () => void;
}

function Refusal({ name, reason, onClose }: Readonly<RefusalProps>) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <InfoDialog dialog={dialog} title="This file can’t be imported" onClose={onClose}>
      <p className="confirm-detail">
        <strong>{name}</strong> was refused, and your library has not changed. {reason}
      </p>
      <div className="dialog-actions">
        <button type="button" className="btn btn-primary" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
    </InfoDialog>
  );
}
