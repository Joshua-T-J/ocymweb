import { feedUrl, parseLatestVideos } from './youtube-feed';

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
  <title>Stephanian Media</title>
  <entry>
    <id>yt:video:abcDEF12345</id>
    <yt:videoId>abcDEF12345</yt:videoId>
    <title>Perunal &amp; Rasa &quot;2026&quot;</title>
    <published>2026-11-20T10:30:00+00:00</published>
  </entry>
  <entry>
    <yt:videoId>zzzzzzzzzzz</yt:videoId>
    <title>Older</title>
    <published>2026-10-01T10:30:00+00:00</published>
  </entry>
</feed>`;

describe('parseLatestVideos', () => {
  it('returns entries in feed order with decoded entities', () => {
    expect(parseLatestVideos(FEED, 5)).toEqual([
      {
        id: 'abcDEF12345',
        title: 'Perunal & Rasa "2026"',
        publishedAt: '2026-11-20T10:30:00+00:00',
      },
      { id: 'zzzzzzzzzzz', title: 'Older', publishedAt: '2026-10-01T10:30:00+00:00' },
    ]);
  });

  it('honours the limit', () => {
    expect(parseLatestVideos(FEED, 1)).toHaveLength(1);
  });

  it('returns an empty list for an empty or malformed feed', () => {
    expect(parseLatestVideos('<feed></feed>', 3)).toEqual([]);
    expect(parseLatestVideos('<entry><yt:videoId>short</yt:videoId></entry>', 3)).toEqual([]);
  });

  it('skips ids that are not 11 URL-safe characters', () => {
    const bad = FEED.replace(/abcDEF12345/g, 'abc"><script>');
    expect(parseLatestVideos(bad, 5).map((v) => v.id)).toEqual(['zzzzzzzzzzz']);
  });

  it('builds an encoded feed url', () => {
    expect(feedUrl('UC a')).toBe('https://www.youtube.com/feeds/videos.xml?channel_id=UC%20a');
  });
});
