# Fix recipes

The files in `assets/recipes/` are templates taken from working production code (an Astro 5 static site on Vercel). Start with `site.config.example.ts`: copy it to `src/config/site.ts` and fill in the client's real details, since the other recipes read from it. Then fill every value marked `REPLACE`, and rename the `articles` collection and `/blog/` path to match the project. Example values use `example.com`; never ship them.

## 1. Markdown content negotiation and Markdown 404s (Vercel)

File: `assets/recipes/vercel-middleware.js` (place at the project root as `middleware.js`; add `@vercel/functions` as a dependency).

What it does: when a request prefers `text/markdown`, it fetches the page's Markdown twin (`/about` → `/about.md`) and returns it with `Content-Type: text/markdown; charset=utf-8` and `Vary: Accept`. A missing twin returns a 404 with a short Markdown body linking to the sitemap and llms.txt. Every other request continues with `Vary: Accept` added.

Why middleware, not `vercel.json` rewrites: Vercel applies `rewrites` only after the filesystem check, so `/` would always serve `index.html` and never reach a rewrite.

Matcher: pages only. It skips `/_astro/`, `/_vercel/`, and any path with a file extension, so the twin fetch never loops.

Verify after deploy (the same requests Is Agentic makes):

```bash
curl -sS -L -i -H 'Accept: text/markdown' https://example.com/            # 200, text/markdown, Vary: Accept
curl -sS -L -i -H 'Accept: text/html' https://example.com/                # 200, text/html
curl -sS -L -i -H 'Accept: text/markdown' https://example.com/nope-12345  # 404, text/markdown body
```

Preview deployments behind Vercel login return 302 to curl, so test on production right after deploy, or test the middleware locally with a stubbed `fetch`.

Other hosts:
- **Netlify:** an Edge Function on `/*` with the same logic.
- **Cloudflare:** a Worker or Pages Function. Cloudflare strips custom `Vary` values on cached responses, so test the header.
- **Next.js:** `middleware.ts` (or `proxy.ts` on Next 16+) with the same logic, and Markdown generated at build.
- **WordPress:** check whether the SEO plugin already serves Markdown; otherwise a small plugin hooking `template_redirect` on the `Accept` header.

## 2. Markdown twins at build time (Astro)

File: `assets/recipes/astro-markdown-twins.mjs` (an Astro integration, uses `turndown`).

After `astro build`, it converts each page's `<main>` to Markdown and writes `dist/<page>.md`, prefixed with the page description and ending with a source line. Register it in `astro.config.mjs` integrations. Running inside `astro:build:done` means it runs whatever build command the host uses.

## 3. Structured data (JSON-LD graph)

File: `assets/recipes/astro-Seo.astro` (one component for all head metadata).

- Organization with email, ContactPoint, and PostalAddress; Person (founder or author) with `sameAs`; WebSite; a WebPage per page (ProfilePage on About).
- BlogPosting on articles (author, datePublished, keywords), BreadcrumbList when a trail is passed, FAQPage on the FAQ page.
- Canonical without a trailing slash, robots meta with `max-snippet:-1, max-image-preview:large`, Open Graph with a PNG image, and `<link rel="alternate">` to RSS, the Markdown twin, and llms.txt.
- Long titles drop the brand suffix past 62 characters so search results don't truncate them.

Validate with Google's Rich Results Test after deploy.

## 4. llms.txt (generated)

File: `assets/recipes/astro-llms.txt.ts` (a static endpoint, built to `/llms.txt`).

The top section is hand-written: name, one-line summary, "When to use" (specific jobs, in the buyer's words), "When not to use", how to engage. The page and article lists are generated so new posts appear on the next deploy. Write the hand-written part in the owner's voice and get their sign-off; agents quote it.

## 5. Sitemap, RSS, IndexNow, robots, headers

- **Sitemap:** `@astrojs/sitemap`. Remove any filter that drops a section you want found. Don't set `lastmod` to the build date; engines ignore inaccurate lastmod.
- **One URL per page:** `trailingSlash: 'never'` in Astro and `"trailingSlash": false` in `vercel.json` (308 from the slash form), with canonicals and internal links to match.
- **RSS:** `assets/recipes/astro-rss.xml.js` (`@astrojs/rss` plus `marked` for full content).
- **IndexNow:** `assets/recipes/astro-indexnow.mjs`. Generate a 32-character hex key, serve it at `/<key>.txt`, and submit the sitemap URLs on production builds only (`VERCEL_ENV === 'production'`), so previews never ping with URLs that aren't live.
- **robots.txt:** `assets/recipes/robots.txt`. Allow all, name the sitemap, and state AI preferences with a `Content-Signal` line ([IETF draft](https://datatracker.ietf.org/doc/draft-romm-aipref-contentsignals/)). Whether to allow AI training (`ai-train`) is the owner's decision.
- **Discovery headers:** `assets/recipes/vercel.json` adds a `Link` header pointing to the sitemap, llms.txt, and RSS.

## 6. Content fixes that move results

These need the owner, not code:

- **Trust pages:** About, Contact, and Privacy, each 500+ characters of real content. Privacy lists what forms collect, where it goes, analytics, fonts, and hosting.
- **FAQ:** answers to the questions buyers ask (cost, process, timeline, fit), using only facts already true. Add FAQPage JSON-LD.
- **Articles:** the owner's own writing (LinkedIn posts, talks, notes) republished on the site with a byline, date, and link to the original. Fix typos only; keep their words.
- **Internal links:** related articles on each article, an author box linking to the service page, breadcrumbs.
- **Proof:** testimonials with name and company, cleared by the person quoted; case studies with consent.
