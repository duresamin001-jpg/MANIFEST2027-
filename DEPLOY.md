# Deploying Manifest 2027 for Free

Manifest 2027 is ready to deploy on **Netlify** (100% free tier) with built-in **Netlify Blobs** storage and **Netlify Functions** (`netlify/functions/api.mjs`), so **no database keys or AI keys are ever exposed in browser code**.

## Option 1: One-command free deploy with Netlify CLI
1. Open a terminal in `C:\Users\durek\.gemini\antigravity\scratch\manifest-2027`.
2. Log into your free Netlify account once:
   ```bash
   npx netlify-cli login
   ```
3. Deploy live:
   ```bash
   npx netlify-cli init
   npx netlify-cli deploy --build --prod
   ```
Netlify will print your live `https://<your-site>.netlify.app` URL to share with your friends.

## Option 2: GitHub + Netlify (auto-deploy)
1. Push this folder to a GitHub repository.
2. On Netlify, choose **Add new site -> Import an existing project**.
3. Netlify reads `netlify.toml` automatically (`npm run build`, publish `dist`, functions `netlify/functions`).

## Optional Free Environment Variables (Server-side only)
- `GEMINI_API_KEY`: Free Gemini API key for the one-time **Our 2027 Dreams** AI grouping on the deadline date (if omitted, built-in theme grouping runs automatically).
- `MANIFEST_DEADLINE`: Override the deadline date (default `2026-12-28`).
- `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`: Optional if you prefer Supabase Postgres (`supabase-schema.sql`) instead of Netlify Blobs.
