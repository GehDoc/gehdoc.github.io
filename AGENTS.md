# Agent Guidelines (`gehdoc.github.io`)

## Overview

This repository hosts **GehDoc's personal portfolio** on GitHub Pages (`https://gehdoc.github.io/`).
It is a **zero-runtime-dependency static site**—keep it fast, self-contained, and free of unnecessary build complexity.
All non-trivial changes follow a lightweight **Spec-Driven Development (SDD)** workflow; see [CONTRIBUTING.md](./CONTRIBUTING.md) and [specs/template.md](./specs/template.md).

## Repository Structure

- `index.html`: Main landing page, SVG icons, Open Graph/Twitter tags, and Schema.org JSON-LD.
- `styles/main.css`: Extracted site stylesheet (layout, glow, lightbox).
- `scripts/main.js`: Browser ES module driving video playback/fallback, lightbox, and mouse-reactive glow (JSDoc-typed).
- `sitemap.xml` & `robots.txt`: Search engine discovery and crawl rules.
- `googleccacb5bf30ac42a1.html`: Google Search Console verification token (**do not modify, format, or delete**).
- `scripts/validate-site.mjs`: Validates JSON-LD in `index.html`, `sitemap.xml`, and the Google verification file.
- `tests/*.test.mjs`: Unit tests for `scripts/main.js` executed via `node --test` (`happy-dom`).
- `e2e/*.spec.mjs`: Playwright + Axe accessibility and viewport layout tests (`npm run test:e2e`).
- `specs/pending/` & `specs/completed/`: Active and archived SDD specifications (blueprint: `specs/template.md`).
- `.github/workflows/ci.yml`: Runs `npm run check` and `npm run test:e2e` on every PR and push to `master`.

## SDD Core Directives

1. **Branching & Handshake (`master` protected):**
   - Never commit directly to `master`. Always branch from up-to-date `master` and open a Pull Request (linear history is enforced).
   - If linked to Issue `#XX`, create branch `<type>/XX-description` (`feat`, `fix`, `docs`, `refactor`, `test`, `chore`) and spec `specs/pending/XX-description.md`. Otherwise omit the number prefix (`specs/pending/description.md`; never invent a number). Trivial typo fixes and automated bot PRs (e.g., Dependabot) are exempt.
   - PR titles and commits must follow the **Purpose-Driven Principle** (`<type>(<scope>): <purpose-driven title>`) in [CONTRIBUTING.md](./CONTRIBUTING.md#pull-request--commit-standards).
2. **Spec-First & Subagent Spec Review:**
   - Copy `specs/template.md` into `specs/pending/<name>.md` before writing functional code.
   - Before requesting kickoff approval, spawn an independent, fresh-context, read-only review subagent (e.g., `invoke_subagent`) to audit strategy, A11Y, SEO, and safety (`🔴 Blocker`, `🟡 Recommendation`, `💡 Suggestion`), and record the persona, `conversationId`, findings, and verdict under `## 🕵️ Subagent Spec Review`.
   - Wait for human kickoff approval (`🟠 Pending` ➔ `🔵 In Progress`) before coding.
3. **Checklist Discipline:**
   - Update `[x]` task checkboxes in the active spec as tasks are completed and verified.
4. **Subagent PR Review & Handover (`🟡 To be reviewed`):**
   - Before handover, spawn an independent, fresh-context, read-only PR review subagent (e.g., `invoke_subagent`) on `git diff master` to verify scope, A11Y/SEO sync, and absence of stray files or debug logs; record its verdict under `## 🕵️ Subagent PR Review`.
   - When changes touch DOM/URL sanitization, automation scripts, or CI workflows, also include a focused security audit of input/URL bounds and permissions.
   - Mark the spec `🟡 To be reviewed` (keep it in `specs/pending/`), verify checks pass, and open/update the PR.
   - Reply individually to every PR review comment in its thread (`addressed`, `refused`, or `deferred`).
   - Never merge into `master` or archive the spec to `specs/completed/` without human approval and passing CI checks.

## Technical & SEO Rules

1. **HTML & Accessibility:**
   - Follow `html-validate:recommended` rules configured in `.htmlvalidate.json`.
   - Escape raw entities in HTML text (e.g., `&amp;`).
   - Follow Prettier's HTML formatting (`<!doctype html>`).
   - Decorative images with `alt=""` must not include `aria-hidden="true"`.
   - Preserve WCAG 2.1 A/AA compliance and viewport bounds (`1280x800` desktop without vertical scroll; `390x844` mobile without horizontal overflow).
2. **SEO & Sitemap Consistency:**
   - Keep `<title>`, `<meta name="description">`, Open Graph, Twitter Card, and `<script type="application/ld+json">` blocks in sync per [CONTRIBUTING.md](./CONTRIBUTING.md#seo--metadata-audit-checklist).
   - Update `<lastmod>` (`YYYY-MM-DD`) in `sitemap.xml` when making meaningful content changes.
   - Do not modify `googleccacb5bf30ac42a1.html`.
3. **Verification Before Commit:**
   - Run `npm run format` if formatting changed, then verify everything passes with:
     ```bash
     npm run check
     npm run test:e2e
     ```
   - `husky` + `lint-staged` runs Prettier and `html-validate` automatically on staged files during `git commit`.
