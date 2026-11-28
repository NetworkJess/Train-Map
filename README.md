# Train-Map

Live Irish Rail times and a map of the rail network, built with Next.js. Pick a
station to see its upcoming departures, find any station on a dark map, and sign
in to save preferred stations that follow you between visits.

Data comes from the official
[Irish Rail realtime API](https://api.irishrail.ie/realtime/) (no key
required). The map uses [Leaflet](https://leafletjs.com/) with
[CARTO](https://carto.com/basemaps) dark basemap tiles. User accounts and saved
stations are stored in [Supabase](https://supabase.com/).

Deployed with Netlify.

---

## Requirements

- **Node.js 18.17 or newer** (built and tested on Node 22) — check with
  `node -v`
- **npm** (ships with Node) — check with `npm -v`
- A **Supabase project** (free tier) — see step 2
- A **CARTO API key** (free tier) — see step 3

You do **not** need to install Next.js, React, Leaflet or Supabase globally;
`npm install` handles all of them.

---

## Run it locally

### 1. Clone and install

```bash
git clone git@github.com:NetworkJess/Train-Map.git
cd Train-Map
npm install
```

### 2. Set up the database

In your Supabase project's **SQL Editor**, create the table:

```sql
create table public.favourites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  station_code text not null,
  station_name text not null,
  created_at timestamptz not null default now()
);

alter table public.favourites alter column user_id set default auth.uid();
alter table public.favourites enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.favourites to anon, authenticated;

create policy "own favourites readable" on public.favourites
  for select using (auth.uid() = user_id);

create policy "own favourites insertable" on public.favourites
  for insert with check (auth.uid() = user_id);

create policy "own favourites deletable" on public.favourites
  for delete using (auth.uid() = user_id);
```

> **Both grants and policies are needed.** Table privileges and row-level
> security are separate mechanisms: without the grants you get
> `permission denied for table favourites`, and without the policies every
> user would see every row.

### 3. Get a CARTO key

Register at [carto.com](https://carto.com/basemaps) — the free tier covers
this. CARTO emails you the key and the tile URL format:

```
https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=YOUR_KEY
```

The parameter is **`key=`**, not `api_key=`, and that is easy to get wrong.

### 4. Add environment variables

Create **`.env.local`** in the project root. It is gitignored — never commit it.

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_CARTO_KEY=your-carto-key
```

No quotes, no spaces around `=`. The Supabase anon key and the CARTO key are
both designed to be visible in the browser — security is enforced by the
row-level policies, not by hiding these values.

### 5. Run

```bash
npm run dev
```

Open **http://localhost:3000**.

> If port 3000 is already in use, run `npm run dev -- -p 3001` instead.

> **Restart the dev server after changing `.env.local`.** Environment variables
> are read once at startup; a running server will not see new values.

---

## What you'll see

- **`/`** — three panels: account and station picker with saved favourites on
  the left, a dark map of the rail network in the middle, and the selected
  station's live departures on the right.
- **`/login`** — sign up or sign in with an email and password.
- **`/map`** — a standalone full-page map view.

Selecting a station from the dropdown, by clicking a map marker, or by clicking
a saved favourite all update the same selection, so the map, the picker and the
times panel never disagree. The selected station's marker is highlighted.

Favourites require an account. When signed out, the picker and map still work
but nothing can be saved.

---

## Available scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server on http://localhost:3000 (hot reload) |
| `npm run build` | Production build — run this before pushing to catch errors |
| `npm start` | Serve the production build (after `npm run build`) |

**Don't run `npm run build` while `npm run dev` is running** — both use the
`.next/` folder and the dev server will break. Stop it with `Ctrl-C` first.

---

## Troubleshooting

**`npm install` fails** — check `node -v` is 18.17+. Delete `node_modules` and
`package-lock.json`, then `npm install` again.

**`npm install` prints "vulnerabilities"** — those come from Next.js 14's own
dependencies. It's a warning, not a failure: the app still runs. Avoid
`npm audit fix --force`, which can jump Next.js major versions and break the
app.

**Pages 404, 500, or hang after being fine** — a stale build cache, often caused
by a build running against a live dev server. Stop the server, then:

```bash
rm -rf .next
npm run dev
```

**Only part of a change shows up in the browser** — hard-refresh with
`Ctrl+Shift+R`. Next.js caches client chunks aggressively in development.

**`supabaseUrl is required`** — the environment variables are missing or
misnamed. Check `.env.local` exists in the project root and uses exactly
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then restart
the dev server.

**`permission denied for table favourites`** — the SQL grants are missing.
Row-level security policies do not grant table access; both are required. See
step 2.

**`/api/favourites` returns `401`** — expected when there is no signed-in
session. The route requires a `Bearer` token; opening the URL directly in a
browser address bar can never send one. It returns `401` by design.

**Favourites list is empty despite saving** — rows are scoped to the user who
saved them. A row inserted before sign-in existed has `user_id` set to `null`
and will match no user.

**The map tiles read "API KEY REQUIRED"** — the CARTO key is missing, wrong, or
under the wrong parameter name. Test the tile URL directly in a browser tab
before changing code; the parameter is `key=`, and the host needs no `{s}`
subdomain.

**The page loads but no stations appear** — a proxy route failed. Check the
terminal for an error, and confirm your machine can reach
`https://api.irishrail.ie` in a browser.

**Times are blank** — Irish Rail returns a departure field spelled
`Expdepart` (not `Exdepart`). The parser fails silently on a wrong field name,
so this is always worth checking first.

**The map is a grey or blank box** — a Leaflet container with no height.
Leaflet cannot measure a container whose height is `0` or `auto`.

**A marker is in the wrong place, or missing** — Irish Rail reports `0, 0` for
four stations, which are filtered out, and reports a truncated longitude for
Adamstown. Type-checking coordinates does not establish that they are correct.

**`Module not found: Can't resolve '@/...'`** — the `@/` alias points at the
**project root**, so `@/components/x` means `Train-map/components/x`, *not*
`Train-map/app/components/x`. The alias is configured in `jsconfig.json` and is
read at server startup, so restart `npm run dev` after changing it.

**`window is not defined`** — a browser-only library (Leaflet) is being
rendered on the server. It must be loaded with `next/dynamic` and
`ssr: false`, which is what `app/components/map.jsx` does.

---

## Project structure

```
Train-map/
├── app/
│   ├── layout.js                # page shell, metadata, global CSS import
│   ├── globals.css              # theme tokens, panels, controls, map styles
│   ├── page.js                  # "/" — three-panel app (client component)
│   ├── login/
│   │   └── page.js              # "/login" — sign in / sign up
│   ├── map/
│   │   └── page.js              # "/map" — standalone map view
│   ├── components/
│   │   ├── train-list.jsx       # renders the list of departures
│   │   ├── map.jsx              # dynamic wrapper (ssr: false) for Leaflet
│   │   ├── leaflet-map.jsx      # the Leaflet map, markers and selection
│   │   └── auth-form.jsx        # sign in / sign up form
│   └── api/
│       ├── stations/route.js    # GET station list (JSON)
│       ├── trains/route.js      # GET live times for a station (XML proxy)
│       ├── trains/json/route.js # GET live times for a station (JSON)
│       ├── trains/now/route.js  # GET the server's current time
│       └── favourites/route.js  # GET / POST / DELETE saved stations
├── lib/
│   ├── irishrail.js             # Irish Rail fetch + XML parsing
│   └── supabase.js              # Supabase clients + auth helpers
├── jsconfig.json                # "@/" import alias → project root
├── package.json
└── .gitignore
```

Every folder under `app/api/` with a `route.js` becomes a public URL — that's
why they all live there. Folders without a `page.js` or `route.js` (like
`app/components/`) create no URL.

**Why the map is split into two files:** Leaflet touches `window`, which
doesn't exist on the server, so importing it directly crashes the server
render with `window is not defined`. `map.jsx` uses
`next/dynamic(() => import("./leaflet-map"), { ssr: false })` so the real map
only loads in the browser.

**Two Supabase clients.** `lib/supabase.js` exports a shared client (anonymous)
and `supabaseAsUser(token)`, which builds a per-request client carrying a
user's access token. The shared client is used in the browser, where the
session already exists; the per-request one is used in route handlers, which
otherwise have no idea who is asking.

**Theming.** Colours live as CSS custom properties at the top of
`globals.css`. Changing `--accent` restyles the markers, controls and focus
rings in one place.

---

## API

| Method | Route | Auth | Returns |
|---|---|---|---|
| GET | `/api/stations` | — | Station list (JSON) |
| GET | `/api/trains?station=CNLLY` | — | Live times for a station (raw XML) |
| GET | `/api/trains/json?station=CNLLY` | — | Live times for a station (JSON) |
| GET | `/api/trains/now` | — | The server's current local time |
| GET | `/api/favourites` | Bearer token | The signed-in user's saved stations |
| POST | `/api/favourites` | Bearer token | Saves a station for that user |
| DELETE | `/api/favourites?id=<uuid>` | Bearer token | Removes one saved station |

The favourites endpoints expect `Authorization: Bearer <access_token>` and
return `401` without it. Request bodies and responses use camelCase
(`stationCode`, `stationName`); database columns use snake_case
(`station_code`, `station_name`).

Station codes are short and not guessable — `CNLLY` is Dublin Connolly. Get the
full list from `/api/stations`. An unknown station code returns `200` with an
empty list, not an error.

---

## Notes

- Favourites are scoped per user by row-level security, so two accounts cannot
  see each other's saved stations.
- Authentication is handled by Supabase's auth service rather than by an
  endpoint of the application. The resulting session token is what
  authenticates the favourites endpoints.
- Duplicate saves are prevented by the UI but not by the database; a unique
  constraint on `(user_id, station_code)` would enforce it properly.
- The CARTO basemap is used on its free tier, which is suitable for coursework
  and demonstration but not for significant traffic.
- No email confirmation is required in development; a production app should
  keep it enabled.
