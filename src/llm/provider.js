import "../env.js";
import { validateAgainstSchema } from "../qa/validation.js";

const defaultModel = "gpt-4.1-mini";

export function getLlmProvider() {
  const provider = process.env.LLM_PROVIDER || (process.env.OPENAI_API_KEY ? "openai" : "local_mock");
  const available = provider === "local_mock" || Boolean(process.env.OPENAI_API_KEY);
  return {
    name: provider,
    mode: provider === "local_mock" ? "deterministic" : available ? "llm_configured" : "missing_credentials",
    available,
    model: process.env.OPENAI_MODEL || defaultModel
  };
}

export async function runLlmTask({ prompt, input, schema, label, fallback }) {
  const provider = getLlmProvider();
  if (provider.name === "local_mock" || !provider.available) {
    return fallback({ prompt, input, provider });
  }

  if (provider.name !== "openai") {
    return fallback({ prompt, input, provider });
  }

  try {
    const first = await callOpenAiJson({ prompt, input, schema, provider });
    const parsed = parseJsonObject(first);
    const validation = schema ? validateAgainstSchema(schema, parsed, label || "llm_output") : { valid: true, errors: [] };
    if (validation.valid) return parsed;

    const repaired = await callOpenAiJson({
      prompt: repairPrompt({ originalPrompt: prompt, invalidJson: first, errors: validation.errors, schema }),
      input,
      schema,
      provider
    });
    const repairedParsed = parseJsonObject(repaired);
    const repairedValidation = schema ? validateAgainstSchema(schema, repairedParsed, label || "llm_output") : { valid: true, errors: [] };
    if (repairedValidation.valid) return repairedParsed;

    return fallback({ prompt, input, provider, error: repairedValidation.errors });
  } catch (error) {
    return fallback({ prompt, input, provider, error });
  }
}

async function callOpenAiJson({ prompt, input, schema, provider }) {
  const response = await fetch(`${process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"}/responses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: provider.model,
      input: [
        {
          role: "system",
          content: [
            "You are running inside an enterprise QA agent platform.",
            "Return valid JSON only. Do not wrap the output in Markdown.",
            "Do not claim browser, API, database, CI/CD, or live tool execution unless the supplied input contains explicit evidence.",
            schema ? `Output schema: ${JSON.stringify(schema)}` : "",
            prompt
          ].filter(Boolean).join("\n\n")
        },
        {
          role: "user",
          content: JSON.stringify(input, null, 2)
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  return data.output_text || extractResponsesText(data);
}

function extractResponsesText(data) {
  const chunks = [];
  for (const item of data.output || []) {
    for (const content of item.content || []) {
      if (content.text) chunks.push(content.text);
    }
  }
  return chunks.join("\n");
}

function parseJsonObject(text) {
  const trimmed = String(text || "").trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("LLM response did not contain a JSON object");
    return JSON.parse(match[0]);
  }
}

function repairPrompt({ originalPrompt, invalidJson, errors, schema }) {
  return [
    originalPrompt,
    "The previous response failed validation.",
    `Validation errors: ${JSON.stringify(errors)}`,
    `Invalid JSON response: ${invalidJson}`,
    `Required schema: ${JSON.stringify(schema)}`,
    "Return corrected valid JSON only. Do not add explanations."
  ].join("\n\n");
}
