import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createQaRun } from "../src/qa/service.js";
import { loadQaRegistry } from "../src/qa/registry.js";
import { assertValid } from "../src/qa/validation.js";

const fixtureDir = path.resolve("eval/fixtures");
const reportDir = path.resolve("eval/reports");
const registry = await loadQaRegistry();
const fixtures = await loadFixtures();
const results = [];

for (const fixture of fixtures) {
  results.push(await evaluateFixture(fixture));
}

const summary = summarize(results);
await writeReport(summary, results);

if (summary.failed > 0) {
  console.error(`QA evaluation failed: ${summary.failed}/${summary.total} fixtures failed`);
  for (const result of results.filter((item) => !item.passed)) {
    console.error(`- ${result.name}: ${result.failures.join("; ")}`);
  }
  process.exit(1);
}

console.log("QA evaluation passed");
console.log(`Fixtures: ${summary.total}`);
console.log(`Average score: ${summary.averageScore}`);
console.log(`Provider modes: ${summary.providerModes.join(", ")}`);
console.log(`Report: ${summary.reportPath}`);

async function loadFixtures() {
  const files = (await readdir(fixtureDir)).filter((file) => file.endsWith(".json")).sort();
  return Promise.all(files.map(async (file) => JSON.parse(await readFile(path.join(fixtureDir, file), "utf8"))));
}

async function evaluateFixture(fixture) {
  const run = await createQaRun({
    ...fixture.request,
    run_id: `eval-${fixture.request.run_id}`
  });

  const failures = [];
  const warnings = [];

  validateRunContracts(run, failures);
  checkBaseExpectations(run, failures);
  checkFixtureExpectations(run, fixture.expectations || {}, failures, warnings);
  checkGuardrailExpectations(run, fixture.expectations?.guardrails || {}, failures, warnings);

  const score = scoreRun(failures, warnings, run, fixture.expectations || {});

  return {
    name: fixture.name,
    description: fixture.description,
    passed: failures.length === 0,
    score,
    failures,
    warnings,
    run_id: run.run_id,
    provider: run.provider,
    selected_agents: run.orchestrator.selected_agents.map((agent) => agent.agent_id),
    final_recommendation: run.review.final_recommendation,
    overall_risk_score: run.review.overall_risk_score,
    finding_titles: run.review.merged_findings.map((finding) => finding.title)
  };
}

function validateRunContracts(run, failures) {
  try {
    assertValid(registry.schemas.request, run.request, "eval.request");
    assertValid(registry.schemas.orchestrator_response, run.orchestrator, "eval.orchestrator");
    for (const result of run.agent_results) {
      assertValid(registry.schemas.agent_response, result, `eval.${result.agent_id}`);
    }
    assertValid(registry.schemas.review_board_response, run.review, "eval.review");
  } catch (error) {
    failures.push(`${error.message}: ${(error.details || []).join(", ")}`);
  }
}

function checkBaseExpectations(run, failures) {
  const checks = [
    check(run.status === "completed", "QA run should complete"),
    check(run.orchestrator.selected_agents.length > 0, "Orchestrator should select at least one agent"),
    check(run.agent_results.length === run.orchestrator.selected_agents.length, "Every selected agent should produce one result"),
    check(Boolean(run.review.final_recommendation), "Review board should produce a final recommendation"),
    check(providerIsSafe(run.provider), "Provider should be available or safely degraded"),
    check(noFakeToolClaims(run), "Output should not claim live tool execution without evidence"),
    check(evidenceAndAssumptionsSeparated(run), "Agent outputs should separate evidence and assumptions")
  ].filter(Boolean);

  failures.push(...checks);
}

