import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createClient, type SanityClient } from '@sanity/client';
import {
  albumSchema,
  contentSnapshotSchema,
  coreContentSchema,
  newsPostSchema,
  siteIndexSchema,
  videoSchema,
} from '../src/app/core/content/content.schema';
import { loadLocalEnv } from './load-env';
import { splitSnapshot } from '../src/shared/content-split';
import { quarantine, tooManyFailures } from '../src/shared/quarantine';
import {
  ALBUMS_QUERY,
  CORE_QUERY,
  mapSanityResult,
  NEWS_QUERY,
  VIDEOS_QUERY,
  type SanityRaw,
} from '../src/shared/sanity-mapper';
import { feedUrl, parseLatestVideos } from '../src/shared/youtube-feed';

/**
 * Build-time content step.
 *  - With SANITY_PROJECT_ID set: read Sanity (public dataset, CDN) in slices and validate it.
 *  - Without it: validate the offline seed, so a fresh clone builds with zero setup.
 * Then split the result into a small bundled "core" plus paged JSON chunks (see content-split.ts).
 *
 * Failure policy: the site-wide singletons (settings, home, history) must be valid or the build
 * stops. Individual list items (one news post, one album, one video) are skipped and reported, so
 * one editor's typo cannot block everyone else's publish.
 */

loadLocalEnv();

const ROOT = process.cwd();
const CORE_OUTPUT = join(ROOT, 'src', 'content', 'content.json');
const INDEX_OUTPUT = join(ROOT, 'src', 'content', 'site-index.json');
const DATA_DIR = join(ROOT, 'public', 'data');
const SEED = process.env['CONTENT_SEED'] ?? join(ROOT, 'content', 'content.seed.json');
const SLICE = { news: 100, albums: 20, videos: 200 } as const;

async function fetchSlices(
  client: SanityClient,
  query: string,
  size: number,
): Promise<Record<string, unknown>[]> {
  const all: Record<string, unknown>[] = [];
  for (let from = 0; ; from += size) {
    const slice = await client.fetch<Record<string, unknown>[]>(query, { from, to: from + size });
    all.push(...slice);
    if (slice.length < size) {
      return all;
    }
  }
}

async function readFromSanity(projectId: string): Promise<unknown> {
  const client = createClient({
    projectId,
    dataset: process.env['SANITY_DATASET'] ?? 'production',
    apiVersion: '2025-01-01',
    useCdn: true,
  });
  const raw: SanityRaw = {
    core: await client.fetch<Record<string, unknown>>(CORE_QUERY),
    albums: await fetchSlices(client, ALBUMS_QUERY, SLICE.albums),
    news: await fetchSlices(client, NEWS_QUERY, SLICE.news),
    videos: await fetchSlices(client, VIDEOS_QUERY, SLICE.videos),
  };
  const mapped = mapSanityResult(raw, new Date().toISOString()) as { videos: unknown[] };
  const dropped = raw.videos.length - mapped.videos.length;
  if (dropped > 0) {
    console.warn(`Skipped ${dropped} video(s) whose YouTube link could not be read.`);
  }
  return mapped;
}

/** Channel id is public (it is in the channel URL). Override with YOUTUBE_CHANNEL_ID if it is wrong. */
const DEFAULT_CHANNEL_ID = 'UCbdqECjlEKXvR-CQXEZzXSQ';

/** Best effort fallback when nobody has added videos in the CMS yet. Never fails the build. */
async function readFeedVideos(): Promise<unknown[]> {
  const channelId = process.env['YOUTUBE_CHANNEL_ID'] ?? DEFAULT_CHANNEL_ID;
  try {
    const response = await fetch(feedUrl(channelId), { signal: AbortSignal.timeout(8000) });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return parseLatestVideos(await response.text(), 15);
  } catch (error) {
    console.warn(`YouTube feed not used (${String(error)}).`);
    return [];
  }
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value));
}

async function main(): Promise<void> {
  const projectId = process.env['SANITY_PROJECT_ID'];
  const source = projectId ? 'Sanity' : 'offline seed';
  const base = (
    projectId ? await readFromSanity(projectId) : JSON.parse(readFileSync(SEED, 'utf8'))
  ) as Record<string, unknown[]>;

  const news = quarantine(newsPostSchema, base['news'] ?? [], 'News post');
  const albums = quarantine(albumSchema, base['albums'] ?? [], 'Album');
  const videos = quarantine(videoSchema, base['videos'] ?? [], 'Video');
  const problems = [...news.problems, ...albums.problems, ...videos.problems];
  problems.forEach((problem) => console.warn(`! ${problem}`));
  for (const [label, items, result] of [
    ['news', base['news'], news],
    ['albums', base['albums'], albums],
    ['videos', base['videos'], videos],
  ] as const) {
    const total = items?.length ?? 0;
    if (tooManyFailures(total, result.problems.length)) {
      fail(
        `Too many invalid ${label} (${result.problems.length} of ${total}): likely a schema change.`,
      );
    }
  }

  let videoList = videos.valid;
  if (videoList.length === 0) {
    videoList = quarantine(videoSchema, await readFeedVideos(), 'Video').valid;
  }

  const parsed = contentSnapshotSchema.safeParse({
    ...base,
    news: news.valid,
    albums: albums.valid,
    videos: videoList,
  });
  if (!parsed.success) {
    console.error(`Content from ${source} failed validation:`);
    for (const issue of parsed.error.issues) {
      console.error(`  ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }

  const { core, index, files } = splitSnapshot(parsed.data);
  coreContentSchema.parse(core);
  siteIndexSchema.parse(index);

  rmSync(DATA_DIR, { recursive: true, force: true });
  for (const [path, value] of files) {
    writeJson(join(DATA_DIR, path), value);
  }
  writeJson(CORE_OUTPUT, core);
  writeJson(INDEX_OUTPUT, index);

  console.log(
    `Content ready from ${source}: ${core.totals.news} posts, ${core.totals.photos} photos in ` +
      `${core.albums.length} albums, ${core.totals.videos} videos, ${core.leaders.length} leaders, ${core.coordinators.length} coordinators ` +
      `(${files.size} data files${problems.length ? `, ${problems.length} item(s) skipped` : ''}).`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
