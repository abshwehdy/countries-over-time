# Countries Over Time

The code behind **[Libya Over Time](https://libyaovertime.org)**: an independent, referenced timeline of Libya's modern history in English and Arabic, with a password-protected editorial dashboard. The project is built so that other countries can follow.

Explore the modern history of Libya through an interactive timeline documenting the events, people, and turning points that have shaped the country.

- Repository: <https://github.com/abshwehdy/countries-over-time> (formerly `libya-timeline`; old links redirect)
- Live site: <https://libyaovertime.org>
- Contact: contact@libyaovertime.org

> **Names.** The repository is called *Countries Over Time*; the website is still *Libya Over Time*. Renaming the repository does not change the site, its address or the Cloudflare Worker that serves it. Don't rename the Worker: the domain, its secrets and its deployment history are attached to the Worker's name.

- **Public site** (`/`): a horizontal timeline that starts at the current year and moves back to 1551. The time axis runs through the middle, with events alternating above and below it. Below the timeline are the period list, then the search panel (keyword search, "More filters", category buttons, and a Reset filters bar), then a featured event.
- **All events** (`/events`): every published event, grouped by period, with a filter box and newest/oldest toggle.
- **Timeline details:** It has drag, scroll, arrow, keyboard and touch navigation, zoom, period bands and a minimap. There are event detail panels with actors, disputed points and clickable references. Each event also has its own SEO page at `/events/[id]`, and the site has a sitemap and JSON-LD.
- **Admin** (`/admin`): Supabase Auth sign-in with role-based access (`admin` / `editor`). It includes a dashboard with stats and a searchable, sortable events table (view / edit / duplicate / publish / unpublish / delete). The full event form covers multiple actors and resources, image upload or URL, live preview, draft/publish, verification status, and internal editorial and source notes. Periods, categories and actors each have their own management page.

Stack: Next.js 15 (App Router) · React 19 · Tailwind CSS · Supabase (PostgreSQL, Auth, Storage) · custom timeline component (no timeline library).

## Start your own country timeline

This code is free to reuse under the [GNU AGPL-3.0](LICENSE). To run a timeline of another country's history:

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/abshwehdy/countries-over-time)

1. **Get your own copy.** Click **Use this template** (or **Fork**) on GitHub, or the **Deploy to Cloudflare** button above,
   which copies the repository to your GitHub account and deploys it in one go.
2. **Edit `site.config.ts`.** It is the one file with country-specific settings: site name in English and Arabic,
   domain, contact email, the country's name, time zone, hashtags and search spelling variants.
   Then replace the About page text (`app/about/page.tsx`, `components/public/AboutAr.tsx`), the logo
   (`components/LogoMark.tsx`, `public/icon*.png`, `public/og.png`) and, if you like, the colours (`tailwind.config.ts`).
   Please give your site its own name and logo: "Libya Over Time" and its logo are not licensed (see [NOTICE.md](NOTICE.md)).
