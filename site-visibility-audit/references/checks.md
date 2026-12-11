# Checks: what, why, source, fix

Each row matches a check id in `scripts/audit.mjs`. "Tier" follows the Is Agentic model (essential 80 points, recommended 20, bonus up to 5).

## Agent access

| Check | Tier | Why it matters | Fix |
| --- | --- | --- | --- |
| `ai-crawler-access` | essential | A `Disallow: /` for an AI user agent keeps that system from reading the site at all. | Allow the agents you want to be found by. Blocking training bots (GPTBot, CCBot, Google-Extended) is a business decision; blocking search and user agents (OAI-SearchBot, ChatGPT-User, Claude-User, PerplexityBot) hides the site from AI answers. |
| `content-without-js` | essential | Agents and many crawlers read the server HTML and do not run JavaScript. | Server-render or pre-render the main content. |
| `markdown-negotiation` | essential | Is Agentic requires that `Accept: text/markdown` on the homepage returns Markdown with `Content-Type: text/markdown` and `Vary: Accept`, while browsers still get HTML ([Is Agentic docs](https://is-agentic.com/docs)). A separate `.md` URL alone does not pass. | Routing middleware that serves a Markdown twin of each page. See `fix-recipes.md`. |
| `agent-friendly-404` | essential | A missing page must return a real 404; for `Accept: text/markdown` Is Agentic also wants a Markdown body of 20+ characters linking to the sitemap or llms.txt. | Real 404 status, plus a Markdown 404 body in the same middleware. |
| `llms-txt` | recommended | A site guide for AI agents ([llmstxt.org](https://llmstxt.org)). Is Agentic's "Agent instruction / when-to-use" check looks for a section naming the jobs the site is right for. Caveat: Google says it does not use llms.txt for Search or AI Overviews ([SE Roundtable, John Mueller](https://www.seroundtable.com/google-llms-txt-39607.html)); its value is for agents already on the site. | H1 name, one-line summary, "When to use" and "When not to use" sections, how to engage, then links. Generate it at build time so new pages appear. |

## Structured data

| Check | Tier | Why it matters | Fix |
| --- | --- | --- | --- |
| `json-ld` | recommended | Lets search engines and AI systems read the site's identity programmatically. | JSON-LD `@graph` with Organization (or Person / LocalBusiness / SoftwareApplication), WebSite, and WebPage, linked by `@id`. Add BlogPosting on articles, FAQPage on FAQs, BreadcrumbList on nested pages. |
| `organization-schema` | recommended | Is Agentic's completeness check wants contact details (email, telephone, or a ContactPoint) and a PostalAddress. | Add both. City, region, and country are enough for a service-area business. Never invent an address. |

## Indexing and trust

| Check | Tier | Why it matters | Fix |
| --- | --- | --- | --- |
| `sitemap` | recommended | How crawlers find every page. A filter that drops a section (for example the blog) hides it. | XML sitemap of every indexable page, referenced in robots.txt, submitted in Google Search Console and Bing Webmaster Tools. |
| `trust-pages` | recommended | Agents check About, Contact, and Privacy before recommending a business; Is Agentic wants 500+ characters each. | Real pages. Privacy must describe what the site actually collects. |
| `feed` | bonus | Full-text RSS gives feed readers and crawlers every article at once. | `/rss.xml` with full content, advertised with `<link rel="alternate" type="application/rss+xml">`. |

## Technical SEO

| Check | Tier | Why it matters | Fix |
| --- | --- | --- | --- |
| `titles` | essential | Google shows roughly 55 to 65 characters of a title ([metadata-check](https://github.com/jdevalk/skills)). Front-load the words a searcher types. | Unique title per page, 30 to 65 characters. Drop the brand suffix on long titles. |
| `meta-descriptions` | essential | The snippet under the title; duplicates waste it. | Unique, 70 to 160 characters, promising what is on the page. |
| `canonical` | essential | Tells engines which URL is the real one. | `<link rel="canonical">` on every page, matching the sitemap. |
| `indexable` | essential | `noindex` removes a page from search. | Remove it from pages meant to be found. |
| `one-h1` | recommended | A clear outline helps both readers and parsers. | One H1, then H2/H3 in order. |
| `open-graph` | recommended | Link previews on LinkedIn, X, Slack. SVG images are not shown by LinkedIn or X. | og:title, og:description, 1200x630 PNG/JPEG og:image. |
| `image-alt` | recommended | Accessibility and image understanding. | Alt text on meaningful images, `alt=""` on decorative ones. |
| `www-redirect`, `trailing-slash` | recommended | Two URLs serving the same page split signals. | One host, one URL form; 301/308 the other. |
| `lang` | bonus | Language detection. | `<html lang="en">`. |

## Answer readiness (AI search)

| Check | Tier | Why it matters | Fix |
| --- | --- | --- | --- |
| `content-depth` | recommended | Google: "unique, useful content" shapes presence in AI features more than anything else, and there are no special requirements beyond normal SEO ([Google Search Central](https://developers.google.com/search/docs/appearance/ai-features)). | Pages that fully answer buyers' questions. |
| `author-and-dates` | recommended | Google's people-first guidance asks "who" created content and "how" ([Google](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)). | Visible byline and date; BlogPosting JSON-LD with author and datePublished. |
| `questions-answered` | bonus | Buyers ask AI systems questions; pages that answer them in plain Q&A are easy to quote. | FAQ built from real facts, with FAQPage JSON-LD. |
| `citations-and-stats` | bonus | In the GEO study, adding citations, quotations, and statistics raised visibility in generative engine answers by up to 40% ([Aggarwal et al., KDD 2024](https://arxiv.org/abs/2311.09735)); effects varied by domain. | Cite named sources with links; use specific numbers. |
| `internal-links` | recommended | Orphan pages are found and weighted poorly ([content-seo](https://github.com/jdevalk/skills)). | Related articles, author box, breadcrumbs, links from service pages to essays. |

## Off-site (not checked by the script, report it anyway)

- **Mentions on other sites.** Ahrefs found branded web mentions correlate 0.664 with AI Overview visibility across 75,000 brands, against 0.218 for backlinks; correlation, not causation ([Ahrefs](https://ahrefs.com/blog/ai-overview-brand-correlation/)).
- **Bing Webmaster Tools** reports how often pages appear in Copilot and Bing AI answers ([Bing blog](https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview)). Whether Bing still feeds ChatGPT search is disputed, so don't promise it.
- **Google Business Profile** for local services: a service-area business can hide its address and list up to 20 areas ([Google](https://support.google.com/business/answer/9157481)).
