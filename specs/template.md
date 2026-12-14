# Spec: [ID / Short Title]

**GitHub Issue**: [#IssueNumber](https://github.com/gehdoc/gehdoc.github.io/issues/IssueNumber) _(or N/A)_
**Status**: 🟠 Pending / 🔵 In Progress / 🟡 To be reviewed / 🟢 Completed / 🔴 Blocked

## 🎯 Objective

_One or two sentences summarizing the user/SEO value and goal._

## 🛠 Technical Strategy

- **Scope & Files**: (e.g., `index.html`, `styles/main.css`, `scripts/main.js`, `robots.txt`, `sitemap.xml`)
- **Static-Site & Dependency Budget**: Confirm zero runtime dependencies are introduced.
- **Accessibility & Layout**: (e.g., WCAG 2.1 A/AA compliance, desktop `1280x800` without vertical scroll, mobile `390x844` without horizontal overflow, `prefers-reduced-motion` support).
- **SEO & Metadata Impact**: (e.g., `<title>`, `<meta name="description">`, Open Graph, Twitter Card, Schema.org JSON-LD `@graph`, `sitemap.xml` `<lastmod>`, `robots.txt`, hosted favicons/preview assets).
- **Security & Trust Boundaries** _(if applicable)_:
  - DOM/URL sanitization (URL protocol validation permitting `https:` only, no `innerHTML` with untrusted data), `rel="noopener"` on external links, `googleccacb5bf30ac42a1.html` untouched, CI workflow permissions.

## 🕵️ Subagent Spec Review

_Reviewed by: [Reviewer Persona (`conversationId`)]_

### 🎯 Strategy, A11Y & SEO Assessment

- [Assessment of approach, static-site simplicity, SEO coherence, and accessibility impact]

### 🔍 Identified Blindspots & Recommendations

- [Categorized items: 🔴 Blocker / 🟡 Recommendation / 💡 Suggestion]

### 🚦 Verdict

- [🟢 Approved / 🟡 Approved with Recommendations / 🔴 Needs Revision]

## ✅ Task List

- [ ] **Subagent Spec Review & Kickoff Preparation**
  - [ ] Complete independent subagent spec review above
  - [ ] Obtain developer kickoff approval (`🟠 Pending` ➔ `🔵 In Progress`)
- [ ] **Implementation**
  - [ ] [Task 1]
  - [ ] [Task 2]
- [ ] **SEO, Accessibility & Verification Pre-Flight**
  - [ ] Keep `<title>`, `<meta name="description">`, Open Graph, Twitter Card, and JSON-LD synchronized
  - [ ] Update `<lastmod>` (`YYYY-MM-DD`) in `sitemap.xml` if page content changed
  - [ ] Verify `googleccacb5bf30ac42a1.html` is untouched
  - [ ] Run `npm run format`, `npm run check`, and `npm run test:e2e`
- [ ] **Subagent PR Review & Handover (`🟡 To be reviewed`)**
  - [ ] Complete independent subagent PR review below (`git diff master`)
  - [ ] Update spec status to `🟡 To be reviewed` and open/update PR for human review

## 🧪 Verification Plan

- [ ] `npm run check` (Prettier, `html-validate`, ESLint, `validate-site.mjs`, `tsc --noEmit`, `node --test`)
- [ ] `npm run test:e2e` (Playwright + Axe WCAG 2.1 A/AA and desktop/mobile viewport layout checks)
- [ ] Visual/Metadata Inspection: [Describe any asset, social card, or SEO tag checks]

## 🕵️ Subagent PR Review

_Reviewed by: [Reviewer Persona (`conversationId`)]_

### 🎯 Scope & Diff Verification

- [Assessment of `git diff master`, ensuring changes match approved spec and no stray files or debug logs remain]

### 📝 Accessibility, Security & SEO Audit

- [Verify WCAG 2.1 AA, zero runtime dependencies, URL/DOM safety, and synchronized SEO/sitemap metadata]

### 🔍 Findings

- [Categorized items: 🔴 Action Required / 🟡 Recommendation / 💡 Suggestion]

### 🚦 Verdict

- [🟢 Ready for Human Review / 🔴 Action Required]

## 📝 Change Log

- _YYYY-MM-DD: Initial spec created._
