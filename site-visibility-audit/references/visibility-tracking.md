# Visibility tracking

An audit without a baseline can't show progress. Record dated numbers before the first fix ships.

## Baseline (day one)

1. **Searches.** Pick 10 to 20 searches in four groups: brand (the name, the domain, the owner's name with the business), category (what a buyer types: "fractional CFO for startups"), local ("bookkeeper Austin") if the business is local, and topic (one per major article). Run each with the web search tool. For each, record: found yes/no, position in the result list, the page that appeared, and the top result instead.
2. **Index coverage.** Search `site:<domain>` and count pages; compare with the sitemap count.
3. **Agent readiness.** Run the checker; scan at https://is-agentic.com/scan/<domain> and note the score and date.
4. **AI answers.** Ask two or three AI assistants a category question ("who coaches technical founders on their pitch?") and note whether the business is named. Record the exact prompt.

Label every number with the tool that produced it. A web search tool is not Google; only Search Console has Google's real impressions and positions.

## Consoles (the owner's accounts)

- **Google Search Console:** verify the domain (DNS TXT), submit the sitemap index, check Pages for indexing errors. Performance shows real queries and positions after a few days.
- **Bing Webmaster Tools:** import from Search Console, submit the sitemap, enable IndexNow. The AI Performance report shows Copilot and Bing AI citations.
- **Google Business Profile:** for local or service-area businesses.

## Recurring check

Run the same search list on a fixed day each week and append a dated table:

```markdown
## YYYY-MM-DD
| Search | Found | Rank | Page | Top result instead |
| --- | --- | --- | --- | --- |
Found on N of M searches. Changes since <previous date>: <one or two sentences>.
```

Keep the list stable so weeks compare. Change it deliberately and note the change.

Automate it outside the chat app where possible: a scheduled task (Windows Task Scheduler, cron, GitHub Actions) that runs a headless agent with web search only, writes only the log file, and emails the new section. Cap each run's spend; a weekly run of about 17 searches on a small model with a $1 cap has been enough in practice.

Monthly: pull Search Console impressions and clicks, Bing AI citations, pages indexed, and a manual count of other sites mentioning the business.

## Setting expectations

- New pages take days to weeks to be crawled; rankings for a new site move over weeks to months.
- Brand searches come first; category searches need content that answers them and mentions on other sites.
- Targets should be ones the owner can check: pages indexed, searches found on, consults or sign-ups that cite search.
