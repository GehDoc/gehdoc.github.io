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
```

You can preview the site locally at `http://127.0.0.1:4173` using the built-in static server:

```bash
npm run serve
```

## Contributing

- `master` is protected: open a branch from `master` and submit a Pull Request.
- Changes follow a lightweight Spec-Driven Development (SDD) workflow (`specs/pending/` ➔ `specs/completed/`).
- Pre-commit hooks (`husky` + `lint-staged`) automatically format and lint staged files.
- GitHub Actions runs `npm run check` and `npm run test:e2e` on all PRs targeting `master`.
- See [CONTRIBUTING.md](./CONTRIBUTING.md) and [AGENTS.md](./AGENTS.md) for SDD workflow, commit conventions, and SEO/validation guidelines.
