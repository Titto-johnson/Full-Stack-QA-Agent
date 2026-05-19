# QA Agent Contract

All QA agents must use this shared contract. The contract keeps the system predictable, testable, and display-friendly.

## Request Shape

```json
{
  "run_id": "qa-run-001",
  "project_context": {
    "product_name": "Example App",
    "domain": "E-commerce",
    "users": ["guest", "registered_user", "admin"],
    "environments": ["qa", "staging"],
    "business_goals": ["Increase checkout conversion"]
  },
  "work_item": {
    "id": "STORY-123",
    "type": "user_story",
    "title": "Guest checkout",
    "description": "As a guest user, I can complete checkout without creating an account.",
    "acceptance_criteria": []
  },
  "artifacts": {
    "api_specs": [],
    "design_links": [],
    "logs": [],
    "database_notes": [],
    "code_references": [],
    "screenshots": []
  },
  "constraints": {
    "timeline": "current sprint",
    "supported_browsers": ["Chrome", "Edge", "Safari"],
    "supported_devices": ["desktop", "mobile"],
    "compliance": [],
    "tools_available": []
  },
  "execution_mode": "review"
}
```

## Response Shape

```json
{
  "agent_id": "ui_functional",
  "agent_name": "UI QA Agent",
  "status": "completed",
  "summary": "Reviewed the guest checkout flow for functional UI coverage.",
  "evidence": [],
  "assumptions": [],
  "findings": [],
  "test_cases": [],
  "automation_candidates": [],
  "required_inputs": [],
  "risk_score": 0,
  "recommendation": "approve_with_risks",
  "accountability": {
    "evidence_based": true,
    "human_review_required": false,
    "limitations": []
  }
}
```

## Required Agent Behavior

- Return valid JSON only when asked for machine-readable output.
- Use the exact top-level response fields.
- Separate evidence from assumptions.
- Do not invent tool execution evidence.
- Label missing inputs explicitly.
- Provide test cases that are clear enough for a human QA or automation engineer to execute.
- Assign risk score from 0 to 100.
- Use one of these recommendations: `approve`, `approve_with_risks`, `needs_work`, `blocked`.

## Finding Shape

```json
{
  "id": "F-001",
  "title": "Missing error-state acceptance criteria",
  "description": "The story does not define what should happen when payment authorization fails.",
  "severity": "medium",
  "category": "requirements",
  "evidence_refs": [],
  "suggested_action": "Add acceptance criteria for failed payment, retry, and cancellation paths."
}
```

Severity values:

- `critical`
- `high`
- `medium`
- `low`
- `info`

## Test Case Shape

```json
{
  "id": "TC-001",
  "title": "Guest completes checkout with valid payment",
  "type": "functional",
  "priority": "high",
  "preconditions": ["Guest user has at least one product in cart"],
  "steps": ["Open cart", "Proceed to checkout", "Enter shipping details"],
  "expected_result": "Order is placed and confirmation is displayed",
  "automation_suitability": "high"
}
```

Priority values:

- `critical`
- `high`
- `medium`
- `low`

Automation suitability values:

- `high`
- `medium`
- `low`
- `not_recommended`

## Evidence Shape

```json
{
  "id": "E-001",
  "source": "api_spec",
  "description": "Checkout endpoint accepts guest checkout payload.",
  "captured_at": "2026-05-18T00:00:00.000Z",
  "content_ref": "artifact://api-spec/checkout"
}
```

## Status Values

- `completed`
- `completed_with_warnings`
- `blocked`
- `failed`

## Execution Modes

- `plan`: create strategy and test scope.
- `review`: review supplied requirements or artifacts.
- `generate_tests`: produce manual and automation-ready tests.
- `execute_checklist`: evaluate a checklist or evidence set.
- `summarize`: summarize prior agent results.
