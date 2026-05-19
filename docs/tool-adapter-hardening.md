# Tool Adapter Hardening

Sprint 7 adds a controlled adapter layer so agents do not directly interact with tools or environments.

## Adapter Rules

- Agents request capabilities; adapters perform controlled actions.
- Every adapter action writes an audit entry.
- Planned or high-risk adapters require approval before execution.
- Tool output must be treated as evidence only when the adapter actually ran.
- Failed adapters degrade into planning/review mode.

## Current Adapter Registry

- `github_repo_metadata_adapter`: available, low risk, no approval required.
- `github_issue_signal_adapter`: available, low risk, no approval required.
- `browser_ui_adapter`: planned, approval required.
- `api_request_adapter`: planned, approval required.
- `database_query_adapter`: planned, approval required.
- `ci_cd_parser`: planned.
- `log_parser`: planned, approval required.

## API

```text
GET /qa/registry
```

Returns the tool adapter registry under `tool_adapters`.

```text
GET /qa/tool-audit
```

Returns recent adapter audit entries.

## Audit Entries

Each tool audit entry includes:

- adapter ID and name
- action
- status
- risk level
- approval requirement
- input summary
- result summary
- evidence reference
- timestamps

## Current Scope

The GitHub repo review feature uses the adapter layer to fetch or accept repository snapshots, sample public issues, list workflow files, and detect contribution signals. It does not clone repos, execute tests, post issues, or create pull requests yet.

Future adapters should follow the same registry, approval, and audit model.
