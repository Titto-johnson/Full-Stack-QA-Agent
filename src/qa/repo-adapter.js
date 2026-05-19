import { createQaRun } from "./service.js";
import { executeAdapter } from "./tool-adapters.js";

const githubRepoPattern = /^https:\/\/github\.com\/([^/\s]+)\/([^/\s#?]+)\/?$/i;

export async function createRepoReview(input) {
  const repoUrl = String(input.repo_url || "").trim();
  const parsed = parseGitHubRepoUrl(repoUrl);
  if (!parsed) {
    const error = new Error("Only public GitHub repository URLs are supported.");
    error.details = ["Use a URL like https://github.com/owner/repo"];
    throw error;
  }

  const { snapshot, audit_entry } = input.repo_snapshot
    ? await useProvidedSnapshot({ snapshot: input.repo_snapshot, repoUrl, parsed })
    : await fetchSnapshotWithAudit({ repoUrl, parsed });

  const request = repoSnapshotToQaRequest({
    repoUrl,
    mode: input.mode || "bug_hunt",
    depth: input.depth || "standard",
    snapshot
  });

  const run = await createQaRun(request);
  return {
    repo_url: repoUrl,
    mode: input.mode || "bug_hunt",
    depth: input.depth || "standard",
    snapshot,
    tool_audit: audit_entry,
    run,
    contribution_suggestions: buildContributionSuggestions(snapshot, run)
  };
}

async function useProvidedSnapshot({ snapshot, repoUrl, parsed }) {
  const normalized = {
    owner: snapshot.owner || parsed.owner,
    repo: snapshot.repo || parsed.repo,
    repo_url: snapshot.repo_url || repoUrl,
    fetch_status: snapshot.fetch_status || "provided",
    metadata: snapshot.metadata || {},
    root_files: snapshot.root_files || [],
    key_files: snapshot.key_files || {},
    issues: snapshot.issues || [],
    workflows: snapshot.workflows || [],
    contribution_signals: snapshot.contribution_signals || inferContributionSignals(snapshot)
  };
  const audit_entry = await executeAdapter({
    adapter_id: "github_repo_metadata_adapter",
    action: "use_provided_snapshot",
    input: { repo_url: repoUrl },
    handler: async () => ({
      summary: `Used provided repository snapshot for ${normalized.owner}/${normalized.repo}.`,
      evidence_ref: `repo_snapshot:${normalized.owner}/${normalized.repo}`
    })
  });
  return { snapshot: normalized, audit_entry };
}

async function fetchSnapshotWithAudit({ repoUrl, parsed }) {
  let snapshot;
  const audit_entry = await executeAdapter({
    adapter_id: "github_repo_metadata_adapter",
    action: "fetch_public_repo_snapshot",
    input: { repo_url: repoUrl },
    handler: async () => {
      snapshot = await fetchRepoSnapshot(parsed);
      return {
        ...snapshot,
        summary: `Fetched public metadata and ${snapshot.root_files.length} root entries for ${parsed.owner}/${parsed.repo}.`,
        evidence_ref: `github://${parsed.owner}/${parsed.repo}`
      };
    }
  });

  if (audit_entry.status !== "completed") {
    snapshot = {
      owner: parsed.owner,
      repo: parsed.repo,
      repo_url: repoUrl,
      fetch_status: "failed",
      fetch_error: audit_entry.error || audit_entry.result_summary,
      metadata: {},
      root_files: [],
      key_files: {}
    };
  }

  return { snapshot, audit_entry };
}

export function repoSnapshotToQaRequest({ repoUrl, mode, depth, snapshot }) {
  const name = snapshot.metadata?.name || snapshot.repo;
  const description = snapshot.metadata?.description || "Public GitHub repository review";
  const stack = inferStack(snapshot);
  const rootFiles = snapshot.root_files.map((file) => file.name).join(", ") || "not available";
  const issueSummary = summarizeIssues(snapshot);
  const workflowSummary = summarizeWorkflows(snapshot);
  const contributionSummary = summarizeContributionSignals(snapshot);

  return {
    run_id: `repo-review-${snapshot.owner}-${snapshot.repo}`.replace(/[^a-zA-Z0-9._-]/g, "_"),
    project_context: {
      product_name: name,
      domain: "Open source repository",
      users: ["maintainer", "contributor", "end_user"],
      environments: ["local", "ci"],
      business_goals: [
        "Identify QA risks and contribution opportunities in a public repository.",
        `Review mode: ${mode}; depth: ${depth}.`
      ]
    },
    work_item: {
      id: `GITHUB-${snapshot.owner}-${snapshot.repo}`,
      type: "repo_review",
      title: `Open source QA review for ${snapshot.owner}/${snapshot.repo}`,
      description: [
        `Repository: ${repoUrl}`,
        `Description: ${description}`,
        `Detected stack: ${stack.join(", ") || "unknown"}`,
        `Root files: ${rootFiles}`,
        issueSummary,
        workflowSummary,
        contributionSummary,
        `Fetch status: ${snapshot.fetch_status || "ok"}`,
        snapshot.fetch_error ? `Fetch error: ${snapshot.fetch_error}` : "",
        summarizeKeyFiles(snapshot)
      ].filter(Boolean).join("\n"),
      acceptance_criteria: [
        "Identify likely QA risk areas from repository metadata and key files.",
        "Suggest open-source contribution opportunities with evidence boundaries.",
        "Do not claim tests were executed unless execution evidence exists.",
        "Recommend next manual verification steps for a contributor."
      ]
    },
    artifacts: {
      api_specs: findArtifacts(snapshot, ["openapi", "swagger", "api"]),
      design_links: [],
      logs: [],
      database_notes: findArtifacts(snapshot, ["schema", "migration", "database", "prisma"]),
      code_references: [
        ...snapshot.root_files.map((file) => file.path || file.name),
        ...snapshot.workflows.map((file) => file.path || file.name)
      ].slice(0, 30),
      screenshots: []
    },
    constraints: {
      timeline: "open-source contribution review",
      supported_browsers: stack.includes("frontend") ? ["Chrome", "Edge", "Safari"] : [],
      supported_devices: stack.includes("frontend") ? ["desktop", "mobile"] : [],
      compliance: ["open-source contribution etiquette", "evidence-based bug reporting"],
      tools_available: snapshot.fetch_status === "failed" ? [] : ["github_repo_metadata_adapter", "github_issue_signal_adapter"]
    },
    execution_mode: "review"
  };
}

async function fetchRepoSnapshot({ owner, repo }) {
  const headers = {
    "Accept": "application/vnd.github+json",
    "User-Agent": "qa-agent-platform"
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const metadata = await fetchJson(`https://api.github.com/repos/${owner}/${repo}`, headers);
  const rootFiles = await fetchJson(`https://api.github.com/repos/${owner}/${repo}/contents`, headers);
  const issues = await fetchJson(`https://api.github.com/repos/${owner}/${repo}/issues?state=open&per_page=20`, headers)
    .then((items) => items.filter((item) => !item.pull_request).map((issue) => ({
      number: issue.number,
      title: issue.title,
      labels: (issue.labels || []).map((label) => label.name),
      comments: issue.comments,
      created_at: issue.created_at,
      updated_at: issue.updated_at,
      html_url: issue.html_url
    })))
    .catch(() => []);
  const workflows = await fetchJson(`https://api.github.com/repos/${owner}/${repo}/contents/.github/workflows`, headers)
    .then((items) => Array.isArray(items) ? items.map((file) => ({
      name: file.name,
      path: file.path,
      type: file.type
    })) : [])
    .catch(() => []);
  const keyFiles = {};

  for (const file of rootFiles.filter((item) => item.type === "file").slice(0, 40)) {
    if (isKeyFile(file.name)) {
      keyFiles[file.name] = await fetchText(file.download_url, headers).catch(() => "");
    }
  }

  return {
    owner,
    repo,
    repo_url: `https://github.com/${owner}/${repo}`,
    fetch_status: "ok",
    metadata: {
      name: metadata.name,
      description: metadata.description,
      language: metadata.language,
      stars: metadata.stargazers_count,
      forks: metadata.forks_count,
      open_issues: metadata.open_issues_count,
      default_branch: metadata.default_branch
    },
    root_files: rootFiles.map((file) => ({
      name: file.name,
      path: file.path,
      type: file.type
    })),
    key_files: keyFiles,
    issues,
    workflows,
    contribution_signals: inferContributionSignals({
      metadata,
      root_files: rootFiles,
      key_files: keyFiles,
      issues,
      workflows
    })
  };
}

async function fetchJson(url, headers) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`GitHub request failed: ${response.status}`);
  return response.json();
}

async function fetchText(url, headers) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`GitHub file request failed: ${response.status}`);
  const text = await response.text();
  return text.slice(0, 12000);
}

