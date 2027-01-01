import { useEffect, useRef } from 'react';
import { useHeldBy } from '../hooks/useLibrary';
import * as actions from '../store/actions';
import type { LibraryNode } from '../types';
import { InfoDialog } from './InfoDialog';

const entries = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`;

interface DeleteFeedDialogProps {
  feed: LibraryNode;
  onClose: () => void;
}

/** Asks before a feed and its entries go. Mount it to open it. */
export function DeleteFeedDialog({ feed, onClose }: Readonly<DeleteFeedDialogProps>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const held = useHeldBy(feed.id);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    cancel.current?.focus();
  }, []);

  return (
    <InfoDialog dialog={dialog} title="Delete this feed?" onClose={onClose}>
      <p className="delete-detail">
        {held && (
          <>
            This deletes <strong>{feed.name}</strong> and its {entries(held.entries)}
            {held.marked > 0 && (
              <>
                , including <strong>{held.marked} bookmarked</strong>{' '}
                {held.marked === 1 ? 'entry' : 'entries'}
              </>
            )}
            . It can’t be undone.
          </>
        )}
      </p>
      {/* Delete is on the left: on a phone this opens under a finger on the right. */}
      <div className="dialog-actions delete-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!held}
          onClick={() => {
            void actions.deleteNode(feed.id);
            dialog.current?.close();
          }}
        >
          Delete feed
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
