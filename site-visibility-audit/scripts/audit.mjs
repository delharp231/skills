#!/usr/bin/env node
// site-visibility-audit: deterministic checks for AI-agent readiness, technical SEO, and
// AI-answer (GEO) readiness on one public website. Node 18+, no dependencies, read-only:
// it only sends GET requests and writes the JSON report you name.
//
// Usage: node audit.mjs <url> [--max-pages=15] [--out=report.json]
//
// Every check returns: id, group, tier (essential | recommended | bonus), status
// (pass | partial | fail | skip), evidence (what was observed), fix (what to do).
// The score mirrors the Is Agentic model: essential 80 points, recommended 20, partial = half.

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)=(.*)$/);
    return m ? [m[1], m[2]] : ["url", a];
  }),
);
if (!args.url) {
  console.error("Usage: node audit.mjs <url> [--max-pages=15] [--out=report.json]");
  process.exit(2);
}
const MAX_PAGES = Math.min(Number(args["max-pages"] ?? 15), 50);
const UA = "Mozilla/5.0 (compatible; site-visibility-audit/1.0; +https://github.com/delharp231/skills)";
const AI_BOTS = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot",
  "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot", "Bingbot",
];

// ---------- fetch helpers ----------
async function get(url, headers = {}, redirect = "follow") {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, ...headers }, redirect, signal: ctrl.signal });
    const body = await res.text();
    return { ok: true, status: res.status, url: res.url, headers: res.headers, body };
  } catch (e) {
    return { ok: false, status: 0, url, headers: new Headers(), body: "", error: String(e.message || e) };
  } finally {
    clearTimeout(t);
  }
}

// ---------- tiny HTML helpers (regex, good enough for audit evidence) ----------
const decode = (s = "") =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, " ");
const strip = (html) =>
  decode(html.replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ").trim();
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? decode(m[2] ?? m[3] ?? m[4] ?? "") : null;
};
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) ?? [];
const meta = (html, key) => {
  for (const t of tags(html, "meta")) {
    if ((attr(t, "name") ?? attr(t, "property") ?? "").toLowerCase() === key) return attr(t, "content");
  }
  return null;
};
const linkRel = (html, rel) => tags(html, "link").filter((t) => (attr(t, "rel") ?? "").toLowerCase().split(/\s+/).includes(rel));
const mainText = (html) => {
  const m = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  return strip(m ? m[1] : (html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? html));
};
const words = (s) => s.split(/\s+/).filter(Boolean).length;
function jsonLd(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]+type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1].trim());
      const stack = Array.isArray(data) ? [...data] : [data];
      while (stack.length) {
        const n = stack.shift();
        if (!n || typeof n !== "object") continue;
        if (Array.isArray(n["@graph"])) stack.push(...n["@graph"]);
        out.push(n);
      }
    } catch { out.push({ "@type": "__invalid__" }); }
  }
  return out;
}
const types = (n) => [].concat(n?.["@type"] ?? []).map(String);

// ---------- checks ----------
const checks = [];
const add = (id, group, tier, status, evidence, fix) => checks.push({ id, group, tier, status, evidence, fix });

const start = new URL(args.url.startsWith("http") ? args.url : `https://${args.url}`);
const home = await get(start.href, { Accept: "text/html" });
if (!home.ok || home.status >= 400) {
  console.error(`Could not load ${start.href}: ${home.error ?? home.status}`);
  process.exit(1);
}
const origin = new URL(home.url).origin;
const H = home.body;

// 1. Crawler access (robots.txt)
const robots = await get(`${origin}/robots.txt`);
let blocked = [];
if (robots.status === 200) {
  const groups = [];
  let cur = null;
  for (const raw of robots.body.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = line.match(/^(user-agent|disallow|allow)\s*:\s*(.*)$/i);
    if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === "user-agent") {
      if (!cur || cur.rules.length) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(m[2].trim().toLowerCase());
    } else if (cur) cur.rules.push([k, m[2].trim()]);
  }
  const rulesFor = (bot) => (groups.find((g) => g.agents.includes(bot.toLowerCase())) ?? groups.find((g) => g.agents.includes("*")))?.rules ?? [];
  blocked = AI_BOTS.filter((b) => rulesFor(b).some(([k, v]) => k === "disallow" && v === "/"));
}
add("ai-crawler-access", "Agent access", "essential",
  robots.status !== 200 ? "pass" : blocked.length ? (blocked.length >= 4 ? "fail" : "partial") : "pass",
  robots.status !== 200 ? "No robots.txt (nothing blocked)" : blocked.length ? `robots.txt blocks the whole site for: ${blocked.join(", ")}` : `robots.txt allows all ${AI_BOTS.length} AI and search crawlers checked`,
  "Remove `Disallow: /` for AI user agents you want to be found by (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot and others). Blocking training bots is a business choice; blocking search bots hides you from AI answers.");

