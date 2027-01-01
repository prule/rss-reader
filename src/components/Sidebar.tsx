import { useState, type DragEvent } from 'react';
import { useStore } from '../store/store';
import { flatten } from '../store/selectors';
import { useCounts, useNodes, useUnreadFor } from '../hooks/useLibrary';
import * as actions from '../store/actions';
import type { LibraryNode } from '../types';
import { DeleteFeedDialog } from './DeleteFeedDialog';
import {
  IconAll,
  IconBookmark,
  IconChevron,
  IconDelete,
  IconFeed,
  IconFolder,
  IconRename,
  IconUnread,
} from './icons';

const SEL_BG = 'color-mix(in srgb, var(--color-accent) 22%, transparent)';
const DROP_BG = 'color-mix(in srgb, var(--color-accent) 12%, transparent)';
const HOVER_BG = 'color-mix(in srgb, var(--color-text) 6%, transparent)';
const MUTED = 'color-mix(in srgb, var(--color-text) 55%, transparent)';

export function Sidebar() {
  const s = useStore();
  const nodes = useNodes() ?? [];
  const counts = useCounts();
  const rows = flatten(nodes);
  const [deleting, setDeleting] = useState<LibraryNode | null>(null);

  // Only a feed takes entries with it; a folder's contents move up a level.
  const requestDelete = (n: LibraryNode) => {
    if (n.type === 'feed') setDeleting(n);
    else void actions.deleteNode(n.id);
  };

  const dragData = (e: DragEvent) => e.dataTransfer.getData('text/plain') || s.dragId;

  return (
    <nav
      className="sidebar"
      aria-label="Library"
      onDragOver={(e) => {
        e.preventDefault();
        s.setDropRoot(true);
      }}
      onDrop={(e) => {
        e.preventDefault();
        void actions.moveNode(nodes, dragData(e), null);
      }}
    >
      <div className="side-heading">Library</div>

      <div
        className="side-row"
        onClick={s.selectAll}
        style={{ background: s.sel.kind === 'all' ? SEL_BG : 'transparent' }}
      >
        <IconAll />
        <span className="grow">All Entries</span>
        <span className="count-muted">{counts?.all ?? ''}</span>
      </div>
      <div
        className="side-row"
        onClick={s.selectUnread}
        style={{ background: s.sel.kind === 'unread' ? SEL_BG : 'transparent' }}
      >
        <IconUnread />
        <span className="grow">Unread</span>
        <span className="count-accent">{counts?.unread ?? ''}</span>
      </div>
      <div
        className="side-row"
        onClick={s.selectBookmarks}
        style={{ background: s.sel.kind === 'bookmarks' ? SEL_BG : 'transparent' }}
      >
        <IconBookmark />
        <span className="grow">Bookmarks</span>
        <span className="count-muted">{counts?.marked ?? ''}</span>
      </div>

      <div className="side-heading" style={{ paddingTop: 'var(--space-4)' }}>
        Feeds
      </div>

      {rows.map(({ node: n, depth }) => (
        <TreeRow
          key={n.id}
          node={n}
          depth={depth}
          nodes={nodes}
          dragData={dragData}
          onDelete={requestDelete}
        />
      ))}

      <div
        className={`root-drop${s.dropRoot ? ' active' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          s.setDropRoot(true);
        }}
        onDrop={(e) => {
          e.preventDefault();
          void actions.moveNode(nodes, dragData(e), null);
        }}
      />

      {deleting && <DeleteFeedDialog feed={deleting} onClose={() => setDeleting(null)} />}
    </nav>
  );
}

interface TreeRowProps {
  node: LibraryNode;
  depth: number;
  nodes: LibraryNode[];
  dragData: (e: DragEvent) => string | null;
  onDelete: (node: LibraryNode) => void;
}

function rowBackground(selected: boolean, dropping: boolean, hovered: boolean): string {
  if (selected) return SEL_BG;
  if (dropping) return DROP_BG;
  return hovered ? HOVER_BG : 'transparent';
}

/** A node's arrow, which only a folder uses, and its icon. */
function NodeMark({ node: n }: Readonly<{ node: LibraryNode }>) {
  return (
    <>
      <span
        className="tree-chev"
        data-testid={`chev-${n.id}`}
        onClick={(e) => {
          e.stopPropagation();
          if (n.type === 'folder') void actions.toggleCollapse(n.id);
        }}
        style={{
          color: n.type === 'folder' ? MUTED : 'transparent',
          transform: n.type === 'folder' && !n.collapsed ? 'rotate(90deg)' : 'rotate(0deg)',
        }}
      >
        <IconChevron />
      </span>

      {n.type === 'folder' ? (
        <span style={{ display: 'flex', color: 'var(--color-accent-700)', flex: 'none' }}>
          <IconFolder />
        </span>
      ) : (
        <span style={{ display: 'flex', color: MUTED, flex: 'none' }}>
          <IconFeed />
        </span>
      )}
    </>
  );
}

/** One tree row. Split out so each row's unread badge is its own live query. */
function TreeRow({ node: n, depth, nodes, dragData, onDelete }: Readonly<TreeRowProps>) {
  const s = useStore();
  const unread = useUnreadFor(nodes, n.id);
  const selected =
    (s.sel.kind === 'node' && s.sel.id === n.id) ||
    (s.sel.kind === 'filtered' && s.sel.feedId === n.id);
  const hovered = s.hoverId === n.id;
  const renaming = s.renamingId === n.id;
  const bg = rowBackground(selected, s.dropId === n.id, hovered);

  return (
    <div
      className={`tree-row${selected ? ' selected' : ''}`}
      draggable
      data-testid={`node-${n.id}`}
      onClick={() => s.selectNode(n.id)}
      onMouseEnter={() => s.setHover(n.id)}
      onMouseLeave={() => s.hoverId === n.id && s.setHover(null)}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', n.id);
        s.setDrag(n.id);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        s.setDrop(n.id);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void actions.moveNode(nodes, dragData(e), n.id);
      }}
      onDragEnd={s.endDrag}
      style={{
        paddingLeft: 10 + depth * 14,
        background: bg,
        boxShadow: s.dropId === n.id ? 'inset 0 0 0 1px var(--color-accent)' : 'none',
        opacity: s.dragId === n.id ? 0.4 : 1,
      }}
    >
      <NodeMark node={n} />

      {renaming ? (
        <input
          className="rename-input"
          aria-label="Rename"
          autoFocus
          value={s.renameValue}
          onFocus={(e) => e.target.select()}
          onChange={(e) => s.setRenameValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            if (e.key === 'Escape') s.cancelRename();
          }}
          onBlur={() => void actions.commitRename()}
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <span className="tree-name" style={{ fontWeight: selected ? 600 : 400 }}>
          {n.name}
        </span>
      )}

      <span className="tree-actions" style={{ opacity: hovered && !renaming ? 1 : 0 }}>
        <button
          className="icon-btn"
          title="Rename"
          aria-label={`Rename ${n.name}`}
          onClick={(e) => {
            e.stopPropagation();
            s.startRename(n.id, n.name);
          }}
        >
          <IconRename />
        </button>
        <button
          className="icon-btn"
          title="Delete"
          aria-label={`Delete ${n.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onDelete(n);
          }}
        >
          <IconDelete />
        </button>
      </span>

      <span
        className="tree-badge"
        style={{ color: unread > 0 ? 'var(--color-accent-800)' : 'transparent' }}
      >
        {unread > 0 ? unread : ''}
      </span>
    </div>
  );
}