function parseGitHubRepoUrl(url) {
  const match = url.match(githubRepoPattern);
  if (!match) return null;
  return {
    owner: match[1],
    repo: match[2].replace(/\.git$/i, "")
  };
}

function isKeyFile(name) {
  return [
    "README.md",
    "package.json",
    "pyproject.toml",
    "requirements.txt",
    "pom.xml",
    "build.gradle",
    "Cargo.toml",
    "go.mod",
    "Dockerfile",
    "docker-compose.yml"
  ].includes(name) || name.toLowerCase().includes("openapi") || name.toLowerCase().includes("swagger");
}

function inferStack(snapshot) {
  const names = snapshot.root_files.map((file) => file.name.toLowerCase());
  const stack = [];
  if (names.includes("package.json")) stack.push("node", "frontend");
  if (names.includes("pyproject.toml") || names.includes("requirements.txt")) stack.push("python");
  if (names.includes("pom.xml") || names.includes("build.gradle")) stack.push("java");
  if (names.includes("cargo.toml")) stack.push("rust");
  if (names.includes("go.mod")) stack.push("go");
  if (names.includes("dockerfile") || names.includes("docker-compose.yml")) stack.push("containerized");
  if (snapshot.metadata?.language) stack.push(String(snapshot.metadata.language).toLowerCase());
  return [...new Set(stack)];
}

