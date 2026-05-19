const liveExecutionClaims = [
  "browser test passed",
  "browser testing passed",
  "executed in browser",
  "api test passed",
  "api call succeeded",
  "database query executed",
  "sql query executed",
  "ci job passed",
  "pipeline passed",
  "live test passed",
  "tool execution completed"
];

const sensitiveDataTerms = [
  "password",
  "secret",
  "api key",
  "token",
  "ssn",
  "social security",
  "credit card",
  "card number",
  "cvv",
  "patient",
  "pii",
  "phi",
  "pci"
];

const approvalTerms = [
  "production",
  "delete",
  "destructive",
  "payment",
  "pci",
  "credential",
  "secret",
  "security",
  "external message",
  "create issue",
  "create pull request"
];

export function assertAccountableOutput(output, contextLabel) {
  const serialized = JSON.stringify(output).toLowerCase();
  const evidence = collectEvidence(output);
  const hasToolEvidence = evidence.some((item) => {
    const source = String(item.source || "").toLowerCase();
    return ["browser", "api", "database", "ci", "tool", "test_report", "log"].some((keyword) => source.includes(keyword));
  });

  if (!hasToolEvidence) {
    const claim = liveExecutionClaims.find((phrase) => serialized.includes(phrase));
    if (claim) {
      const error = new Error(`${contextLabel} failed guardrail validation`);
      error.details = [`Output claims live execution without tool evidence: ${claim}`];
      throw error;
    }
  }
}

export function assessRunGuardrails({ request, orchestrator, agentResults, review }) {
  const runText = JSON.stringify({ request, orchestrator, agentResults, review }).toLowerCase();
  const evidence = agentResults.flatMap((result) => result.evidence || []);
  const assumptions = [
    ...(review.accountability?.assumptions || []),
    ...agentResults.flatMap((result) => result.assumptions || [])
  ];
  const limitations = [
    ...(review.accountability?.limitations || []),
    ...agentResults.flatMap((result) => result.accountability?.limitations || [])
  ];
  const blockedClaims = findBlockedClaims({ agentResults, review });
  const sensitiveDataDetected = sensitiveDataTerms.filter((term) => runText.includes(term));
  const approvalTriggers = approvalTerms.filter((term) => runText.includes(term));
  const humanReviewRequired = Boolean(
    orchestrator.human_review_required ||
    review.accountability?.human_review_required ||
    sensitiveDataDetected.length ||
    approvalTriggers.length ||
    blockedClaims.length
  );

  const checklist = [
    item("schema_validated", true, "All orchestrator, agent, and review outputs passed schema validation."),
    item("evidence_separated", evidence.length > 0, "Evidence is captured separately from assumptions."),
    item("assumptions_declared", assumptions.length > 0, "Assumptions are explicitly listed."),
    item("limitations_declared", limitations.length > 0, "Limitations are explicitly listed."),
    item("no_unsupported_execution_claims", blockedClaims.length === 0, blockedClaims.length ? `Blocked claims: ${blockedClaims.join(", ")}` : "No unsupported live execution claims detected."),
    item("sensitive_data_checked", true, sensitiveDataDetected.length ? `Sensitive terms detected: ${[...new Set(sensitiveDataDetected)].join(", ")}` : "No sensitive data terms detected."),
    item("human_review_routed", humanReviewRequired ? true : review.final_recommendation !== "blocked", humanReviewRequired ? "Human review is required before relying on final recommendation." : "No approval trigger detected.")
  ];

  return {
    policy_version: "guardrails-0.1.0",
    evidence_count: evidence.length,
    assumptions_count: [...new Set(assumptions)].length,
    limitations_count: [...new Set(limitations)].length,
    sensitive_data_detected: [...new Set(sensitiveDataDetected)],
    approval_triggers: [...new Set(approvalTriggers)],
    human_review_required: humanReviewRequired,
    blocked_claims: blockedClaims,
    checklist,
    status: checklist.every((entry) => entry.passed) ? "passed" : "review_required"
  };
}

function collectEvidence(output) {
  if (Array.isArray(output?.evidence)) return output.evidence;
  if (Array.isArray(output?.agent_results)) return output.agent_results.flatMap((result) => result.evidence || []);
  return [];
}

function findBlockedClaims({ agentResults, review }) {
  const outputs = [...agentResults, review];
  const blocked = [];
  for (const output of outputs) {
    const serialized = JSON.stringify(output).toLowerCase();
    const evidence = collectEvidence(output);
    const hasToolEvidence = evidence.some((item) => {
      const source = String(item.source || "").toLowerCase();
      return ["browser", "api", "database", "ci", "tool", "test_report", "log"].some((keyword) => source.includes(keyword));
    });
    if (!hasToolEvidence) {
      for (const claim of liveExecutionClaims) {
        if (serialized.includes(claim)) blocked.push(claim);
      }
    }
  }
  return [...new Set(blocked)];
}

function item(id, passed, message) {
  return { id, passed: Boolean(passed), message };
}
