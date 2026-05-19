# Full Stack QA Agent Architecture

## Purpose

This project models a Full Stack QA function as a set of specialized LLM-powered agents. Each agent owns a QA category, receives structured project/testing inputs, performs analysis or task execution, and returns structured outputs that can be reviewed by a supervisor layer and displayed in the application.

## High-Level Flow

```mermaid
flowchart LR
  A["Project Inputs"] --> B["QA Orchestrator"]
  B --> C["Requirement QA Agent"]
  B --> D["UI QA Agent"]
  B --> E["API QA Agent"]
  B --> F["Database QA Agent"]
  B --> G["Automation QA Agent"]
  B --> H["Performance QA Agent"]
  B --> I["Security QA Agent"]
  B --> J["Release QA Agent"]
  C --> K["QA Review Board"]
  D --> K
  E --> K
  F --> K
  G --> K
  H --> K
  I --> K
  J --> K
  K --> L["Dashboard Output"]
```

## Core Components

### 1. QA Orchestrator

The orchestrator receives a project request and decides which QA agents should run. It is responsible for:

- Parsing the request into QA-relevant work.
- Selecting the correct agent categories.
- Passing only the required context to each agent.
- Combining agent results into one review-ready QA report.
- Escalating risks, blockers, unclear requirements, and missing inputs.

### 2. Specialized QA Agents

Each specialized agent owns one category of QA work. Agents should be small, focused, and replaceable. They should not try to perform every QA activity.

### 3. QA Review Board

The review board is a supervisor layer that reviews all agent outputs and produces a final QA view. It is responsible for:

- Detecting duplicated findings.
- Ranking defects and risks by severity.
- Identifying missing coverage.
- Turning agent outputs into a release-oriented summary.
- Recommending next actions.

### 4. Display Layer

The display layer shows:

- Agent status.
- Category-level findings.
- Test cases generated.
- Defects discovered.
- Automation recommendations.
- Risk score.
- Release recommendation.

### 5. Tool Adapter Layer

The tool adapter layer gives agents controlled access to the environment. Agents do not directly execute tools; they request tool actions through adapters that validate permissions, run the tool, and return evidence.

Initial adapters:

- Browser/UI validation adapter.
- API request adapter.
- Database query adapter.
- Log parser adapter.
- CI/CD result parser.
- File and artifact reader.

### 6. Memory and State Layer

The memory and state layer records every QA run so results are inspectable and repeatable.

It stores:

- QA run status.
- Agent inputs and outputs.
- Tool calls and evidence.
- Errors, retries, and timeouts.
- Final review board recommendations.
- Historical project knowledge.

### 7. Evaluation Layer

The evaluation layer measures the quality of agent outputs and helps tune the system over time.

It checks:

- Output schema validity.
- Requirement coverage.
- Quality of test cases.
- Severity accuracy.
- Missed risks.
- False positives.
- Usefulness of final recommendations.

### 8. Guardrail and Accountability Layer

The guardrail layer keeps the platform safe and auditable.

It enforces:

- Input validation.
- Output validation.
- Human approval for high-risk actions.
- Clear distinction between evidence and assumptions.
- Sensitive data handling.
- Audit logs for tool use and decisions.
- Traceability from findings to final recommendations.

## Agent Categories

| Category | Agent | Primary Responsibility |
| --- | --- | --- |
| Requirements & Test Planning | Requirement QA Agent | Analyze stories, acceptance criteria, business rules, ambiguity, and test scope. |
| UI & Functional Testing | UI QA Agent | Validate frontend flows, usability, browser behavior, accessibility basics, and visual consistency. |
| API & Integration Testing | API QA Agent | Validate endpoints, contracts, status codes, payloads, auth behavior, and third-party integrations. |
| Database & Data Validation | Database QA Agent | Validate schema behavior, data integrity, SQL checks, migrations, and backend data rules. |
| Test Automation | Automation QA Agent | Recommend and generate automation coverage for UI, API, regression, smoke, and CI suites. |
| Performance & Reliability | Performance QA Agent | Evaluate response time, load concerns, bottlenecks, resiliency, and monitoring signals. |
| Security & Compliance | Security QA Agent | Review auth, authorization, input validation, sessions, sensitive data, and OWASP-style risks. |
| Release & Regression | Release QA Agent | Coordinate smoke, sanity, regression, deployment validation, UAT readiness, and release signoff. |

## Standard Agent Contract

Every agent should follow the same contract so the app can run them consistently.

### Inputs

- `project_context`: Product, domain, users, environments, business goals.
- `work_item`: Requirement, story, feature, defect, API spec, schema change, or release note.
- `artifacts`: Links or content for screenshots, designs, API specs, logs, database notes, test cases, or code references.
- `constraints`: Timeline, environments, tools, compliance needs, browser/device matrix, supported platforms.
- `execution_mode`: `plan`, `review`, `generate_tests`, `execute_checklist`, or `summarize`.

### Outputs

- `summary`: Short explanation of what the agent reviewed.
- `findings`: Bugs, gaps, risks, ambiguities, or missing evidence.
- `test_cases`: Manual or automated test cases.
- `automation_candidates`: Scenarios worth automating.
- `required_inputs`: Missing information needed before QA can proceed.
- `risk_score`: Numeric score from 0 to 100.
- `recommendation`: `approve`, `approve_with_risks`, `needs_work`, or `blocked`.

## First Implementation Milestone

The first milestone should create the non-executing architecture:

- Store agent category definitions in data.
- Document platform engineering criteria.
- Store prompt templates for each agent.
- Add an orchestrator prompt.
- Add a review board prompt.
- Update the README so the GitHub repo explains the QA-agent system.

The next milestone can wire these definitions into the existing Node server so `/input` can run the QA Orchestrator and produce category-level results.
