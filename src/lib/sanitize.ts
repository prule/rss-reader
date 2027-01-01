// HTML sanitization for untrusted feed content. Feed bodies are HTML from
// arbitrary sources and are an XSS vector, so every body is sanitized before it
// is set as markup (both at normalize time and defensively at render).
import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'p',
  'br',
  'b',
  'strong',
  'i',
  'em',
  'u',
  's',
  'sub',
  'sup',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'pre',
  'code',
  'figure',
  'figcaption',
  'img',
  'hr',
  'span',
  'table',
  'thead',
  'tbody',
  'tr',
  'td',
  'th',
];
const ALLOWED_ATTR = ['href', 'title', 'src', 'alt', 'colspan', 'rowspan'];

// Article links open in a new tab, so following one never navigates the reader away.
// Code and tables scroll sideways on a small screen, so a keyboard must reach them.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'PRE' || node.tagName === 'TABLE') {
    node.setAttribute('tabindex', '0');
  }
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

export function sanitizeHtml(dirty: string): string {
  return DOMPurify.sanitize(dirty ?? '', {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    // Drop javascript: and other dangerous URIs, and forbid inline event handlers.
    FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick'],
    ALLOW_DATA_ATTR: false,
  });
}

/** The URL if it is absolute http(s), else null: a feed can supply `javascript:` links. */
export function httpUrl(url: string | null): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

/** Plain-text preview derived from HTML: tags stripped, whitespace collapsed. */
export function toSnippet(html: string, max = 220): string {
  const text = sanitizeHtml(html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text;
}
