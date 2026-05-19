const AGENTS = {
  requirements: "requirements_planning",
  ui: "ui_functional",
  api: "api_integration",
  database: "database_data",
  automation: "test_automation",
  performance: "performance_reliability",
  security: "security_compliance",
  release: "release_regression"
};

export function orchestrateQaRun(request) {
  const selected = new Map();
  const text = searchableText(request);
  const tools = request.constraints?.tools_available || [];
  const artifacts = request.artifacts || {};

  add(selected, AGENTS.requirements, "The work item should be reviewed for clarity, testability, and acceptance criteria coverage.", "review", [
    "acceptance criteria",
    "business rules",
    "requirement gaps",
    "test scenarios"
  ]);

  if (hasAny(text, ["ui", "screen", "page", "button", "form", "checkout", "mobile", "browser"]) || artifacts.design_links?.length || artifacts.screenshots?.length) {
    add(selected, AGENTS.ui, "The work item affects user-visible workflows or frontend behavior.", "generate_tests", [
      "user workflow",
      "validation states",
      "responsive behavior",
      "browser coverage"
    ]);
  }

  if (hasAny(text, ["api", "endpoint", "payload", "service", "integration", "webhook", "graphql", "rest", "payment"]) || artifacts.api_specs?.length) {
    add(selected, AGENTS.api, "The work item involves APIs, services, integrations, payloads, or payment behavior.", "review", [
      "contract coverage",
      "payload validation",
      "status codes",
      "integration behavior"
    ]);
  }

  if (hasAny(text, ["database", "data", "persist", "schema", "migration", "record", "admin", "order"]) || artifacts.database_notes?.length) {
    add(selected, AGENTS.database, "The work item has persistence, data integrity, or admin visibility implications.", "review", [
      "data persistence",
      "schema assumptions",
      "integrity checks",
      "query validation"
    ]);
  }

  if (hasAny(text, ["regression", "smoke", "automation", "test", "ci", "critical", "checkout", "login", "release", "role", "permission", "access", "unauthorized"]) || tools.includes("ci_cd_parser")) {
    add(selected, AGENTS.automation, "The work item contains repeatable or business-critical behavior suitable for regression automation.", "generate_tests", [
      "automation candidates",
      "test layer selection",
      "CI suitability",
      "maintenance risk"
    ]);
  }

  if (hasAny(text, ["load", "performance", "latency", "traffic", "timeout", "reliability", "scale"])) {
    add(selected, AGENTS.performance, "The work item includes performance, reliability, latency, or scale concerns.", "review", [
      "performance targets",
      "load scenarios",
      "reliability risks",
      "monitoring needs"
    ]);
  }

  if (hasAny(text, ["auth", "permission", "role", "security", "payment", "sensitive", "pci", "token", "session"]) || request.constraints?.compliance?.length) {
    add(selected, AGENTS.security, "The work item involves sensitive data, compliance, access control, or payment-related behavior.", "review", [
      "access control",
      "input validation",
      "sensitive data",
      "security risks"
    ]);
  }

  if (hasAny(text, ["release", "deploy", "uat", "signoff", "production", "regression", "smoke", "migration", "rollback"]) || (selected.has(AGENTS.automation) && hasAny(text, ["release", "smoke", "checkout", "critical"]))) {
    add(selected, AGENTS.release, "The work item needs release, regression, smoke, or signoff planning.", "plan", [
      "release readiness",
      "smoke scope",
      "regression impact",
      "blockers"
    ]);
  }

  return {
    run_id: request.run_id,
    selected_agents: [...selected.values()],
    execution_strategy: "fan_out",
    required_inputs_before_execution: requiredInputsFor(request),
    orchestrator_risks: orchestratorRisksFor(request),
    human_review_required: hasAny(text, ["security", "payment", "pci", "production", "delete", "destructive"])
  };
}

function add(selected, agentId, reason, executionMode, scopedFocus) {
  selected.set(agentId, {
    agent_id: agentId,
    reason,
    execution_mode: executionMode,
    scoped_focus: scopedFocus
  });
}

function requiredInputsFor(request) {
  const required = [];
  if (!request.work_item?.acceptance_criteria?.length) required.push("Acceptance criteria");
  if (searchableText(request).includes("payment")) required.push("Payment success and failure behavior");
  return [...new Set(required)];
}

function orchestratorRisksFor(request) {
  const risks = [];
  const text = searchableText(request);
  if (!request.work_item?.acceptance_criteria?.length) risks.push("No acceptance criteria were provided.");
  if (text.includes("payment") && !text.includes("failure")) risks.push("Payment failure behavior is not clearly defined.");
  if (!request.artifacts?.api_specs?.length && hasAny(text, ["api", "endpoint", "integration", "payment"])) risks.push("API or integration contract evidence is missing.");
  return risks;
}

function searchableText(request) {
  return JSON.stringify(request).toLowerCase();
}

function hasAny(text, words) {
  return words.some((word) => text.includes(word));
}
