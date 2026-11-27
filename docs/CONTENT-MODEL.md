# Content model (Sanity) and build-time data contract

Goal: every piece of text, photo, news post and leader on the site is editable in Sanity Studio. Nothing content-like is hard-coded in templates.
The Angular app never talks to Sanity at runtime. A build script turns Sanity data into one validated `content.json` that the prerender reads.

---

## 1. Document types

Singletons (exactly one document each): `siteSettings`, `historyPage`, `homePage`.
Lists: `pillar`, `leader`, `album`, `newsPost`, `churchPhoto`.

### `siteSettings` (singleton)
| Field | Type | Rules |
|---|---|---|
| unitName | string | e.g. "St Stephen's OCYM Pandithitta" |
| tagline | string | hero subtitle, max 140 |
| churchName | string | |
| address | text | 4 lines max |
| postalCode | string | |
| phone | string | E.164, e.g. +918921233481 |
| publicEmail | string, optional | leave empty to hide (see open question 5) |
| mapUrl | url | Google Maps link |
| facebookUrl | url | |
| youtubeUrl | url | https://www.youtube.com/@stephanianmediawing |
| youtubeLabel | string | "Stephanian Media" |
| footerLinks | array of {label, url} | external links (OCYM of the East, MOSC, Catholicate News...) |
| resourceLinks | array of {label, url} | constitution PDFs, emblem |
| logo | image | alt required |
| defaultOgImage | image | 1200x630 or larger |
| creditLine | string | "Created by JTJ Creations, Pandithitta" |

### `homePage` (singleton)
heroHeading, heroText, heroPrimaryCta {label, route}, heroSecondaryCta, aboutHeading, aboutBody (rich text), youtubeHeading, youtubeText, guidanceIntro, visitHeading.

### `pillar` (3 documents: Worship, Study, Service)
title, verse (text), reference (string), icon (image, alt), order (number).

### `leader`
| Field | Type | Rules |
|---|---|---|
| name | string | required |
| role | string | e.g. "Metropolitan, Kollam Diocese" |
| group | string enum | `patron` / `metropolitan` / `clergy` / `officer` (drives the layout: patron = single line, metropolitan = row, clergy and officer = small avatars) |
| tagline | string | e.g. "OCYM President" |
| photo | image, optional | hotspot on; avatar falls back to initials |
| order | number | |
| showOnHome | boolean | default true |

### `album`
title, slug (unique, from title), description (text, optional), photos (array of image with alt + optional caption), order, publishedAt.
Cover = first photo (no separate cover image to avoid inconsistencies).

### `newsPost`
| Field | Type | Rules |
|---|---|---|
| title | string | required, max 110 |
| slug | slug | unique, auto from title |
| category | string enum | `Events` / `Programmes` / `Announcements` / `Media` |
| publishedAt | datetime | required, used for sort and `lastmod` |
| excerpt | text | max 200, also the default meta description |
| coverImage | image | alt required |
| body | rich text | see section 4 |
| externalVideoUrl | url, optional | YouTube link shown as a button (no iframe embed in v1) |
| seoTitle, seoDescription | string, optional | overrides |
| draftReady | boolean | optional extra gate if you want a second check before publishing |

### `churchPhoto` (carousel and parallax band)
image (alt required), caption, subCaption, order, useInParallax (boolean; only the first flagged one is used).

### `historyPage` (singleton)
parishHistoryMalayalam (rich text, every block `lang: 'ml'`), ocymHistory (rich text, English), pageIntro (string).

---

## 2. Studio rules (so editors cannot break the layout)

