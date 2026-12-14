# Contributing Guide

Welcome! This repository hosts **GehDoc's personal portfolio** (`https://gehdoc.github.io/`) as a zero-runtime-dependency static site, and follows a lightweight **Spec-Driven Development (SDD)** workflow for changes.

---

## 🧭 Project Navigation

- **[README.md](./README.md)**: Local development commands and overview.
- **[AGENTS.md](./AGENTS.md)**: AI agent protocols, branching rules, and SDD directives.
- **[specs/template.md](./specs/template.md)**: Blueprint for new feature, fix, or SEO specs.
- **[specs/pending/](./specs/pending/)**: Active specifications in progress or awaiting review.
- **[specs/completed/](./specs/completed/)**: Archived specifications for merged work.

---

## 📋 Spec-Driven Development (SDD) Protocol

All meaningful changes (features, fixes, SEO/metadata refreshes, automation, or refactors) follow this lifecycle:

1. **Branch from `master`**: Never commit directly to `master` (linear history is enforced).
   - Linked to GitHub Issue `#XX`: `<type>/XX-description` (e.g., `feat/XX-...`, `fix/XX-...`, `docs/XX-...`, `refactor/XX-...`, `test/XX-...`, `chore/XX-...`) with `specs/pending/XX-description.md`.
   - Not linked to an issue: `<type>/description` with `specs/pending/description.md`.
   - Trivial typo fixes and automated dependency bumps (e.g., Dependabot) are exempt from creating a spec (`N/A`).
2. **Draft Spec (`🟠 Pending`)**: Copy `specs/template.md` to `specs/pending/<name>.md`, detailing the objective, technical strategy, SEO/A11Y impact, task list, and verification plan (or mark `🔴 Blocked` if external input or dependency blocks progress).
3. **Subagent Spec Review**: Before asking for kickoff approval, spawn an independent, fresh-context, read-only review subagent to evaluate the draft (`🔴 Blocker`, `🟡 Recommendation`, `💡 Suggestion`) and record the persona, conversation ID, findings, and verdict under `## 🕵️ Subagent Spec Review`.
4. **Kickoff (`🔵 In Progress`)**: After human approval, switch the spec status to `🔵 In Progress` and implement changes incrementally, checking off `[x]` tasks as verified.
5. **Verification & SEO Pre-Flight**: Run the full check suite and audit all SEO/A11Y surfaces (see checklist below).
6. **Subagent PR Review & Handover (`🟡 To be reviewed`)**:
   - Spawn an independent, fresh-context, read-only PR review subagent on `git diff master` and record its findings and verdict under `## 🕵️ Subagent PR Review` (resolve any `🔴 Action Required` items before handover).
   - Mark the spec `🟡 To be reviewed` (keeping it in `specs/pending/`), commit, push, and open/update the Pull Request targeting `master`.
   - **One-by-One Review Replies**: Address every individual PR review comment in its own thread, stating whether it was **addressed** (with commit SHA/file), **refused** (with rationale), or **deferred**.
7. **Post-Approval Archival (`🟢 Completed`)**: After human PR approval and passing CI checks (`npm run check` + `npm run test:e2e`):
   - Set spec status to `🟢 Completed`, move it from `specs/pending/` to `specs/completed/`, commit, push, and wait for CI before merging to `master`.

---

## 🔀 Pull Request & Commit Standards

### 🎯 Purpose-Driven Principle ("Why & What", not "How")

PR titles and commit messages must express user, visitor, or SEO value rather than internal refactoring steps:

- ✅ **Good**: `fix(seo): host favicon locally and align title and WebP demo preview`
- ❌ **Bad**: `fix(html): edit title tag, replace gif string, and add png files`

### 🏷 Conventional Commits Format

Use `<type>(<scope>): <purpose-driven title>`:

| Type       | Description                                               |
| :--------- | :-------------------------------------------------------- |
| `feat`     | New user-facing section, widget, or capability.           |
| `fix`      | Bug fix, layout correction, or SEO/crawlability fix.      |
| `docs`     | Documentation, guidelines, or specification-only updates. |
| `refactor` | Structural CSS/JS cleanup without behavior changes.       |
| `test`     | Unit, A11Y, or validation script test additions/updates.  |
| `chore`    | Tooling, CI workflow, or dependency maintenance.          |

---

## 🔍 SEO & Metadata Audit Checklist

Whenever updating page copy, featured projects, or assets:

1. **Title & Meta (`index.html`)**: Keep `<title>`, `<meta name="description">` (concise, search-snippet-friendly), `<meta name="keywords">`, `<link rel="canonical">`, Open Graph (`og:*`), and Twitter Card (`twitter:*`) tags aligned.
2. **Structured Data (`application/ld+json`)**: Keep the `@graph` (`ProfilePage`, `Person`, `SoftwareApplication` / `SoftwareSourceCode`, plus any `WebSite` / `ImageObject` nodes) valid and synchronized with visible page copy.
3. **Favicons & Preview Assets**: Prefer same-origin hosted favicons and preview images so search/social crawlers avoid external redirects.
4. **Crawlability & Sitemaps**:
   - Keep `sitemap.xml` `<lastmod>` (`YYYY-MM-DD`) updated when meaningful content changes.
   - Verify `robots.txt` does not `Disallow:` URLs that rely on meta `noindex` tags (crawlers must fetch a page to read `noindex`).
5. **Verification Token**: Never modify, format, or delete `googleccacb5bf30ac42a1.html`.

---

## 🛠 Commands & Verification

```bash
# Format all files with Prettier
npm run format

# Run formatting check, html-validate, eslint, validate-site.mjs, tsc, and unit tests
npm run check

# Run Playwright + Axe WCAG 2.1 A/AA and viewport layout tests
npm run test:e2e
```
