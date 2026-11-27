import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createClient } from '@sanity/client';
import { contentSnapshotSchema } from '../src/app/core/content/content.schema';
import { feedUrl, parseLatestVideos } from '../src/shared/youtube-feed';
import { mapSanityResult, SANITY_QUERY } from '../src/shared/sanity-mapper';

/**
 * Build-time content step.
 *  - With SANITY_PROJECT_ID set: query Sanity (public dataset, CDN) and validate the result.
 *  - Without it: validate the offline seed, so a fresh clone builds with zero setup.
 * A validation failure stops the build, so a broken edit in the CMS can never reach production.
 */

const OUTPUT = join(process.cwd(), 'src', 'content', 'content.json');
const SEED = join(process.cwd(), 'content', 'content.seed.json');

async function readFromSanity(projectId: string): Promise<unknown> {
  const client = createClient({
    projectId,
    dataset: process.env['SANITY_DATASET'] ?? 'production',
    apiVersion: '2025-01-01',
    useCdn: true,
  });
  const raw = await client.fetch<Record<string, unknown>>(SANITY_QUERY);
  return mapSanityResult(raw, new Date().toISOString());
}

function readSeed(): unknown {
  return JSON.parse(readFileSync(SEED, 'utf8'));
}

/** Channel id is public (it is in the channel URL). Override with YOUTUBE_CHANNEL_ID if it is wrong. */
const DEFAULT_CHANNEL_ID = 'UCbdqECjlEKXvR-CQXEZzXSQ';

/** Best effort: a YouTube outage must never fail the build, so any problem returns undefined. */
async function readLatestVideos(): Promise<unknown[]> {
  const channelId = process.env['YOUTUBE_CHANNEL_ID'] ?? DEFAULT_CHANNEL_ID;
  try {
    const response = await fetch(feedUrl(channelId), { signal: AbortSignal.timeout(8000) });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return parseLatestVideos(await response.text(), 4);
  } catch (error) {
    console.warn(`Latest YouTube videos not updated (${String(error)}).`);
    return [];
  }
}

async function main(): Promise<void> {
  const projectId = process.env['SANITY_PROJECT_ID'];
  const source = projectId ? 'Sanity' : 'offline seed';
  const base = (projectId ? await readFromSanity(projectId) : readSeed()) as Record<
    string,
    unknown
  >;
  const fetched = await readLatestVideos();
  const latestVideos = fetched.length > 0 ? fetched : base['latestVideos'];
  const candidate = latestVideos ? { ...base, latestVideos } : base;

  const parsed = contentSnapshotSchema.safeParse(candidate);
  if (!parsed.success) {
    console.error(`Content from ${source} failed validation:`);
    for (const issue of parsed.error.issues) {
      console.error(`  ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }

  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify(parsed.data));
  const { news, albums, leaders } = parsed.data;
  console.log(
    `Content ready from ${source}: ${news.length} posts, ${albums.length} albums, ${leaders.length} leaders.`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