3. **Create the database.** Make a free project at <https://supabase.com>, open **SQL Editor**, paste the whole of
   `supabase/setup.sql` and click **Run**. Your archive starts empty. (Don't run `supabase/seed.sql`: it holds the Libya entries.)
4. **Connect the site to the database.** In Supabase **Project Settings → API**, copy the Project URL and the `anon` key, and set
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL` (your site's address) in Cloudflare:
   both under **Settings → Build → Variables** and under **Settings → Variables and secrets**. Redeploy.
   If you deploy without the button, set the Worker's name in `wrangler.jsonc` first (see [Deploy](#4-deploy)).
5. **Create your first administrator** ([step 3 below](#3-create-the-first-administrator)), sign in at `/admin` and start
   adding periods, categories and events, by hand or by importing a spreadsheet.
6. **Optional:** suggestion emails ([Resend](https://resend.com), secret `RESEND_API_KEY`), Google Analytics (`NEXT_PUBLIC_GA_ID`),
   and your own domain in Cloudflare.

Under the AGPL, if you change the code and run it as a public site, offer your visitors your version's source code. The
footer's **Source code (AGPL)** link does this: point `sourceCodeUrl` in `site.config.ts` at your public repository.

Improvements that could help every country are welcome as pull requests: see [CONTRIBUTING.md](CONTRIBUTING.md).

---

## 1. Run locally in demo mode (no database)

```bash
git clone https://github.com/abshwehdy/countries-over-time.git
cd countries-over-time
npm install
npm run dev        # http://localhost:3000
```

Without Supabase environment variables, the public site serves the bundled demonstration data (`data/demo.json`). The admin area shows set-up instructions.

## 2. Set up Supabase

1. Create a project at <https://supabase.com>.
2. In **SQL Editor**, paste and run the whole of `supabase/setup.sql`. It combines every file in `supabase/migrations/` (tables, constraints, row-level security policies, functions and storage buckets) and is generated by `node scripts/make-setup-sql.mjs`.
3. When a later update adds a new migration, an existing site runs only that new file from `supabase/migrations/`.
4. Optionally, run `supabase/seed.sql` to load the demonstration events, periods and categories. Running it more than once is safe.
4. In **Project Settings → API**, copy the Project URL and the `anon` public key.
5. Create `.env.local` (see `.env.example`):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

   The service-role key is **not** used anywhere. All writes go through the signed-in user's session and are checked by row-level security.

## 3. Create the first administrator

1. In **Authentication → Users**, click **Add user**, enter an email and a strong password, and tick "Auto confirm".
2. In **SQL Editor**, grant the role:

   ```sql
   insert into public.staff (user_id, role)
   select id, 'admin' from auth.users where email = 'you@example.org';
   ```

3. Sign in at `/admin/login`.

To add more people, create their user in the same way and insert a `staff` row with role `admin` or `editor`. To revoke access, delete their `staff` row. A Supabase user without a `staff` row cannot sign in to the dashboard and has no write access.

Recommended: in **Authentication → Providers → Email**, turn **off** "Allow new users to sign up", so accounts can only be created by you.

| Permission                                    | Visitor | Editor | Admin |
|-----------------------------------------------|:------:|:-----:|:----:|
| Read published events                          | ✓ | ✓ | ✓ |
| Read drafts, editorial & source notes          |   | ✓ | ✓ |
| Create / edit / publish / duplicate events     |   | ✓ | ✓ |
| Manage actors, upload images                   |   | ✓ | ✓ |
| Delete events, remove demo data                |   |   | ✓ |
| Manage periods & categories                    |   |   | ✓ |

## 4. Deploy

### Cloudflare Workers (configured)

The project includes the OpenNext adapter for Cloudflare (`wrangler.jsonc` and `open-next.config.ts`).

1. Push the project to a GitHub repository. `.env.local` is excluded by `.gitignore` and must never be committed.
2. In the Cloudflare dashboard, go to **Workers & Pages → Create → Import a repository** and choose the repository.
3. Use these settings:
   - Project name: `libya-over-time` (must match `name` in `wrangler.jsonc`)
   - Build command: `npx opennextjs-cloudflare build`
   - Deploy command: `npx opennextjs-cloudflare deploy`
   - **Build variables**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`
4. After the first deploy, also add the same three values under the Worker's **Settings → Variables and secrets**, then redeploy.
5. In Supabase **Authentication → URL Configuration**, set the Site URL to the live address.

Every push to the main branch deploys automatically. To test the Cloudflare build on your own computer, run `npm run preview`.

**Page cache.** `worker.ts` sits in front of the Next.js worker and keeps each public page in Cloudflare's cache after it is built, so most visits don't rebuild the page (the Workers Free plan allows only 10 ms of CPU per request). Saved pages are tied to `public.content_version` (migration 0010), which goes up whenever published content changes, so edits appear within about 20 seconds. The admin, signed-in visitors, forms and data downloads are never cached. The version is read straight from Supabase when the Worker has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as runtime variables, otherwise through the app's own `/api/content-version`. Responses carry an `x-lot-cache` header: `HIT`, `MISS`, `BYPASS` (not cacheable, e.g. signed in) or `OFF` (no content version, so every request is built as before).

Public pages are rendered on each request (`dynamic = 'force-dynamic'`), so published changes appear immediately without configuring a Cloudflare cache.

### Vercel (alternative)

Import the repository in Vercel, add the same three environment variables and deploy. No other changes are needed.

## 5. Importing many events from a spreadsheet

In the dashboard, open **Import**:

1. Download the template (`/import-template.xlsx`, or the CSV version). It has an Instructions sheet, drop-down lists and example rows.
2. Fill in one row per event. Only **Title** and **Date** are required. Use semicolons to separate several people (`King Idris I; National Assembly of Libya`), and add up to five sources per row.
3. Upload the file (.xlsx or .csv). The preview marks every row as ready, warning (e.g. no sources) or error (e.g. unknown category, broken link, unreadable date). Rows with errors are left out.
4. Choose whether rows without a Status become drafts (recommended) or are published, and whether to skip likely duplicates (same title and year as an existing event or an earlier row).
5. Click **Import**. Each row is saved exactly like the event form: same checks, same permissions.

Dates can be written as `1951`, `1951-12`, `1951-12-24`, `24/12/1951` (day first), `December 1951`, `24 December 1951` or `c. 1551`; the date precision is worked out automatically. Leave Period blank to have it chosen from the year. Rows whose title starts with `EXAMPLE:` are never imported.

If you rename periods or categories, the import uses the new names (the preview lists the valid ones). To regenerate the template after changing periods or categories, run `python3 scripts/make-import-template.py` (needs `pip install openpyxl`), or edit the file in Excel and keep the header names.

## 6. Editorial workflow

- **Verification status** (shown publicly as a badge):
  - *Verified*: checked against the listed references. Displayed as "Referenced".
  - *Needs review*: displayed as "Under editorial review".
  - *Placeholder*: fictional sample content. It has a dashed marker and a "Placeholder – not historical" badge.
- **Disputed points & differing interpretations**: a public field, shown in a separate box. Use it to separate established fact from contested interpretation, and cite sources for each perspective.
- **Editorial notes / Source information**: internal only. They are stored in a separate table that visitors cannot read.
- **Date precision**: exact / month / year / approximate, plus an optional custom label (e.g. "Night of 10–11 September 2023"). Approximate dates are never shown as exact.
- **Demo flag**: seeded entries are marked as demo and listed in a banner on the public site. Clear the flag on entries you have reviewed and want to keep, or use **Remove all demo events** on the dashboard.

### About the demonstration data

All 29 seeded entries are flagged as demo. 28 describe widely documented events, and one is a clearly labelled fictional placeholder. The references attached to them are general overviews (UN documents via undocs.org, Encyclopaedia Britannica, Wikipedia). **Before launch, an editor should review each entry and replace or supplement these with academic and primary sources.** Several entries include editorial notes on what to verify or add.

To change the seed itself, edit `data/demo.json` and run `npm run seed:generate`. This regenerates `supabase/seed.sql`, and the same file powers demo mode.

## 7. Data model

`events` · `actors` · `event_actors` (many-to-many) · `resources` (many per event) · `historical_periods` · `categories` · `event_editorial_notes` (staff only) · `staff` (roles).

Constraints enforce the following: required fields, allowed enum values, http(s)-only URLs, valid colours, period year order, unique actor names (case-insensitive) and cascading deletes. `save_event(payload jsonb)` writes an event with its actors, resources and notes in one transaction, so a failed save changes nothing.

## 8. Security notes

- Row-level security on every table, and the anonymous role only has `SELECT` grants.
- `/admin/*` is protected by middleware (session check) **and** each page/action re-checks the user's `staff` role on the server.
- Input is validated with Zod on the server, plus database constraints.
- External links are restricted to http(s), rendered with `target="_blank" rel="noopener noreferrer nofollow"`, and never as `javascript:`/`data:` URLs.
- Uploads are restricted to JPEG/PNG/WebP/AVIF under 5 MB, and only staff can upload.
- Security headers (`X-Frame-Options`, `nosniff`, referrer policy) are set, and the admin area is `noindex`.

## 9. Backups

- Supabase takes daily backups on paid plans. Enable **Point-in-Time Recovery** for the production project if possible.
- For an independent copy, schedule a dump (connection string in **Project Settings → Database**):

  ```bash
  pg_dump "$SUPABASE_DB_URL" --schema=public --data-only -Fc -f libya-over-time-$(date +%F).dump
  ```

  Also back up the `event-images` storage bucket.

## Search engines and readable addresses

- Event pages live at `/events/<year>-<title>` (e.g. `/events/1951-independence-of-the-united-kingdom-of-libya`); old `/events/<id>` links redirect permanently. Addresses are created automatically and never change when a title is edited, so shared links keep working.
- Period pages: `/periods/<name>`; people and organisations: `/actors/<name>` (only for those with at least one published event; old `/people/<name>` links forward there).
- Every page has a canonical address, structured data (Article / Event with sources as citations, breadcrumbs, collection pages), a preview image (`public/og.png`) and a sitemap entry.
- Any other host name (the `*.workers.dev` address, `www.`) is forwarded to `NEXT_PUBLIC_SITE_URL`.
- Search understands common spelling variants (Gaddafi / Qaddafi / Kadhafi, Tripoli / Tarabulus, …); edit the list in `lib/slug.ts`.

## Google Analytics (optional)

Set `NEXT_PUBLIC_GA_ID` to your Google Tag Manager ID (`GTM-XXXXXXX`) or Google tag ID (`G-XXXXXXXXXX`) in `.env.local` and in Cloudflare's build variables, then rebuild. The tag loads on public pages only, never on `/admin`. Leave it empty to turn analytics off.

## Changing site text

The site name, description, contact email, country, time zone, hashtags and search spelling variants are all in `site.config.ts`. The words on buttons, menus and pages, in English and Arabic, are in `lib/i18n.ts`. The About page text is in `app/about/page.tsx` (English) and `components/public/AboutAr.tsx` (Arabic). Colours are in `tailwind.config.ts`; period and category colours can be changed from the admin dashboard.

## Project structure

```
app/
  page.tsx                  public timeline (home)
  events/page.tsx           all events, chronologically
  events/[id]/page.tsx      per-event SEO page
  admin/login/              sign-in
  admin/(protected)/        dashboard, event form, import, periods, categories, actors
  admin/actions.ts          server actions (all writes)
components/public/          Timeline, Archive (search/filters), EventsIndex, EventDetail, EventModal, SiteChrome
components/admin/           EventForm, EventsTable, ReferenceEditor, ConfirmButton
lib/                        data access, auth, validation, dates, URL safety, spreadsheet import
public/import-template.*    import templates (xlsx, csv)
supabase/migrations/        schema + RLS
supabase/seed.sql           generated demo data
data/demo.json              demo data source
```

## Licence

- **Code:** [GNU AGPL-3.0](LICENSE). You may run, change and share it, including as your own public website; if you
  run a modified version for others over a network, you must offer them your version's source code under the same licence.
- **Libya content** (`data/demo.json`, `supabase/seed.sql` and the site's entries): CC BY 4.0, with credit to Libya Over Time.
- **The names "Libya Over Time" / "ليبيا عبر الزمن" and the logo** are not licensed: give your own copy its own name and logo.

Details in [NOTICE.md](NOTICE.md). To contribute, see [CONTRIBUTING.md](CONTRIBUTING.md); to report a security problem, see [SECURITY.md](SECURITY.md).
