# Contributing to Spiderverse: Web Slinger

Thank you for your interest in contributing to **Spiderverse: Web Slinger**!

## Local Development

The project is built with vanilla HTML5, CSS3, and JavaScript with no build step required.

1. Serve the repository locally:
   ```bash
   npx serve .
   # or
   python -m http.server 8080
   ```
2. Open `http://localhost:8080` in a modern desktop or mobile browser.
3. Run syntax checks and tests before submitting changes:
   ```bash
   npm test
   ```

## Script Architecture

Scripts are loaded sequentially in `index.html` under `window.WebSlinger*` namespaces:
- Keep modules wrapped in strict IIFEs (`(function(window) { 'use strict'; ... })(window);`).
- Preserve zero external runtime dependencies.
- Document public classes and prototype methods with JSDoc comments.

## Pull Request Process

1. Fork the repository and create a feature branch from `main`.
2. Follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
3. Verify the game runs cleanly with no console errors and that all tests pass.
4. Open a pull request describing the motivation and verification steps.
