const AGENT_NAMES = {
  requirements_planning: "Requirement QA Agent",
  ui_functional: "UI QA Agent",
  api_integration: "API QA Agent",
  database_data: "Database QA Agent",
  test_automation: "Automation QA Agent",
  performance_reliability: "Performance QA Agent",
  security_compliance: "Security QA Agent",
  release_regression: "Release QA Agent"
};

export function runMockAgent({ request, selectedAgent }) {
  const now = new Date().toISOString();
  const agentId = selectedAgent.agent_id;
  const title = request.work_item?.title || "QA work item";
  const evidence = buildEvidence(request, now);
  const assumptions = buildAssumptions(request, agentId);
  const findings = buildFindings(request, agentId);
  const testCases = buildTestCases(request, agentId);
  const automationCandidates = buildAutomationCandidates(request, agentId);
  const requiredInputs = buildRequiredInputs(request, agentId);
  const riskScore = calculateRiskScore(findings, requiredInputs);

  return {
    agent_id: agentId,
    agent_name: AGENT_NAMES[agentId] || agentId,
    status: requiredInputs.length ? "completed_with_warnings" : "completed",
    summary: `${AGENT_NAMES[agentId]} completed a deterministic ${selectedAgent.execution_mode} pass for ${title}.`,
    evidence,
    assumptions,
    findings,
    test_cases: testCases,
    automation_candidates: automationCandidates,
    required_inputs: requiredInputs,
    risk_score: riskScore,
    recommendation: recommendationFor(riskScore, requiredInputs),
    accountability: {
      evidence_based: evidence.length > 0,
      human_review_required: agentId === "security_compliance" && findings.some((finding) => ["critical", "high"].includes(finding.severity)),
      limitations: ["This result was produced by the local deterministic provider; no live tool execution or LLM reasoning was performed."]
    }
  };
}

function buildEvidence(request, capturedAt) {
  const evidence = [
    {
      id: "E-001",
      source: "work_item",
      description: `Work item ${request.work_item?.id || "unknown"} was supplied for QA analysis.`,
      captured_at: capturedAt,
      content_ref: `work_item:${request.work_item?.id || request.run_id}`
    }
  ];

  if (request.work_item?.acceptance_criteria?.length) {
    evidence.push({
      id: "E-002",
      source: "acceptance_criteria",
      description: `${request.work_item.acceptance_criteria.length} acceptance criteria were provided.`,
      captured_at: capturedAt,
      content_ref: `work_item:${request.work_item.id}:acceptance_criteria`
    });
  }

  return evidence;
}

function buildAssumptions(request, agentId) {
  const assumptions = [];
  const text = search(request);
  if (text.includes("payment")) assumptions.push("Payment processing may depend on an external payment provider.");
  if (agentId !== "release_regression") assumptions.push("The review is artifact-based until execution evidence is attached.");
  return assumptions;
}

function buildFindings(request, agentId) {
  const findings = [];
  const text = search(request);
  const prefix = agentId.split("_")[0].toUpperCase();

  if (!request.work_item?.acceptance_criteria?.length && agentId === "requirements_planning") {
    findings.push(finding(`${prefix}-F-001`, "Acceptance criteria are missing", "The work item cannot be fully tested because no acceptance criteria were provided.", "high", "requirements", "Add clear acceptance criteria for happy path, validation, failure, and edge flows."));
  }

  if (text.includes("payment") && !text.includes("failure")) {
    findings.push(finding(`${prefix}-F-002`, "Payment failure behavior is undefined", "The available request describes payment behavior but does not define failure, timeout, retry, or cancellation handling.", "medium", categoryFor(agentId), "Define expected payment failure behavior and related user/API responses."));
  }

  if (agentId === "api_integration" && !request.artifacts?.api_specs?.length) {
    findings.push(finding("API-F-003", "API contract evidence is missing", "The request appears API or integration related, but no API specification artifact was supplied.", "medium", "api", "Attach OpenAPI, Swagger, GraphQL, or endpoint documentation."));
  }

  if (agentId === "database_data" && !request.artifacts?.database_notes?.length) {
    findings.push(finding("DATA-F-004", "Database validation details are missing", "The work item may affect persisted data, but schema or database validation notes are not available.", "low", "database", "Provide table/entity details or expected persistence behavior."));
  }

  if (agentId === "performance_reliability" && !text.includes("sla") && !text.includes("slo")) {
    findings.push(finding("PERF-F-005", "Performance target is not defined", "No SLA, SLO, response-time target, or load expectation was supplied.", "low", "performance", "Define measurable response time and traffic expectations."));
  }

  if (agentId === "performance_reliability" && hasAny(text, ["slo", "latency", "respond within", "response time", "common queries"])) {
    findings.push(finding("PERF-F-011", "Performance-sensitive workflow needs measured evidence", "The work item defines latency-sensitive behavior, so release confidence depends on measured response-time evidence under realistic data and query volume.", "medium", "performance", "Run performance checks for common and boundary queries and attach measured response-time evidence."));
  }

  if (agentId === "security_compliance" && text.includes("payment")) {
    findings.push(finding("SEC-F-006", "Payment flow requires sensitive data review", "Payment-related flows require explicit checks for sensitive data handling, tokenization, and allowed storage.", "high", "security", "Confirm PCI boundary, stored fields, masking rules, and provider responsibility."));
  }

  if (agentId === "security_compliance" && hasAny(text, ["unauthorized", "role", "permission", "access", "sensitive", "pii", "token"])) {
    findings.push(finding("SEC-F-008", "Access control scenarios require security review", "The work item includes role, permission, unauthorized access, or sensitive data behavior that should be validated with explicit security QA coverage.", "high", "security", "Add role matrix tests for allowed and denied access paths, including direct API access attempts."));
  }

  if (agentId === "api_integration" && hasAny(text, ["unauthorized", "token", "partner", "access"])) {
    findings.push(finding("API-F-009", "Authorization contract needs negative API coverage", "The API behavior depends on authorization boundaries, so tests must cover unauthorized, cross-tenant, and not-found responses.", "medium", "api", "Add API contract cases for 401, 403, 404, and cross-owner access attempts."));
  }

  if (agentId === "database_data" && hasAny(text, ["migration", "backfill", "rollback", "audit"])) {
    findings.push(finding("DATA-F-010", "Migration and audit data require validation evidence", "The work item changes persisted or audit-relevant data and needs migration, rollback, and export validation.", "medium", "database", "Validate migration results, rollback behavior, and audit/export field coverage."));
  }

  if (agentId === "release_regression") {
    findings.push(finding("REL-F-007", "Execution evidence is not attached", "Release readiness cannot be confirmed until smoke, regression, and impacted integration checks produce evidence.", "medium", "release", "Run smoke and regression checks and attach results to the QA run."));
  }

  return findings;
}

