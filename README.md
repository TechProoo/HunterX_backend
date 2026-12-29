# HunterX waitlist backend

NestJS API that stores the waitlist in Postgres (Supabase), with a private page at `/admin`.

## Connect Supabase

1. Create a project at supabase.com and save the database password.
2. Open **Connect**, choose **Session pooler**, and copy the connection string.
3. Put it in `.env` as `DATABASE_URL`, with your password in place of `[YOUR-PASSWORD]`.
4. Create the table and start the API:

```
npm run build
npm run db:migrate
npm run dev
```

http://localhost:3000/health shows `{"ok":true}` when the database is connected.

## Try it without Supabase

Run `npm run db:local` in one terminal, then step 4 in another. Data is kept in `.localdb`.

## See who joined

Open http://localhost:3000/admin and sign in with `ADMIN_USER` and `ADMIN_PASSWORD` from `.env`.
Download CSV exports the tab you are on.

## Going live on Railway

Settings are in `railway.json`: it builds, updates the tables, then goes live once `/health` passes. From this folder:

```
npx @railway/cli login
npx @railway/cli init --name hunterx
npx @railway/cli add --service hunterx-api
```

In the Railway dashboard, open `hunterx-api` > Variables and add:

- `DATABASE_URL`, `ADMIN_USER` and `ADMIN_PASSWORD`: same as in `.env`
- `ALLOWED_ORIGINS`: the address of the page, such as `https://your-site.netlify.app`, with no slash at the end

Leave out `PORT` and `TRUST_PROXY`. Then:

```
npx @railway/cli up --service hunterx-api
npx @railway/cli domain --service hunterx-api
```

The page reaches it through the redirects in `Survey/netlify.toml`. Change the address there if it changes, then deploy the page again.

Add `?from=name` to the link you share, such as `?from=ui-group`, to see where people came from.

If you deploy from GitHub instead, set Root Directory to `/backend` and the config file path to `/backend/railway.json`.

## Tests

`npm test` builds the app and runs it against an in-memory Postgres.
# HunterX_backend
