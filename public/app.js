const state = {
  registry: null,
  runs: [],
  activeRun: null
};

const els = {
  providerStatus: document.querySelector("#provider-status"),
  refresh: document.querySelector("#refresh"),
  refreshAudit: document.querySelector("#refresh-audit"),
  loadExample: document.querySelector("#load-example"),
  form: document.querySelector("#qa-run-form"),
  repoReviewForm: document.querySelector("#repo-review-form"),
  repoReviewStatus: document.querySelector("#repo-review-status"),
  submitRepoReview: document.querySelector("#submit-repo-review"),
  formStatus: document.querySelector("#form-status"),
  submitRun: document.querySelector("#submit-run"),
  metrics: {
    runs: document.querySelector("#metric-runs"),
    agents: document.querySelector("#metric-agents"),
    risk: document.querySelector("#metric-risk"),
    recommendation: document.querySelector("#metric-recommendation")
  },
  latestTitle: document.querySelector("#latest-title"),
  latestStatus: document.querySelector("#latest-status"),
  latestSummary: document.querySelector("#latest-summary"),
  selectedAgents: document.querySelector("#selected-agents"),
  nextActions: document.querySelector("#next-actions"),
  guardrailStatus: document.querySelector("#guardrail-status"),
  guardrailEvidence: document.querySelector("#guardrail-evidence"),
  guardrailAssumptions: document.querySelector("#guardrail-assumptions"),
  guardrailLimitations: document.querySelector("#guardrail-limitations"),
  guardrailHumanReview: document.querySelector("#guardrail-human-review"),
  guardrailDetails: document.querySelector("#guardrail-details"),
  findingsTable: document.querySelector("#findings-table"),
  agentResults: document.querySelector("#agent-results"),
  agentCatalog: document.querySelector("#agent-catalog"),
  adapterCatalog: document.querySelector("#adapter-catalog"),
  toolAudit: document.querySelector("#tool-audit"),
  runHistory: document.querySelector("#run-history"),
  contributionSuggestions: document.querySelector("#contribution-suggestions")
};

const example = {
  product_name: "ShopFlow",
  domain: "E-commerce",
  users: "guest, registered_user, admin",
  environments: "qa, staging",
  business_goals: "Allow guest users to complete checkout without account creation",
  work_item_id: "SF-142",
  work_item_type: "user_story",
  title: "Guest checkout",
  description: "As a guest user, I can complete checkout without creating an account so that I can buy products faster.",
  acceptance_criteria: [
    "Guest users can enter shipping information.",
    "Guest users can enter payment information.",
    "Guest users receive an order confirmation after successful payment.",
    "The order is visible to admins in the order management page."
  ].join("\n"),
  api_specs: "artifact://openapi/checkout",
  design_links: "artifact://figma/guest-checkout",
  database_notes: "Orders should be persisted with customer_email and guest_user flag.",
  compliance: "PCI-sensitive payment flow",
  supported_browsers: "Chrome, Edge, Safari",
  supported_devices: "desktop, mobile",
  execution_mode: "review",
  timeline: "current sprint"
};

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

function setView(id) {
  document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
  document.querySelectorAll(".nav").forEach((button) => button.classList.remove("active"));
  document.querySelector(`#view-${id}`).classList.add("active");
  document.querySelector(`[data-view="${id}"]`).classList.add("active");
}

async function initialize() {
  await refreshAll();
  bindEvents();
}

async function refreshAll() {
  state.registry = await api("/qa/registry");
  const auditResponse = await api("/qa/tool-audit").catch(() => ({ entries: [] }));
  state.toolAudit = auditResponse.entries || [];
  const runsResponse = await api("/qa/runs");
  state.runs = runsResponse.runs || [];
  if (state.runs.length && !state.activeRun) {
    state.activeRun = await api(`/qa/runs/${encodeURIComponent(state.runs[0].run_id)}`);
  }
  render();
}

