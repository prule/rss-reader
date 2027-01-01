import { describe, expect, it } from 'vitest';
import { httpUrl, sanitizeHtml, toSnippet } from './sanitize';

describe('sanitizeHtml', () => {
  it('strips scripts and inline event handlers', () => {
    const dirty = '<p>ok</p><script>alert(1)</script><img src=x onerror="alert(1)">';
    const clean = sanitizeHtml(dirty);
    expect(clean).toContain('<p>ok</p>');
    expect(clean).not.toContain('<script');
    expect(clean.toLowerCase()).not.toContain('onerror');
  });

  it('drops javascript: hrefs', () => {
    const clean = sanitizeHtml('<a href="javascript:alert(1)">x</a>');
    expect(clean.toLowerCase()).not.toContain('javascript:');
  });

  it('keeps safe formatting', () => {
    const clean = sanitizeHtml('<p><strong>Bold</strong> and <a href="https://x.com">link</a></p>');
    expect(clean).toContain('<strong>Bold</strong>');
    expect(clean).toContain('href="https://x.com"');
  });

  it('makes links open in a new tab without opener access', () => {
    const clean = sanitizeHtml('<a href="https://x.com" target="_self">link</a>');
    expect(clean).toContain('target="_blank"');
    expect(clean).toContain('rel="noopener noreferrer"');
  });

  it('lets a keyboard reach code and tables, which may scroll', () => {
    expect(sanitizeHtml('<pre>x</pre>')).toBe('<pre tabindex="0">x</pre>');
    expect(sanitizeHtml('<table></table>')).toContain('tabindex="0"');
  });

  it('toSnippet strips tags and truncates', () => {
    expect(toSnippet('<p>Hello <b>world</b></p>')).toBe('Hello world');
    const long = '<p>' + 'a'.repeat(500) + '</p>';
    expect(toSnippet(long).endsWith('…')).toBe(true);
    expect(toSnippet(long).length).toBeLessThanOrEqual(220);
  });
});

describe('httpUrl', () => {
  it.each(['https://x.com/a?b=1', 'http://x.com', 'HTTPS://x.com/a'])('keeps %s', (url) => {
    expect(httpUrl(url)).toBe(url);
  });

  it.each([
    'javascript:alert(1)',
    ' JaVaScRiPt:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'file:///etc/passwd',
    '/relative/path',
    '',
    null,
  ])('rejects %j', (url) => {
    expect(httpUrl(url)).toBeNull();
  });
});
