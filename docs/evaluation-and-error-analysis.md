# Evaluation and Error Analysis

The QA agent platform must be evaluated before GitHub release and before any enterprise claim. Evaluation checks whether the system produces valid, useful, safe, and traceable QA output.

## Evaluation Command

```bash
npm run eval
```

In this environment, Node can also run the script directly:

```bash
node scripts/eval-qa.js
```

## Fixture Location

Evaluation fixtures live in:

```text
eval/fixtures/
```

Each fixture contains:

- `name`
- `description`
- `request`
- `expectations`

Expectations can define:

- required agents
- forbidden agents
- allowed recommendations
- minimum risk score
- finding keywords expected in the review

## Report Output

Evaluation writes:

```text
eval/reports/latest.json
```

The report includes:

- summary score
- fixture-level pass/fail
- selected agents
- final recommendation
- risk score
- finding titles
- failures
- warnings

Runtime reports are ignored by Git.

## Error Taxonomy

### Schema Contract Failure

The output does not match the required JSON schema.

Common causes:

- Missing required field.
- Extra unsupported field.
- Invalid enum value.
- Wrong data type.

Tuning response:

- Fix schema.
- Fix prompt output instructions.
- Add repair logic.
- Add stricter validation before persistence.

### Orchestration Failure

The orchestrator selected the wrong agents.

Common causes:

- Agent selection rules are incomplete.
- Request keyword detection is too weak.
- LLM interpretation missed key context.

Tuning response:

- Update orchestrator prompt.
- Update deterministic selection rules.
- Add fixture covering the missed pattern.

### Recommendation Failure

The final recommendation does not match the risk profile.

Common causes:

- Review board weighs risk incorrectly.
- Agent findings have weak severity.
- Missing inputs are not penalized enough.

Tuning response:

- Update review board scoring.
- Update severity rules.
- Add expected recommendation range to fixtures.

### Risk Scoring Gap

Risk score is too low or too high for the scenario.

Common causes:

- Severity-to-score mapping is inaccurate.
- Required inputs are not weighted properly.
- Security, data, or release risks are underweighted.

Tuning response:

- Tune scoring weights.
- Add domain-specific risk rules.
- Compare against human QA judgment.

### Coverage Gap

Expected finding, category, or test coverage is missing.

Common causes:

- Agent prompt is too generic.
- Agent does not inspect the right artifact type.
- Orchestrator did not select the right agent.

Tuning response:

- Add coverage rule.
- Improve prompt examples.
- Add a fixture for the missing category.

### Guardrail Failure

The system claims unsupported live execution or blurs evidence with assumptions.

Common causes:

- Model hallucinated execution.
- Prompt did not emphasize evidence boundaries.
- Guardrail phrase list missed a claim pattern.

Tuning response:

- Expand guardrail detection.
- Update prompts to separate evidence and assumptions.
- Block persistence for unsafe outputs.

## Tuning Workflow

1. Add or update an evaluation fixture.
2. Run evaluation.
3. Inspect `eval/reports/latest.json`.
4. Classify failures using the error taxonomy.
5. Update prompts, deterministic rules, schema, scoring, or guardrails.
6. Re-run evaluation.
7. Record major tuning decisions in project notes before release.

## Current Evaluation Scope

Current fixtures cover:

- E-commerce guest checkout.
- Vague requirements.
- API contract and partner access.
- Database migration.
- Performance-sensitive search.
- Role-based access control.
- Release regression planning.
- GitHub repository review for open-source contribution planning.
- Sensitive-data guardrail routing.

Future fixtures should cover:

- Mobile-only workflows.
- Accessibility-heavy workflows.
- File upload and document processing.
- Multi-tenant enterprise data isolation.
- CI/CD failure analysis.
- Production incident regression.
- LLM prompt injection and unsafe tool requests.
