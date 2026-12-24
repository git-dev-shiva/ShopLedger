# Repository Guidelines

## Project Structure & Module Organization

`server.js` starts Express, serves the UI, and mounts the API routers in `routes/`. Keep business rules in `lib/`, including pricing, GST, inventory, Khata, invoices, and reports. `config.js` holds shop settings and coupon definitions. Browser assets live in `public/`, with JavaScript in `public/js/` and styles in `public/css/`. `data/db.json` contains persisted business records. The architecture diagram is in `docs/architecture.svg`.

## Development Commands

- `npm ci` installs the dependencies recorded in `package-lock.json`.
- `npm start` runs the server using the port in `config.js` or the `PORT` environment variable.
- `node --test` runs the tests in `test/`. The `npm test` script remains a failing placeholder.

There is no build script. Use a copy of the data before exercising write endpoints locally.

## Coding Style & Naming

Follow the existing JavaScript style with two-space indentation, single-quoted strings, semicolons, and CommonJS `require` and `exports`. Use camelCase for functions and variables, and descriptive lowercase filenames such as `lib/pricing.js`. Keep request handling in routers and reusable calculations in `lib/`. No formatter or linter is configured.

## Testing Guidelines

Tests use the built-in `node:test` and `node:assert/strict` modules. Place tests in `test/` with names such as `pricing.test.js` and run `node --test`. No coverage threshold is configured. Cover GST slabs, coupon limits, stock boundaries, credit limits, and invoice reconciliation. Use in-memory fixtures and avoid modifying the live JSON data.

## Commits & Pull Requests

The available commit history uses a short `fix: ...` subject, as in `fix: fix the invoice mismatch`. Use concise, descriptive subjects. In pull requests, summarize behavior changes, describe verification, link related issues when available, and include screenshots for UI changes.

## Security & Data

Avoid committing real customer records or secrets. The admin key is currently defined in `config.js`; use environment-based configuration when introducing new credentials. Review checkout and invoice calculations together when changing tax or discount rules.
