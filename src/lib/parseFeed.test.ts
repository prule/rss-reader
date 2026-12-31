import { describe, expect, it } from 'vitest';
import { FeedParseError, parseFeed } from './parseFeed';

const RSS = `<?xml version="1.0"?>
<rss version="2.0"
     xmlns:content="http://purl.org/rss/1.0/modules/content/"
     xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Packet Loss Weekly</title>
    <item>
      <title>Anycast is not a load balancer</title>
      <link>https://plw.dev/anycast</link>
      <guid>plw-anycast-1</guid>
      <dc:creator>noc@plw</dc:creator>
      <pubDate>Wed, 10 Sep 2025 12:00:00 GMT</pubDate>
      <content:encoded><![CDATA[<p>Anycast routes to the nearest announcement.</p><script>bad()</script>]]></content:encoded>
    </item>
  </channel>
</rss>`;

const ATOM = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Quanta Magazine</title>
  <entry>
    <title>A new proof tightens sphere packing</title>
    <link rel="alternate" href="https://quanta/sphere"/>
    <id>urn:quanta:sphere</id>
    <author><name>C. Oduya</name></author>
    <updated>2025-09-09T10:00:00Z</updated>
    <content type="html">&lt;p&gt;A small improvement.&lt;/p&gt;</content>
  </entry>
</feed>`;

describe('parseFeed', () => {
  it('parses RSS 2.0 with namespaced fields and sanitizes the body', () => {
    const feed = parseFeed(RSS);
    expect(feed.title).toBe('Packet Loss Weekly');
    expect(feed.items).toHaveLength(1);
    const item = feed.items[0]!;
    expect(item.title).toBe('Anycast is not a load balancer');
    expect(item.link).toBe('https://plw.dev/anycast');
    expect(item.sourceId).toBe('plw-anycast-1');
    expect(item.author).toBe('noc@plw');
    expect(item.publishedAt).toBe(Date.parse('Wed, 10 Sep 2025 12:00:00 GMT'));
    expect(item.body).toContain('<p>Anycast');
    expect(item.body).not.toContain('<script'); // sanitized
    expect(item.snippet).toContain('Anycast routes');
  });

  it('parses Atom 1.0', () => {
    const feed = parseFeed(ATOM);
    expect(feed.title).toBe('Quanta Magazine');
    const item = feed.items[0]!;
    expect(item.title).toContain('sphere packing');
    expect(item.link).toBe('https://quanta/sphere');
    expect(item.sourceId).toBe('urn:quanta:sphere');
    expect(item.author).toBe('C. Oduya');
    expect(item.publishedAt).toBe(Date.parse('2025-09-09T10:00:00Z'));
    expect(item.body).toContain('A small improvement');
  });

  it('decodes double-encoded HTML entities in titles and author', () => {
    const feed = parseFeed(`<?xml version="1.0"?>
<rss version="2.0"><channel>
  <title>Ben &amp;amp; Jerry&amp;#8217;s Blog</title>
  <item>
    <title>The iPhone 18 Pro&amp;#8217;s camera &amp;#8212; reviewed</title>
    <link>https://x/1</link><guid>g1</guid>
    <dc:creator xmlns:dc="http://purl.org/dc/elements/1.1/">Jos&amp;#233; Garc&amp;#237;a</dc:creator>
  </item>
</channel></rss>`);
    expect(feed.title).toBe('Ben & Jerry’s Blog');
    expect(feed.items[0]!.title).toBe('The iPhone 18 Pro’s camera — reviewed');
    expect(feed.items[0]!.author).toBe('José García');
  });

  it('leaves a single-encoded ampersand intact (no over-decoding)', () => {
    const feed = parseFeed(`<?xml version="1.0"?>
<rss version="2.0"><channel><title>T</title>
  <item><title>Tom &amp; Jerry</title><link>https://x/2</link><guid>g2</guid></item>
</channel></rss>`);
    expect(feed.items[0]!.title).toBe('Tom & Jerry');
  });

  it('falls back to link, then a content hash, for identity', () => {
    const noGuid = `<rss><channel><item><title>T</title><link>https://x/1</link></item></channel></rss>`;
    expect(parseFeed(noGuid).items[0]!.sourceId).toBe('https://x/1');
    const noLink = `<rss><channel><item><title>Only title</title></item></channel></rss>`;
    expect(parseFeed(noLink).items[0]!.sourceId).toBeTruthy();
  });

  it('drops an RSS link that is not http(s), keeping it as the identity', () => {
    const xml = `<rss><channel><item><title>T</title><link>javascript:alert(1)</link></item></channel></rss>`;
    const item = parseFeed(xml).items[0]!;
    expect(item.link).toBeNull();
    expect(item.sourceId).toBe('javascript:alert(1)');
  });

  it('drops an Atom link that is not http(s)', () => {
    const xml = ATOM.replace('https://quanta/sphere', 'javascript:alert(1)');
    expect(parseFeed(xml).items[0]!.link).toBeNull();
  });

  it('throws on malformed XML', () => {
    expect(() => parseFeed('<not-closed')).toThrow(FeedParseError);
  });

  it('throws on a well-formed non-feed document', () => {
    expect(() => parseFeed('<html><body>hi</body></html>')).toThrow(FeedParseError);
  });

  it('extracts deduplicated categories and normalized media types from RSS 2.0', () => {
    const xml = `<?xml version="1.0"?>
<rss version="2.0"
     xmlns:dc="http://purl.org/dc/elements/1.1/"
     xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Mixed Feed</title>
    <item>
      <title>Episode 12</title>
      <link>https://example.com/podcast/ep-12</link>
      <guid>ep-12</guid>
      <category>Podcast</category>
      <category>podcast</category>
      <category>Tech &amp;amp; AI</category>
      <dc:subject>Audio</dc:subject>
      <enclosure url="https://example.com/ep12.mp3" type="audio/mpeg; charset=utf-8" length="1234"/>
      <media:content url="https://example.com/clip.mp4" medium="video" type="video/mp4"/>
      <media:thumbnail url="https://example.com/thumb.jpg"/>
    </item>
  </channel>
</rss>`;
    const item = parseFeed(xml).items[0]!;
    expect(item.categories).toEqual(['Podcast', 'Tech & AI', 'Audio']);
    expect(item.mediaTypes).toEqual(['audio', 'video', 'image']);
  });

  it('extracts categories and enclosure media types from Atom 1.0', () => {
    const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Atom Feed</title>
  <entry>
    <title>Whitepaper</title>
    <link rel="alternate" href="https://example.com/papers/1"/>
    <link rel="enclosure" type="application/pdf" href="https://example.com/papers/1.pdf"/>
    <link rel="enclosure" type="audio/ogg" href="https://example.com/papers/1.ogg"/>
    <id>urn:paper:1</id>
    <category term="research" label="Research"/>
    <category term="systems"/>
    <category term="RESEARCH"/>
  </entry>
</feed>`;
    const item = parseFeed(xml).items[0]!;
    expect(item.categories).toEqual(['Research', 'systems']);
    expect(item.mediaTypes).toEqual(['application/pdf', 'audio']);
  });
});
