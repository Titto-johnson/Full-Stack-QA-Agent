import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const runDir = path.resolve("data/qa-runs");

export async function saveQaRun(run) {
  await mkdir(runDir, { recursive: true });
  await writeFile(runPath(run.run_id), `${JSON.stringify(run, null, 2)}\n`, "utf8");
  return run;
}

export async function getQaRun(runId) {
  const filePath = runPath(runId);
  if (!existsSync(filePath)) return null;
  return JSON.parse(await readFile(filePath, "utf8"));
}

export async function listQaRuns() {
  await mkdir(runDir, { recursive: true });
  const files = (await readdir(runDir)).filter((file) => file.endsWith(".json")).sort();
  const runs = [];
  for (const file of files) {
    const run = JSON.parse(await readFile(path.join(runDir, file), "utf8"));
    runs.push({
      run_id: run.run_id,
      status: run.status,
      work_item: run.request?.work_item?.title || "",
      final_recommendation: run.review?.final_recommendation || "",
      overall_risk_score: run.review?.overall_risk_score ?? null,
      created_at: run.created_at,
      completed_at: run.completed_at
    });
  }
  return runs.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

function runPath(runId) {
  const safeId = String(runId).replace(/[^a-zA-Z0-9._-]/g, "_");
  return path.join(runDir, `${safeId}.json`);
}