// 2. Content without JavaScript
const homeWords = words(mainText(H));
add("content-without-js", "Agent access", "essential", homeWords >= 250 ? "pass" : homeWords >= 80 ? "partial" : "fail",
  `Homepage server HTML has ${homeWords} words of visible text`,
  "Render the main content on the server (static or SSR). Agents and many crawlers do not run JavaScript.");

// 3. Markdown content negotiation
const md = await get(start.href, { Accept: "text/markdown" });
const mdType = md.headers.get("content-type") ?? "";
const mdVary = (md.headers.get("vary") ?? "").toLowerCase();
const mdIsMd = mdType.includes("text/markdown") && md.body.trim().length > 50 && !/^\s*<(!doctype|html)/i.test(md.body);
add("markdown-negotiation", "Agent access", "essential",
  mdIsMd && mdVary.includes("accept") ? "pass" : mdIsMd ? "partial" : "fail",
  `Accept: text/markdown returned ${md.status} ${mdType || "(no type)"}; Vary: ${mdVary || "(none)"}`,
  "Serve a Markdown version of each page when a request prefers text/markdown, with `Content-Type: text/markdown; charset=utf-8` and `Vary: Accept`; keep HTML for browsers. See references/fix-recipes.md.");

// 4. 404 behavior (HTML and Markdown)
const probe = `${origin}/__sva-404-probe-${Date.now().toString(36)}`;
const n404 = await get(probe, { Accept: "text/html" });
const m404 = await get(probe, { Accept: "text/markdown" });
const m404md = (m404.headers.get("content-type") ?? "").includes("text/markdown") && m404.body.trim().length >= 20;
add("agent-friendly-404", "Agent access", "essential",
  n404.status === 404 && m404.status === 404 && m404md ? "pass" : n404.status === 404 ? "partial" : "fail",
  `Missing page returned ${n404.status} for HTML and ${m404.status} ${m404md ? "with" : "without"} a Markdown body for agents`,
  "Return a real 404 status (never 200 or a redirect to home). For Accept: text/markdown, return a short Markdown body that says what happened and links to the sitemap or llms.txt.");

// 5. Redirect hygiene (www/apex, trailing slash)
const alt = new URL(origin);
alt.hostname = alt.hostname.startsWith("www.") ? alt.hostname.slice(4) : `www.${alt.hostname}`;
const altRes = await get(alt.href, {}, "manual");
const altOk = altRes.status === 0 || [301, 308].includes(altRes.status) || altRes.status >= 400;

// 6. llms.txt with when-to-use guidance
const llms = await get(`${origin}/llms.txt`);
const llmsOk = llms.status === 200 && /^#\s+\S/m.test(llms.body) && /\]\([^)\s]+\)/.test(llms.body);
const llmsWhen = /when to use|use (this|us|\w+) (when|for)|best fit|who (this|it) is for/i.test(llms.body);
add("llms-txt", "Agent access", "recommended", llmsOk && llmsWhen ? "pass" : llmsOk ? "partial" : "fail",
  llms.status !== 200 ? `/llms.txt returned ${llms.status}`
    : /^\s*<(!doctype|html)/i.test(llms.body) ? `/llms.txt serves an HTML page (${new URL(llms.url).pathname}), not a text file`
    : `llms.txt: ${llms.body.length} chars, ${llmsWhen ? "has" : "no"} when-to-use guidance`,
  "Publish /llms.txt (llmstxt.org format): an H1 name, a one-line summary, a 'When to use' section naming the specific jobs you are right for and how to engage, then links to key pages.");

