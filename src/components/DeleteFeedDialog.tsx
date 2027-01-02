import { useHeldBy } from '../hooks/useLibrary';
import * as actions from '../store/actions';
import type { LibraryNode } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

const entries = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`;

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
          {held.marked > 0 && (
            <>
              , including <strong>{held.marked} bookmarked</strong>{' '}
              {held.marked === 1 ? 'entry' : 'entries'}
            </>
          )}
          . It can’t be undone.
        </>
      )}
    </ConfirmDialog>
  );
}
