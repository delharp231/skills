# Skills

Agent skills I've built for my own work. Each folder is a self-contained skill: a `SKILL.md` with the workflow, plus any scripts, references, and assets it needs.

| Skill | What it does |
| --- | --- |
| [site-visibility-audit](site-visibility-audit/) | Audits a website for how well search engines and AI agents can find, read, and recommend it: agent readiness (the checks behind the Is Agentic score), technical SEO, and AI-answer readiness. A zero-dependency Node checker, a scored report, fix recipes, and a tracking plan. |

## Install

**Claude Code:** copy or link a skill folder into `~/.claude/skills/<skill-name>`.

**Codex CLI, Gemini CLI, and other agents that read `SKILL.md` folders:** `~/.agents/skills/<skill-name>`.

**With the skills CLI** ([skills.sh](https://skills.sh)):

```sh
npx skills add delharp231/skills --skill site-visibility-audit
```

## Also by me

- [clear-writing](https://github.com/delharp231/clear-writing): edits prose in one pass for clarity, AI tells, and voice.
- [comparison-research](https://github.com/delharp231/comparison-research): turns comparison decisions into researched, priced decision briefs.

## License

MIT. Each skill credits the work it draws on in its own README.