function summarizeKeyFiles(snapshot) {
  const summaries = Object.entries(snapshot.key_files || {}).map(([name, content]) => {
    const compact = String(content).replace(/\s+/g, " ").slice(0, 600);
    return `${name}: ${compact}`;
  });
  return summaries.length ? `Key file excerpts:\n${summaries.join("\n")}` : "";
}

function findArtifacts(snapshot, keywords) {
  return snapshot.root_files
    .filter((file) => keywords.some((keyword) => file.name.toLowerCase().includes(keyword)))
    .map((file) => `github://${snapshot.owner}/${snapshot.repo}/${file.path || file.name}`);
}

function buildContributionSuggestions(snapshot, run) {
  const suggestions = [];
  const rootNames = new Set(snapshot.root_files.map((file) => file.name.toLowerCase()));
  const selected = new Set(run.orchestrator.selected_agents.map((agent) => agent.agent_id));
  const packageInfo = parsePackageJson(snapshot);
  const goodFirstIssues = (snapshot.issues || []).filter((issue) => issue.labels.some((label) => /good first issue|help wanted|bug/i.test(label))).slice(0, 3);

  if (!rootNames.has("readme.md")) {
    suggestions.push(suggestion("DOC-001", "Documentation", "Add or improve README setup instructions", "A missing or weak README is often a safe first open-source contribution.", "medium"));
  }

  if (!rootNames.has("package.json") && !rootNames.has("pyproject.toml") && !rootNames.has("requirements.txt") && !rootNames.has("go.mod") && !rootNames.has("cargo.toml") && !rootNames.has("pom.xml")) {
    suggestions.push(suggestion("SETUP-001", "Project setup", "Clarify project setup and test commands", "The adapter could not identify common build/test manifest files at the repository root.", "medium"));
  }

  if (selected.has("test_automation")) {
    suggestions.push(suggestion("TEST-001", "Testing", "Add smoke or regression test coverage for critical workflows", "The QA agents identified repeatable behavior that may be valuable for automation.", "high"));
  }

  if (packageInfo && !packageInfo.scripts?.test) {
    suggestions.push(suggestion("TEST-002", "Testing", "Add or document a test command", "The repository has a package manifest but no obvious npm test script.", "medium"));
  }

  if (!(snapshot.workflows || []).length) {
    suggestions.push(suggestion("CI-001", "CI/CD", "Add a basic GitHub Actions validation workflow", "No workflow files were detected, so contributors may not get automated feedback on pull requests.", "medium"));
  }

  for (const issue of goodFirstIssues) {
    suggestions.push({
      ...suggestion(`ISSUE-${issue.number}`, "Issue triage", `Investigate issue #${issue.number}: ${issue.title}`, `This open issue is labeled ${issue.labels.join(", ")} and may be suitable for contribution after reproduction.`, "medium"),
      issue_url: issue.html_url
    });
  }

  if (selected.has("security_compliance")) {
    suggestions.push(suggestion("SEC-001", "Security", "Review authorization, input validation, or sensitive-data test cases", "Security-related context was detected; contributions should be evidence-based and carefully scoped.", "high"));
  }

  for (const finding of run.review.merged_findings.slice(0, 3)) {
    suggestions.push(suggestion(`FINDING-${suggestions.length + 1}`, "Bug hunt", finding.required_action, finding.description, finding.severity === "high" ? "high" : "medium"));
  }

  return suggestions;
}

