# HIMTI Internal Tools (Admin)

## What this is

The internal admin website of HIMTI, the computer science student association at
BINUS University. HIMTI committee members and administrators use it to run
events, elections, learning content and membership. Everyone else only meets it
when they open a HIMTI short link. It is a React and TypeScript app built with
Vite.

| | Address | Updated by |
| --- | --- | --- |
| Live site | https://admin.himtibinus.or.id | pushing to `main` |
| Test site | https://dev-admin.himtibinus.or.id | pushing to `dev` |

## What it does

After signing in, people see only the tools their role allows.

| Tool | Address | What it is for |
| --- | --- | --- |
| Education | `/education` | Summaries, schedules, videos and course groups. Summaries have their own editor at `/education/summaries/:id` |
| HIMTI KIT | `/himti-kit` | Learning materials, software directory, TECHNO attendees and the look of the HIMTI KIT site |
| Elections | `/elections` | Create elections, manage candidates and schedules, open, close and publish |
| Certificates | `/certificates/generator` | Make a batch of certificates from a template and a list of names. Runs fully in the browser |
| Events | `/events`, `/event-groups/:eventGroupId` | Events and event groups, organizers, registration forms, packages, payments and attendance |
| Short links | `/url-shortener` | Personal short links and shared link workspaces |
| Batch | `/batches` | Membership periods and their registration resources |
| Users, roles, permissions | `/rbac/users`, `/rbac/roles`, `/rbac/permissions` | Who can use what |

Pages that need no permission: `/` and `/login` (sign in), `/auth/error`,
`/complete-registration` (sends unfinished members to the registration site) and
`/link/:shortCode` (opens a short link).

## How it fits together

```text
Admin (this repo) ─┐
Registration ──────┤
Election ──────────┼──> HIMTI-Internal-Backend ──> PostgreSQL
HIMTI KIT ─────────┤
Education ─────────┘
```

Every site uses the same backend. What is edited here appears on the public
sites.

