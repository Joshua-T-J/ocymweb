import { createClient, type SanityClient } from '@sanity/client';
import { existsSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { contentSnapshotSchema } from '../src/app/core/content/content.schema';
import { loadLocalEnv } from './load-env';
import { collectImageUrls, DocumentBuilder, type ImageAssetIds } from '../src/shared/sanity-import';

/**
 * One-off import of `content/content.seed.json` (and the pictures in `public/`) into Sanity.
 *
 *   npm run import:sanity -- --dry-run          check everything, write nothing (no token needed)
 *   npm run import:sanity                       import into an EMPTY dataset
 *   npm run import:sanity -- --overwrite        replace documents that already exist (loses edits!)
 *   npm run import:sanity -- --include-samples  also import the "Sample:" placeholder news posts
 *
 * Needs SANITY_PROJECT_ID, SANITY_DATASET (default production) and, unless --dry-run,
 * SANITY_WRITE_TOKEN (a temporary Editor token: revoke it afterwards). Put them in `.env.local`
 * (git-ignored) or set them in the shell; shell values win.
 */

loadLocalEnv();

const ROOT = join(import.meta.dirname, '..');
const SEED = join(ROOT, 'content', 'content.seed.json');
const PUBLIC = join(ROOT, 'public');

interface Options {
  readonly dryRun: boolean;
  readonly overwrite: boolean;
  readonly includeSamples: boolean;
}

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function fail(message: string): never {
  console.error(`\nImport stopped: ${message}`);
  process.exit(1);
}

function parseOptions(args: readonly string[]): Options {
  const known = new Set(['--dry-run', '--overwrite', '--include-samples']);
  const unknown = args.filter((arg) => !known.has(arg));
  if (unknown.length) {
    fail(`Unknown option(s): ${unknown.join(', ')}`);
  }
  return {
    dryRun: args.includes('--dry-run'),
    overwrite: args.includes('--overwrite'),
    includeSamples: args.includes('--include-samples'),
  };
}

/** Maps a site path such as `/images/logo.png` to a file under `public/`. Remote URLs are refused. */
function localFile(url: string): string {
  if (!url.startsWith('/') || url.includes('..')) {
    fail(`Only images kept in public/ can be imported, not "${url}".`);
  }
  const file = join(PUBLIC, url);
  if (!existsSync(file)) {
    fail(`Image file is missing: public${url}`);
  }
  return file;
}

async function uploadImages(client: SanityClient, urls: readonly string[]): Promise<ImageAssetIds> {
  const ids = new Map<string, string>();
  for (const [index, url] of urls.entries()) {
    const file = localFile(url);
    const asset = await client.assets.upload('image', readFileSync(file), {
      filename: basename(file),
      contentType: MIME[extname(file).toLowerCase()],
    });
    ids.set(url, asset._id);
    console.log(`  uploaded ${index + 1}/${urls.length}  ${url}`);
  }
  return ids;
}

async function existingDocumentCount(client: SanityClient): Promise<number> {
  return client.fetch<number>(
    `count(*[_type in ["siteSettings","homePage","historyPage","pillar","leader","churchPhoto","album","newsPost","video"]])`,
  );
}

async function main(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));
  const projectId = process.env['SANITY_PROJECT_ID'];
  const dataset = process.env['SANITY_DATASET'] ?? 'production';
  const token = process.env['SANITY_WRITE_TOKEN'];

  if (!options.dryRun && (!projectId || !token)) {
    fail('Set SANITY_PROJECT_ID and SANITY_WRITE_TOKEN (or use --dry-run).');
  }

  const parsed = contentSnapshotSchema.safeParse(JSON.parse(readFileSync(SEED, 'utf8')));
  if (!parsed.success) {
    fail(
      `The seed file is invalid:\n${parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`,
    );
  }
  const snapshot = parsed.data;
  const urls = collectImageUrls(snapshot);
  urls.forEach(localFile); // every file must exist before anything is uploaded

  const sampleCount = snapshot.news.filter((post) => post.id.startsWith('sample-')).length;
  const dryIds: ImageAssetIds = new Map(urls.map((url) => [url, `image-dry-run-${url}`]));
  const preview = new DocumentBuilder(dryIds).build(snapshot, options);
  const counts = preview.reduce<Record<string, number>>((acc, doc) => {
    acc[doc._type] = (acc[doc._type] ?? 0) + 1;
    return acc;
  }, {});

  console.log(`Project ${projectId ?? '(not set)'}, dataset "${dataset}"`);
  console.log(`Images to upload: ${urls.length}`);
  console.log('Documents to create:');
  Object.entries(counts).forEach(([type, count]) => console.log(`  ${type.padEnd(14)} ${count}`));
  if (sampleCount && !options.includeSamples) {
    console.log(
      `Skipped ${sampleCount} "Sample:" placeholder news post(s) (use --include-samples).`,
    );
  }

  if (options.dryRun) {
    console.log('\nDry run only: nothing was uploaded or written.');
    return;
  }

  const client = createClient({
    projectId: projectId as string,
    dataset,
    token,
    apiVersion: '2025-01-01',
    useCdn: false,
  });

  const existing = await existingDocumentCount(client);
  if (existing > 0 && !options.overwrite) {
    fail(
      `The dataset already holds ${existing} content document(s). Re-importing would replace edits ` +
        'made in the Studio. Use --overwrite only if you are sure.',
    );
  }

  console.log('\nUploading images...');
  const assets = await uploadImages(client, urls);
  const documents = new DocumentBuilder(assets).build(snapshot, options);

  console.log('\nWriting documents...');
  for (const document of documents) {
    await client.createOrReplace(document);
    console.log(`  ${document._type.padEnd(14)} ${document._id}`);
  }
  console.log(`\nDone: ${documents.length} documents and ${urls.length} images imported.`);
  console.log('Next: revoke the temporary token, then check the content in the Studio.');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
