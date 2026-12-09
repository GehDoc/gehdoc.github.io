# gehdoc.github.io

Personal GitHub Pages portfolio site highlighting open-source projects by **GehDoc**, including [SVG to Video](https://gehdoc.github.io/svg-to-video/).

## Local Development

The site is pure static HTML/CSS/JS with zero runtime dependencies. Dev tooling is used solely for formatting, linting, JSDoc typechecking, unit tests, and CI validation.

```bash
# Install dev tooling (also enables Husky pre-commit hooks)
npm install

# Run all checks (formatting, HTML & JS lint, site validation, JSDoc typecheck, unit tests)
npm run check

# Run JS/MJS unit tests, typecheck, or Playwright A11Y tests individually
npm test
npm run typecheck
npm run test:e2e

# Auto-format files with Prettier
npm run format

# Dry-run weekly history generator (optional: --week 2026-W49 --repos svg-to-video,quick-tripper)
node scripts/update-history.mjs --dry-run
```

You can preview the site locally with any static file server, for example:

```bash
npx serve .
```

## Contributing

- `master` is protected: open a branch and submit a Pull Request.
- Pre-commit hooks (`husky` + `lint-staged`) automatically format and lint staged files.
- GitHub Actions runs `npm run check` on all PRs targeting `master`.
- See [AGENTS.md](./AGENTS.md) for repo conventions and SEO/validation guidelines.