| Project | What it is | Local port |
| --- | --- | --- |
| This repository | Internal admin site | 3000 |
| [HIMTI-Internal-Backend](https://github.com/HIMTI-Binus-University/HIMTI-Internal-Backend) | API, accounts and data. **Required** | 8000 |
| [HIMTI-Registration-Frontend](https://github.com/HIMTI-Binus-University/HIMTI-Registration-Frontend) | Where members join and register for events | 3001 |
| [HIMTI-Election](https://github.com/HIMTI-Binus-University/HIMTI-Election) | Voting site | 3002 |
| [Education-Frontend](https://github.com/HIMTI-Binus-University/Education-Frontend) | Public summaries, schedules and videos | 3003 |
| [HIMTI-KIT-Frontend](https://github.com/HIMTI-Binus-University/HIMTI-KIT-Frontend) | Public learning materials and software | see its README |

Things that surprise newcomers:

- **There is no server code or database here.** The browser talks straight to the
  backend, which holds accounts, permissions and data. The certificate generator
  is the exception: it runs fully in the browser.
- **The backend accepts this site only from addresses it knows.** On your computer
  that means `http://localhost:3000`. Elsewhere the site opens, but sign-in may fail.
- **One app serves two addresses.** `link.himtibinus.or.id` runs this same app, but
  there it only opens short links.
- **Settings are fixed when the site is built.** Changing an address on the live
  site needs a new release.
- **Permissions come from the backend.** This site reads them after sign-in to
  decide which tools to show.

## Before you start

- Git. On Windows, run the commands below in Git Bash.
- The backend, [HIMTI-Internal-Backend](https://github.com/HIMTI-Binus-University/HIMTI-Internal-Backend).
  **It must be running**, or nobody can sign in. Both quick starts begin with it.
- Without Docker: Node.js 22.22.2 (the version in `.nvmrc`), which comes with npm
  10.9.7, and PostgreSQL 17 for the backend.
- With Docker: Docker with Compose v2. Nothing else.
- Free ports: 3000 for this site, 8000 for the backend, 5432 for the database.

The other HIMTI sites are not needed.

## Quick start without Docker

**1. Get the backend.**

```bash
git clone https://github.com/HIMTI-Binus-University/HIMTI-Internal-Backend.git
cd HIMTI-Internal-Backend
npm ci
cp .env.example .env
```

**2. Fill in the backend's `.env`.** Change these lines and leave the rest as it
is:

```dotenv
NODE_ENV=development
ENABLE_DEV_AUTO_LOGIN=true
BETTER_AUTH_SECRET=<output of: openssl rand -base64 32>
RESEND_API_KEY=not-used-locally
```

`RESEND_API_KEY` only needs some text to start. Emails are not sent without a real
key. The other empty values can wait: the comments in that file and the backend's
README explain them.

**3. Create the database.** These match the defaults in the backend's `.env`:

```bash
psql -U postgres -c "CREATE USER himtiadmin WITH PASSWORD 'himtiadmin'"
psql -U postgres -c 'CREATE DATABASE "himti-internal" OWNER himtiadmin'
npx prisma generate
npx prisma migrate deploy
npm run seed
```

**4. Start the backend** and leave it running:

```bash
npm run dev
```

**5. Start this site** in a second terminal, in the folder that holds
`HIMTI-Internal-Backend`:

```bash
git clone https://github.com/HIMTI-Binus-University/HIMTI-Internal-Frontend.git
cd HIMTI-Internal-Frontend
npm ci
cp .env.example .env
npm run dev
```

**6. Check that it works.** `curl http://localhost:8000/api/health` answers with
`"status":"ok"`. Then open http://localhost:3000 and choose **Development System
login**. The admin tools appear. Edits show up in the browser as you save.

## Quick start with Docker

**1. Get the backend.**

```bash
git clone https://github.com/HIMTI-Binus-University/HIMTI-Internal-Backend.git
cd HIMTI-Internal-Backend
cp .env.example .env
```

**2. Fill in the backend's `.env`** exactly as in step 2 above.

**3. Start the backend.** This also creates the database and its basic data:

```bash
docker compose up --build -d
```

**4. Start this site:**

```bash
cd ..
git clone https://github.com/HIMTI-Binus-University/HIMTI-Internal-Frontend.git
cd HIMTI-Internal-Frontend
cp .env.example .env
docker compose up --build -d
```

**5. Check that it works.** `curl http://localhost:8000/api/health` answers with
`"status":"ok"`. Then open http://localhost:3000 and choose **Development System
login**. The first page load can take half a minute.

The code is shared with the container, so edits need no rebuild. On Windows, see
[Common problems](#common-problems) if they do not show up.

## Environment variables

These are this site's settings, in `.env`. The file is for your computer only and
is never committed. None of them is a secret, and none may become one: `VITE_`
values are built into the public website. The values in `.env.example` work as they
are with a local backend.

| Name | Required | Default | Example | What it does | Without it |
| --- | --- | --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Yes | None | `http://localhost:8000` | Address of the backend, without `/api` | Blank page |
| `VITE_ADMIN_APP_URL` | Yes | None | `http://localhost:3000` | Address of this site, used to build short links | Blank page |
| `VITE_LINK_APP_URL` | Yes | None | `http://localhost:3000` | Address of the short link site. On that host the app only opens short links, so locally keep the port in the value | Blank page |
| `VITE_OFOG_URL` | Yes | None | `https://ofog.himtibinus.or.id` | Where `/link` goes when there is no short code | Blank page |
| `VITE_LOCAL_LINK_BASE_PATH` | Yes | None | `/link` | Path for short links on this site. Keep `/link`, the page address is fixed in the code | Blank page |
| `VITE_REGISTRATION_APP_URL` | No | Local, test or live registration site, chosen from the address in the browser | `http://localhost:3001` | Where members who have not finished signing up are sent | The default is used |
| `VITE_EDUCATION_COLLABORATION_URL` | No | Empty, so off | `ws://localhost:8000/api/internal/education/collaboration` | Lets several people edit a summary at once. The backend must support it and have `EDUCATION_COLLABORATION=true` | No live editing. Normal editing still works |
| `FRONTEND_PORT` | No | `3000` | `3000` | Port on your computer, used only by Docker | The default is used |

With Docker, the required ones fall back to the examples above, so a missing value
only gives a blank page without Docker. `docker-compose.prod.yml` does not pass
`VITE_EDUCATION_COLLABORATION_URL`, so live editing is off there.

After changing `.env`, restart `npm run dev`. With Docker, run
`docker compose up -d --force-recreate app`. The live and test sites take their
values from the release workflow, not from `.env`. The backend has its own
settings, listed in its README.

## Signing in locally

**Fastest, without Google.** With `NODE_ENV=development` and
`ENABLE_DEV_AUTO_LOGIN=true` in the backend's `.env`, as in the quick starts, the
sign-in page shows **Development System login**. It signs in as a local
administrator with every tool. Use it only on your own computer. After changing
that `.env`, restart the backend: stop and start `npm run dev`, or run
`docker compose up -d` in its folder.

**With Google.** Create an OAuth client of type "Web application" in the Google
Cloud console, with `http://localhost:8000/api/auth/callback/google` as a redirect
address. Put its values in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the
backend's `.env`. A new account has no access yet: follow "Development User
Access" in the backend's README to finish its registration and give it the `Admin`
role.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the site on port 3000 |
| `npx tsc --noEmit` | Check types |
| `npm run lint` | Check code rules. Warnings also fail |
| `npm test` | Run all tests once. Needs no backend and no `.env` |
| `npx vitest run src/config` | Run only the tests in one folder |
| `npm run build` | Check types and build the production files in `dist/` |
| `npm run build:dev`, `npm run build:staging` | Same, with `.env.development` or `.env.staging` on top of `.env`, if you have one |
| `npm run preview -- --port 3000` | Serve `dist/`. Stop the dev server first |

With Docker:

| Command | What it does |
| --- | --- |
| `docker compose logs -f app` | Watch the output, Ctrl+C to leave |
| `docker compose restart app` | Restart the site |
| `docker compose up --build -d -V` | Start again after packages changed |
| `docker compose down` | Stop |
| `docker compose -f docker-compose.prod.yml up --build -d` | Try the production version. Stop the development one first |
| `curl http://localhost:3000/healthz` | Check the production version. It answers `ok` |
| `docker compose -f docker-compose.prod.yml down` | Stop the production version |

This repository has no database. Database commands are in the backend's README.
Run lint, tests and build before opening a pull request.

## Where things live

| Path | What is there |
| --- | --- |
| `src/config/routes.ts` | Every page address, its permission and its place in the sidebar |
| `src/pages/` | One folder per tool |
| `src/components/ui/` | Buttons, inputs, dialogs and other basic parts |
| `src/components/Utils/` | Page layout, sidebar, lists and the sign-in check |
| `src/components/events/`, `education/`, `front-door/` | Parts for events, education and the sign-in pages |
| `src/api/` | Requests to the backend, one folder per topic |
| `src/constants/api.ts` | Backend addresses used by those requests |
| `src/config/` | Routes, settings and the shared request client |
| `src/hooks/`, `src/lib/`, `src/utils/` | Small helpers |
| `src/types/` | Shared types. The permission names are in `route.ts` |
| `src/generated/openapi.ts` | Types generated by the backend. Do not edit by hand |
| `src/index.css`, `tailwind.config.js` | Colors, fonts and global styles |
| `public/` | Images and icons, served as they are |
| `Dockerfile`, `nginx.conf` | How the site is built and served in production |

Tests sit next to the code they cover and end in `.test.ts` or `.test.tsx`.

To add a page, create a folder in `src/pages/` and add it to
`src/config/routes.ts`. Give it a `group` to show it in the sidebar, and an icon
in `src/components/Utils/Sidebar.tsx`. A new permission must also exist in the
backend.

When the backend's API changes, run `npm run contract:openapi` and
`npm run contract:types` in the backend folder. Then copy its
`src/generated/openapi.ts` over the same file here.

## Branches and releases

1. Work on a branch and open a pull request into `dev`.
2. Merging into `dev` updates the test site. Check your change there.
3. Open a pull request from `dev` into `main`. Merging it updates the live site.

Every push to `dev` or `main` starts `.github/workflows/deploy-vps.yml`:

1. Tests and lint run. If one fails, the release stops and the site stays as it
   was.
2. A Docker image is built with the addresses for that site and uploaded to
   GitHub's image registry (GHCR).
3. The server downloads the image and restarts the site.

Follow it in the repository's **Actions** tab. It can also be started there by
hand with **Run workflow**. The live site can only be released from `main`.

If a change needs both sides, release the backend first. To undo a release,
revert the change on `main` and push, then bring the revert into `dev` too.

## Common problems

| What you see | Why, and what to do |
| --- | --- |
| Blank page | A required setting is missing. The browser console says `Missing required environment variable` and its name. Compare `.env` with `.env.example`, then restart |
| "We could not reach the sign-in service" | The backend is not running, or the site is not open at `http://localhost:3000`. Check `curl http://localhost:8000/api/health` |
| The site opens on another port | Port 3000 is taken, so Vite picked the next one. Sign-in may fail there. Free port 3000 and start again |
| No "Development System login" button | The backend has no `ENABLE_DEV_AUTO_LOGIN=true`, or was not restarted |
| Signed in, but no tools or "no permissions" | The account has no role. See [Signing in locally](#signing-in-locally) |
| Sent to `/complete-registration` | The account has not finished registration, or its BINUS email is not confirmed |
| Admin pages show "Page not found" or a short link error | `VITE_LINK_APP_URL` matches the host you are on. Locally, use `http://localhost:3000` with the port |
| `npm ci` warns about an unsupported engine | Harmless for `@zxing/library`. If it names this project, switch to the Node.js version in `.nvmrc` |
| Edits do not show up with Docker on Windows | The container is not told about changes in a Windows folder. Run `docker compose restart app`, or keep the project inside WSL |
| The backend does not start because port 5432 is taken | Another PostgreSQL is running. Set `DB_PORT=5433` in the backend's `.env` and start it again |
| Docker cannot find a new package | Start with `docker compose up --build -d -V` |
