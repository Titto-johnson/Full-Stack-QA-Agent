# Contributing

Thank you for considering a contribution. This project is an API-first QA agent platform with a local deterministic mode, optional LLM provider mode, guardrails, evaluation fixtures, and a dashboard.

## Local Setup

```bash
npm start
```

Then open:

```text
http://localhost:3000
```

Run evaluation:

```bash
npm run eval
```

If `npm` is unavailable but Node.js is installed:

```bash
node scripts/eval-qa.js
```

## Contribution Areas

Good contribution areas:

- Evaluation fixtures.
- QA agent prompt improvements.
- Guardrail checks.
- Tool adapter implementations.
- Dashboard usability improvements.
- Documentation and examples.

## Development Rules

- Keep local deterministic mode working without API keys.
- Do not commit `.env`, runtime QA runs, tool audit logs, or evaluation reports.
- Add or update evaluation fixtures for meaningful behavior changes.
- Do not make agents claim live tool execution unless evidence exists.
- Keep LLM provider-specific code behind the provider abstraction.
- Keep tool execution behind adapters and audit logs.

## Pull Request Checklist

- `npm run eval` passes, or `node scripts/eval-qa.js` passes.
- New behavior has evaluation coverage.
- Docs are updated when APIs, adapters, guardrails, or setup steps change.
- No secrets or runtime data are committed.
- Dashboard changes work on desktop and mobile widths.
