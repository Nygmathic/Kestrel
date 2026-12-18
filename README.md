# techjournal (Static Hugo Edition)

A fast, mobile-first static technical publication powered solely by **Hugo** and **YAML** (`hugo.yaml`), designed to be hosted on GitHub and deployed directly on **Cloudflare Pages** with zero Node.js, React, or Vite build dependencies.

## Prerequisites

Install **Hugo Extended** (v0.163+ / v0.170.1 recommended for WebP/AVIF image pipelines):

```bash
# macOS
brew install hugo

# Arch / Ubuntu / Debian
sudo pacman -S hugo   # or install official hugo_extended .deb from GitHub releases
```

## Local Development

```bash
hugo server -D
```

- Live site: **http://localhost:1313/**
- Built-in YAML Studio: **http://localhost:1313/write/** (available automatically during `hugo server`, excluded from production builds)

*(Optional: if you prefer a local filesystem REST bridge for uploading images and editing files without browser File System Access, you can optionally run `node writer.mjs`, though Hugo itself requires no Node.js runtime.)*

## Production Build

```bash
hugo --gc --minify
# Pure static HTML/CSS/XML/JSON + optimized WebP/JPEG output is written to ./public/
```

## Deploy on GitHub + Cloudflare Pages

1. Push this repository to GitHub (`hugo.yaml`, `.hugo-version`, `content/`, `layouts/`, `static/`, `assets/`).
2. In **Cloudflare Pages** -> **Create application** -> **Connect to Git**:
   - **Framework preset**: `Hugo`
   - **Build command**: `hugo --gc --minify`
   - **Build output directory**: `public`
   - **Environment variables**: `HUGO_VERSION` = `0.170.1` (also pinned in `.hugo-version`)

## Subscriber Comment Tokens & Newsletter (Google Sheets + Apps Script)

Articles display public comments to all readers while **restricting posting and replying to active newsletter subscribers** via token authentication backed by your Google Sheet and Apps Script Web App (`google-apps-script/Code.gs`):

1. Open your Google Apps Script project (`Extensions` -> `Apps Script` on your subscriber Sheet, or `script.google.com`).
2. Paste `google-apps-script/Code.gs` and `google-apps-script/appsscript.json`, then click **Save**.
3. Click **Deploy** -> **Manage deployments** -> edit your active Web App deployment -> select **New version** -> **Deploy** (keep **Execute as: Me** and **Who has access: Anyone**).
4. Authorize **Google Sheets permission only** (no `MailApp` or email-sending permission is required).
5. Readers subscribe via Field Dispatch (with an optional name) to save their email to the `Subscribers` sheet and receive an instant 30-day comment token, or enter their subscribed email in the article discussion box to unlock commenting. Comment moderation lives in the `Comments` sheet tab (`Approved` = `TRUE`/`FALSE`).