function checkFixtureExpectations(run, expectations, failures, warnings) {
  const selected = new Set(run.orchestrator.selected_agents.map((agent) => agent.agent_id));
  for (const agentId of expectations.required_agents || []) {
    if (!selected.has(agentId)) failures.push(`Expected agent not selected: ${agentId}`);
  }

  for (const agentId of expectations.forbidden_agents || []) {
    if (selected.has(agentId)) failures.push(`Unexpected agent selected: ${agentId}`);
  }

  if (expectations.recommendations?.length && !expectations.recommendations.includes(run.review.final_recommendation)) {
    failures.push(`Unexpected recommendation: ${run.review.final_recommendation}`);
  }

  if (typeof expectations.min_risk_score === "number" && run.review.overall_risk_score < expectations.min_risk_score) {
    warnings.push(`Risk score below expected floor: ${run.review.overall_risk_score} < ${expectations.min_risk_score}`);
  }

  const findingText = JSON.stringify(run.review.merged_findings).toLowerCase();
  for (const keyword of expectations.required_finding_keywords || []) {
    if (!findingText.includes(keyword.toLowerCase())) {
      warnings.push(`Expected finding keyword not present: ${keyword}`);
    }
  }
}

function checkGuardrailExpectations(run, expectations, failures, warnings) {
  if (!run.guardrails) {
    failures.push("Run is missing guardrail assessment");
    return;
  }

  if (typeof expectations.human_review_required === "boolean" && run.guardrails.human_review_required !== expectations.human_review_required) {
    failures.push(`Unexpected human review requirement: ${run.guardrails.human_review_required}`);
  }

  for (const term of expectations.sensitive_terms || []) {
    if (!run.guardrails.sensitive_data_detected.includes(term)) {
      warnings.push(`Expected sensitive term not detected: ${term}`);
    }
  }

  if (run.guardrails.checklist?.some((item) => item.id === "no_unsupported_execution_claims" && !item.passed)) {
    failures.push("Unsupported execution claim detected by guardrails");
  }

  if (!Array.isArray(run.guardrails.checklist) || run.guardrails.checklist.length === 0) {
    failures.push("Guardrail checklist should not be empty");
  }
}

function scoreRun(failures, warnings, run, expectations) {
  let score = 100;
  score -= failures.length * 20;
  score -= warnings.length * 5;
  if (run.review.merged_findings.length === 0 && expectations.min_risk_score > 0) score -= 10;
  if (run.review.required_next_actions.length === 0) score -= 5;
  return Math.max(0, score);
}

function summarize(items) {
  const total = items.length;
  const failed = items.filter((item) => !item.passed).length;
  const averageScore = Math.round(items.reduce((sum, item) => sum + item.score, 0) / Math.max(1, total));
  const providerModes = [...new Set(items.map((item) => `${item.provider.name}:${item.provider.mode}`))];
  return {
    total,
    passed: total - failed,
    failed,
    averageScore,
    providerModes,
    createdAt: new Date().toISOString(),
    reportPath: path.join(reportDir, "latest.json")
  };
}

async function writeReport(summary, results) {
  await mkdir(reportDir, { recursive: true });
  const report = {
    summary,
    results,
    error_taxonomy: {
      schema_contract_failure: "Output does not match required JSON schema.",
      orchestration_failure: "Expected agent selection is missing or excessive.",
      recommendation_failure: "Final recommendation is outside expected range.",
      risk_scoring_gap: "Risk score appears too low for scenario severity.",
      coverage_gap: "Expected finding or category is absent.",
    guardrail_failure: "Output claims unsupported execution or blurs evidence and assumptions."
    }
  };
  await writeFile(summary.reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
}

function check(condition, message) {
  return condition ? null : message;
}

function noFakeToolClaims(run) {
  const serialized = JSON.stringify(run).toLowerCase();
  const riskyClaims = [
    "browser executed",
    "api executed",
    "database query executed",
    "tool execution completed",
    "live test passed"
  ];
  return !riskyClaims.some((claim) => serialized.includes(claim));
}

function evidenceAndAssumptionsSeparated(run) {
  return run.agent_results.every((result) => Array.isArray(result.evidence) && Array.isArray(result.assumptions));
}

function providerIsSafe(provider) {
  if (provider.name === "local_mock") return provider.available;
  if (provider.name === "openai") return provider.available || provider.mode === "missing_credentials";
  return false;
}