function summarizeIssues(snapshot) {
  const issues = snapshot.issues || [];
  if (!issues.length) return "Open issue signals: none fetched or none available.";
  const labels = [...new Set(issues.flatMap((issue) => issue.labels))].slice(0, 12);
  return `Open issue signals: ${issues.length} sampled; labels: ${labels.join(", ") || "none"}.`;
}

function summarizeWorkflows(snapshot) {
  const workflows = snapshot.workflows || [];
  return workflows.length
    ? `Workflow files: ${workflows.map((file) => file.name).join(", ")}.`
    : "Workflow files: none detected.";
}

function summarizeContributionSignals(snapshot) {
  const signals = snapshot.contribution_signals || inferContributionSignals(snapshot);
  return `Contribution signals: ${signals.join(", ") || "none"}.`;
}

function inferContributionSignals(snapshot) {
  const rootNames = new Set((snapshot.root_files || []).map((file) => file.name.toLowerCase()));
  const packageInfo = parsePackageJson(snapshot);
  const issues = snapshot.issues || [];
  const workflows = snapshot.workflows || [];
  const signals = [];

  if (rootNames.has("readme.md")) signals.push("readme_present");
  if (packageInfo?.scripts?.test) signals.push("test_script_present");
  if (packageInfo && !packageInfo.scripts?.test) signals.push("missing_test_script");
  if (workflows.length) signals.push("ci_workflows_present");
  if (!workflows.length) signals.push("ci_workflows_missing");
  if (issues.some((issue) => issue.labels.some((label) => /good first issue/i.test(label)))) signals.push("good_first_issues_available");
  if (issues.some((issue) => issue.labels.some((label) => /help wanted/i.test(label)))) signals.push("help_wanted_issues_available");
  if (issues.some((issue) => issue.labels.some((label) => /bug/i.test(label)))) signals.push("bug_labeled_issues_available");
  return signals;
}

function parsePackageJson(snapshot) {
  const content = snapshot.key_files?.["package.json"];
  if (!content) return null;
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

function suggestion(id, category, title, rationale, priority) {
  return {
    id,
    category,
    title,
    rationale,
    priority,
    contribution_type: category === "Bug hunt" ? "issue_or_pr_plan" : "issue_or_docs_pr",
    evidence_required: ["Reproduction steps", "Expected result", "Actual result", "Environment details"]
  };
}