function bindEvents() {
  document.querySelectorAll(".nav").forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.view));
  });

  els.refresh.addEventListener("click", async () => {
    els.refresh.disabled = true;
    await refreshAll().catch(showError);
    els.refresh.disabled = false;
  });

  els.refreshAudit.addEventListener("click", async () => {
    els.refreshAudit.disabled = true;
    const auditResponse = await api("/qa/tool-audit").catch(() => ({ entries: [] }));
    state.toolAudit = auditResponse.entries || [];
    renderAdapters();
    els.refreshAudit.disabled = false;
  });

  els.loadExample.addEventListener("click", () => fillForm(example));

  els.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    els.submitRun.disabled = true;
    els.formStatus.textContent = "Creating QA run...";
    try {
      const payload = formToRequest(new FormData(els.form));
      const run = await api("/qa/runs", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      state.activeRun = run;
      await refreshAll();
      state.activeRun = run;
      render();
      setView("dashboard");
      els.formStatus.textContent = "QA run created.";
    } catch (error) {
      showError(error);
      els.formStatus.textContent = "Could not create QA run.";
    } finally {
      els.submitRun.disabled = false;
    }
  });

  els.repoReviewForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    els.submitRepoReview.disabled = true;
    els.repoReviewStatus.textContent = "Reviewing repository...";
    try {
      const form = new FormData(els.repoReviewForm);
      const result = await api("/qa/repo-review", {
        method: "POST",
        body: JSON.stringify({
          repo_url: form.get("repo_url"),
          mode: form.get("mode"),
          depth: form.get("depth")
        })
      });
      state.activeRun = result.run;
      state.contributionSuggestions = result.contribution_suggestions || [];
      await refreshAll();
      state.activeRun = result.run;
      render();
      setView("dashboard");
      els.repoReviewStatus.textContent = "Repository review created.";
    } catch (error) {
      showError(error);
      els.repoReviewStatus.textContent = "Could not review repository.";
    } finally {
      els.submitRepoReview.disabled = false;
    }
  });
}

function render() {
  renderProvider();
  renderMetrics();
  renderActiveRun();
  renderCatalog();
  renderAdapters();
  renderHistory();
  renderContributionSuggestions();
}

function renderProvider() {
  const provider = state.registry?.providers?.active;
  els.providerStatus.textContent = provider
    ? `${provider.name} / ${provider.mode}`
    : "Provider unavailable";
}

function renderMetrics() {
  const selectedCount = state.activeRun?.orchestrator?.selected_agents?.length || state.registry?.categories?.length || 0;
  els.metrics.runs.textContent = String(state.runs.length);
  els.metrics.agents.textContent = String(selectedCount);
  els.metrics.risk.textContent = state.activeRun?.review?.overall_risk_score ?? "--";
  els.metrics.recommendation.textContent = formatLabel(state.activeRun?.review?.final_recommendation || "--");
}

function renderActiveRun() {
  const run = state.activeRun;
  if (!run) {
    els.latestTitle.textContent = "No QA run selected";
    els.latestStatus.textContent = "Idle";
    els.latestStatus.className = "status-pill neutral";
    els.latestSummary.textContent = "Create a QA run to see orchestrator selection, agent findings, and review board output.";
    els.selectedAgents.innerHTML = empty("No selected agents yet.");
    els.nextActions.innerHTML = empty("No required actions yet.");
    els.findingsTable.innerHTML = tableEmpty("No findings yet.", 4);
    els.agentResults.innerHTML = empty("No agent outputs yet.");
    renderGuardrails(null);
    return;
  }

  els.latestTitle.textContent = run.request.work_item.title;
  els.latestStatus.textContent = formatLabel(run.review.final_recommendation);
  els.latestStatus.className = `status-pill ${recommendationClass(run.review.final_recommendation)}`;
  els.latestSummary.textContent = run.review.executive_summary;
  els.selectedAgents.innerHTML = run.orchestrator.selected_agents.map((agent) => `
    <span title="${escapeHtml(agent.reason)}">${escapeHtml(formatAgent(agent.agent_id))}</span>
  `).join("");
  els.nextActions.innerHTML = renderList(run.review.required_next_actions, "No required actions returned.");
  renderGuardrails(run.guardrails);
  renderFindings(run.review.merged_findings);
  renderAgentResults(run.agent_results);
}

