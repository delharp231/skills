// Full-text RSS feed of the articles, for feed readers and AI crawlers.
// REPLACE "articles" with the content collection name and /blog/ with the real article path.
import rss from "@astrojs/rss";
import { getCollection } from "astro:content";
import { marked } from "marked";
import { site } from "../config/site";

export async function GET(context) {
  const articles = (await getCollection("articles", ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );
  return rss({
    title: site.name,
    description:
      site.description, // REPLACE if the feed needs its own description
    site: context.site,
    items: articles.map((e) => ({
      title: e.data.title,
      pubDate: e.data.date,
      description: e.data.summary,
      link: `/blog/${e.id}`,
      content: marked.parse(e.body ?? ""),
      categories: e.data.topics,
      author: `${site.email} (${site.author ?? site.name})`, // REPLACE: the author's name
    })),
    customData: "<language>en-us</language>",
    trailingSlash: false,
  });
}
