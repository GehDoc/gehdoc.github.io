# Spec: Portfolio SEO, Hosted Favicon/Preview & SVG to Video Refresh

**GitHub Issue**: N/A
**Status**: 🟢 Completed

## 🎯 Objective

Fix search-engine identity confusion on `gehdoc.github.io` by setting the page title to `GehDoc`, hosting favicons and profile/social preview assets on the same origin for search and social crawlers, fixing `robots.txt` storybook crawlability, and updating the featured `SVG to Video` project copy and animated WebP fallback.

## 🛠 Technical Strategy

- **Scope & Files**:
  - `index.html`: Page `<title>`, person-first `<meta name="description">`, `<meta name="keywords">`, hosted favicon `<link>` tags (`./favicon.ico`, `./favicon-48x48.png`, `./favicon-96x96.png`, `./icon-192x192.png`, `./apple-touch-icon.png`), Open Graph / Twitter Card (`summary_large_image`, `og:title` / `twitter:title` = `"GehDoc — Software Engineer"`), Schema.org JSON-LD `@graph`, hero avatar `<picture>`, featured project copy (247 chars), and `.demo-fallback` / `.lightbox-fallback` (`demo.webp`).
  - `styles/main.css`: Add `.identity picture { display: block; flex-shrink: 0; }` and `.avatar { display: block; object-fit: cover; }` so wrapping `.avatar` in `<picture>` preserves flex layout and vertical budget.
  - `robots.txt` & `sitemap.xml`: Remove `Disallow: /svg-to-video/storybook*` so crawlers can fetch storybook and read its `noindex` meta tag; bump `<lastmod>` (`2026-12-14`) and `<priority>` (`1.0`) only for `https://gehdoc.github.io/`.
  - `llms.txt`: Root AI context file summarizing `GehDoc` and linking to `https://gehdoc.github.io/svg-to-video/llms.txt` and `Quick Tripper`.
  - `scripts/main.js` & `tests/main.test.mjs`: Add synchronous `.error` check + `"error"` event fallback to `.use-fallback` in both `setupDemoPlayback` and `setupLightbox`, update stale `"GIF fallback"` comments/test names to WebP, and add unit tests.
  - `scripts/validate-site.mjs`: Validate local same-origin asset existence for favicons, `<picture>` sources, OG/Twitter images, and `gehdoc.github.io` JSON-LD `ImageObject`s (excluding cross-repo `/svg-to-video/` and `/quick-tripper/` URLs), verify JSON-LD `@graph` `@id` references (`#website`, `#profile`, `#person`, `#avatar`, `#preview`, `#software`), and assert `robots.txt` does not disallow `/svg-to-video/storybook`.
  - `package.json` & `README.md`: Add `"serve": "node e2e/static-server.mjs"` script and document `npm run serve` (`http://127.0.0.1:4173`) for local previewing.
  - `e2e/static-server.mjs` & `e2e/a11y.spec.mjs`: Add `.webp` (`image/webp`) and `.ico` (`image/x-icon`) MIME types, tighten `ROOT + path.sep` containment check, and assert zero `pageerror`s, `<title>GehDoc</title>`, and loaded `.avatar` (`naturalWidth > 0`).
  - Hosted static assets: `favicon.ico`, `favicon-48x48.png`, `favicon-96x96.png`, `icon-192x192.png`, `apple-touch-icon.png`, `assets/avatar.png` (`460x460`), `assets/avatar-128.webp`, `assets/social-preview.png` (`1200x630`).
- **Static-Site & Dependency Budget**: Zero runtime or dev dependencies added.
- **Accessibility & Layout**:
  - Maintain WCAG 2.1 A/AA compliance (`npm run test:e2e`), decorative `alt=""` rules, `1280x800` desktop zero-vertical-scroll bound, and `390x844` mobile zero-horizontal-overflow bound.
