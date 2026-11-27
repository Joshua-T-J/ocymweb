# OCYM Pandithitta — Implementation Plan (Angular 22 + headless CMS + Vercel)

Status: PLAN ONLY. No application code has been written yet.
Design reference (6 interactive artboards): https://claude.ai/artifact/UWMFxXDTbdB4atyxxaFQj4
Related docs: `CONTENT-MODEL.md`, `DEPLOYMENT-SECURITY.md`
Follows: `NEW-APP-PLAYBOOK.md` (stack, architecture, standards, definition of done).
Prices and limits below were checked on 27 Nov 2026 and change often. Re-check before committing.

---

## 1. One-line pitch and scope

"The home of St Stephen's OCYM, Pandithitta: news, photos and history, editable by the unit without a developer."

Pages: Home, News (list + article), Gallery (albums + lightbox), History, Contact.
Out of scope for v1: dark mode, login/admin in the website itself, comments, donations/payments, search.

---

## 2. Decisions (items marked CONFIRM are open questions, see section 9)

| # | Decision | Choice | Status |
|---|----------|--------|--------|
| D1 | Framework | Angular 22.2 (already scaffolded in `ocymweb/`), standalone, zoneless, signals | Decided |
| D2 | Rendering | Static prerender (`@angular/ssr`, `outputMode: "static"`), no server at runtime | Decided |
| D3 | Headless CMS | **Sanity** (Free plan) instead of Contentful | CONFIRM |
| D4 | Hosting | Vercel Hobby, static output + one small function for the contact form | CONFIRM (non-commercial rule) |
| D5 | Content delivery | Fetched at BUILD time, validated, written to JSON, prerendered. No CMS SDK or token in the browser bundle | Decided |
| D6 | Images | Sanity image CDN (resize/format by URL), shown with `NgOptimizedImage` + custom loader. Not Vercel image optimisation | Decided |
| D7 | Rebuild trigger | Sanity publish webhook -> Vercel Deploy Hook | Decided |
| D8 | UI libraries | None. Own CSS tokens. `@angular/cdk` only for behaviour (dialog/focus trap for the lightbox) | Decided |
| D9 | Fonts | Self-hosted: Sora + Noto Sans Malayalam via `@fontsource` (no Google Fonts CDN) | Decided |

---

## 3. Why Sanity instead of Contentful (you asked for "more storing capacity")

| | Contentful Free | Sanity Free |
|---|---|---|
| Content records | 10,000 "records" = entries PLUS assets, 25 content types, 2 environments | 10,000 documents (images are assets and do NOT count as documents) |
| Asset storage | Not itemised on the plan card; every image uses up a record | 100 GB |
| Delivery limits | 100K API calls/month, 50 GB CDN bandwidth/month (hard cap) | 1M CDN requests + 250K API requests/month, 100 GB bandwidth/month (hard cap, HTTP 402 at limit) |
| Users | 10 | 20 seats, but only two roles: Administrator and Viewer |
| Locales | 2 | Unlimited (field-level, you model it) |
| Webhooks | Yes | 2 GROQ-powered webhooks on Free (enough: production + one spare) |
| Terms | Free plan usage limits say it is for testing/learning, not commercial use | No such restriction found |
| Editor UI | Hosted web app | Sanity Studio (React app we customise, deployed free on `*.sanity.studio`) |

Reasons for Sanity: roughly 100 GB of photos with no per-image "record" cost, more headroom for a growing gallery, and no "testing only" clause on the free tier. The site only calls the API at build time, so request quotas are not a worry for either.

Trade-offs to accept:
- Free plan datasets are PUBLIC: published content is readable by anyone with the project id. That is fine for a public website. Never store private data (member lists, phone numbers of minors, drafts you want secret) in this dataset.
- Only Administrator/Viewer roles: every editor is an admin who could delete content. Keep editors few and schedule backups (section 7 phase 7).
- Hard caps: if a quota is exceeded the API returns 402 until next month. Because the site is static, the LIVE site keeps working; only builds and the Studio would be affected.
- Contentful is still a valid fallback: the app reads only through the `ContentSource` abstraction (section 5), so swapping CMS means rewriting one build script, not the UI.

---

## 4. Audit of the current scaffold (`ocymweb/`)

Good: Angular 22.2, TypeScript 6, Vitest 5, zoneless-by-default config, `CLAUDE.md` with Angular v22 rules, `.prettierrc`, `.editorconfig`.

Gaps to fix in Phase 0:
1. `tsconfig.json` has NO `"strict": true` (CLAUDE.md says strict). Add `strict`, `noUncheckedIndexedAccess`; add `strictTemplates` under `angularCompilerOptions`.
2. No `@angular/ssr` / prerender, so no SEO output yet.
3. `app.config.ts` lacks `provideHttpClient(withFetch())` (only needed if runtime fetch is added), `withComponentInputBinding()`, `withViewTransitions()`, `withInMemoryScrolling(...)`, `provideClientHydration`.
4. No `engines.node` in `package.json`; no Vercel config; no security check script; no `.env.example`.
5. Initial bundle budget is warn 500 kB / error 1 MB; playbook asks warn 500 kB / error 700 kB.
6. `experimentalDecorators` is set; confirm it is not needed (Angular 22 does not require it) and remove if so.

