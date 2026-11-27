# Deployment and security plan (Vercel Hobby + Sanity)

Draft configuration below is a STARTING POINT. Verify every header and CSP value against the real built output before going live (open the live URL with the browser console open).
Facts about plans were checked on 27 Nov 2026 and may change.

---

## 1. Hosting model and why it is secure by default

- The site is 100% static HTML/JS/CSS (prerendered at build). There is no server, database, or admin login on the website itself, so the usual attack surface (SQL injection, session theft, server RCE) does not exist.
- The only runtime code is one Vercel Function, `api/contact.ts`, with a tiny interface (one POST).
- Content authors work in Sanity Studio (a separate hosted app). Reaching the live website never touches the CMS.

Vercel Hobby limits that matter (docs and 2026 summaries): 100 GB Fast Data Transfer and 1M edge requests per month, 100 deployments per day, 1 concurrent build (extra builds queue), 45-minute build limit, 5 deploy hooks per project, 1 seat, personal NON-COMMERCIAL use only. If a limit is exceeded the feature pauses until the next period; there is no surprise bill.
Availability risk: a traffic spike or bot flood could exhaust the 100 GB and pause the site. Mitigations: small page weight, images served from Sanity's CDN (not counted against Vercel), Vercel's bot protection/Attack Challenge Mode when under attack.

---

## 2. Vercel project settings

| Setting | Value |
|---|---|
| Framework preset | Other |
| Install command | `npm ci` |
| Build command | `npm run build` (runs `content` fetch, `check:security`, `ng build`, `generate:seo`) |
| Output directory | `dist/ocymweb/browser` |
| Node.js | 24.x (pin the same in `package.json` `engines`) |
| Environment variables | see section 6 |
| Git | connect the GitHub repo; production branch `main`; preview deployments on PRs |

Draft `vercel.json`:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "cleanUrls": true,
  "trailingSlash": false,
  "redirects": [
    { "source": "/history.html", "destination": "/history", "permanent": true },
    { "source": "/contact.html", "destination": "/contact", "permanent": true }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Strict-Transport-Security", "value": "max-age=63072000; includeSubDomains" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        { "key": "Cross-Origin-Opener-Policy", "value": "same-origin" },
        { "key": "Content-Security-Policy", "value": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https://cdn.sanity.io data:; font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests; require-trusted-types-for 'script'; trusted-types angular angular#bundler ocym-jsonld" }
      ]
    }
  ]
}
```

Notes on the CSP (these are the places it usually breaks, so test them):
1. `script-src 'self'` means NO inline scripts. Angular's `withEventReplay()` hydration feature adds an inline script, so start WITHOUT `withEventReplay()`. If you want it later, use the Angular build's automatic CSP option (`security.autoCsp`, check that it is stable in 22.x before relying on it) or add the script's hash.
2. `style-src 'self'` means NO inline `<style>`. Angular inlines "critical CSS" by default, so set `"optimization": { "styles": { "inlineCritical": false } }` in `angular.json`. Component styles are emitted as files. `[style.x]` bindings use the CSSOM and are allowed.
3. JSON-LD needs a `<script>` element. Under Trusted Types, create it through a named policy (`trustedTypes.createPolicy('ocym-jsonld', { createScript: s => s })`) and only ever pass `JSON.stringify(object)` to it. The name must be in the `trusted-types` list above.
4. Angular's own Trusted Types policy names should be double-checked in the Angular docs for 22.x; add exactly what the console reports as blocked, nothing more. As far as I know `angular` and `angular#bundler` are the main ones.
5. YouTube is link-only (no iframe), so no `frame-src` is needed. If you later embed videos, add `frame-src https://www.youtube-nocookie.com` and use that domain only.
6. HSTS `preload` is deliberately NOT set; add it only once the custom domain is final.
7. Hashed JS/CSS/font files should get `Cache-Control: public, max-age=31536000, immutable`; HTML should revalidate. Confirm Vercel's default behaviour for the output and add a header rule only if needed (check the source-pattern syntax in Vercel docs).

---

## 3. Contact form backend (`api/contact.ts`)

Design: same-origin POST, JSON body, no CORS.
1. Reject non-POST, wrong `Content-Type`, body larger than 5 KB.
2. Validate with zod: first name, last name, email, subject (max 120), message (max 2000), honeypot field `website` must be empty.
3. Bot check: Cloudflare Turnstile (free) token verified server-side with `TURNSTILE_SECRET`. This is the main spam control.
4. Rate limit per IP: check whether Vercel's Firewall rate-limit rules are available on Hobby; otherwise use Upstash Redis (free tier) with a sliding window (e.g. 5 per hour per IP).
5. Send the email via an email API (Resend or similar; check its current free quota). Recipient address comes from `CONTACT_TO_EMAIL`, so it never appears on the website.
6. Strip CR/LF from subject and name (email header injection). Escape everything in the HTML mail or send plain text only.
7. Return generic messages: `{ok:true}` or `{ok:false, error:'Could not send. Please try again.'}`. Never echo internal errors.
8. Unit tests (Vitest) for validation, header-injection stripping and the rate-limit helper; code split into `api/_lib/{validate,mail,rate-limit,turnstile}.ts`.

---

## 4. Threat model

