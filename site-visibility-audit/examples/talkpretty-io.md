# Worked example: talkpretty.io, December 2026

A one-person coaching practice on an Astro static site hosted on Vercel. This is the engagement the skill was built from, condensed so a new auditor can see the whole arc.

## Starting point (2026-12-10)

- Is Agentic: **73/100**. Failing: Markdown negotiation, JSON-LD, agent when-to-use guidance, Organization completeness. Partial: agent-friendly 404s (status right, no Markdown body), trust pages (no Privacy page).
- Search: ranked first for its own name in one index; absent from every category search ("pitch coach for technical founders", "startup pitch coach Dallas"). One index held 2 of the site's pages.
- Content: 6 pages and one essay. The essay was left out of the sitemap by a stale filter.

## What was changed, in order

1. Vercel routing middleware for Markdown negotiation and Markdown 404s; Markdown twins written at build time.
2. Organization, Person, WebSite, and WebPage JSON-LD; email, ContactPoint, and a city-level PostalAddress.
3. A Privacy page describing what the forms, analytics, fonts, and host actually collect.
4. `llms.txt` with "When to use" and "When not to use", later generated at build to list every essay.
5. Rescan: **100/100** the same night.
6. Sitemap filter removed; one URL per page (no trailing slash, 308 redirects); keyword titles and a unique description on every page; PNG Open Graph image; full-text RSS; IndexNow on production deploys; Content-Signal in robots.txt.
7. Fourteen essays republished from the owner's LinkedIn posts (his words; typos fixed; posts with employer specifics left out or cut at his direction), each with a byline, date, link to the original, breadcrumbs, author box, and related essays.
8. A coaching FAQ built only from facts already on the site, with FAQPage JSON-LD.
9. A weekly search check (17 fixed searches, headless, $1 cap) and Search Console and Bing setup on the owner's list.

## What it shows

- The agent-readiness score went from 73 to 100 in one evening. Search visibility did not move that night: the first weekly check found the site on 0 of 17 searches, because new pages had not been crawled and no outside site mentioned the business.
- The gaps that remained were proof (one testimonial), named offers, pitch-intent articles, and outside mentions. Those need the owner, not code.

## Mistakes worth learning from

- A `vercel.json` rewrite can't do Markdown negotiation for existing pages; rewrites run after the filesystem. Use middleware.
- A sitemap filter added months earlier hid the only article. Check what the sitemap leaves out, not just that it exists.
- The checker first counted footer links as citations and the homepage twice (`/` and no slash). Read the evidence, not only the pass mark.
- Copy written for the owner ("Most founders are one story away from being understood") was rejected as sounding machine-made. Copy under someone's name goes past them.
