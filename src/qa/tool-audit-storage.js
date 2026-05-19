import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const auditDir = path.resolve("data/tool-audit");

export async function saveToolAudit(entry) {
  await mkdir(auditDir, { recursive: true });
  await writeFile(auditPath(entry.id), `${JSON.stringify(entry, null, 2)}\n`, "utf8");
  return entry;
}

export async function listToolAudit(limit = 50) {
  await mkdir(auditDir, { recursive: true });
  const files = (await readdir(auditDir)).filter((file) => file.endsWith(".json")).sort().reverse().slice(0, limit);
  const entries = [];
  for (const file of files) {
    entries.push(JSON.parse(await readFile(path.join(auditDir, file), "utf8")));
  }
  return entries.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

function auditPath(id) {
  return path.join(auditDir, `${String(id).replace(/[^a-zA-Z0-9._-]/g, "_")}.json`);
}