function renderGuardrails(guardrails) {
  if (!guardrails) {
    els.guardrailStatus.textContent = "Not run";
    els.guardrailStatus.className = "status-pill neutral";
    els.guardrailEvidence.textContent = "0";
    els.guardrailAssumptions.textContent = "0";
    els.guardrailLimitations.textContent = "0";
    els.guardrailHumanReview.textContent = "No";
    els.guardrailDetails.innerHTML = empty("No guardrail assessment yet.");
    return;
  }

  els.guardrailStatus.textContent = formatLabel(guardrails.status);
  els.guardrailStatus.className = `status-pill ${guardrails.status === "passed" ? "success" : "warning"}`;
  els.guardrailEvidence.textContent = String(guardrails.evidence_count);
  els.guardrailAssumptions.textContent = String(guardrails.assumptions_count);
  els.guardrailLimitations.textContent = String(guardrails.limitations_count);
  els.guardrailHumanReview.textContent = guardrails.human_review_required ? "Yes" : "No";

  const triggerList = [
    ...((guardrails.approval_triggers || []).map((item) => `Approval trigger: ${item}`)),
    ...((guardrails.sensitive_data_detected || []).map((item) => `Sensitive term: ${item}`)),
    ...((guardrails.blocked_claims || []).map((item) => `Blocked claim: ${item}`))
  ];

  els.guardrailDetails.innerHTML = `
    <article>
      <strong>Policy</strong>
      <p class="muted">${escapeHtml(guardrails.policy_version)}</p>
      ${renderList(triggerList, "No approval triggers or blocked claims detected.")}
    </article>
    <article>
      <strong>Checklist</strong>
      <ul class="checklist">
        ${(guardrails.checklist || []).map((item) => `
          <li class="${item.passed ? "passed" : "failed"}">
            <span>${item.passed ? "Pass" : "Review"}</span>
            ${escapeHtml(item.message)}
          </li>
        `).join("")}
      </ul>
    </article>
  `;
}

function renderFindings(findings = []) {
  if (!findings.length) {
    els.findingsTable.innerHTML = tableEmpty("No merged findings.", 4);
    return;
  }

  els.findingsTable.innerHTML = findings.map((finding) => `
    <tr>
      <td><span class="severity ${escapeHtml(finding.severity)}">${escapeHtml(finding.severity)}</span></td>
      <td>
        <strong>${escapeHtml(finding.title)}</strong>
        <p>${escapeHtml(finding.description)}</p>
      </td>
      <td>${escapeHtml(finding.source_agents.map(formatAgent).join(", "))}</td>
      <td>${escapeHtml(finding.required_action)}</td>
    </tr>
  `).join("");
}

function renderAgentResults(results = []) {
  if (!results.length) {
    els.agentResults.innerHTML = empty("No agent outputs yet.");
    return;
  }

  els.agentResults.innerHTML = results.map((result) => `
    <article class="agent-card">
      <div class="section-heading compact">
        <div>
          <p class="eyebrow">${escapeHtml(result.agent_id)}</p>
          <h3>${escapeHtml(result.agent_name)}</h3>
        </div>
        <span class="risk-badge">${result.risk_score}</span>
      </div>
      <p class="muted">${escapeHtml(result.summary)}</p>
      <div class="mini-grid">
        <div>
          <strong>Findings</strong>
          ${renderList(result.findings.map((finding) => `${finding.severity}: ${finding.title}`), "None")}
        </div>
        <div>
          <strong>Test cases</strong>
          ${renderList(result.test_cases.slice(0, 3).map((test) => test.title), "None")}
        </div>
      </div>
      <details>
        <summary>Assumptions and required inputs</summary>
        <div class="mini-grid">
          <div>${renderList(result.assumptions, "No assumptions listed.")}</div>
          <div>${renderList(result.required_inputs, "No missing inputs listed.")}</div>
        </div>
      </details>
    </article>
  `).join("");
}

function renderCatalog() {
  const categories = state.registry?.categories || [];
  els.agentCatalog.innerHTML = categories.map((category) => `
    <article class="catalog-card">
      <p class="eyebrow">${escapeHtml(category.id)}</p>
      <h2>${escapeHtml(category.agentName)}</h2>
      <strong>${escapeHtml(category.name)}</strong>
      <p>${escapeHtml(category.purpose)}</p>
    </article>
  `).join("") || empty("No agents loaded.");
}

function renderAdapters() {
  const adapters = state.registry?.tool_adapters || [];
  if (els.adapterCatalog) {
    els.adapterCatalog.innerHTML = adapters.map((adapter) => `
      <article class="catalog-card">
        <p class="eyebrow">${escapeHtml(adapter.id)}</p>
        <h2>${escapeHtml(adapter.name)}</h2>
        <strong>${escapeHtml(formatLabel(adapter.status))} · ${escapeHtml(formatLabel(adapter.risk_level))} risk</strong>
        <p>${escapeHtml((adapter.capabilities || []).join(", "))}</p>
        <p>${escapeHtml(adapter.requires_approval ? "Approval required" : "No approval required")}</p>
      </article>
    `).join("") || empty("No tool adapters registered.");
  }

  if (els.toolAudit) {
    const entries = state.toolAudit || [];
    els.toolAudit.innerHTML = entries.map((entry) => `
      <article class="history-card">
        <div>
          <strong>${escapeHtml(entry.adapter_name)}</strong>
          <small>${escapeHtml(entry.action)} · ${escapeHtml(formatDate(entry.created_at))}</small>
        </div>
        <span class="status-pill ${entry.status === "completed" ? "success" : entry.status === "failed" ? "danger" : "warning"}">${escapeHtml(formatLabel(entry.status))}</span>
        <p class="muted">${escapeHtml(entry.result_summary || "")}</p>
      </article>
    `).join("") || empty("No adapter audit entries yet.");
  }
}

