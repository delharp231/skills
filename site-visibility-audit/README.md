# site-visibility-audit

An agent skill for auditing how visible a website is to search engines and AI agents, fixing the gaps, and tracking the result.

- **Checker:** `scripts/audit.mjs`, Node 18+, no dependencies, read-only. `node scripts/audit.mjs https://example.com --max-pages=15 --out=audit.json`
- **Workflow:** `SKILL.md` (scope, run the checker, score content, report, fix, track)
- **Why and how for every check:** `references/checks.md`, `references/fix-recipes.md`
- **Worked example:** `examples/talkpretty-io.md`

## Install

Claude Code: copy or link this folder to `~/.claude/skills/site-visibility-audit`. Other agents that read `SKILL.md` folders (Codex CLI, Gemini CLI): `~/.agents/skills/site-visibility-audit`.

Then ask, for example: "Audit example.com for SEO and AI visibility."

## Practice

Start on sites you own or have permission to change. The checker only reads public pages, but fixes need the owner. Good first exercise: run it on a site, then rescan the same site at https://is-agentic.com and compare the two scores and their reasons.

## Credits

Checks and recipes draw on Is Agentic (Vercel and Ora), Joost de Valk's skills at github.com/jdevalk/skills (MIT), and github.com/onvoyage-ai/gtm-engineer-skills (MIT). The checker script and recipes are original, from the talkpretty.io work by William Harper.
