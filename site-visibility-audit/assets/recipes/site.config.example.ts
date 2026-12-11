// Site facts the recipes read (astro-Seo.astro, astro-rss.xml.js, astro-llms.txt.ts).
// Copy to src/config/site.ts and fill in the client's real details. Every value here ends up in
// structured data, feeds, or llms.txt, where search engines and AI agents read it as fact, so
// nothing may be guessed or invented. Leave an optional field out rather than make it up.

export const site = {
  name: "Example Co",                                   // the business or brand name
  tagline: "One short line about what you do.",
  homeTitle: "What you do, in the words a buyer searches",  // home <title> after "Name · " (keep under ~50 chars)
  description:
    "One or two sentences: who you help and with what. Used as the default meta description (70 to 160 characters).",
  url: "https://www.example.com",                       // production origin, no trailing slash
  email: "hello@example.com",                           // public contact address
  author: "Jane Founder",                               // the person who writes the articles
  linkedin: "https://www.linkedin.com/in/your-profile", // the author's public profile
  photo: { src: "/images/author.jpg" },                 // headshot used in Person data and author boxes
};