- Required fields: alt text on every image, slug, publishedAt on news.
- Max lengths on titles and excerpts (match the design's line clamps).
- Image validation: min width 1200 px for gallery/news/church photos; Studio warns above 15 MB. Originals may be large because the CDN resizes them.
- Slugs: lowercase ASCII, no dates in the slug (so URLs never change).
- Singletons are pinned in the Studio desk structure so nobody creates a second `siteSettings`.
- Deleting a document used elsewhere is prevented by reference rules where possible.

---

## 3. Build-time fetch (`scripts/fetch-content.ts`)

1. Read `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_VERSION` (public values, from env).
2. Use `@sanity/client` with `useCdn: true` and NO token (published content only).
3. Run one GROQ query per list, projecting only the fields the site needs. Example for news:

```groq
*[_type == "newsPost" && defined(slug.current) && publishedAt <= now()] | order(publishedAt desc) {
  "id": _id, title, "slug": slug.current, category, publishedAt, _updatedAt, excerpt,
  "cover": coverImage{ alt, "url": asset->url, "width": asset->metadata.dimensions.width,
                       "height": asset->metadata.dimensions.height, "lqip": asset->metadata.lqip, hotspot, crop },
  body, externalVideoUrl, seoTitle, seoDescription
}
```

4. Validate every document with zod (`z.object({...}).strict()`); URLs must be `https:`; slugs match `^[a-z0-9-]+$`.
5. Convert rich text to the safe AST (section 4), resolve image URLs, write `src/content/content.json`.
6. If validation fails, exit non-zero. Vercel then keeps the previous good deployment live.
7. In local dev without network or env vars, copy `content/content.seed.json` instead.

Output contract (TypeScript, mirrored by zod):

```ts
export interface ContentSnapshot {
  generatedAt: string;                 // ISO
  site: SiteSettings;
  home: HomePage;
  pillars: Pillar[];
  leaders: Leader[];
  albums: Album[];                      // photos[] each { url, width, height, alt, caption?, lqip? }
  news: NewsPost[];                     // sorted newest first
  churchPhotos: ChurchPhoto[];
  history: HistoryPage;
}
export type RichText = RichBlock[];
export type RichBlock =
  | { type: 'paragraph'; lang?: 'en' | 'ml'; children: Inline[] }
  | { type: 'heading'; level: 2 | 3; children: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] };
export type Inline =
  | { type: 'text'; text: string; bold?: boolean; italic?: boolean }
  | { type: 'link'; href: string; text: string };   // https:, mailto: and tel: only
```

---

## 4. Rich text without `innerHTML` (security)

The playbook bans `[innerHTML]` and `bypassSecurityTrust*`. Sanity rich text (Portable Text) is converted at BUILD time into the small AST above, then rendered by a `RichTextComponent` using `@switch` over block types. Only the node types in the AST can ever appear, links are restricted to `https:`, `mailto:` and `tel:`, and all text is interpolated (auto-escaped). There is no path for an editor (or a compromised editor account) to inject script.

---

## 5. Images

- Stored once in Sanity (100 GB free). Never commit photos to git.
- Build output keeps `url`, `width`, `height`, `alt`, optional `lqip`.
- Runtime loader (`provideImageLoader`) appends CDN params: `?w=<width>&h=<height>&fit=crop&auto=format&q=75`. Use `NgOptimizedImage` with `ngSrcset` and viewport-unit `sizes` (not pixel values, to avoid NG02952).
- Sizes: gallery thumbnail 480x360, lightbox 1600 wide, news cover 960x600, OG image 1200x630, leader avatar 320x320 with hotspot.
- The hero/LCP image uses `priority`.
- `img-src` in the CSP allows `https://cdn.sanity.io` only.

---

## 6. Free-tier budget check (Sanity Free)

Estimate for the first two years: about 8 singletons/pillars, ~15 leaders, ~20 albums, ~100 news posts, ~10 church photos = roughly 150 documents against a 10,000 limit.
Photos: 62 existing + say 600 more at 4 MB average = about 2.5 GB against 100 GB of asset storage.
Bandwidth: assets are served through Sanity's CDN with resizing, so a typical visit is a few hundred KB; 100 GB/month supports on the order of 100,000+ visits. Watch the usage page; Sanity emails admins at 80% and 100%.

---

## 7. Seed data (for `content/content.seed.json`)

Create from what already exists so development never needs the CMS:
- Verses and references: Psalms 86:9, Proverbs 1:5, St. Matthew 20:28.
- History: Malayalam parish paragraph and the OCYM history from `history.html` (typos fixed: "Chruch", "Orthdox").
- Links and resources from the current footer; address: St. Stephens Orthodox Church, Pandithitta, Thalavoor, Kollam, Kerala, Pin 691508.
- Albums: Perunal (15), OVBS (9), Other Services (14), Onam (9), Christmas (9), Other Events (6) = 62 photos. Upload the originals from the repo's `Image gallery/images/` folder to Sanity (not the sprite sheets used in the design mockup).
- Church photos: `Image gallery/img/div.jpg` (church today), `churchfb.jpg` (archive, only 333 px wide; replace with a better scan), St Stephen icon.
- News: the design's six items are PLACEHOLDERS. Do not publish them.
- Leaders: Baselios Marthoma Mathews III (patron), Geevarghese Mar Yulios (president), Joseph Mar Dionysius, Yuhanon Mar Thevodoros (confirm the diocese first), vice president and vicar still to be supplied.

---

## 8. Webhook payload (Sanity -> Vercel)

Filter: `_type in ["siteSettings","homePage","pillar","leader","album","newsPost","churchPhoto","historyPage"]`, trigger on create, update, delete.
Projection: `{_type, _id}` only. Target: the Vercel Deploy Hook URL (treat it as a secret).
Because Hobby allows 100 deployments per day and one build at a time, editors should publish in batches and not click publish on every keystroke.
