# OCYM content studio (Sanity)

Editors change text, photos, news and the gallery here. The website reads the content at build time
(`scripts/fetch-content.ts`), validates it, and publishes a static site. A bad edit fails the build, so it
never reaches visitors.

## One-time setup

1. Create a free project at https://www.sanity.io/manage. Keep the dataset **public** (`production`).
   Public datasets are readable by anyone, so never store private data (emails, phone lists) in Sanity.
2. `cd cms && npm install`
3. Copy `.env.example` to `.env.local` and set `SANITY_STUDIO_PROJECT_ID`.
4. `npm run dev` opens the Studio at http://localhost:3333. `npm run deploy` hosts it at
   `https://<studioHost>.sanity.studio` (the name is set in `sanity.cli.ts`).
5. Invite the 2-3 editors under _Manage -> Members_ with the **Editor** role. Check the current free-plan
   limits on sanity.io/pricing before relying on them.

## Connect the website

- In Vercel -> Project -> Environment Variables set `SANITY_PROJECT_ID` and `SANITY_DATASET` (public values).
  No API token is needed because the dataset is public and the build only reads.
- Vercel -> Settings -> Git -> **Deploy Hooks**: create one named `sanity`. Treat the URL as a secret.
- Sanity manage -> API -> **Webhooks**: add the hook URL, trigger on create/update/delete of
  all document types, `POST`. Publishing in the Studio now rebuilds the site in about a minute.
  Never commit the hook URL.

## Editing rules (enforced by the Studio and again by the build)

| Content              | Rule                                                                   |
| -------------------- | ---------------------------------------------------------------------- |
| Images               | Upload a file; alt text is required. Prefer JPG, 1600 px wide or more. |
| News title / summary | 110 / 200 characters at most                                           |
| Categories           | Events, Programmes, Announcements, Media                               |
| Links                | `https://` only (`mailto:` and `tel:` inside text)                     |
| Malayalam text       | Use the **Malayalam paragraph** style                                  |
| Church photos        | Tick "wide background band" on exactly one                             |
| Leaders              | Pick where each appears; a silhouette shows until a photo is uploaded  |

Singletons (Site settings, Home page text, History page) are edited in place and cannot be deleted.
The latest YouTube video is not edited here; the build reads it from the channel feed.
