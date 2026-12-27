# HIMTI Internal Tools (Admin)

The internal admin website of HIMTI, the computer science student association at
BINUS University. HIMTI committee members and administrators use it to run
events, elections, learning content and membership. Members and visitors only
meet it when they open a HIMTI short link.

| | Address | Updated by |
| --- | --- | --- |
| Live site | https://admin.himtibinus.or.id | pushing to `main` |
| Test site | https://dev-admin.himtibinus.or.id | pushing to `dev` |

It is a React and TypeScript app built with Vite. This repository holds only the
website. Accounts, permissions and all data live in the backend:
[HIMTI-Internal-Backend](https://github.com/HIMTI-Binus-University/HIMTI-Internal-Backend).

## What it does

After signing in, people see only the tools their role allows.

| Tool | Address | What it is for |
| --- | --- | --- |
| Education | `/education` | Summaries, schedules, videos and course groups. Summaries have their own editor at `/education/summaries/:id` |
| HIMTI KIT | `/himti-kit` | Learning materials, software directory, TECHNO attendees and the look of the HIMTI KIT site |
| Elections | `/elections` | Create elections, manage candidates and schedules, open, close and publish |
| Certificates | `/certificates/generator` | Make a batch of certificates from a template and a list of names. Runs fully in the browser |
| Events | `/events`, `/event-groups` | Events and event groups, organizers, registration forms, packages, payments and attendance |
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

Only the backend is needed to work on this site. The short link domain,
`link.himtibinus.or.id`, serves this same app, but there it only opens short
links.

## Quick start without Docker

You need Git, Node.js 22.22.2 (the version in `.nvmrc`, it comes with the right
npm, 10.9.7) and a running backend.

**1. Start the backend.** The easiest way is Docker, even if this site runs
without it:

```bash
git clone https://github.com/HIMTI-Binus-University/HIMTI-Internal-Backend.git
cd HIMTI-Internal-Backend
cp .env.example .env
```

Fill in the empty values in that `.env`, as its comments and the backend's README
explain. To sign in without a Google account, also follow [Sign in locally](#sign-in-locally).
Then start it:

```bash
docker compose up --build -d
curl http://localhost:8000/api/health
```

The last command should answer with `"status":"ok"`. This also creates the
database and fills in the basic data. The backend's README also covers running it
without Docker.

**2. Start this site.** In another folder:

```bash
git clone https://github.com/HIMTI-Binus-University/HIMTI-Internal-Frontend.git
cd HIMTI-Internal-Frontend
npm ci
cp .env.example .env
npm run dev
```

Open http://localhost:3000. Edits appear in the browser as you save. The values
in `.env.example` already work with a local backend.

## Quick start with Docker

Start the backend first, as above. Then, instead of installing Node.js:

```bash
git clone https://github.com/HIMTI-Binus-University/HIMTI-Internal-Frontend.git
cd HIMTI-Internal-Frontend
cp .env.example .env
docker compose up --build -d   # start on http://localhost:3000
docker compose logs -f app     # watch the output, Ctrl+C to leave
docker compose down            # stop
```

The first page load can take half a minute. The code is shared with the container,
so edits need no rebuild. On Windows, see the last rows of
[Common problems](#common-problems) if they do not show up.

After changing packages, start with `docker compose up --build -d -V` so the
container gets the new ones.

To try the production version, stop the development version first, because both
use port 3000:

```bash
docker compose -f docker-compose.prod.yml up --build -d
curl http://localhost:3000/healthz
docker compose -f docker-compose.prod.yml down
```

## Environment variables

Settings live in `.env`, which is for your computer only and is never committed.

| Name | Required | Example | What it does, and what breaks without it |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Yes | `http://localhost:8000` | Address of the backend, without `/api`. Missing: blank page |
| `VITE_ADMIN_APP_URL` | Yes | `http://localhost:3000` | Address of this site, used to build short links. Missing: blank page |
| `VITE_LINK_APP_URL` | Yes | `http://localhost:3000` | Address of the short link site. On that host the app only opens short links. Locally, keep the port in the value, or the admin pages will not open. Missing: blank page |
| `VITE_OFOG_URL` | Yes | `https://ofog.himtibinus.or.id` | Where `/link` goes when no short code is given. Missing: blank page |
| `VITE_LOCAL_LINK_BASE_PATH` | Yes | `/link` | Path for short links on this site. Keep `/link`, the route is fixed in the code. Missing: blank page |
| `VITE_REGISTRATION_APP_URL` | No | `http://localhost:3001` | Registration site for members who have not finished signing up. Missing: a default is picked from the address in the browser |
| `VITE_EDUCATION_COLLABORATION_URL` | No | `ws://localhost:8000/api/internal/education/collaboration` | Lets several people edit a summary at once. The backend also needs `EDUCATION_COLLABORATION=true`. Missing: live editing is off, normal editing still works |
| `FRONTEND_PORT` | No | `3000` | Port on your computer, used only by Docker. Missing: `3000` |

The Docker setups fill in the example values for the required ones, so a missing
value only gives a blank page when running without Docker.
`docker-compose.prod.yml` does not pass `VITE_EDUCATION_COLLABORATION_URL`, so
live editing is off there.

`VITE_` values are built into the public website, so never put a secret in one.
Restart `npm run dev` after changing `.env`. With Docker, run
`docker compose up -d --force-recreate app`. The production version needs a new
build. The live and test sites take their values from the release workflow, not
from `.env`.

## Sign in locally

**Without Google (fastest).** In the backend's `.env`, set:

```dotenv
NODE_ENV=development
ENABLE_DEV_AUTO_LOGIN=true
```

Restart the backend with `docker compose up -d`. The sign-in page now also shows
**Development System login**, which signs in as a local administrator with every
tool. Use this only on your own computer.

**With Google.** Put `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the
backend's `.env`. The Google client must allow
`http://localhost:8000/api/auth/callback/google` as a redirect address. A new
account has no access yet: finish its registration and give it the `Admin` role,
following "Development User Access" in the backend's README.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the site on port 3000 |
| `npx tsc --noEmit` | Check types |
| `npm run lint` | Check code rules. Warnings also fail |
| `npm test` | Run all tests once |
| `npx vitest run src/config` | Run only the tests in one folder |
| `npm run build` | Check types and build the production files in `dist/` |
| `npm run preview` | Serve `dist/` on http://localhost:4173, to look at the build |
| `npm run build:dev`, `npm run build:staging` | Build with `.env.development` or `.env.staging` on top of `.env`, if you have one |

Sign-in does not work on port 4173, because the backend only accepts this site on
port 3000. To use the build with the backend, stop the dev server and run
`npm run preview -- --port 3000`.

Before opening a pull request, run lint, tests and build. Tests need no backend
and no `.env`.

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
| The site opens on another port | Port 3000 is taken, so Vite picked the next one, and the backend refuses it. Free port 3000 and start again |
| No "Development System login" button | The backend has no `ENABLE_DEV_AUTO_LOGIN=true`, or was not restarted |
| Signed in, but no tools or "no permissions" | The account has no role. See [Sign in locally](#sign-in-locally) |
| Sent to `/complete-registration` | The account has not finished registration, or its BINUS email is not confirmed |
| Admin pages show "Page not found" or a short link error | `VITE_LINK_APP_URL` matches the host you are on. Locally, use `http://localhost:3000` with the port |
| `npm ci` warns about an unsupported engine | Harmless for `@zxing/library`. If it names this project, switch to the Node.js version in `.nvmrc` |
| Edits do not show up with Docker on Windows | The container is not told about changes in a Windows folder. Run `docker compose restart app`, or keep the project inside WSL |
| Docker cannot find a new package | Start with `docker compose up --build -d -V` |