- **SEO & Metadata Impact**:
  - `<title>GehDoc</title>`, `og:site_name` = `"GehDoc"`, `og:title` / `twitter:title` = `"GehDoc — Software Engineer"`.
  - Person-first `<meta name="description">` (156 chars), `og:description`, and `twitter:description` framing `GehDoc, Software Engineer` first while keeping `SVG to Video` format facts aligned with `SoftwareApplication.description`.
  - JSON-LD `@graph`:
    - `WebSite` (`@id: "https://gehdoc.github.io/#website"`, `url: "https://gehdoc.github.io/"`, `name: "GehDoc"`, `inLanguage: "en"`, `publisher: { "@id": "https://gehdoc.github.io/#person" }`)
    - `ProfilePage` (`@id: "https://gehdoc.github.io/#profile"`, `url: "https://gehdoc.github.io/"`, `name: "GehDoc"`, `inLanguage: "en"`, `isPartOf: { "@id": "#website" }`, `mainEntity: { "@id": "#person" }`, `primaryImageOfPage: { "@id": "#preview" }`, `thumbnailUrl: "https://gehdoc.github.io/assets/avatar.png"`)
    - `Person` (`@id: "https://gehdoc.github.io/#person"`, `name: "GehDoc"`, `alternateName: "gehdoc"`, `url: "https://gehdoc.github.io/"`, `sameAs`, `image: { "@type": "ImageObject", "@id": "https://gehdoc.github.io/#avatar", "url": "https://gehdoc.github.io/assets/avatar.png", "contentUrl": "https://gehdoc.github.io/assets/avatar.png", "width": 460, "height": 460, "caption": "GehDoc" }`, `jobTitle`, `description`, `mainEntityOfPage: { "@id": "#profile" }`)
    - `ImageObject` (`@id: "https://gehdoc.github.io/#preview"`, `url: "https://gehdoc.github.io/assets/social-preview.png"`, `contentUrl: "https://gehdoc.github.io/assets/social-preview.png"`, `width": 1200, "height": 630`, `caption: "GehDoc — Software Engineer"`)
    - `SoftwareApplication` / `SoftwareSourceCode` (`@id: "https://gehdoc.github.io/svg-to-video/#software"`, `applicationCategory: "MultimediaApplication"`, `image: "https://gehdoc.github.io/svg-to-video/icon-192x192.png"`, `screenshot: "https://gehdoc.github.io/svg-to-video/assets/social-preview.png"`, updated `description`)
  - Open Graph & Twitter (`summary_large_image`) point `og:image` / `twitter:image` to `https://gehdoc.github.io/assets/social-preview.png` (`1200x630`, `image/png`, with `og:image:alt` and `twitter:image:alt`).
  - Featured project copy updated to cover CSS/SMIL SVGs and Lottie (`.json`, `.lottie`, `.tgs`) to WebM, MP4, MKV, MOV, WebP, aPNG, and GIF with alpha transparency across browser, CLI, Docker, and MCP.
  - Animated demo uses `demo.webm` primary + `https://gehdoc.github.io/svg-to-video/assets/demo.webp` fallback (Option 1).
- **Security & Trust Boundaries**:
  - `googleccacb5bf30ac42a1.html` remains untouched.
  - All external links retain `rel="noopener"`, no `innerHTML` or unvalidated URLs are introduced, and `e2e/static-server.mjs` enforces strict `ROOT + path.sep` containment.

## 🕵️ Subagent Spec Review

_Reviewed by: Principal DevEx & Technical SEO Reviewer (`56402981-be1d-4e39-b6bb-43f6620cfcd1`)_

### 🎯 Strategy, A11Y & SEO Assessment

- Strategy effectively resolves homepage title/identity disambiguation, same-origin favicon/avatar/preview hosting, `robots.txt` `noindex` crawlability, and `demo.webp` fallback integration while keeping zero runtime dependencies.

### 🔍 Identified Blindspots & Recommendations