// 7. Structured data (homepage)
const homeLd = jsonLd(H);
const homeTypes = homeLd.flatMap(types).filter((t) => t !== "__invalid__");
const invalidLd = homeLd.some((n) => types(n).includes("__invalid__"));
add("json-ld", "Structured data", "recommended", homeTypes.length && !invalidLd ? "pass" : homeTypes.length ? "partial" : "fail",
  homeTypes.length ? `Homepage JSON-LD types: ${[...new Set(homeTypes)].join(", ")}${invalidLd ? " (one block failed to parse)" : ""}` : "No JSON-LD on the homepage",
  "Add JSON-LD for the site's identity: Organization or LocalBusiness for a company, Person for a personal site, SoftwareApplication for a product, plus WebSite. Link entities with @id.");

const org = homeLd.find((n) => types(n).some((t) => /Organization|LocalBusiness|ProfessionalService|Corporation/.test(t)));
const hasContact = org && (org.email || org.telephone || [].concat(org.contactPoint ?? []).some((c) => c?.email || c?.telephone));
const hasAddress = org && [].concat(org.address ?? []).some((a) => a && (a["@type"] === "PostalAddress" || a.addressLocality));
add("organization-schema", "Structured data", "recommended",
  !org ? "fail" : hasContact && hasAddress ? "pass" : "partial",
  !org ? "No Organization-type entity" : `Organization has ${hasContact ? "contact details" : "no contact details"} and ${hasAddress ? "a PostalAddress" : "no PostalAddress"}`,
  "Give the Organization an email or telephone (or a ContactPoint with one and a contactType) and a PostalAddress (city, region, and country are enough for a service-area business).");

// 8. Sitemap
const smRef = robots.body.match(/^\s*sitemap\s*:\s*(\S+)/im)?.[1];
const smCandidates = [smRef, `${origin}/sitemap.xml`, `${origin}/sitemap-index.xml`, `${origin}/sitemap_index.xml`].filter(Boolean);
let sitemapUrl = null, sitemapUrls = [];
for (const c of smCandidates) {
  const r = await get(c);
  if (r.status === 200 && /<(urlset|sitemapindex)\b/i.test(r.body)) {
    sitemapUrl = c;
    const locs = [...r.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => decode(m[1]));
    if (/<sitemapindex\b/i.test(r.body)) {
      for (const child of locs.slice(0, 5)) {
        const cr = await get(child);
        sitemapUrls.push(...[...cr.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => decode(m[1])));
      }
    } else sitemapUrls = locs;
    break;
  }
}
add("sitemap", "Indexing", "recommended", sitemapUrl && sitemapUrls.length ? (smRef ? "pass" : "partial") : "fail",
  sitemapUrl ? `${sitemapUrl} lists ${sitemapUrls.length} URLs; ${smRef ? "referenced" : "not referenced"} in robots.txt` : "No sitemap found",
  "Publish an XML sitemap of every indexable page and reference it with a `Sitemap:` line in robots.txt. Submit it in Google Search Console and Bing Webmaster Tools.");

