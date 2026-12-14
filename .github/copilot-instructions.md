# GitHub Copilot Instructions

Please follow the repository guidelines in [AGENTS.md](../AGENTS.md):

- Keep the site a pure static GitHub Pages project (no runtime dependencies).
- Never modify or reformat `googleccacb5bf30ac42a1.html`.
- Keep HTML/Open Graph/Twitter/JSON-LD metadata and `sitemap.xml` (`YYYY-MM-DD`) consistent when updating page content.
- Follow the slim SDD workflow (`specs/pending/` ➔ `specs/completed/`) in [CONTRIBUTING.md](../CONTRIBUTING.md) for non-trivial changes.
- Validate all changes locally with `npm run check` (`prettier --check`, `html-validate`, `eslint`, `validate-site.mjs`, `tsc --noEmit`, and `node --test`) and `npm run test:e2e` (when HTML/CSS/JS changes).
- Target `master` via Pull Request with clean, linear commit history.