function buildTestCases(request, agentId) {
  const title = request.work_item?.title || "work item";
  const common = {
    preconditions: ["QA environment is available", "Test data is prepared"],
    automation_suitability: "medium"
  };

  const testMap = {
    requirements_planning: ["Validate happy path against each acceptance criterion", "Validate negative and exception flows are defined"],
    ui_functional: ["Complete the primary user workflow in supported desktop browser", "Validate required field errors and mobile layout behavior"],
    api_integration: ["Submit valid API request and verify success response", "Submit invalid payload and verify error contract"],
    database_data: ["Verify data is persisted after successful workflow", "Verify failed workflow does not create inconsistent records"],
    test_automation: ["Automate critical smoke path", "Automate API validation for required fields"],
    performance_reliability: ["Measure response time for critical workflow", "Run basic load scenario for expected traffic"],
    security_compliance: ["Verify unauthorized user cannot access protected data", "Validate sensitive data is not exposed in responses or logs"],
    release_regression: ["Run release smoke checklist", "Retest fixed defects and impacted regression areas"]
  };

  return (testMap[agentId] || []).map((testTitle, index) => ({
    id: `TC-${agentId}-${index + 1}`,
    title: `${testTitle}: ${title}`,
    type: typeFor(agentId),
    priority: index === 0 ? "high" : "medium",
    preconditions: common.preconditions,
    steps: ["Prepare input data", "Execute the scenario", "Capture observed result", "Compare against expected behavior"],
    expected_result: "The observed behavior matches the requirement and no unexpected error occurs.",
    automation_suitability: agentId === "test_automation" || agentId === "api_integration" ? "high" : common.automation_suitability
  }));
}

function buildAutomationCandidates(request, agentId) {
  if (!["ui_functional", "api_integration", "test_automation", "release_regression"].includes(agentId)) return [];
  return [
    {
      id: `AC-${agentId}-1`,
      title: `${request.work_item?.title || "Work item"} critical regression coverage`,
      layer: agentId === "api_integration" ? "api" : "ui",
      priority: "high",
      reason: "The scenario is repeatable and valuable for smoke or regression confidence."
    }
  ];
}

function buildRequiredInputs(request, agentId) {
  const inputs = [];
  const text = search(request);
  if (!request.work_item?.acceptance_criteria?.length) inputs.push("Acceptance criteria");
  if (text.includes("payment") && !text.includes("failure")) inputs.push("Payment failure behavior");
  if (agentId === "api_integration" && !request.artifacts?.api_specs?.length) inputs.push("API specification or endpoint contract");
  if (agentId === "database_data" && !request.artifacts?.database_notes?.length) inputs.push("Database schema or persistence notes");
  if (agentId === "performance_reliability") inputs.push("Performance targets or baseline metrics");
  return [...new Set(inputs)];
}

function calculateRiskScore(findings, requiredInputs) {
  const severityScore = findings.reduce((total, item) => total + ({ critical: 35, high: 25, medium: 15, low: 7, info: 2 }[item.severity] || 0), 0);
  return Math.min(100, severityScore + requiredInputs.length * 8);
}

function recommendationFor(riskScore, requiredInputs) {
  if (riskScore >= 80 || requiredInputs.length >= 4) return "blocked";
  if (riskScore >= 55) return "needs_work";
  if (riskScore >= 20 || requiredInputs.length) return "approve_with_risks";
  return "approve";
}

function finding(id, title, description, severity, category, suggestedAction) {
  return {
    id,
    title,
    description,
    severity,
    category,
    evidence_refs: ["E-001"],
    suggested_action: suggestedAction
  };
}

function categoryFor(agentId) {
  return agentId.replace(/_.+$/, "");
}

function typeFor(agentId) {
  if (agentId === "security_compliance") return "security";
  if (agentId === "performance_reliability") return "performance";
  if (agentId === "api_integration") return "api";
  return "functional";
}

function search(request) {
  return JSON.stringify(request).toLowerCase();
}

function hasAny(text, words) {
  return words.some((word) => text.includes(word));
}
