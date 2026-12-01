<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/011efe3a-f126-472d-8d8f-542eeeedb544

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in `.env.local` for local Gemini features (and copy `.env.example` for local server variables).
3. Run the app:
   `npm run dev`

## Server Secrets & Vercel Environment Variables Setup

Sensitive onboarding PII (`legalName`, `dob`, `residentialAddress`, `annualIncome`) is encrypted server-side using **AES-256-GCM** with a unique 12-byte random nonce per encrypted value before persisting to `users/{uid}/private/pii`. The backend strictly reads `process.env.PII_ENCRYPTION_KEY`, enforces an exact **32-byte** key length, and **fails closed** (HTTP `503`) if the key is missing or invalid—never storing sensitive PII unencrypted.

### 1. Generate a 32-byte `PII_ENCRYPTION_KEY` locally

Run either command in your local terminal (never paste the output into source code, GitHub, or chat):

```bash
# Option A: 64-character hex string (32 bytes)
openssl rand -hex 32

# Option B: 44-character Base64 string (32 bytes)
openssl rand -base64 32
```

### 2. Configure Secrets in Vercel

1. Open your project in the **Vercel Dashboard** and go to **Settings → Environment Variables**.
2. Add the following **server-only** environment variables (do **not** prefix any of them with `VITE_`):
   - **Name:** `PII_ENCRYPTION_KEY`  
     **Value:** Your locally generated 32-byte key (`64` hex chars or `44` Base64 chars)  
     **Environments:** Check **Production** and **Preview** (and **Development** if pulling with Vercel CLI). Mark as **Sensitive** so it is hidden after saving.
   - **Name:** `FIREBASE_SERVICE_ACCOUNT_KEY`  
     **Value:** Your Firebase Admin service account JSON (or Base64-encoded JSON) for project `spacex-ccc40`.
   - **Name:** `FIREBASE_PROJECT_ID`  
     **Value:** `spacex-ccc40`
   - **Name:** `INITIAL_SUPER_ADMIN_EMAIL`  
     **Value:** Designated initial Super Admin email.
3. Click **Save** and trigger a fresh deployment so serverless API routes pick up the updated environment variables.

### Security Rules

- **Never** prefix `PII_ENCRYPTION_KEY` or `FIREBASE_SERVICE_ACCOUNT_KEY` with `VITE_` or reference them in frontend `src/` files or Firebase client config.
- **Never** commit `.env`, `.env.local`, or `.env.production` files (`.gitignore` excludes `.env*` except `.env.example`).
- **Never** print or log `process.env.PII_ENCRYPTION_KEY` in application logs or error responses.