// 9. Trust pages
const navLinks = [...H.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
  .map((m) => ({ href: m[1], text: strip(m[2]).toLowerCase() }));
const findPage = (kw, defaults) => {
  const hit = navLinks.find((l) => kw.some((k) => l.text.includes(k) || l.href.toLowerCase().includes(k)));
  return [hit ? new URL(hit.href, origin).href : null, ...defaults.map((d) => `${origin}${d}`)].filter(Boolean);
};
const trust = {};
for (const [name, kw, defaults] of [
  ["about", ["about"], ["/about", "/about-us"]],
  ["contact", ["contact", "book", "consult"], ["/contact", "/contact-us"]],
  ["privacy", ["privacy"], ["/privacy", "/privacy-policy"]],
]) {
  trust[name] = null;
  for (const u of findPage(kw, defaults)) {
    const r = await get(u);
    if (r.status === 200) { trust[name] = { url: r.url, chars: mainText(r.body).length }; break; }
  }
}
const trustGood = Object.values(trust).filter((t) => t && t.chars >= 500).length;
add("trust-pages", "Trust", "recommended", trustGood === 3 ? "pass" : trustGood >= 1 ? "partial" : "fail",
  Object.entries(trust).map(([k, v]) => `${k}: ${v ? `${v.chars} chars` : "missing"}`).join("; "),
  "Publish real About, Contact, and Privacy pages with at least 500 characters each. Agents check these before recommending a business.");

// ---------- page crawl (technical SEO + answer readiness) ----------
const internal = new Set([home.url]);
for (const l of navLinks) {
  try { const u = new URL(l.href, origin); if (u.origin === origin && !/\.(pdf|jpg|png|svg|xml|txt|zip)$/i.test(u.pathname)) internal.add(u.href.split("#")[0]); } catch {}
}
const norm = (u) => { try { const x = new URL(u); x.hash = ""; x.search = ""; return x.href.replace(/\/$/, ""); } catch { return u; } };
const seen = new Set();
const pagesToCrawl = [home.url, ...sitemapUrls, ...internal].filter((u) => !seen.has(norm(u)) && seen.add(norm(u))).slice(0, MAX_PAGES);
const pages = [];
for (const u of pagesToCrawl) {
  const r = u === home.url ? home : await get(u, { Accept: "text/html" });
  if (r.status !== 200 || !/<html/i.test(r.body)) continue;
  const h = r.body;
  const title = decode(h.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "");
  const desc = meta(h, "description") ?? "";
  const robotsMeta = (meta(h, "robots") ?? "").toLowerCase();
  const heads = [...h.matchAll(/<h([1-6])\b[^>]*>/gi)].map((m) => Number(m[1]));
  let skip = false;
  for (let i = 1; i < heads.length; i++) if (heads[i] > heads[i - 1] + 1) skip = true;
  const imgs = tags(h, "img");
  const ld = jsonLd(h);
  const text = mainText(h);
  const mainHtml = h.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? h.match(/<article[^>]*>([\s\S]*?)<\/article>/i)?.[1] ?? h;
  const links = [...h.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["']/gi)].map((m) => { try { return new URL(m[1], r.url); } catch { return null; } }).filter((x) => x && x.origin === origin);
  pages.push({
    url: r.url, title, desc, robotsMeta,
    canonical: linkRel(h, "canonical").map((t) => attr(t, "href"))[0] ?? null,
    lang: attr(h.match(/<html\b[^>]*>/i)?.[0] ?? "", "lang"),
    h1: heads.filter((x) => x === 1).length, headingSkip: skip,
    ogTitle: meta(h, "og:title"), ogImage: meta(h, "og:image"),
    imgs: imgs.length, imgsNoAlt: imgs.filter((t) => attr(t, "alt") === null).length,
    words: words(text), internalLinks: new Set(links.map((l) => l.pathname)).size,
    ldTypes: [...new Set(ld.flatMap(types))],
    author: ld.some((n) => n.author) || !!meta(h, "author"),
    published: ld.find((n) => n.datePublished)?.datePublished ?? meta(h, "article:published_time"),
    feed: linkRel(h, "alternate").some((t) => /rss|atom/i.test(attr(t, "type") ?? "")),
    questions: [...h.matchAll(/<(h2|h3|dt|summary)\b[^>]*>([\s\S]*?)<\/\1>/gi)].filter((m) => strip(m[2]).endsWith("?")).length,
    stats: (text.match(/\b\d[\d,.]*\s?(%|percent|x\b|million|billion|k\b)/gi) ?? []).length,
    // outside links in the main content only (footers and nav carry social links on every page)
    outbound: [...mainHtml.matchAll(/<a\b[^>]*href\s*=\s*["'](https?:\/\/[^"']+)["']/gi)].filter((m) => !m[1].startsWith(origin)).length,
    isArticle: ld.some((n) => types(n).some((t) => /Article|BlogPosting|NewsArticle|TechArticle/.test(t)))
      || /\/(blog|posts?|articles?|news|insights|newsletter|essays?|writing)\/[^/]+/i.test(new URL(r.url).pathname),
  });
}
const P = pages.length || 1;
const share = (fn) => pages.filter(fn).length / P;
const rate = (fn, okAt = 0.8) => { const s = share(fn); return s >= okAt ? "pass" : s >= 0.5 ? "partial" : "fail"; };
const pct = (fn) => `${Math.round(share(fn) * 100)}% of ${pages.length} pages`;

add("titles", "Technical SEO", "essential", rate((p) => p.title.length >= 30 && p.title.length <= 65),
  `${pct((p) => p.title.length >= 30 && p.title.length <= 65)} have a 30 to 65 character title`,
  "Write a unique title per page, 30 to 65 characters, front-loading the words a searcher would type.");
const dupTitles = pages.length - new Set(pages.map((p) => p.title)).size;
const dupDescs = pages.filter((p) => p.desc).length - new Set(pages.filter((p) => p.desc).map((p) => p.desc)).size;
add("meta-descriptions", "Technical SEO", "essential",
  rate((p) => p.desc.length >= 70 && p.desc.length <= 170) === "pass" && dupDescs === 0 ? "pass" : rate((p) => p.desc.length >= 50) === "fail" ? "fail" : "partial",
  `${pct((p) => p.desc.length >= 70 && p.desc.length <= 170)} have a 70 to 170 character description (${pages.filter((p) => !p.desc).length} missing, ${pages.filter((p) => p.desc && p.desc.length < 70).length} too short, ${pages.filter((p) => p.desc.length > 170).length} too long); ${dupDescs} duplicate descriptions, ${dupTitles} duplicate titles`,
  "Give every page its own description (70 to 160 characters) that promises what is on the page rather than restating the title.");
add("canonical", "Technical SEO", "essential", rate((p) => !!p.canonical),
  `${pct((p) => !!p.canonical)} declare a canonical URL`,
  "Add <link rel=canonical> on every page, pointing at the one URL you want indexed (pick www or apex, with or without a trailing slash, and redirect the other).");
add("indexable", "Technical SEO", "essential", pages.some((p) => /noindex/.test(p.robotsMeta)) ? "fail" : "pass",
  `${pages.filter((p) => /noindex/.test(p.robotsMeta)).length} crawled pages carry noindex`,
  "Remove noindex from pages that should be found.");
add("one-h1", "Technical SEO", "recommended", rate((p) => p.h1 === 1),
  `${pct((p) => p.h1 === 1)} have exactly one H1; ${pages.filter((p) => p.headingSkip).length} skip a heading level`,
  "One H1 per page naming its subject, then H2 and H3 in order without skipping levels.");
add("open-graph", "Technical SEO", "recommended",
  rate((p) => p.ogTitle && p.ogImage && !/\.svg(\?|$)/i.test(p.ogImage)),
  `${pct((p) => p.ogTitle && p.ogImage)} have og:title and og:image; ${pages.filter((p) => /\.svg(\?|$)/i.test(p.ogImage ?? "")).length} use an SVG image, which LinkedIn and X do not show`,
  "Add og:title, og:description, and a 1200x630 PNG or JPEG og:image on every page.");
add("image-alt", "Technical SEO", "recommended",
  pages.reduce((s, p) => s + p.imgsNoAlt, 0) === 0 ? "pass" : "partial",
  `${pages.reduce((s, p) => s + p.imgsNoAlt, 0)} of ${pages.reduce((s, p) => s + p.imgs, 0)} images have no alt attribute`,
  "Give every meaningful image alt text; use alt=\"\" for decorative ones.");
add("lang", "Technical SEO", "bonus", rate((p) => !!p.lang), `${pct((p) => !!p.lang)} set <html lang>`, "Set <html lang=\"en\"> (or the page's language).");
add("www-redirect", "Technical SEO", "recommended", altOk ? "pass" : "fail",
  `${alt.href} returned ${altRes.status} ${altRes.headers.get("location") ?? ""}`.trim(),
  "Pick one host (www or apex) and permanently redirect (301/308) the other to it, so search engines index one copy.");
const slashProbe = pages.find((p) => new URL(p.url).pathname.length > 1);
if (slashProbe) {
  const u = new URL(slashProbe.url);
  u.pathname = u.pathname.endsWith("/") ? u.pathname.slice(0, -1) : `${u.pathname}/`;
  const r = await get(u.href, {}, "manual");
  add("trailing-slash", "Technical SEO", "recommended", r.status === 200 ? "partial" : "pass",
    `${u.href} returned ${r.status}${r.status === 200 ? " (a duplicate of the same page)" : ""}`,
    "Serve each page at one URL form and redirect the other (with or without the trailing slash), matching the canonical tag and the sitemap.");
}

// ---------- answer readiness (AI search / GEO signals) ----------
const content = pages.filter((p) => p.words >= 300);
add("content-depth", "Answer readiness", "recommended",
  content.length >= 5 ? "pass" : content.length >= 2 ? "partial" : "fail",
  `${content.length} crawled pages have 300+ words of main content`,
  "Publish pages that fully answer the questions your buyers search for. A brochure site with five thin pages gives search engines and AI systems little to cite.");
const articles = pages.filter((p) => p.isArticle);
add("author-and-dates", "Answer readiness", "recommended",
  !articles.length ? "skip" : articles.every((p) => p.author && p.published) ? "pass" : articles.some((p) => p.author || p.published) ? "partial" : "fail",
  articles.length
    ? `${articles.filter((p) => p.author).length} of ${articles.length} articles name an author; ${articles.filter((p) => p.published).length} carry a publish date`
    : "No article pages found (skipped)",
  "Show who wrote each article and when (visible byline plus Article/BlogPosting JSON-LD with author and datePublished). Google's helpful-content guidance asks 'who' and 'how' of every page.");
add("questions-answered", "Answer readiness", "bonus", pages.some((p) => p.questions >= 3) ? "pass" : pages.some((p) => p.questions) ? "partial" : "fail",
  `${pages.filter((p) => p.questions >= 3).length} pages have 3+ question-style headings (FAQ or Q&A)`,
  "Answer the real questions buyers ask (cost, process, timeline, fit) in plain question-and-answer form, with FAQPage JSON-LD.");
add("citations-and-stats", "Answer readiness", "bonus",
  content.filter((p) => p.outbound >= 2).length >= Math.max(1, Math.ceil(content.length / 4)) ? "pass"
    : content.some((p) => p.outbound >= 1 || p.stats >= 1) ? "partial" : "fail",
  `${content.filter((p) => p.outbound >= 2).length} content pages cite 2+ outside sources; ${content.filter((p) => p.stats >= 1).length} contain a statistic`,
  "Cite named sources with links and include specific numbers. In the GEO study (Aggarwal et al., KDD 2024) adding citations, quotations, and statistics raised visibility in AI answers by up to 40%.");
add("internal-links", "Answer readiness", "recommended", rate((p) => p.internalLinks >= 5),
  `${pct((p) => p.internalLinks >= 5)} link to 5+ other pages on the site`,
  "Link related pages to each other with descriptive anchor text (related articles, author box, breadcrumbs). Orphaned pages are found and ranked poorly.");
add("feed", "Indexing", "bonus", pages.some((p) => p.feed) ? "pass" : "fail",
  pages.some((p) => p.feed) ? "An RSS or Atom feed is advertised" : "No feed advertised",
  "Publish a full-text RSS feed of articles and advertise it with <link rel=alternate type=application/rss+xml>.");

// ---------- score ----------
const pts = { pass: 1, partial: 0.5, fail: 0 };
const pool = (tier, total) => {
  const list = checks.filter((c) => c.tier === tier && c.status !== "skip");
  if (!list.length) return 0;
  return (list.reduce((s, c) => s + pts[c.status], 0) / list.length) * total;
};
const essential = pool("essential", 80), recommended = pool("recommended", 20);
const bonus = Math.min(5, checks.filter((c) => c.tier === "bonus" && c.status === "pass").length * 1.25);
const score = Math.min(100, Math.round(essential + recommended + bonus));

const report = {
  site: origin, audited: new Date().toISOString(), pagesCrawled: pages.length,
  score, breakdown: { essential: +essential.toFixed(1), recommended: +recommended.toFixed(1), bonus },
  checks, pages,
};
if (args.out) {
  const { writeFileSync } = await import("node:fs");
  writeFileSync(args.out, JSON.stringify(report, null, 2));
}

const icon = { pass: "PASS", partial: "PART", fail: "FAIL", skip: "SKIP" };
console.log(`\nSite visibility audit: ${origin}  (${pages.length} pages crawled)`);
console.log(`Score ${score}/100  (essential ${report.breakdown.essential}/80, recommended ${report.breakdown.recommended}/20, bonus +${bonus})\n`);
const order = { fail: 0, partial: 1, pass: 2, skip: 3 };
for (const c of [...checks].sort((a, b) => order[a.status] - order[b.status] || a.group.localeCompare(b.group))) {
  console.log(`[${icon[c.status]}] ${c.group} / ${c.id} (${c.tier}): ${c.evidence}`);
}
if (args.out) console.log(`\nFull report: ${args.out}`);
