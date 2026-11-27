/** Pure parser for a YouTube channel Atom feed. No dependencies, so it is trivially testable. */

export interface FeedVideo {
  readonly id: string;
  readonly title: string;
  readonly publishedAt: string;
}

const ENTITIES: Readonly<Record<string, string>> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
};

function decode(text: string): string {
  return text.replace(/&(?:amp|lt|gt|quot|apos|#39);/g, (entity) => ENTITIES[entity] ?? entity);
}

export function feedUrl(channelId: string): string {
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
}

function parseEntry(entry: string): FeedVideo | undefined {
  const id = /<yt:videoId>([A-Za-z0-9_-]{11})<\/yt:videoId>/.exec(entry)?.[1];
  const title = /<title>([\s\S]*?)<\/title>/.exec(entry)?.[1];
  const published = /<published>([^<]+)<\/published>/.exec(entry)?.[1];
  if (!id || !title || !published) {
    return undefined;
  }
  return { id, title: decode(title.trim()), publishedAt: published.trim() };
}

/** Returns up to `limit` newest videos (feed order), skipping malformed entries. */
export function parseLatestVideos(xml: string, limit: number): FeedVideo[] {
  const videos: FeedVideo[] = [];
  for (const match of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const video = parseEntry(match[1] ?? '');
    if (video) {
      videos.push(video);
    }
    if (videos.length >= limit) {
      break;
    }
  }
  return videos;
}
