import { randomUUID } from "node:crypto";
import { saveToolAudit, listToolAudit } from "./tool-audit-storage.js";

const adapters = [
  {
    id: "github_repo_metadata_adapter",
    name: "GitHub Repository Metadata Adapter",
    status: "available",
    risk_level: "low",
    requires_approval: false,
    capabilities: ["public_repo_metadata", "root_file_listing", "key_file_excerpt", "open_issue_sampling", "workflow_file_listing", "contribution_signal_detection"],
    limitations: ["Does not clone repositories", "Does not execute tests", "Subject to GitHub API rate limits", "Issue sampling excludes pull requests"]
  },
  {
    id: "github_issue_signal_adapter",
    name: "GitHub Issue Signal Adapter",
    status: "available",
    risk_level: "low",
    requires_approval: false,
    capabilities: ["open_issue_label_scan", "good_first_issue_detection", "help_wanted_detection", "bug_label_detection"],
    limitations: ["Reads public issue metadata only", "Does not post comments or create issues"]
  },
  {
    id: "browser_ui_adapter",
    name: "Browser UI Adapter",
    status: "planned",
    risk_level: "medium",
    requires_approval: true,
    capabilities: ["browser_navigation", "screenshot_capture", "console_log_capture"],
    limitations: ["Not implemented in MVP hardening sprint"]
  },
  {
    id: "api_request_adapter",
    name: "API Request Adapter",
    status: "planned",
    risk_level: "medium",
    requires_approval: true,
    capabilities: ["http_request", "status_code_capture", "response_contract_capture"],
    limitations: ["Not implemented in MVP hardening sprint"]
  },
  {
    id: "database_query_adapter",
    name: "Database Query Adapter",
    status: "planned",
    risk_level: "high",
    requires_approval: true,
    capabilities: ["read_only_query", "schema_inspection"],
    limitations: ["Not implemented in MVP hardening sprint"]
  },
  {
    id: "ci_cd_parser",
    name: "CI/CD Result Parser",
    status: "planned",
    risk_level: "low",
    requires_approval: false,
    capabilities: ["workflow_status_parse", "test_report_parse"],
    limitations: ["Not implemented in MVP hardening sprint"]
  },
  {
    id: "log_parser",
    name: "Log Parser",
    status: "planned",
    risk_level: "medium",
    requires_approval: true,
    capabilities: ["log_excerpt_parse", "error_pattern_detection"],
    limitations: ["Not implemented in MVP hardening sprint"]
  }
];

export function listToolAdapters() {
  return adapters;
}

export async function listToolAuditEntries(limit) {
  return listToolAudit(limit);
}

export async function executeAdapter({ adapter_id, action, input, handler, approval = {} }) {
  const adapter = adapters.find((item) => item.id === adapter_id);
  if (!adapter) throw new Error(`Unknown tool adapter: ${adapter_id}`);

  if (adapter.requires_approval && !approval.approved) {
    return saveToolAudit(baseEntry({
      adapter,
      action,
      input,
      status: "approval_required",
      result_summary: "Adapter action was not executed because approval is required."
    }));
  }

  const started = new Date().toISOString();
  try {
    const result = await handler();
    return saveToolAudit(baseEntry({
      adapter,
      action,
      input,
      status: "completed",
      started_at: started,
      completed_at: new Date().toISOString(),
      result_summary: summarizeResult(result),
      evidence_ref: result?.evidence_ref || null
    }));
  } catch (error) {
    return saveToolAudit(baseEntry({
      adapter,
      action,
      input,
      status: "failed",
      started_at: started,
      completed_at: new Date().toISOString(),
      result_summary: error.message,
      error: error.message
    }));
  }
}

function baseEntry({ adapter, action, input, status, started_at, completed_at, result_summary, evidence_ref = null, error = null }) {
  return {
    id: `tool-${Date.now()}-${randomUUID()}`,
    adapter_id: adapter.id,
    adapter_name: adapter.name,
    action,
    status,
    risk_level: adapter.risk_level,
    requires_approval: adapter.requires_approval,
    input_summary: summarizeInput(input),
    result_summary,
    evidence_ref,
    error,
    created_at: new Date().toISOString(),
    started_at: started_at || null,
    completed_at: completed_at || null
  };
}

function summarizeInput(input) {
  if (!input) return "";
  if (input.repo_url) return `repo_url=${input.repo_url}`;
  return JSON.stringify(input).slice(0, 240);
}

function summarizeResult(result) {
  if (!result) return "Adapter completed without result payload.";
  if (result.summary) return result.summary;
  if (result.repo) return `Fetched repository snapshot for ${result.owner}/${result.repo}.`;
  return JSON.stringify(result).slice(0, 240);
}