| Threat | Mitigation |
|---|---|
| XSS (stored via CMS) | Rich text converted at build to a typed AST and rendered with escaped interpolation; no `innerHTML`; links limited to `https:`/`mailto:`/`tel:`; strict CSP; Trusted Types |
| XSS (via dependencies or templates) | `check:security` bans `[innerHTML]`, `bypassSecurityTrust*`, `eval`, `new Function`, `srcdoc`, inline `on*=` attributes, `javascript:` URLs, and hidden/bidirectional Unicode characters; runs inside `npm test` and `npm run build` |
| Malicious image upload (e.g. SVG with script) | Studio image fields accept only JPEG, PNG, WebP; no SVG in content fields. The logo SVG, if any, is committed in the repo and reviewed |
| Clickjacking | `X-Frame-Options: DENY` and `frame-ancestors 'none'` |
| CMS account takeover | Sanity login with Google/GitHub with 2-step verification enabled; only 2 to 3 editors; remove people who leave. NOTE: Free has only Administrator/Viewer roles, so every editor is an admin |
| Accidental or malicious deletion of content | Weekly `sanity dataset export` via GitHub Action stored as a private artifact; Studio has document history |
| Deploy-hook abuse (build spam) | Keep the hook URL secret and only in the Sanity webhook; rotate if leaked; Hobby has 100 deployments/day, so abuse is capped but can block real deploys |
| Form spam / email abuse | Honeypot + Turnstile + rate limit + zod + header-injection stripping; recipient hidden |
| Secrets in the client | None needed: Sanity project id/dataset are public identifiers; no read token (public dataset, CDN). `.env` git-ignored; `.env.example` committed; Vercel env vars for the function |
| Supply chain (npm) | Lockfile + `npm ci`; Dependabot weekly; `npm audit --omit=dev` in CI; every dependency licence MIT-compatible and listed in `THIRD_PARTY_NOTICES.md`; keep runtime dependencies minimal (no UI library, no CMS SDK in the bundle) |
| Availability (bandwidth/bot flood) | Light pages, CDN-served images, Vercel bot protection / Attack Challenge Mode if attacked; Hobby cannot bill, but it can pause |
| Data privacy | Dataset is public: never store private member data there. The form stores nothing (it only emails). No analytics cookies, so no cookie banner needed; if analytics is added later use a cookieless one |

---

## 5. `check:security` script (spec)

`scripts/check-security.ts`, run by `npm run check:security`, chained into `test` and `build`.
Scan `src/**`, `api/**`, `scripts/**`, `cms/**` and `src/content/content.json` and fail with file:line on:
- `[innerHTML]`, `innerHTML`, `outerHTML`, `document.write`, `insertAdjacentHTML`
- `bypassSecurityTrust`
- `eval(`, `new Function(`, `setTimeout("`/`setInterval("` with string arguments
- `srcdoc`
- inline event attributes in templates: `\son[a-z]+=` (Angular `(click)` bindings are fine)
- `javascript:` and `data:text/html` URLs
- any `http://` URL in `content.json` (must be `https://`)
- Unicode: U+200B to U+200F, U+202A to U+202E, U+2066 to U+2069, U+FEFF (hidden/bidirectional characters)
Include unit tests with a fixture for each rule.

---

## 6. Environment variables

| Name | Where | Secret? | Purpose |
|---|---|---|---|
| `SANITY_PROJECT_ID` | Vercel build, local `.env` | No (public id) | which Sanity project to read |
| `SANITY_DATASET` | same | No | `production` |
| `SANITY_API_VERSION` | same | No | pin a date, e.g. `2026-11-01` |
| `SITE_URL` | same | No | absolute URLs for canonical, OG, sitemap |
| `CONTACT_TO_EMAIL` | Vercel (function) | Yes | recipient of form mail |
| `MAIL_API_KEY` | Vercel (function) | Yes | email provider key |
| `TURNSTILE_SITE_KEY` | build | No | widget key (public) |
| `TURNSTILE_SECRET` | Vercel (function) | Yes | server-side token verification |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | Vercel (function) | Yes | rate limit (if used) |

The Vercel Deploy Hook URL lives ONLY in the Sanity webhook configuration.
Sanity management/API tokens (for CI backups) live only in GitHub Actions secrets, never in the repo or Vercel build env unless needed.

---

## 7. Setup runbook (in order)

1. Create the Sanity project (free), create dataset `production`, set up Studio in `cms/`, `npx sanity deploy` for the hosted Studio, add `https://<studio-host>` and local dev origins to CORS only if the Studio needs it.
2. Invite editors (turn on 2-step verification for the owner account first).
3. Create the Vercel project from the GitHub repo; set env vars; first deploy.
4. In Vercel: Settings > Git > Deploy Hooks > create "sanity-publish" for `main`; copy the URL.
5. In Sanity (manage > API > Webhooks): create a webhook with the filter and projection from `CONTENT-MODEL.md` section 8 pointing at that URL; method POST.
6. Add the custom domain in Vercel (if you have one); update `SITE_URL`; enable HSTS preload only after this.
7. Submit `sitemap.xml` to Google Search Console and Bing Webmaster Tools.
8. Add the backup GitHub Action (weekly `sanity dataset export`).
9. Replace the old GitHub Pages site with a redirect page.
10. Write `DEPLOYMENT.md` and the one-page editor guide.

## 8. Go-live checklist

- [ ] Browser console on the live URL has no CSP or Trusted Types violations
- [ ] securityheaders.com style scan: A or better (headers above present)
- [ ] Lighthouse mobile: Performance, Accessibility, Best Practices, SEO all 90+
- [ ] axe clean; keyboard-only walkthrough passes (menu, carousel, lightbox, form)
- [ ] `view-source:` of each page shows real content (prerender works) and a unique title/description/canonical
- [ ] Rich Results Test passes for the `Church` and `NewsArticle` JSON-LD
- [ ] Contact form tested end to end (success, validation error, honeypot, rate limit)
- [ ] Publishing in the Studio triggers a deployment within a few minutes
- [ ] Sanity usage page shows well under every quota; backup job has run once
- [ ] No secrets in the repo, build logs or screenshots
