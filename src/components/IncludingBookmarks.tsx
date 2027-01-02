/** Says how many of the entries about to go are bookmarked, when any are. */
export function IncludingBookmarks({ marked }: Readonly<{ marked: number }>) {
  if (marked === 0) return null;
  return (
    <>
      , including <strong>{marked} bookmarked</strong> {marked === 1 ? 'entry' : 'entries'}
    </>
  );
}
