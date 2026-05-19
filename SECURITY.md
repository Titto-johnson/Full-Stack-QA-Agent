# Security Policy

## Supported Status

This project is currently an early MVP prototype. It is suitable for local development, evaluation, and experimentation. It should not be deployed as an enterprise production system without additional authentication, tenant isolation, hardened persistence, rate limiting, and security review.

## Secrets

Never commit:

- `.env`
- API keys
- GitHub tokens
- model provider credentials
- runtime QA runs
- tool audit records
- evaluation reports containing private context

The public `.env.example` must keep sensitive values empty.

## Reporting Security Issues

If you find a security issue, please do not publish exploit details in a public issue. Open a private advisory or contact the maintainer directly once contact details are added to the repository profile.

## Guardrail Expectations

The platform should:

- separate evidence from assumptions
- require human review for sensitive or risky workflows
- block unsupported live execution claims
- audit adapter actions
- avoid storing secrets in repo-tracked files

## Current Limitations

- No authentication layer yet.
- Local JSON persistence only.
- Tool adapters are mostly planned except the GitHub metadata adapter.
- Real LLM output depends on provider configuration and schema validation.
- GitHub repo review does not clone repositories or execute tests yet.
