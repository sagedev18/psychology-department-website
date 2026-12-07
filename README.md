# ESUT Psychology Department Website

Static HTML/CSS/JavaScript website with a Vercel serverless API and a shared admin dashboard.

## Deploy on Vercel

1. Import this repository into Vercel, using the repository root as the project root and no build command/output directory override.
2. In Vercel Storage, create a KV database and connect it to this project. The project uses `@vercel/kv` and its `KV_REST_API_URL` / `KV_REST_API_TOKEN` environment variables.
3. In Project Settings → Environment Variables, create `ADMIN_USERNAME` and `ADMIN_PASSWORD`. Use a unique username and a long random password. Apply them to Production and Preview as appropriate. Never use a value from `.env.example`.
4. Redeploy after connecting storage and adding variables.
5. Admin URL: `/admin%20website/` (or `/admin%20website/index.html`). Dashboard is `/admin%20website/dashboard.html`.

The main site reads public data from `/api/data`. Admin login obtains a server-verified 24-hour session through `/api/auth`. All writes go through `/api/save-data`, which verifies the session before writing to the same KV database. Public `/api/data` is read-only. Admin data changes are saved immediately.

## Local development

Install dependencies with `npm install`, install the Vercel CLI if needed, and run `vercel dev` directly (do not use `npm run dev` — it causes a recursive invocation). Configure local environment variables in `.env.development.local` using `vercel env pull`. Do not commit `.env.development.local`.

The contact form opens the visitor's email application with a prefilled message; it does not transmit mail itself. For server-side email delivery, configure an email provider and add a protected API integration.

## Security notes

- Rotate any admin password previously used with this repository: earlier versions included a default password in client-side JavaScript.
- Keep all credentials in Vercel environment variables. Do not put secret values in frontend code or commit them.
- The repository contains staff images and page content as static assets; content entered in the admin is shared through KV.
