# DefendDefenders API — Static WordPress Data

Static JSON export of the DefendDefenders WordPress site, extracted from the VPS clone.

## Purpose

Host this data on **Netlify** so the DefendDefenders Astro site can fetch content at build time without needing VPN/IP whitelisting.

```
┌─────────────────────────────────────────────────────────────┐
│  VPS Clone (IP-restricted)    Netlify (public CDN)          │
│  159.69.38.52:8888       -->   defenddefenders-api.netlify  │
│         ONE TIME extract          ALWAYS accessible           │
└─────────────────────────────────────────────────────────────┘
```

## Data

| File | Count | Description |
|------|-------|-------------|
| `posts.json` | ~100 | News articles, HRD stories, impact stories |
| `pages.json` | ~100 | Static pages |
| `categories.json` | 39 | Taxonomy categories |
| `tags.json` | ~200 | Taxonomy tags |
| `media.json` | ~500+ | Images, PDFs, attachments |
| `users.json` | ~5 | Authors |
| `index.json` | — | Metadata + API manifest |

## Usage

### Extract / Update data

```bash
npm install
npm run extract
```

This pulls fresh data from `http://159.69.38.52:8888/wp-json/` and writes JSON files to `api/`.

### Deploy to Netlify

```bash
# Push to GitHub
git add .
git commit -m "Update API data"
git push

# Or deploy the api/ folder directly
# Connect this repo to Netlify → auto-deploys on push
```

### Consume in Astro

```js
// src/lib/api.js
const API_BASE = 'https://defenddefenders-api.netlify.app/api';

export async function getPosts() {
  const res = await fetch(`${API_BASE}/posts.json`);
  return res.json();
}

export async function getPages() {
  const res = await fetch(`${API_BASE}/pages.json`);
  return res.json();
}
```

## Re-extraction

When the WordPress site gets new content, re-run:

```bash
npm run extract
git add .
git commit -m "Data update $(date -I)"
git push
```

Netlify auto-deploys → Astro builds use fresh data.
