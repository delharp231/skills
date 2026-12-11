// Vercel Routing Middleware: Markdown content negotiation for AI agents.
//
// A request with `Accept: text/markdown` (preferred over text/html) gets the
// Markdown twin of the page, which the build writes next to each HTML page
// (dist/index.md, dist/about.md, ...). Missing pages get a Markdown 404.
// Everyone else gets the normal HTML. Every response carries `Vary: Accept`
// so shared caches never mix the two.
import { next } from "@vercel/functions";

export const config = {
  // Pages only: skip build assets, Vercel internals, and anything with a file extension.
  matcher: ["/((?!_astro/|_vercel/|.*\\.).*)"],
};

const SITE = "https://www.example.com"; // REPLACE

function quality(accept, type) {
  let best = -1;
  for (const part of accept.split(",")) {
    const [media, ...params] = part.trim().toLowerCase().split(";");
    if (media.trim() !== type) continue;
    let q = 1;
    for (const p of params) {
      const [k, v] = p.trim().split("=");
      if (k === "q") q = Number.parseFloat(v);
    }
    if (!Number.isNaN(q)) best = Math.max(best, q);
  }
  return best;
}

function wantsMarkdown(accept) {
  const md = quality(accept, "text/markdown");
  return md > 0 && md >= quality(accept, "text/html");
}

const markdownHeaders = {
  "Content-Type": "text/markdown; charset=utf-8",
  Vary: "Accept",
  "Cache-Control": "public, max-age=0, must-revalidate",
};

const notFound = (path) => `# Page not found

There is no page at \`${path}\` on this site. It may have moved, or the link may be wrong.

Try one of these instead:

- [Home](${SITE}/)
- [Services](${SITE}/services)
- [About](${SITE}/about)
- [Contact](${SITE}/contact)
- [Site guide for AI agents (llms.txt)](${SITE}/llms.txt)
- [Sitemap](${SITE}/sitemap-index.xml)
`;

export default async function middleware(request) {
  const accept = request.headers.get("accept") || "";
  if (!wantsMarkdown(accept)) return next({ headers: { Vary: "Accept" } });

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  const mdUrl = new URL(`${path || "/index"}.md`, url.origin);

  try {
    const res = await fetch(mdUrl, { headers: { Accept: "text/markdown" } });
    if (res.ok) {
      return new Response(await res.text(), { status: 200, headers: markdownHeaders });
    }
  } catch {
    // fall through to the 404 body
  }
  return new Response(notFound(url.pathname), { status: 404, headers: markdownHeaders });
}
