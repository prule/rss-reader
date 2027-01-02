import { useHeldBy } from '../hooks/useLibrary';
import * as actions from '../store/actions';
import type { LibraryNode } from '../types';
import { entries } from '../lib/counts';
import { ConfirmDialog } from './ConfirmDialog';
import { IncludingBookmarks } from './IncludingBookmarks';

interface DeleteFeedDialogProps {
  feed: LibraryNode;
  onClose: () => void;
}

/** Asks before a feed and its entries go. Mount it to open it. */
export function DeleteFeedDialog({ feed, onClose }: Readonly<DeleteFeedDialogProps>) {
  const held = useHeldBy(feed.id);

  return (
    <ConfirmDialog
      title="Delete this feed?"
      action="Delete feed"
      ready={held !== undefined}
      onConfirm={() => void actions.deleteNode(feed.id)}
      onClose={onClose}
    >
      {held && (
        <>
          This deletes <strong>{feed.name}</strong> and its {entries(held.entries)}
          <IncludingBookmarks marked={held.marked} />. It can’t be undone.
        </>
      )}
    </ConfirmDialog>
  );
}
