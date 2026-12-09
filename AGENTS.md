# Agent Guidelines (`gehdoc.github.io`)

## Overview

This repository hosts **GehDoc's personal portfolio** on GitHub Pages (`https://gehdoc.github.io/`).
It is a **zero-runtime-dependency static site**—keep it fast, self-contained, and free of unnecessary build complexity.

## Repository Structure

- `index.html`: Main landing page, SVG icons, Open Graph/Twitter tags, and Schema.org JSON-LD.
- `styles/main.css`: Extracted site stylesheet (layout, glow, lightbox, history modal).
- `scripts/main.js`: Browser ES module driving video playback/fallback, lightbox, history modal, and mouse-reactive glow (JSDoc-typed).
- `data/history.json`: Structured weekly project milestones rendered in the homepage "What's New" strip and History modal.
- `sitemap.xml` & `robots.txt`: Search engine discovery and crawl rules.
- `googleccacb5bf30ac42a1.html`: Google Search Console verification token (**do not modify, format, or delete**).
- `scripts/validate-site.mjs`: Validates JSON-LD in `index.html`, `data/history.json`, `sitemap.xml`, and the Google verification file.
- `scripts/update-history.mjs`: Collects weekly GitHub activity across tracked repos, summarizes via GitHub Models, and updates `data/history.json` and `index.html`.
- `tests/*.test.mjs`: Unit tests for `scripts/main.js` and `scripts/update-history.mjs` executed via `node --test` (`happy-dom`).
- `e2e/*.spec.mjs`: Playwright + Axe accessibility and viewport layout tests (`npm run test:e2e`).
- `.github/workflows/ci.yml`: Runs `npm run check` and `npm run test:e2e` on every PR and push to `master`.
- `.github/workflows/update-history.yml`: Weekly schedule + manual backfill workflow opening a PR with history updates.

## Rules & Conventions

1. **Branching & PRs:** Never commit directly to `master`. Always work on a branch and open a Pull Request (linear history is enforced).
2. **HTML & Accessibility:**
   - Follow `html-validate:recommended` rules configured in `.htmlvalidate.json`.
   - Escape raw entities in HTML text (e.g., `&amp;`).
   - Follow Prettier's HTML formatting (`<!doctype html>`).
   - Decorative images with `alt=""` must not include `aria-hidden="true"`.
3. **SEO & Sitemap Consistency:**
   - When updating project descriptions or metadata in `index.html`, keep the `<title>`, `<meta name="description">`, Open Graph, Twitter Card, and `<script type="application/ld+json">` blocks in sync.
   - Update `<lastmod>` (`YYYY-MM-DD`) in `sitemap.xml` when making meaningful content changes.
4. **Verification Before Commit:**
   - Run `npm run format` if formatting changed, then verify everything passes with:
     ```bash
     npm run check
     ```
   - `husky` + `lint-staged` runs Prettier and `html-validate` automatically on staged files during `git commit`.
