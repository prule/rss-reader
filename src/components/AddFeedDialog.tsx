import { useStore } from '../store/store';
import { ancestors } from '../store/selectors';
import { useNodes } from '../hooks/useLibrary';
import {
  addFromInput,
  addSelectedFeeds,
  hostFrom,
  previewFeedUrl,
  previewFromInput,
  subscribeFeed,
  subscribeFromPreview,
  type FeedDeps,
} from '../lib/feeds';
import type { DiscoveredFeed } from '../lib/relay';
import { FeedPreviewStep } from './FeedPreviewStep';

type DiscoveryFallback =
  { kind: 'discovered'; candidates: DiscoveredFeed[] } | { kind: 'none-found' } | { kind: 'error' };

export function AddFeedDialog({ deps }: Readonly<{ deps?: FeedDeps }>) {
  const s = useStore();
  const nodes = useNodes() ?? [];
  if (!s.showAddFeed) return null;

  const folderOptions = [{ value: '', label: 'Top level' }].concat(
    nodes
      .filter((n) => n.type === 'folder')
      .map((n) => ({
        value: n.id,
        label: ancestors(nodes, n.id)
          .map((a) => a.name)
          .concat([n.name])
          .join(' / '),
      })),
  );

  const handleFallback = (result: DiscoveryFallback) => {
    if (result.kind === 'discovered') {
      s.showCandidates(result.candidates);
      return;
    }
    if (result.kind === 'none-found') {
      s.showNoneFound();
      return;
    }
    s.setDiscovering(false);
    s.say("Couldn't reach that site — check the URL or your connection");
  };

  // Input phase: classify the URL — subscribe if it's a feed, else discover.
  const submit = async () => {
    const { url, name, parent } = s.form;
    if (!url.trim() && !name.trim()) {
      s.closeAddFeed();
      return;
    }
    s.setDiscovering(true);
    const result = await addFromInput({ url, name, parent: parent || null }, deps);
    if (result.kind === 'subscribed' || result.kind === 'empty') {
      s.closeAddFeed();
      return;
    }
    handleFallback(result);
  };

  // Preview phase trigger: fetch & analyze the feed before subscribing.
  const previewInput = async () => {
    const { url, name, parent } = s.form;
    if (!url.trim()) return;
    s.setDiscovering(true);
    const result = await previewFromInput({ url, name, parent: parent || null }, deps);
    if (result.kind === 'preview') {
      s.showPreview(result.preview);
      return;
    }
    if (result.kind === 'empty') {
      s.setDiscovering(false);
      return;
    }
    handleFallback(result);
  };

  const previewCandidate = async (url: string, fallbackTitle: string) => {
    s.setDiscovering(true);
    const result = await previewFeedUrl(url, fallbackTitle, deps);
    if (!result.ok) {
      s.setDiscovering(false);
      s.say("Couldn't preview that feed — try adding it directly");
      return;
    }
    s.showPreview(result.preview);
  };

  const subscribePreview = async (title: string) => {
    if (!s.preview) return;
    s.setDiscovering(true);
    await subscribeFromPreview(s.preview, title, s.form.parent || null, s.previewFilters, deps);
    s.closeAddFeed();
  };

  // Choosing phase: add the checked feeds into the selected folder.
  const addSelected = () => {
    const chosen = s.candidates.filter((c) => s.selectedUrls.includes(c.url));
    if (chosen.length === 0) return;
    void addSelectedFeeds(chosen, s.form.parent || null, deps);
    s.closeAddFeed();
  };

  // None-found phase: subscribe to the entered URL as-is.
  const addAsIs = () => {
    void subscribeFeed({ url: s.form.url, name: s.form.name, parent: s.form.parent || null }, deps);
    s.closeAddFeed();
  };

  const folderSelect = (
    <label className="form-label">
      <span>Folder</span>
      <select
        aria-label="Folder"
        value={s.form.parent}
        onChange={(e) => s.setForm({ parent: e.target.value })}
      >
        {folderOptions.map((o) => (
          <option key={o.value || 'root'} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );

  const renderContent = () => {
    if (s.addPhase === 'preview' && s.preview) {
      return (
        <FeedPreviewStep
          key={s.preview.url}
          preview={s.preview}
          initialTitle={s.form.name}
          filters={s.previewFilters}
          busy={s.discovering}
          folderSelect={folderSelect}
          onChangeFilters={s.setPreviewFilters}
          onBack={s.backToInput}
          onSubscribe={(title) => void subscribePreview(title)}
        />
      );
    }

    if (s.addPhase === 'choosing') {
      return (
        <>
          <h2>Feeds found</h2>
          <p className="discover-intro">
            Select the feeds to add from {hostFrom(s.form.url) || 'this site'}.
          </p>
          <fieldset className="discover-list" aria-label="Discovered feeds">
            {s.candidates.map((c) => (
              <div className="discover-row" key={c.url}>
                <label className="discover-row-main">
                  <input
                    type="checkbox"
                    aria-label={c.title || c.url}
                    checked={s.selectedUrls.includes(c.url)}
                    onChange={() => s.toggleCandidate(c.url)}
                  />
                  <span className="discover-name" title={c.url}>
                    {c.title || hostFrom(c.url)}
                  </span>
                </label>
                <span className="tag tag-outline discover-type">{c.type}</span>
                <button
                  type="button"
                  className="btn btn-ghost discover-preview-btn"
                  disabled={s.discovering}
                  onClick={() => void previewCandidate(c.url, c.title || hostFrom(c.url))}
                >
                  Preview
                </button>
              </div>
            ))}
          </fieldset>
          <div className="form-grid" style={{ marginTop: 'var(--space-3)' }}>
            {folderSelect}
          </div>
          <div className="dialog-actions">
            <button className="btn btn-secondary" onClick={s.backToInput}>
              Back
            </button>
            <button
              className="btn btn-primary"
              onClick={addSelected}
              disabled={s.selectedUrls.length === 0 || s.discovering}
            >
              Add selected ({s.selectedUrls.length})
            </button>
          </div>
        </>
      );
    }

    if (s.addPhase === 'none') {
      return (
        <>
          <h2>No feeds found</h2>
          <p className="discover-intro">
            We couldn't find any feeds at {hostFrom(s.form.url) || 'that URL'}. You can add the URL
            as a feed anyway and refresh later.
          </p>
          <div className="dialog-actions">
            <button className="btn btn-secondary" onClick={s.backToInput}>
              Back
            </button>
            <button className="btn btn-primary" onClick={addAsIs}>
              Add URL anyway
            </button>
          </div>
        </>
      );
    }

    return (
      <>
        <h2>Add a feed</h2>
        <div className="form-grid">
          <label className="form-label">
            <span>Feed or site URL</span>
            <input
              autoFocus
              aria-label="Feed or site URL"
              value={s.form.url}
              placeholder="techcrunch.com or https://example.com/feed.xml"
              onChange={(e) => s.setForm({ url: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && void submit()}
            />
          </label>
          <label className="form-label">
            <span>Title</span>
            <input
              aria-label="Title"
              value={s.form.name}
              placeholder="Auto-detected from the feed"
              onChange={(e) => s.setForm({ name: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && void submit()}
            />
          </label>
          {folderSelect}
        </div>
        <div className="dialog-actions">
          <button className="btn btn-secondary" onClick={s.closeAddFeed} disabled={s.discovering}>
            Cancel
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => void previewInput()}
            disabled={s.discovering || !s.form.url.trim()}
          >
            Preview &amp; filter
          </button>
          <button
            className="btn btn-primary"
            onClick={() => void submit()}
            disabled={s.discovering}
          >
            {s.discovering ? 'Checking…' : 'Subscribe'}
          </button>
        </div>
      </>
    );
  };

  return (
    <div className="backdrop">
      <button
        type="button"
        className="backdrop-dismiss"
        aria-label="Close dialog"
        onClick={s.closeAddFeed}
      />
      <div
        className={`dialog blueprint${s.addPhase === 'preview' ? ' dialog-wide' : ''}`}
        role="dialog"
        aria-label="Add a feed"
      >
        <i className="corner tl" />
        <i className="corner tr" />
        <i className="corner bl" />
        <i className="corner br" />
        {renderContent()}
      </div>
    </div>
  );
}