---

## 5. Target architecture (OOP + SOLID, per the playbook)

```
ocymweb/
  cms/                      # Sanity Studio (separate package, NOT part of the Angular build)
    schemaTypes/*.ts
    sanity.config.ts
  scripts/                  # build-time Node scripts (TypeScript, run with tsx)
    fetch-content.ts        # GROQ -> zod validate -> src/content/content.json
    generate-seo-files.ts   # sitemap.xml + robots.txt from content.json
    check-security.ts       # fails build on banned patterns
  api/
    contact.ts              # Vercel Function (only runtime server code)
    _lib/                   # validate.ts, mail.ts, rate-limit.ts (small, tested)
  content/
    content.seed.json       # offline seed built from the existing site (dev + CI fallback)
  src/
    content/content.json    # generated, git-ignored
    app/
      core/
        content/            # ContentSource (abstract), StaticContentSource, ContentStore, models, zod schemas
        seo/                # SeoService (title, meta, canonical, OG, JSON-LD via named Trusted Types policy)
        images/             # sanity-image-loader.ts (provideImageLoader), url helpers
        text/               # safe rich-text AST (no innerHTML, see CONTENT-MODEL.md)
      shared/ui/            # icon, avatar, photo-tile, news-card, section-header, carousel, lightbox
      layout/               # shell, site-header (transparent nav), site-footer
      features/
        home/ news/ gallery/ history/ contact/     # lazy routes, one component per folder
    styles/ tokens.scss, base.scss               # CSS custom properties from the design
```

SOLID applied:
- Single responsibility: `ContentStore` holds state; `SeoService` only sets head tags; `Carousel` only handles slide state.
- Depend on abstractions: `abstract class ContentSource { abstract load(): ContentSnapshot }`, provided in `app.config.ts` as `StaticContentSource`. A `LiveSanityContentSource` can be added later for draft preview without touching components.
- Open/closed: new content type = new schema + new section component, no edits to existing ones.
- Stores expose read-only signals and `computed()` selectors (`newsByCategory`, `albumBySlug`, `leadersByGroup`). Components never reshape raw data.
- Pure functions for logic (`groupLeaders`, `paginate`, `buildSitemap`) with Vitest unit tests.

---

## 6. Routes, rendering and SEO

| Route | Prerendered | Notes |
|---|---|---|
| `/` | yes | Home |
| `/news` | yes | List + category filter via `?category=` (filter is client-side; the unfiltered page is the indexed one) |
| `/news/:slug` | yes, from `getPrerenderParams` | The design's inline article view becomes a REAL URL per post so it can be indexed and shared |
| `/gallery` | yes | All albums |
| `/gallery/:album` | yes, from `getPrerenderParams` | One URL per album; lightbox is a CDK Dialog opened from it |
| `/history` | yes | Malayalam parish history + OCYM history |
| `/contact` | yes | Form posts to `/api/contact` |
| `**` | `404.html` | |

SEO checklist (per playbook section 7):
- Unique `<title>`, meta description, canonical URL per route via `SeoService`; absolute OG/Twitter image URLs (1200x630 crop from the Sanity CDN).
- JSON-LD: `Church` (name, address, phone, `sameAs` = Facebook + YouTube) site-wide; `NewsArticle` on posts; `ImageGallery` on albums; `BreadcrumbList` on inner pages.
- `sitemap.xml` and `robots.txt` generated at build from `content.json` (includes `lastmod` from `_updatedAt`).
- One `<h1>` per page, ordered headings, `lang="en"` on `<html>`, `lang="ml"` on Malayalam blocks (screen readers and search engines).
- Performance: hero/LCP image with `priority`, explicit width/height (no layout shift), AVIF/WebP via `fm=auto`, fonts preloaded, budgets enforced.
- Submit to Google Search Console and Bing Webmaster Tools; claim the Google Business Profile for the church.
- Old site: GitHub Pages stays up with a redirect page (`meta refresh` + `rel=canonical`) pointing to the new domain, so existing links and the Facebook page link keep working.

---

## 7. Phases (each phase = 1 to 3 small PRs, each ends with `npm run format`, `npm test`, `npm run build` clean)

### Phase 0 — Foundation (0.5 day)
- Fix tsconfig strictness; add `engines.node`; add `zod`, `@fontsource-variable/sora`, `@fontsource/noto-sans-malayalam`, dev: `tsx`, `@sanity/client`, `@angular/ssr`, `@angular/cdk`.
- Enable prerender (`outputMode: "static"`), router features, `provideClientHydration()` (see event-replay caveat in DEPLOYMENT-SECURITY.md).
- Port design tokens to `tokens.scss` (colours from logo: maroon `#4D101A`, gold `#E6BD1B` plus the pastel tints used in the design).
- Add `.env.example`, `THIRD_PARTY_NOTICES.md`, extend `CLAUDE.md` with the playbook rules that apply.
- Done when: empty shell builds, prerenders `/`, passes budgets.

