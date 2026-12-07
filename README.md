# gehdoc.github.io

Personal GitHub Pages portfolio site highlighting open-source projects by **GehDoc**, including [SVG to Video](https://gehdoc.github.io/svg-to-video/).

## Local Development

The site is pure static HTML/CSS with zero runtime dependencies. Dev tooling is used solely for formatting, linting, and pre-commit/CI validation.

```bash
# Install dev tooling (also enables Husky pre-commit hooks)
npm install

# Run all checks (formatting, HTML validation, JSON-LD & sitemap checks)
npm run check

# Auto-format files with Prettier
npm run format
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
