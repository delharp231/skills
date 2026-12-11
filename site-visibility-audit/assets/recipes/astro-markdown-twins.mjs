// Astro integration: after the build, write a Markdown twin next to every HTML page
// (dist/about/index.html -> dist/about.md, dist/index.html -> dist/index.md).
// middleware.js serves these to agents that send `Accept: text/markdown`.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import TurndownService from "turndown";

const decode = (s) =>
  s
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (entry.name === "index.html") out.push(p);
  }
  return out;
}

export default function markdownTwins({ site, email }) {
  return {
    name: "markdown-twins",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced" });
        td.remove(["script", "style", "svg", "noscript", "form", "template"]);
        // Absolute links so the Markdown works out of context.
        td.addRule("absoluteLinks", {
          filter: (node) => node.nodeName === "A" && node.getAttribute("href"),
          replacement: (content, node) => {
            const text = content.trim();
            if (!text) return "";
            const href = new URL(node.getAttribute("href"), site).toString();
            return `[${text}](${href})`;
          },
        });

        let count = 0;
        for (const file of await htmlFiles(root)) {
          const html = await readFile(file, "utf8");
          const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
          if (!main) continue;
          const title = decode(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "");
          const description = decode(html.match(/<meta name="description" content="([^"]*)"/i)?.[1] ?? "");
          const canonical = html.match(/<link rel="canonical" href="([^"]*)"/i)?.[1] ?? site;
          const hadForm = /<form[\s>]/i.test(main[1]);

          const rel = relative(root, file).split(sep).slice(0, -1).join("/");
          const target = rel ? join(root, `${rel}.md`) : join(root, "index.md");

          const body = td.turndown(main[1]).replace(/\n{3,}/g, "\n\n").trim();
          const parts = [
            description ? `> ${description}` : "",
            body,
            hadForm
              ? `To request a consult, use the form at ${new URL("/contact", site)} or email ${email}.`
              : "",
            "---",
            `${title} · Source: ${canonical} · ${email} · [Site guide for AI agents](${new URL("/llms.txt", site)})`,
          ];
          await writeFile(target, parts.filter(Boolean).join("\n\n") + "\n");
          count++;
        }
        logger.info(`wrote ${count} Markdown twins`);
      },
    },
  };
}