- 🔴 **Blocker**: None.
- 🟡 **Recommendation (Addressed in spec & implementation)**:
  - Add `styles/main.css` rules (`.identity picture { display: block; flex-shrink: 0; }`, `.avatar { display: block; object-fit: cover; }`) to avoid flex shrinking or extra line-box height from `<picture>`.
  - Keep `<meta name="description">`, `og:description`, and `twitter:description` person/portfolio-first while keeping `SVG to Video` format facts synced; use `"GehDoc — Software Engineer"` for `og:title` / `twitter:title` and `"GehDoc"` for `<title>` and `og:site_name`.
  - Define exact `@graph` `@id`s, `ImageObject` nodes (`#avatar` `460x460`, `#preview` `1200x630`), and `twitter:image:alt`.
  - Verify live `https://gehdoc.github.io/svg-to-video/storybook/` serves `noindex` and `https://gehdoc.github.io/svg-to-video/assets/demo.webp` returns `200 OK` (`image/webp`).
  - Harden `setupDemoPlayback` and `setupLightbox` in `scripts/main.js` for synchronous `video.error` and `"error"` event fallback (and update stale GIF comments/test names).
  - Promote `scripts/validate-site.mjs` checks (local asset existence, `@graph` `@id` resolution, `robots.txt` storybook rule) from optional to required.
  - Keep `.description` concise (247 chars) for `1280x800` desktop zero-scroll verification.
- 💡 **Suggestion (Adopted in spec & implementation)**:
  - Keep DOM/favicon links `./`-relative for local Playwright testing and SEO/JSON-LD URLs canonical (`https://gehdoc.github.io/...`); scope `sitemap.xml` `<lastmod>` bump strictly to `https://gehdoc.github.io/`; add `pageerror`, `<title>`, and `.avatar` `naturalWidth > 0` check in `e2e/a11y.spec.mjs`; tighten `e2e/static-server.mjs` `ROOT + path.sep` guard.

### 🚦 Verdict

- 🟡 Approved with Recommendations (all recommendations incorporated and verified).

## ✅ Task List

- [x] **Subagent Spec Review & Kickoff Preparation**
  - [x] Complete independent subagent spec review above
  - [x] Obtain developer kickoff approval (`🟠 Pending` ➔ `🔵 In Progress`)
- [x] **Hosted Favicons & Preview Assets**
  - [x] Unstash prepared favicons (`favicon.ico`, `favicon-48x48.png`, `favicon-96x96.png`, `icon-192x192.png`, `apple-touch-icon.png`) and `assets/` (`avatar.png`, `avatar-128.webp`, `social-preview.png`)
- [x] **HTML, CSS, JS, SEO & Validation Updates**
  - [x] Update `<title>`, person-first `<meta>`, Open Graph, Twitter Card, and JSON-LD `@graph` in `index.html`
  - [x] Switch hero avatar to `<picture>` (`avatar-128.webp` + `avatar.png` fallback) and add `.identity picture` CSS rules in `styles/main.css`
  - [x] Update featured `SVG to Video` description (247 chars) and swap `demo.gif` fallback to `demo.webp`
  - [x] Harden `setupDemoPlayback` and `setupLightbox` in `scripts/main.js` for synchronous `.error` and `"error"` event fallback, and update/expand `tests/main.test.mjs`
  - [x] Fix `robots.txt` (allow `/svg-to-video/storybook*` crawling) and update `sitemap.xml` (`lastmod` `2026-12-14`, `priority` `1.0` for `https://gehdoc.github.io/`)
  - [x] Add root `llms.txt`
  - [x] Extend `scripts/validate-site.mjs` (local assets, `@graph` `@id`s, `robots.txt` storybook rule)
  - [x] Update `e2e/static-server.mjs` (`.webp`/`.ico` MIME types, `ROOT + path.sep` guard) and `e2e/a11y.spec.mjs` (`pageerror` + `<title>` + `.avatar` load check)