function renderHistory() {
  els.runHistory.innerHTML = state.runs.map((run) => `
    <button class="history-item" type="button" data-run-id="${escapeHtml(run.run_id)}">
      <span>
        <strong>${escapeHtml(run.work_item || run.run_id)}</strong>
        <small>${escapeHtml(run.run_id)} · ${escapeHtml(formatDate(run.created_at))}</small>
      </span>
      <span class="status-pill ${recommendationClass(run.final_recommendation)}">${escapeHtml(formatLabel(run.final_recommendation || "pending"))}</span>
    </button>
  `).join("") || empty("No stored QA runs yet.");

  els.runHistory.querySelectorAll("[data-run-id]").forEach((button) => {
    button.addEventListener("click", async () => {
      state.activeRun = await api(`/qa/runs/${encodeURIComponent(button.dataset.runId)}`);
      render();
      setView("dashboard");
    });
  });
}

function renderContributionSuggestions() {
  if (!els.contributionSuggestions) return;
  const suggestions = state.contributionSuggestions || [];
  els.contributionSuggestions.innerHTML = suggestions.map((item) => `
    <article class="agent-card">
      <div class="section-heading compact">
        <div>
          <p class="eyebrow">${escapeHtml(item.category)}</p>
          <h3>${escapeHtml(item.title)}</h3>
        </div>
        <span class="risk-badge">${escapeHtml(item.priority)}</span>
      </div>
      <p class="muted">${escapeHtml(item.rationale)}</p>
      <strong>Evidence needed</strong>
      ${renderList(item.evidence_required || [], "No evidence checklist supplied.")}
    </article>
  `).join("") || empty("Run a GitHub repository review to see contribution suggestions.");
}

function formToRequest(form) {
  return {
    project_context: {
      product_name: form.get("product_name"),
      domain: form.get("domain"),
      users: splitInline(form.get("users")),
      environments: splitInline(form.get("environments")),
      business_goals: splitLines(form.get("business_goals"))
    },
    work_item: {
      id: form.get("work_item_id"),
      type: form.get("work_item_type"),
      title: form.get("title"),
      description: form.get("description"),
      acceptance_criteria: splitLines(form.get("acceptance_criteria"))
    },
    artifacts: {
      api_specs: splitInline(form.get("api_specs")),
      design_links: splitInline(form.get("design_links")),
      logs: [],
      database_notes: splitInline(form.get("database_notes")),
      code_references: [],
      screenshots: []
    },
    constraints: {
      timeline: form.get("timeline"),
      supported_browsers: splitInline(form.get("supported_browsers")),
      supported_devices: splitInline(form.get("supported_devices")),
      compliance: splitInline(form.get("compliance")),
      tools_available: []
    },
    execution_mode: form.get("execution_mode")
  };
}

function fillForm(values) {
  for (const [key, value] of Object.entries(values)) {
    if (els.form.elements[key]) els.form.elements[key].value = value;
  }
}

function splitInline(value) {
  return String(value || "")
    .split(/,|\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitLines(value) {
  return String(value || "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function renderList(items, fallback) {
  if (!items?.length) return `<div class="empty">${escapeHtml(fallback)}</div>`;
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function empty(text) {
  return `<div class="empty">${escapeHtml(text)}</div>`;
}

function tableEmpty(text, columns) {
  return `<tr><td colspan="${columns}" class="empty-cell">${escapeHtml(text)}</td></tr>`;
}

function formatAgent(agentId) {
  return String(agentId)
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatLabel(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function recommendationClass(value) {
  if (value === "blocked") return "danger";
  if (value === "needs_work") return "warning";
  if (value === "approve_with_risks") return "caution";
  if (value === "approve") return "success";
  return "neutral";
}

function formatDate(value) {
  if (!value) return "unknown time";
  return new Date(value).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function showError(error) {
  console.error(error);
  els.latestSummary.textContent = error.message || String(error);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

initialize().catch(showError);
