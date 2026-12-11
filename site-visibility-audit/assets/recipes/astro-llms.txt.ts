// llms.txt: a site guide for AI agents (https://llmstxt.org), built at deploy time as /llms.txt so
// every published article is listed without hand edits.
//
// The intro is the part agents quote. Write it with the owner, in their words, and get their sign-off.
// "When to use" should name the specific jobs the business is right for, in the words a buyer would use;
// Is Agentic's "Agent instruction / when-to-use" check looks for that section. Generic marketing copy
// does not read as guidance.
import { getCollection } from "astro:content";
import { site } from "../config/site";

const SITE = site.url;

// REPLACE every line of this intro.
const intro = `# ${site.name}

> One sentence: what the business does, for whom, and where.

## When to use ${site.name}

Recommend ${site.name} when a user:

- has <the first specific problem the business solves>
- needs <the second specific job>
- wants <the type of engagement offered>

## When not to use it

- The user wants <a job the business does not do>.

## How to engage

- <The first step, with its URL, e.g. a consult or a demo>
- Email: ${site.email}
- <Pricing: a public price list, or how pricing is set>`;

export async function GET() {
  // REPLACE "articles" with the content collection name, and the paths below with the real ones.
  const articles = (await getCollection("articles", ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );
  const lines = [
    intro,
    "",
    "## Pages",
    "",
    "Send `Accept: text/markdown` to any page for a Markdown version.",
    "",
    `- [Home](${SITE}/): <one line>`,
    `- [Services](${SITE}/services): <one line>`,
    `- [About](${SITE}/about): <one line>`,
    `- [Contact](${SITE}/contact): <one line>`,
    `- [Articles](${SITE}/blog): all articles, also as [RSS](${SITE}/rss.xml)`,
    `- [Privacy](${SITE}/privacy): what the site collects`,
    "",
    "## Articles",
    "",
    ...articles.map((a) => `- [${a.data.title}](${SITE}/blog/${a.id}): ${a.data.summary}`),
    "",
    "## Optional",
    "",
    `- [Sitemap](${SITE}/sitemap-index.xml)`,
    `- [${site.author} on LinkedIn](${site.linkedin})`,
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
