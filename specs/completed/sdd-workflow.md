# Spec: Slim Spec-Driven Development (SDD) Workflow

**GitHub Issue**: N/A
**Status**: 🟢 Completed

## 🎯 Objective

Introduce a lightweight Spec-Driven Development (SDD) workflow, contributor guide, and SEO audit checklist adapted from `svg-to-video` to keep `gehdoc.github.io` changes structured, reviewed, and consistent without adding build or runtime complexity.

## 🛠 Technical Strategy

- **Scope & Files**: `AGENTS.md`, `CONTRIBUTING.md`, `GEMINI.md`, `README.md`, `.github/copilot-instructions.md`, `.github/pull_request_template.md`, `specs/template.md`, `specs/pending/sdd-workflow.md`, `specs/completed/.gitkeep`.
- **Static-Site & Dependency Budget**: Zero runtime or dev dependencies added.
- **Accessibility & Layout**: N/A (documentation and workflow templates only; no HTML/CSS/JS runtime changes).
- **SEO & Metadata Impact**: Codifies an explicit SEO & metadata audit checklist (`<title>`, `<meta name="description">`, Open Graph, Twitter Card, JSON-LD `@graph`, same-origin favicons/preview assets, `sitemap.xml` `<lastmod>`, `robots.txt`).
- **Security & Trust Boundaries**: Preserves `googleccacb5bf30ac42a1.html` and enforces URL/DOM and CI permission review when scripts or workflows change.

## 🕵️ Subagent Spec Review

_Bootstrap waiver_: Developer directly approved introducing the slim SDD workflow (`AGENTS.md`, `CONTRIBUTING.md`, `specs/template.md`) on its own branch first before migrating active work into `specs/pending/`.

## ✅ Task List

- [x] **Subagent Spec Review & Kickoff Preparation**
  - [x] Recorded bootstrap kickoff approval from developer (`🟠 Pending` ➔ `🔵 In Progress`)
- [x] **Implementation**
  - [x] Add `specs/template.md` tailored for static-site, A11Y, and SEO checks
  - [x] Add `CONTRIBUTING.md` with SDD lifecycle, Conventional Commits, and SEO audit checklist
  - [x] Update `AGENTS.md`, `GEMINI.md`, `README.md`, `.github/copilot-instructions.md`, and `.github/pull_request_template.md`
- [x] **Verification & Subagent PR Review (`🟡 To be reviewed`)**
  - [x] Run `npm run format` and `npm run check`
  - [x] Run independent `research` subagent review on `git diff master` and resolve all `🔴 Action Required` findings
  - [x] Update spec status to `🟡 To be reviewed`

## 🧪 Verification Plan

- [x] `npm run format` and `npm run check` (Prettier formatting + `html-validate` + ESLint + `validate-site.mjs` + `tsc --noEmit` + `node --test`)
- [x] `npm run test:e2e` (3/3 Playwright + Axe checks passed locally; docs-only PR)
- [x] Independent subagent review verifying `master`-aligned references, cross-links, and workflow clarity

## 🕵️ Subagent PR Review

_Reviewed by: Principal DevEx Reviewer (`2c735be6-3670-4456-9e51-feeb24059fbe`)_

### 🎯 Scope & Diff Verification

- Verified changes remain strictly scoped to SDD documentation, templates, and agent/PR instructions on `docs/sdd-workflow` branched from `master` (`c1d39be`).

### 📝 Accessibility, Security & SEO Audit

- No HTML/CSS/JS runtime changes; `googleccacb5bf30ac42a1.html` untouched; SEO checklist aligns with `index.html`, `sitemap.xml`, and `robots.txt` on `master`.

### 🔍 Findings

- 🔴 **Action Required (Resolved)**: Removed non-`master` references (`toSafeHttpsUrl`, `WebSite` in `@graph`, and nonexistent `assets/` / `favicon.ico` assumptions) from `specs/template.md` and `CONTRIBUTING.md`, and updated `.github/copilot-instructions.md` to accurately list all `npm run check` + `npm run test:e2e` checks and `specs/pending/` workflow.
- 🟡 **Recommendation (Resolved)**: Added bootstrap waiver note and `test:e2e` status to this spec, added `refactor`/`test`/`chore` branch prefixes and trivial/bot PR `N/A` exemptions across `AGENTS.md`, `CONTRIBUTING.md`, and `.github/pull_request_template.md`, and synced `GEMINI.md` with `npm run test:e2e`.
- 💡 **Suggestion (Resolved)**: Made subagent wording tool-agnostic (`e.g., invoke_subagent`), noted `🔴 Blocked` in `CONTRIBUTING.md`, and standardized lowercase `gehdoc` issue URL in `specs/template.md`.

### 🚦 Verdict

- 🟢 Ready for Human Review (re-verified by `2c735be6-3670-4456-9e51-feeb24059fbe`)

## 📝 Change Log

- _2026-12-14: Initial spec and slim SDD documentation drafted on `docs/sdd-workflow`._
- _2026-12-14: Addressed all Principal DevEx Reviewer findings and aligned references with `master`._
- _2026-12-14: Final re-verification passed (`🟢 Ready for Human Review`)._
- _2026-12-14: Developer approved PR #15; spec archived to `specs/completed/sdd-workflow.md` (`🟢 Completed`)._
