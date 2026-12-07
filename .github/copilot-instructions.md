# GitHub Copilot Instructions

Please follow the repository guidelines in [AGENTS.md](../AGENTS.md):

- Keep the site a pure static GitHub Pages project (no runtime dependencies).
- Never modify or reformat `googleccacb5bf30ac42a1.html`.
- Keep HTML/Open Graph/Twitter/JSON-LD metadata and `sitemap.xml` (`YYYY-MM-DD`) consistent when updating page content.
- Validate all changes locally with `npm run check` (`prettier --check`, `html-validate`, and `node scripts/validate-site.mjs`).
- Target `master` via Pull Request with clean, linear commit history.
