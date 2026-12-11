---
name: site-visibility-audit
description: Audit any public website for how well search engines and AI agents can find, read, and recommend it, then fix the gaps and set up tracking. Covers AI-agent readiness (the checks behind the Is Agentic score: Markdown negotiation, agent-friendly 404s, llms.txt, JSON-LD, trust pages), technical SEO (titles, descriptions, canonicals, sitemaps, redirects, Open Graph), and AI-answer readiness (content depth, authorship, FAQs, citations). Runs a bundled zero-dependency checker, writes a scored report with a prioritized fix plan, and sets up a search-visibility baseline. Use whenever someone asks to audit a website, check SEO, "make my site show up in ChatGPT/AI search", improve an is-agentic.com or agent-readiness score, get a site cited by AI, run a GEO/AEO audit, or "why doesn't my site show up when people search for X", even if they never say "audit".
---

# Site visibility audit

Find out how visible a website is to search engines and AI agents, fix what is broken, and measure whether the fixes worked. `examples/talkpretty-io.md` walks through a real engagement end to end (Is Agentic 73 to 100 in one evening, and what that did and did not change).

The audit has three layers. They fail in different ways, so check all three:

1. **Can agents and crawlers get in and read it?** (agent access, structured data, indexing). Mechanical, fixable in a day.
2. **Does each page say what it is?** (titles, descriptions, canonicals, one URL per page). Mechanical, fixable in a day.
3. **Is there anything worth citing?** (content depth, authorship, answers to real questions, sources, outside mentions). This is where most small sites actually lose, and no config change fixes it.

A perfect technical score does not make a site findable. Say that plainly in every report: layers 1 and 2 remove reasons to be ignored; layer 3 creates reasons to be chosen.

## Workflow

### 1. Scope

Get the URL. Ask only what you can't infer: who the site is for, and the 3 to 5 searches a buyer would type to find a business like it. If the person doesn't know, derive candidates from the homepage and say they are your guess.

Never run this against a site the person has no right to change unless they only want a read-only audit; the checker is read-only either way.

### 2. Run the checker

```bash
node <skill-dir>/scripts/audit.mjs <url> --max-pages=15 --out=<workdir>/audit.json
```

It needs Node 18+ and nothing else. It sends ordinary GET requests (plus one `Accept: text/markdown` request and one request to a made-up URL to test the 404), crawls the sitemap and nav links, and prints a scored list. The score mirrors the Is Agentic model: essential checks share 80 points, recommended checks 20, bonus up to 5, partial counts half. It is a close proxy, not Is Agentic itself; when the official number matters, rescan at https://is-agentic.com/scan/<domain>.

Read `audit.json` for per-page detail (`pages[]`: title, description, H1 count, words, JSON-LD types, internal links, outbound citations).

If the checker cannot load the site, report the error and stop. Never estimate a score.

### 3. Check what the script can't see

Spend a few minutes reading the site as a buyer would. Score each of these 0 to 5 with one sentence of evidence each; the rubric is in `references/content-rubric.md`:

- **Answer readiness:** can a visitor find a direct answer to the questions they'd ask (what it costs, how it works, who it's for)?
- **Proof:** testimonials, case studies, named clients, results.
- **Authorship:** who wrote this and why trust them.
- **Depth:** enough substance to cite, or a brochure?
- **Freshness:** dated, maintained, current.
- **Distinctiveness:** would an AI answer need this site, or could it say the same thing from competitors?

Then search the 3 to 5 buyer queries (web search tool) and record where the site appears and who shows up instead. This is the visibility baseline; see `references/visibility-tracking.md`.

### 4. Write the report

Use `assets/report-template.md`. Lead with the one-sentence verdict and the score, then the prioritized fix list. Order fixes by impact on the person's goal, not by check order:

1. Anything blocking access (robots blocks, JS-only content, noindex).
2. Identity (title, description, Organization JSON-LD, trust pages).
3. Agent readiness (Markdown negotiation, 404s, llms.txt).
4. Content and proof gaps, with the specific pages or questions missing.
5. Off-site work (consoles, business profile, directories, mentions).

Every fix names the file or setting to change. Every claim about how search or AI systems behave carries a source link from `references/checks.md`. If you are guessing, say so.

### 5. Fix (when asked)

Recipes for the common stacks are in `references/fix-recipes.md` (Vercel routing middleware for Markdown negotiation, Astro build-time Markdown twins, JSON-LD graph, llms.txt, robots.txt, trust pages). Rules from the engagement that produced this skill:

- Work on a branch and verify locally before shipping. A preview behind login can't be tested with curl, so verify production right after deploy with the same curl commands the checker uses.
- Never invent facts for structured data, FAQs, or trust pages: addresses, prices, clients, results, and policies come from the owner or existing pages. A privacy page must describe what the site actually collects (forms, analytics, fonts, hosting).
- Copy that goes out under someone's name goes past them first, or through their editing process.
- Rerun the checker after each deploy, then rescan Is Agentic.

### 6. Track

Set up the baseline and a recurring check (`references/visibility-tracking.md`): Google Search Console and Bing Webmaster Tools with the sitemap submitted, IndexNow pings on deploy, a fixed list of 10 to 20 searches checked weekly, and a monthly look at real impressions. Rankings for a new site move over weeks; say so, and set targets the owner can check.

## What good looks like

- The checker passes every essential check, and the report explains each remaining fail in one line.
- The owner knows the three changes that matter most and who does each.
- A baseline exists, with dated numbers, so the next audit can show movement.

## References

- `references/checks.md`: every check, why it matters, the source, and the fix. Read when explaining a finding.
- `references/fix-recipes.md`: code for each fix on Vercel/Astro, with notes for other hosts. Read before implementing.
- `references/content-rubric.md`: the 0 to 5 rubric for step 3.
- `references/visibility-tracking.md`: baseline searches, consoles, weekly check, targets.
- `assets/report-template.md`: the report layout.
- `assets/recipes/`: fill-in templates for the fixes; start with `site.config.example.ts`.
- `examples/talkpretty-io.md`: a full worked engagement.

## Credits

Checks and recipes draw on Is Agentic's methodology (Vercel and Ora), Joost de Valk's `astro-seo`, `metadata-check`, and `content-seo` skills (github.com/jdevalk/skills, MIT), and the `audit-website-aeo` skill in github.com/onvoyage-ai/gtm-engineer-skills (MIT). The checker script is original.
