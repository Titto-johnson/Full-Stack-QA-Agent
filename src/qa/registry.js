import { readFile } from "node:fs/promises";
import path from "node:path";

const categoryPath = path.resolve("data/qa-agent-categories.json");
const manifestPath = path.resolve("data/qa-prompt-manifest.json");

export async function loadQaRegistry() {
  const categories = await readJson(categoryPath);
  const manifest = await readJson(manifestPath);
  const prompts = {};
  const schemas = {};

  for (const prompt of [...manifest.agentPrompts, ...manifest.supervisorPrompts]) {
    prompts[prompt.agent_id || prompt.id] = await readFile(path.resolve(prompt.prompt_path), "utf8");
  }

  for (const [key, schemaPath] of Object.entries(manifest.schemas)) {
    schemas[key] = await readJson(path.resolve(schemaPath));
  }

  return {
    version: categories.version,
    categories: categories.categories,
    manifest,
    prompts,
    schemas
  };
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, "utf8"));
}
