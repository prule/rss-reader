import { useEffect, useState } from 'react';

const SLOW_AFTER = 5000;

/**
 * Shown until the library is read. An old window can hold up a database upgrade
 * for as long as it stays open. This goes by time because browsers fire
 * IndexedDB's `blocked` event for the first attempt only, not after a reload.
 */
export function LibraryLoading() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setSlow(true), SLOW_AFTER);
    return () => clearTimeout(id);
  }, []);

  return (
    <output className="db-state" data-testid="library-loading">
      <span className="db-state-detail">Loading your library…</span>
      {slow && (
        <span className="db-state-detail">
          This is taking longer than usual. Close any other RSS Reader windows or tabs so it can
          finish updating.
        </span>
      )}
    </output>
  );
}
