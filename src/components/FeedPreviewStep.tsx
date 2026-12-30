import { useMemo, useState, type ReactNode } from 'react';
import {
  cycleFacet,
  emptyFeedFilters,
  facetState,
  hasActiveFilters,
  matchesFeedFilters,
  parseKeywordInput,
  type FacetCount,
  type FacetIncludeKey,
  type FacetMuteKey,
  type FacetState,
} from '../lib/feedFilters';
import type { FeedPreview } from '../lib/feeds';
import type { FeedFilters } from '../types';

interface FacetDimension {
  label: string;
  facets: FacetCount[];
  includeKey: FacetIncludeKey;
  muteKey: FacetMuteKey;
}

const CHIP_CLASS: Record<FacetState, string> = {
  off: 'chip',
  include: 'chip chip-include',
  mute: 'chip chip-mute',
};

const CHIP_PREFIX: Record<FacetState, string> = {
  off: '',
  include: '+ ',
  mute: '− ',
};

const CHIP_DESC: Record<FacetState, string> = {
  off: 'off, click to include',
  include: 'included, click to mute',
  mute: 'muted, click to clear',
};

interface FeedPreviewStepProps {
  preview: FeedPreview;
  initialTitle: string;
  filters: FeedFilters;
  busy: boolean;
  folderSelect: ReactNode;
  onChangeFilters: (filters: FeedFilters) => void;
  onBack: () => void;
  onSubscribe: (title: string) => void;
}

export function FeedPreviewStep({
  preview,
  initialTitle,
  filters,
  busy,
  folderSelect,
  onChangeFilters,
  onBack,
  onSubscribe,
}: Readonly<FeedPreviewStepProps>) {
  const [title, setTitle] = useState(initialTitle || preview.title);
  const [includeKwText, setIncludeKwText] = useState('');
  const [muteKwText, setMuteKwText] = useState('');

  const matchCount = useMemo(
    () => preview.items.filter((item) => matchesFeedFilters(item, filters)).length,
    [preview.items, filters],
  );

  const allDimensions: FacetDimension[] = [
    {
      label: 'Categories',
      facets: preview.analysis.categories,
      includeKey: 'includeCategories',
      muteKey: 'muteCategories',
    },
    {
      label: 'Authors',
      facets: preview.analysis.authors,
      includeKey: 'includeAuthors',
      muteKey: 'muteAuthors',
    },
    {
      label: 'URL sections',
      facets: preview.analysis.urlSections,
      includeKey: 'includeUrlSections',
      muteKey: 'muteUrlSections',
    },
    {
      label: 'Media types',
      facets: preview.analysis.mediaTypes,
      includeKey: 'includeMediaTypes',
      muteKey: 'muteMediaTypes',
    },
  ];
  const dimensions = allDimensions.filter((d) => d.facets.length > 0);

  const itemNoun = preview.analysis.itemCount === 1 ? 'item' : 'items';
  const filteredOut = preview.analysis.itemCount - matchCount;

  return (
    <>
      <div className="preview-head">
        <h4>Preview &amp; filter</h4>
        <span className="tag tag-outline preview-cadence" data-testid="preview-cadence">
          {preview.analysis.cadence.label} · {preview.analysis.itemCount} recent {itemNoun}
        </span>
      </div>

      <output className="preview-match-bar" data-testid="preview-match-summary">
        <span>
          Matching <strong>{matchCount}</strong> of {preview.analysis.itemCount} recent {itemNoun}
        </span>
        {filteredOut > 0 && <span className="preview-filtered-note">{filteredOut} filtered</span>}
      </output>

      <p className="discover-intro">
        Click a chip to include (+), click again to mute (−), or click a third time to clear.
        Filtered items are kept in a separate Filtered view for this feed.
      </p>

      <div className="preview-body">
        {dimensions.map((dim) => (
          <fieldset className="preview-group" key={dim.label}>
            <legend className="preview-group-label">{dim.label}</legend>
            <div className="chips">
              {dim.facets.map((facet) => {
                const state = facetState(filters, dim.includeKey, dim.muteKey, facet.value);
                return (
                  <button
                    key={facet.value}
                    type="button"
                    className={CHIP_CLASS[state]}
                    aria-label={`${dim.label} ${facet.value}: ${CHIP_DESC[state]}`}
                    aria-pressed={state !== 'off'}
                    onClick={() =>
                      onChangeFilters(cycleFacet(filters, dim.includeKey, dim.muteKey, facet.value))
                    }
                  >
                    {CHIP_PREFIX[state]}
                    {facet.value} ({facet.count})
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}

        <div className="preview-keywords">
          <label className="form-label">
            <span>Include keywords</span>
            <input
              aria-label="Include keywords"
              placeholder="e.g. rust, security"
              value={includeKwText}
              onChange={(e) => {
                const next = e.target.value;
                setIncludeKwText(next);
                onChangeFilters({ ...filters, includeKeywords: parseKeywordInput(next) });
              }}
            />
          </label>
          <label className="form-label">
            <span>Mute keywords</span>
            <input
              aria-label="Mute keywords"
              placeholder="e.g. sponsored, podcast"
              value={muteKwText}
              onChange={(e) => {
                const next = e.target.value;
                setMuteKwText(next);
                onChangeFilters({ ...filters, muteKeywords: parseKeywordInput(next) });
              }}
            />
          </label>
        </div>

        <div className="preview-meta-fields">
          <label className="form-label">
            <span>Title</span>
            <input
              aria-label="Title"
              value={title}
              placeholder="Auto-detected from the feed"
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          {folderSelect}
        </div>
      </div>

      <div className="dialog-actions">
        <button className="btn btn-secondary" onClick={onBack} disabled={busy}>
          Back
        </button>
        {hasActiveFilters(filters) && (
          <button
            className="btn btn-ghost"
            onClick={() => {
              setIncludeKwText('');
              setMuteKwText('');
              onChangeFilters(emptyFeedFilters());
            }}
            disabled={busy}
          >
            Clear filters
          </button>
        )}
        <button className="btn btn-primary" onClick={() => onSubscribe(title)} disabled={busy}>
          Subscribe
        </button>
      </div>
    </>
  );
}
