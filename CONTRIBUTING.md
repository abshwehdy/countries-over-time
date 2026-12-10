# Contributing to Countries Over Time

Thank you for helping. This project is the code behind [Libya Over Time](https://libyaovertime.org), and it is built so that
anyone can run a referenced, neutral timeline of their own country's history.

## Ways to help

- **Report a bug or suggest a feature:** open an issue using one of the forms.
- **Correct or add Libya content:** please use the site's own form at <https://libyaovertime.org/suggest>, not a pull
  request. Content goes through the editorial team and the database, not this repository.
- **Translate the interface:** the words on buttons, menus and pages live in `lib/i18n.ts`.
- **Improve the code:** fork the repository, make your change on a branch and open a pull request.

## Running it on your computer

```bash
git clone https://github.com/abshwehdy/countries-over-time.git
cd countries-over-time
npm install
npm run dev        # http://localhost:3000, with the bundled sample data, no database needed
```

See the README for connecting Supabase and deploying.

## Before you open a pull request

1. `npx tsc --noEmit` passes.
2. `npm run build` passes.
3. Check your change in English and, if it touches public pages, in Arabic (`/ar/...`), on a phone-sized screen and in dark mode.
4. Keep pull requests small and about one thing. Describe what changed and how you checked it.

An automatic check runs the type check and build on every pull request.

## Principles to keep

- **Neutral by design.** Features must not push a reading of contested history. Disputed points stay visible.
- **Sources first.** Anything that shows an entry should keep its sources and verification label within reach.
- **Accessible.** Real buttons and links, labels on every input, enough colour contrast, keyboard use.
- **Secure.** The website never uses the Supabase service-role key. All writes go through the signed-in user's session
  and are checked by row-level security in the database.
- **Light on the server.** The site runs on Cloudflare Workers' free plan, which allows very little processing per
  request. Prefer work in the database or the browser.

## Licence of contributions

By contributing code you agree that it is released under the project's licence, the GNU AGPL-3.0 (see `NOTICE.md`).
