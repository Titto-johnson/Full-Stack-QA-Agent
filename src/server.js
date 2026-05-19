import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import "./env.js";
import { createQaRun, getQaRegistrySummary, getQaRunById, listQaRunSummaries, listToolAudit } from "./qa/service.js";
import { createRepoReview } from "./qa/repo-adapter.js";

const port = Number(process.env.PORT || 3000);

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function send(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body, null, 2));
}

function sendError(response, status, error) {
  send(response, status, {
    error: error.message || String(error),
    details: error.details || undefined
  });
}

async function sendStatic(response, pathname) {
  const filePath = pathname === "/" ? "public/index.html" : `public${pathname}`;
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve("public"))) {
    return send(response, 403, { error: "Forbidden" });
  }

  const extension = path.extname(resolved);
  const type = extension === ".css" ? "text/css" : extension === ".js" ? "text/javascript" : "text/html";
  const content = await readFile(resolved);
  response.writeHead(200, { "Content-Type": type });
  response.end(content);
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);

    if (request.method === "GET" && url.pathname === "/health") {
      return send(response, 200, { ok: true });
    }

    if (request.method === "GET" && (url.pathname === "/" || url.pathname.startsWith("/app."))) {
      return sendStatic(response, url.pathname);
    }

    if (request.method === "GET" && url.pathname === "/qa/registry") {
      return send(response, 200, await getQaRegistrySummary());
    }

    if (request.method === "GET" && url.pathname === "/qa/tool-audit") {
      return send(response, 200, { entries: await listToolAudit(Number(url.searchParams.get("limit") || 50)) });
    }

    if (request.method === "GET" && url.pathname === "/qa/runs") {
      return send(response, 200, { runs: await listQaRunSummaries() });
    }

    if (request.method === "GET" && url.pathname.startsWith("/qa/runs/")) {
      const runId = decodeURIComponent(url.pathname.slice("/qa/runs/".length));
      const run = await getQaRunById(runId);
      if (!run) return send(response, 404, { error: "QA run not found" });
      return send(response, 200, run);
    }

    if (request.method === "POST" && url.pathname === "/qa/runs") {
      const body = await readBody(request);
      return send(response, 201, await createQaRun(body));
    }

    if (request.method === "POST" && url.pathname === "/qa/repo-review") {
      const body = await readBody(request);
      return send(response, 201, await createRepoReview(body));
    }

    send(response, 404, { error: "Not found" });
  } catch (error) {
    sendError(response, 500, error);
  }
});

server.listen(port, () => {
  console.log(`QA Agent Platform listening on http://localhost:${port}`);
});
