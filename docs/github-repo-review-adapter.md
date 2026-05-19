# GitHub Repository Review Adapter

The GitHub Repository Review Adapter lets a user paste a public GitHub repository URL and receive a QA-oriented review for open-source contribution planning.

## Endpoint

```text
POST /qa/repo-review
```

Example body:

```json
{
  "repo_url": "https://github.com/owner/repo",
  "mode": "bug_hunt",
  "depth": "standard"
}
```

## What It Does

The adapter:

- Validates the GitHub repository URL.
- Attempts to fetch public repository metadata through the GitHub API.
- Reads root-level file names.
- Reads common key files when available, such as `README.md`, `package.json`, `pyproject.toml`, `requirements.txt`, `Dockerfile`, OpenAPI files, and similar files.
- Samples public open issues, excluding pull requests.
- Detects contribution labels such as `good first issue`, `help wanted`, and `bug`.
- Lists `.github/workflows` files when available.
- Detects package test scripts when `package.json` is available.
- Infers a lightweight technology stack.
- Infers contribution signals.
- Converts repository context into the standard QA request contract.
- Runs the existing QA orchestrator, agents, and review board.
- Returns contribution suggestions.

## Output

The response includes:

- `snapshot`: repository metadata and key file excerpts.
- sampled open issues and labels.
- workflow file list.
- contribution signals.
- `run`: the normal QA run result.
- `contribution_suggestions`: open-source contribution ideas with required evidence.

## Safe Evidence Rules

The adapter does not clone the repository, execute tests, post issues, or create pull requests yet.

That means suggestions must be treated as contribution leads, not confirmed bugs. A valid open-source bug report still needs:

- reproduction steps
- expected result
- actual result
- environment details
- logs, screenshots, failing test, or code reference when possible

## GitHub Token

Public unauthenticated GitHub requests may hit rate limits. For local testing, a user can set:

```text
GITHUB_TOKEN=
```

Keep this value out of Git. `.env.example` should remain empty before release.

## Future Improvements

- Clone repository into a sandbox.
- Parse test scripts and CI workflows.
- Run safe read-only test commands with approval.
- Inspect open issues for duplicate bug reports.
- Generate GitHub issue drafts.
- Generate candidate PR plans.
- Detect good first contribution opportunities.
