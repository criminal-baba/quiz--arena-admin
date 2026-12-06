# Quiz Arena admin panel

The staff website for Quiz Arena. Staff sign in with a password and a two-step code. They manage players and free coins, approve questions and categories, watch and cancel rooms, post announcements, pause new games, and read the activity log. What each person sees depends on their role: super admin, admin or moderator.

Built with React, Vite, TypeScript and Tailwind. English only.

## What you need

- Node 24 or newer.
- The API running (`quiz-arena-api`), on a database that is up to date.
- A staff account. Create the owner account from the API folder:

```powershell
docker compose exec api python -m app.cli create-admin --username owner
```

- No global `pnpm`. Use it through Corepack, which comes with Node.
- An authenticator app on your phone for the two-step code.

The API address is set in `.env.development` (see `.env.example`):

| Setting | Meaning |
|---|---|
| `VITE_API_URL` | Where the API is. Default `http://localhost:8000` |
| `VITE_TEST_ADMIN` | `true` shows a "Test sign-in" button with no password or code, for testing only. Needs `TEST_ADMIN_ENABLED=true` in the API |

## Run

Install once:

```powershell
corepack pnpm install
```

Start the panel:

```powershell
corepack pnpm dev
```

Open `http://localhost:5174`. Use `localhost`, not `127.0.0.1`, or sign-in cookies won't work.

The first time, enter your username and password, then choose **First time? Set up two-step sign-in** and add the key to your authenticator app.

## Build

```powershell
corepack pnpm build
```

Serve the finished build at `http://localhost:5174`:

```powershell
corepack pnpm preview
```

## Check

```powershell
corepack pnpm test
```

```powershell
corepack pnpm lint
```

```powershell
corepack pnpm typecheck
```

```powershell
corepack pnpm format:check
```

All colours are named in `src/theme.css`.