- [x] **SEO, Accessibility & Live Asset Pre-Flight**
  - [x] Verify live `https://gehdoc.github.io/svg-to-video/storybook/` (`<meta name="robots" content="noindex, nofollow" />`), `demo.webp` (`HTTP/2 200`, `image/webp`), `icon-192x192.png` (`HTTP/2 200`), and `social-preview.png` (`HTTP/2 200`)
  - [x] Verify `googleccacb5bf30ac42a1.html` is untouched
  - [x] Run `npm run format`, `npm run check`, and `npm run test:e2e`
- [x] **Subagent PR Review & Handover (`🟡 To be reviewed`)**
  - [x] Complete independent subagent PR review below (`git diff master`)
  - [x] Update spec status to `🟡 To be reviewed` and open/update PR for human review

## 🧪 Verification Plan

- [x] `npm run check` (Prettier, `html-validate`, ESLint, extended `validate-site.mjs`, `tsc --noEmit`, `node --test`: 8/8 passed)
- [x] `npm run test:e2e` (Playwright + Axe WCAG 2.1 A/AA, `1280x800` desktop no vertical scroll, `390x844` mobile no horizontal overflow, zero `pageerror`s, `.avatar` loaded: 3/3 passed)
- [x] Live Remote Check: `curl -sSI` / `curl -sSL` confirmed `https://gehdoc.github.io/svg-to-video/storybook/` serves `noindex, nofollow`, and `demo.webp` (`image/webp`), `icon-192x192.png`, and `social-preview.png` all return `HTTP/2 200`.

## 🕵️ Subagent PR Review

_Reviewed by: Principal Frontend & SEO PR Reviewer (`daa283ee-1daa-4e71-a457-5391e9bab31d`)_

### 🎯 Scope & Diff Verification

- Strictly matches `specs/pending/seo-portfolio-refresh.md`; zero stray files, debug logs, or runtime dependencies; `googleccacb5bf30ac42a1.html` verified untouched.

### 📝 Accessibility, Security & SEO Audit

- Verified `<title>GehDoc</title>`, `og:title` / `twitter:title` (`"GehDoc — Software Engineer"`), person-first descriptions, JSON-LD `@graph` (`#website`, `#preview`, `#profile`, `#person`, `#avatar`, `#software`), hosted favicons/assets, `demo.webp` fallback, `robots.txt`, `sitemap.xml`, `llms.txt`, and `e2e/static-server.mjs` `ROOT + path.sep` guard.

### 🔍 Findings

- 🔴 **Action Required**: None.
- 🟡 **Recommendation (Addressed)**: Updated `scripts/validate-site.mjs` (`toLocalAssetPath` bare/subpath handling and recursive `@id` collection) and transitioned spec status to `🟡 To be reviewed`.
- 💡 **Suggestion (Adopted)**: Added defensive `playPromise` guard and `{ once: true }` error listener in `setupLightbox` (`scripts/main.js`).

### 🚦 Verdict

- 🟢 Ready for Human Review (`daa283ee-1daa-4e71-a457-5391e9bab31d`)

## 📝 Change Log

- _2026-12-14: Initial spec drafted on `fix/seo-portfolio-refresh`._
- _2026-12-14: Incorporated Principal DevEx & Technical SEO Reviewer (`56402981-be1d-4e39-b6bb-43f6620cfcd1`) recommendations; developer approved kickoff with `llms.txt` included and `"GehDoc — Software Engineer"` for `og:title` / `twitter:title`._
- _2026-12-14: Implemented all code, asset, validation, and test updates; verified `npm run check`, `npm run test:e2e`, and live URLs._
- _2026-12-14: Completed Subagent PR Review (`daa283ee-1daa-4e71-a457-5391e9bab31d`, `🟢 Ready for Human Review`), applied minor validation/lightbox polish, and moved spec to `🟡 To be reviewed`._
- _2026-12-14: Added `npm run serve` (`node e2e/static-server.mjs`) to `package.json` and documented it in `README.md`._
- _2026-12-14: Developer approved PR #16; spec archived to `specs/completed/seo-portfolio-refresh.md` (`🟢 Completed`)._
