# Agent Guidelines (`gehdoc.github.io`)

## Overview

This repository hosts **GehDoc's personal portfolio** on GitHub Pages (`https://gehdoc.github.io/`).
It is a **zero-runtime-dependency static site**—keep it fast, self-contained, and free of unnecessary build complexity.

## Repository Structure

- `index.html`: Main landing page, SVG icons, Open Graph/Twitter tags, and Schema.org JSON-LD.
- `styles/main.css`: Extracted site stylesheet (layout, glow, lightbox).
- `scripts/main.js`: Browser ES module driving video playback/fallback, lightbox, and mouse-reactive glow (JSDoc-typed).
- `sitemap.xml` & `robots.txt`: Search engine discovery and crawl rules.
- `googleccacb5bf30ac42a1.html`: Google Search Console verification token (**do not modify, format, or delete**).
- `scripts/validate-site.mjs`: Validates JSON-LD in `index.html`, `sitemap.xml`, and the Google verification file.
- `tests/*.test.mjs`: Unit tests for `scripts/main.js` executed via `node --test` (`happy-dom`).
- `e2e/*.spec.mjs`: Playwright + Axe accessibility and viewport layout tests (`npm run test:e2e`).
- `.github/workflows/ci.yml`: Runs `npm run check` and `npm run test:e2e` on every PR and push to `master`.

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
