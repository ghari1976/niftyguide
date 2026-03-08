# 🚀 NiftyGuide — Free Deployment Guide (Netlify)

## What You're Deploying
- **Frontend**: `public/index.html` — the full web app UI
- **Backend**: `netlify/functions/analyze.js` — secure serverless proxy that holds your API key
- **Config**: `netlify.toml` — routing & caching rules

---

## STEP 1 — Get Your Anthropic API Key

1. Go to https://console.anthropic.com
2. Sign in or create a free account
3. Click **API Keys** → **Create Key**
4. Copy the key — it starts with `sk-ant-...`
5. Keep it safe — you'll paste it in Step 4

---

## STEP 2 — Create a Free GitHub Account & Upload Files

1. Go to https://github.com and sign up (free)
2. Click the **+** icon → **New repository**
3. Name it `niftyguide`, set to **Public**, click **Create**
4. On the next page, click **uploading an existing file**
5. Upload ALL files maintaining this folder structure:

```
niftyguide/
├── netlify.toml
├── package.json
├── public/
│   └── index.html
└── netlify/
    └── functions/
        └── analyze.js
```

6. Click **Commit changes**

---

## STEP 3 — Deploy on Netlify (Free)

1. Go to https://netlify.com → **Sign up free** (use your GitHub account)
2. Click **Add new site** → **Import an existing project**
3. Click **GitHub** → Authorize → Select your `niftyguide` repository
4. Build settings will auto-detect from `netlify.toml`:
   - **Publish directory**: `public`
   - **Functions directory**: `netlify/functions`
5. Click **Deploy site**
6. Wait ~60 seconds — Netlify gives you a free URL like:
   `https://niftyguide-abc123.netlify.app`

---

## STEP 4 — Add Your API Key (CRITICAL STEP)

This keeps your API key SECRET — never put it in your HTML file!

1. In Netlify dashboard → Your site → **Site configuration**
2. Click **Environment variables** → **Add a variable**
3. Add:
   - **Key**: `ANTHROPIC_API_KEY`
   - **Value**: `sk-ant-api03-...` (your key from Step 1)
4. Click **Save**
5. Go to **Deploys** → **Trigger deploy** → **Deploy site**

✅ Your site is now LIVE with a secure API key!

---

## STEP 5 — (Optional) Custom Domain

Netlify gives you a free `.netlify.app` subdomain. To use your own domain:

1. In Netlify → **Domain management** → **Add custom domain**
2. Enter your domain (e.g., `niftyguide.in`)
3. Follow DNS instructions — Netlify provides free SSL too

**Free domain options:**
- `.in` domains from GoDaddy/BigRock (~₹500/year)
- Free subdomains from https://www.freenom.com

---

## How It Works After Deployment

```
User opens website
        ↓
Netlify CDN serves public/index.html (FAST)
        ↓
User clicks "Get Today's Advice"
        ↓
Browser calls /api/analyze (your own server)
        ↓
Netlify Function (analyze.js) runs server-side
        ↓
Function securely calls Anthropic API (key is hidden)
        ↓
Anthropic AI searches web + generates analysis
        ↓
JSON response sent back to browser
        ↓
Beautiful infographic rendered for user
```

---

## Daily Usage & Costs

| Item | Cost |
|------|------|
| Netlify hosting | FREE (125k requests/month) |
| GitHub storage | FREE |
| Anthropic API calls | ~$0.01–0.05 per analysis |

**Cost control tip:** The app caches each day's analysis in the browser — so if 100 users visit, only the FIRST visit triggers an API call. All others get the cached version instantly!

---

## Updating the App

To update your app after changes:
1. Edit the file on GitHub (click the file → pencil icon)
2. Commit the change
3. Netlify auto-deploys within 60 seconds! ✨

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "API key not configured" error | Check Step 4 — make sure env variable name is exactly `ANTHROPIC_API_KEY` |
| Site shows but analysis fails | Check Netlify Functions logs: Site → Functions tab |
| Blank page | Clear browser cache and reload |
| Slow first load | Normal! AI analysis takes 10-30s. Subsequent loads are instant (cached) |

---

## Need Help?

- Netlify docs: https://docs.netlify.com
- Anthropic API docs: https://docs.anthropic.com
- Netlify Functions: https://docs.netlify.com/functions/overview/
