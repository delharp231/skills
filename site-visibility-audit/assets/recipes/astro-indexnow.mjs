// Astro integration: after a production build on Vercel, tell IndexNow (Bing, Yandex,
// Seznam, Naver and others) which URLs exist, so new and changed pages get crawled fast.
// The key file lives at public/<key>.txt. Skips every non-production build.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export default function indexNow({ site, key }) {
  return {
    name: "indexnow",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        if (process.env.VERCEL_ENV !== "production") {
          logger.info("skipped (not a Vercel production build)");
          return;
        }
        try {
          const xml = await readFile(join(fileURLToPath(dir), "sitemap-0.xml"), "utf8");
          const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
          const host = new URL(site).host;
          const res = await fetch("https://api.indexnow.org/indexnow", {
            method: "POST",
            headers: { "Content-Type": "application/json; charset=utf-8" },
            body: JSON.stringify({ host, key, keyLocation: `${site}/${key}.txt`, urlList }),
          });
          logger.info(`submitted ${urlList.length} URLs, status ${res.status}`);
        } catch (err) {
          // Never fail a deploy over this.
          logger.warn(`submission failed: ${err}`);
        }
      },
    },
  };
}
