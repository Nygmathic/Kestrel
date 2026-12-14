# techjournal (Static Bundle)

A clean, futuristic static technical publication covering AI systems, software engineering reliability, Linux isolation, client silicon, security, and local-first workflows.

## Prerequisites

Install Hugo Extended (v0.128+ recommended for WebP/image processing):

```bash
# macOS
brew install hugo

# Arch / Linux
sudo pacman -S hugo   # or apt install hugo
```

## Option 1: Embedded Graphical Browser Studio

Run the local preview server with drafts enabled:

```bash
hugo server -D
```

Open **http://localhost:1313/write/** directly in your browser to read existing posts, edit drafts, insert formatted headings/code/benchmarks/images graphically, preview live, and save directly to `content/posts/` (click **Link Project Folder** in Chromium browsers to read & save directly on disk without any extra script).

## Option 2: Run With Local Writer Companion (`writer.mjs`)

Start the server together with the zero-dependency local writer companion (requires Node.js 18+):

```bash
node writer.mjs
```

Open **http://localhost:1313/write/** to browse all `content/posts/*.md` files, upload images into `assets/images/` (automatically resized & converted to WebP by Hugo), save drafts, publish, or delete posts with 1-click automatic live reload.

## Build for Production

```bash
hugo --gc --minify
# Output generated in ./public/
```