### Phase 1 — Content layer (1 to 1.5 days)
- Create Sanity project + Studio in `cms/`; implement schemas from `CONTENT-MODEL.md`; deploy the Studio.
- Write `content.seed.json` from the existing site (history text, links, verses, address) and the 62 gallery photos' file list.
- `fetch-content.ts`: GROQ queries -> zod validation -> `content.json`; fails the build on invalid data; falls back to seed only in dev/CI.
- `ContentSource` + `StaticContentSource` + `ContentStore` + tests.
- Done when: editing a document in the Studio and running `npm run content` changes `content.json`.

### Phase 2 — Shell + Home (1.5 days)
- Transparent header (underline active link, accessible mobile disclosure menu), footer with centred social icons.
- Home sections from the design: hero with gradients, pillars, parallax church band, About, Spiritual Guidance (patron line, metropolitans row, small avatars), church carousel, YouTube band, latest news, gallery preview, visit card.
- Carousel: signal state, buttons + dots, `aria-roledescription="carousel"`, no auto-advance. Parallax: CSS only, disabled under `prefers-reduced-motion` and on small screens.
- Done when: matches the design at 390 and 1440 px, axe clean.

### Phase 3 — News + Gallery (2 days)
- News list (featured + rows + category chips) and `/news/:slug` article page rendered from the safe rich-text AST; related posts.
- Gallery with album sidebar, 3-column grid, CDK Dialog lightbox (focus trap, Esc, arrow keys, `aria-label`s), thumbnails 480x360 crop, lightbox 1600 px.
- Content stress test: 1 and 25 news posts; albums of 1 and 80 photos; very long titles; missing cover image.

### Phase 4 — History + Contact (1 day)
- History page (Malayalam block with `lang="ml"`).
- Contact form with Signal Forms, honeypot field, client + server validation (zod), loading/success/error states, `aria-live` toast.
- `api/contact.ts` Vercel Function (see DEPLOYMENT-SECURITY.md).

### Phase 5 — SEO (0.5 day)
- `SeoService`, JSON-LD, sitemap, robots, 404, favicon set (`favicon.ico`, `icon.svg`, `apple-touch-icon.png`, 192/512 + maskable, `site.webmanifest`), OG image fallback.

### Phase 6 — Security hardening (0.5 to 1 day)
- `vercel.json` headers + CSP + Trusted Types, `check:security` script wired into `test` and `build`, `npm audit` in CI, Dependabot.

### Phase 7 — Deploy and operate (0.5 day)
- Vercel project (output dir `dist/ocymweb/browser`), env vars, Deploy Hook, Sanity webhook, custom domain, Search Console.
- Backups: GitHub Action running `sanity dataset export` weekly (stored as a private artifact), because Free has no role separation.
- Write `DEPLOYMENT.md` (env vars, hooks, token rotation) and an "Editor guide" (1 page: how to add news, upload photos, reorder albums).

Total: about 8 to 9 working days.

---

## 8. Definition of done (from the playbook)

- [ ] `npm run format`, `npm test`, `npm run build` clean, no warnings suppressed
- [ ] Light checks at 390 px and 1440 px; content stress test (1 and 25 items)
- [ ] Keyboard-only walkthrough passes, axe clean, visible focus, skip link to `main#main`
- [ ] Loading, empty and error states for the contact form and any async UI
- [ ] SEO: title, description, canonical, OG, JSON-LD per page; sitemap regenerated
- [ ] No secrets in code or history; CSP passes on the live URL (check the browser console)
- [ ] Docs updated (README, DEPLOYMENT.md, editor guide)

---

## 9. Open questions (please answer; defaults in brackets are what I will assume)

1. CMS: switch from Contentful to Sanity? [Yes, Sanity]
2. Vercel Hobby is for personal, non-commercial use only. The unit is a church youth group. Is the site strictly non-commercial (no ads, no selling anything; is the donation/bank detail only informational)? [Yes, non-commercial]
3. Do you own a custom domain, or will it live on `*.vercel.app` for now? [`*.vercel.app` first]
4. Contact form: how should messages reach the unit, and which email? Options: Resend, Formspree, or a plain `mailto:` link. [Vercel Function + an email API, address kept server-side only]
5. Public contact details: keep the phone number and personal Gmail visible on the page, or show only the form? [Form + phone, hide the email]
6. Language: English-only UI with a Malayalam history block, or fully bilingual (English + Malayalam for news and pages)? [English UI, Malayalam only where it already exists]
7. Who will edit content, and how many people? (Free has only Administrator/Viewer roles.) [2 to 3 editors]
8. Which diocese is St Stephen's Pandithitta in (Kollam, or Kottarakkara–Punalur)? This decides which Metropolitan appears in Spiritual Guidance. [Show both until confirmed]
