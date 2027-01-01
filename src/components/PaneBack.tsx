import { useStore, type Pane } from '../store/store';
import { IconBack } from './icons';

/** The way back to the previous pane. Only a small screen shows it. */
export function PaneBack({ to }: Readonly<{ to: Pane }>) {
  const showPane = useStore((s) => s.showPane);
  return (
    <button
      type="button"
      className="btn btn-ghost pane-back"
      aria-label={`Back to ${to}`}
      onClick={() => showPane(to)}
    >
      <IconBack />
      {to}
    </button>
  );
}
