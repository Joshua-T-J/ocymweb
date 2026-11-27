const ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = new Set(['www.youtube.com', 'youtube.com', 'm.youtube.com', 'music.youtube.com']);

/**
 * Extracts the 11-character video id from any ordinary YouTube link an editor might paste:
 * watch?v=, youtu.be/, /shorts/, /embed/, /live/. Returns null for anything else, so a pasted
 * link to another site (or a playlist/channel) is rejected rather than embedded.
 */
export function parseYoutubeId(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') {
    return null;
  }
  let candidate: string | null = null;
  if (url.hostname === 'youtu.be') {
    candidate = url.pathname.split('/')[1] ?? null;
  } else if (HOSTS.has(url.hostname)) {
    const [, kind, id] = url.pathname.split('/');
    candidate =
      kind === 'watch'
        ? url.searchParams.get('v')
        : ['shorts', 'embed', 'live'].includes(kind ?? '')
          ? (id ?? null)
          : null;
  }
  return candidate && ID.test(candidate) ? candidate : null;
}
