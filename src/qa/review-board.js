export function reviewQaRun({ request, orchestrator, agentResults }) {
  const merged = mergeFindings(agentResults);
  const highestRisk = Math.max(0, ...agentResults.map((result) => result.risk_score));
  const missingInputs = [...new Set(agentResults.flatMap((result) => result.required_inputs))];
  const overallRisk = Math.min(100, highestRisk + missingInputs.length * 5 + merged.length * 4);
  const recommendation = finalRecommendation(overallRisk, merged);

  return {
    run_id: request.run_id,
    status: "completed",
    executive_summary: `Reviewed ${request.work_item?.title || "QA work item"} with ${agentResults.length} QA agents. Final recommendation: ${recommendation}.`,
    final_recommendation: recommendation,
    overall_risk_score: overallRisk,
    merged_findings: merged,
    coverage_summary: coverageSummary(orchestrator.selected_agents),
    required_next_actions: nextActions(merged, missingInputs),
    open_questions: missingInputs.map((input) => `Please provide: ${input}`),
    accountability: {
      evidence_based: agentResults.every((result) => result.accountability.evidence_based),
      assumptions: [...new Set(agentResults.flatMap((result) => result.assumptions))],
      human_review_required: orchestrator.human_review_required || agentResults.some((result) => result.accountability.human_review_required),
      limitations: [...new Set(agentResults.flatMap((result) => result.accountability.limitations))]
    }
  };
}

function mergeFindings(agentResults) {
  const byTitle = new Map();
  for (const result of agentResults) {
    for (const finding of result.findings) {
      const key = finding.title.toLowerCase();
      const existing = byTitle.get(key);
      if (existing) {
        existing.source_agents.push(result.agent_id);
        existing.evidence_refs = [...new Set([...existing.evidence_refs, ...finding.evidence_refs])];
        existing.required_action = existing.required_action || finding.suggested_action;
      } else {
        byTitle.set(key, {
          id: `MF-${String(byTitle.size + 1).padStart(3, "0")}`,
          title: finding.title,
          description: finding.description,
          severity: finding.severity,
          source_agents: [result.agent_id],
          evidence_refs: finding.evidence_refs,
          required_action: finding.suggested_action
        });
      }
    }
  }
  return [...byTitle.values()].sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
}

function coverageSummary(selectedAgents) {
  const selected = new Set(selectedAgents.map((agent) => agent.agent_id));
  return {
    requirements: selected.has("requirements_planning") ? "covered" : "not_selected",
    ui: selected.has("ui_functional") ? "planned" : "not_selected",
    api: selected.has("api_integration") ? "planned" : "not_selected",
    database: selected.has("database_data") ? "planned" : "not_selected",
    automation: selected.has("test_automation") ? "planned" : "not_selected",
    performance: selected.has("performance_reliability") ? "planned" : "not_selected",
    security: selected.has("security_compliance") ? "planned" : "not_selected",
    release: selected.has("release_regression") ? "planned" : "not_selected"
  };
}

function nextActions(findings, missingInputs) {
  return [
    ...findings.slice(0, 5).map((finding) => finding.required_action),
    ...missingInputs.map((input) => `Provide ${input}.`)
  ];
}

function finalRecommendation(overallRisk, findings) {
  if (findings.some((finding) => finding.severity === "critical") || overallRisk >= 80) return "blocked";
  if (overallRisk >= 55 || findings.some((finding) => finding.severity === "high")) return "needs_work";
  if (overallRisk >= 20) return "approve_with_risks";
  return "approve";
}

function severityRank(severity) {
  return { critical: 5, high: 4, medium: 3, low: 2, info: 1 }[severity] || 0;
}
