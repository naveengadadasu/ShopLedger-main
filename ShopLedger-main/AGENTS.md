# Repository Guidelines

## Project Structure & Modules

ShopLedger is a Node.js/Express application using CommonJS modules. `server.js` starts the app and mounts API routes; `routes/` contains product, order, customer, and report endpoints. Domain logic lives in `lib/` (pricing, tax, orders, inventory, ledger, invoices, and reports). The browser UI and assets are under `public/` (`index.html`, `js/`, and `css/`). `data/db.json` is the local JSON database, `config.js` holds runtime configuration, and `docs/` contains architecture material. There is no dedicated test directory currently.

## Build, Test, and Development

- `npm install` installs the dependencies declared in `package-lock.json`.
- `npm start` runs `node server.js`; use it to launch the app locally.
- `npm test` is currently a placeholder that exits with an error because no tests are configured. Do not treat it as a passing verification command.

The app uses port configuration from `config.js`. Keep local data changes in mind when running features that write to `data/db.json`.

## Coding Style & Naming

Follow the existing JavaScript style: CommonJS `require`/`module.exports`, two-space indentation, single-quoted strings, and semicolons. Use descriptive lower camel case for variables and functions; route and library filenames are lowercase and domain-oriented (for example, `routes/orders.js`, `lib/pricing.js`). Keep HTTP handling in `routes/` and reusable business rules in `lib/`.

## Testing Guidelines

No testing framework, lint command, or coverage threshold is configured. For changes, manually exercise the affected API or UI flow with `npm start` and inspect the relevant behavior. If adding tests, introduce a repeatable test framework and document its command in `package.json`.

## Commits & Pull Requests

Git history is not present in this checkout, so no repository-specific commit convention can be confirmed. Use short imperative commit subjects (for example, `Add order discount validation`). Pull requests should summarize behavior changes, note any data/configuration impact, link related issues when available, and include screenshots for visible UI changes. Describe the checks performed and any untested areas.

## Security & Configuration

Keep secrets and machine-specific settings out of source control. Validate request data at API boundaries and preserve existing JSON data shape when changing persistence logic. Avoid committing temporary or personal edits to `data/db.json`.
