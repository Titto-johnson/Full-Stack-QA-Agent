import { randomUUID } from "node:crypto";
import { getLlmProvider, runLlmTask } from "../llm/provider.js";
import { loadQaRegistry } from "./registry.js";
import { orchestrateQaRun } from "./orchestrator.js";
import { runMockAgent } from "./mock-agent.js";
import { reviewQaRun } from "./review-board.js";
import { getQaRun, listQaRuns, saveQaRun } from "./run-storage.js";
import { assertValid } from "./validation.js";
import { assessRunGuardrails, assertAccountableOutput } from "./guardrails.js";
import { listToolAdapters, listToolAuditEntries } from "./tool-adapters.js";

export async function createQaRun(input) {
  const registry = await loadQaRegistry();
  const request = normalizeRequest(input);
  assertValid(registry.schemas.request, request, "qa_request");

  const started = new Date().toISOString();
  const provider = getLlmProvider();
  const orchestrator = await runLlmTask({
    prompt: registry.prompts.qa_orchestrator,
    input: request,
    schema: registry.schemas.orchestrator_response,
    label: "qa_orchestrator_response",
    fallback: () => orchestrateQaRun(request)
  });
  assertValid(registry.schemas.orchestrator_response, orchestrator, "qa_orchestrator_response");
  assertAccountableOutput(orchestrator, "qa_orchestrator_response");

  const agentResults = [];
  for (const selectedAgent of orchestrator.selected_agents) {
    const result = await runLlmTask({
      prompt: registry.prompts[selectedAgent.agent_id],
      input: { request, selectedAgent },
      schema: registry.schemas.agent_response,
      label: `${selectedAgent.agent_id}_response`,
      fallback: () => runMockAgent({ request, selectedAgent })
    });
    assertValid(registry.schemas.agent_response, result, `${selectedAgent.agent_id}_response`);
    assertAccountableOutput(result, `${selectedAgent.agent_id}_response`);
    agentResults.push(result);
  }

  const review = await runLlmTask({
    prompt: registry.prompts.qa_review_board,
    input: { request, orchestrator, agentResults },
    schema: registry.schemas.review_board_response,
    label: "qa_review_board_response",
    fallback: () => reviewQaRun({ request, orchestrator, agentResults })
  });
  assertValid(registry.schemas.review_board_response, review, "qa_review_board_response");
  assertAccountableOutput({ ...review, agent_results: agentResults }, "qa_review_board_response");
  const guardrails = assessRunGuardrails({ request, orchestrator, agentResults, review });
  const guardedReview = applyGuardrailRecommendation(review, guardrails);

  const run = {
    run_id: request.run_id,
    status: "completed",
    provider,
    created_at: started,
    completed_at: new Date().toISOString(),
    request,
    orchestrator,
    agent_results: agentResults,
    review: guardedReview,
    guardrails
  };

  return saveQaRun(run);
}

function applyGuardrailRecommendation(review, guardrails) {
  if (!guardrails.human_review_required || review.final_recommendation === "blocked") return review;
  const needsEscalation = ["approve", "approve_with_risks"].includes(review.final_recommendation);
  if (!needsEscalation) return review;
  return {
    ...review,
    final_recommendation: "needs_work",
    executive_summary: `${review.executive_summary} Human review is required due to guardrail approval triggers.`
  };
}

export async function getQaRunById(runId) {
  return getQaRun(runId);
}

export async function listQaRunSummaries() {
  return listQaRuns();
}

export async function getQaRegistrySummary() {
  const registry = await loadQaRegistry();
  return {
    version: registry.version,
    categories: registry.categories.map((category) => ({
      id: category.id,
      name: category.name,
      agentName: category.agentName,
      purpose: category.purpose
    })),
    providers: {
      active: getLlmProvider()
    },
    tool_adapters: listToolAdapters(),
    schemas: registry.manifest.schemas
  };
}

export async function listToolAudit(limit) {
  return listToolAuditEntries(limit);
}


function normalizeRequest(input) {
  return {
    run_id: input.run_id || `qa-run-${randomUUID()}`,
    project_context: {
      product_name: input.project_context?.product_name || "Unknown Product",
      domain: input.project_context?.domain || "Unknown Domain",
      users: input.project_context?.users || [],
      environments: input.project_context?.environments || [],
      business_goals: input.project_context?.business_goals || []
    },
    work_item: {
      id: input.work_item?.id || "WORK-ITEM",
      type: input.work_item?.type || "unknown",
      title: input.work_item?.title || "Untitled QA Work Item",
      description: input.work_item?.description || "",
      acceptance_criteria: input.work_item?.acceptance_criteria || []
    },
    artifacts: {
      api_specs: input.artifacts?.api_specs || [],
      design_links: input.artifacts?.design_links || [],
      logs: input.artifacts?.logs || [],
      database_notes: input.artifacts?.database_notes || [],
      code_references: input.artifacts?.code_references || [],
      screenshots: input.artifacts?.screenshots || []
    },
    constraints: {
      timeline: input.constraints?.timeline || "",
      supported_browsers: input.constraints?.supported_browsers || [],
      supported_devices: input.constraints?.supported_devices || [],
      compliance: input.constraints?.compliance || [],
      tools_available: input.constraints?.tools_available || []
    },
    execution_mode: input.execution_mode || "review"
  };
}
