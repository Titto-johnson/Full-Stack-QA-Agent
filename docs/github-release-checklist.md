# GitHub Release Checklist

Use this checklist before publishing the project on GitHub.

## Required Before Public Release

- README explains the product direction clearly.
- Architecture docs are complete enough for a new contributor.
- API-first backend docs are present.
- Contributing, security, roadmap, license, and GitHub templates are present.
- Example fixtures are valid.
- `npm run eval` passes.
- `eval/reports/latest.json` has no failed fixtures.
- `npm start` runs locally.
- GitHub Actions evaluation workflow is present.
- No secrets are committed.
- `.env` is ignored.
- `.env.example` contains no real keys or organization-specific secrets.
- Runtime data is ignored.
- LLM provider is optional for local demo mode.
- Agent outputs are schema-validated.
- Real LLM mode falls back safely when provider calls fail.
- Agents do not claim tool execution without evidence.
- Guardrail assessment appears on every QA run.
- Sensitive-data and approval triggers require human review.
- Guardrails and accountability expectations are documented.

## Required Before Enterprise Claims

- Real provider integration is implemented behind provider abstraction.
- Human approval gates exist for high-risk actions.
- Tool adapter audit logs exist.
- Evaluation fixtures cover multiple domains.
- Error taxonomy and tuning log exist.
- Authentication and tenant isolation are designed.
- Persistence moves from local JSON to enterprise-ready storage.
- Security review is completed.
- License, contribution guide, and support boundaries are defined.
