import groq, { MODEL } from '../groq.js';

export const PRIMARY_MODEL = MODEL;
export const FAST_MODEL = 'openai/gpt-oss-20b';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Call Groq chat completions with retry-on-429 and automatic fallback to 8b.
 */
export async function groqCall(params, { retries = 2 } = {}) {
  const targetModel = params.model || PRIMARY_MODEL;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await groq.chat.completions.create({ model: targetModel, ...params });
    } catch (e) {
      const msg = e?.message || '';
      const isRateLimit = e?.status === 429 || msg.includes('429') || msg.toLowerCase().includes('rate limit');
      const isServiceUnavailable = e?.status === 503 || msg.includes('503') || msg.toLowerCase().includes('service unavailable');
      const isNotFound = e?.status === 404 || e?.code === 'model_not_found' || msg.includes('model_not_found') || msg.toLowerCase().includes('does not exist') || msg.toLowerCase().includes('not found');

      if ((isRateLimit || isServiceUnavailable) && attempt < retries) {
        console.warn(`[Groq] Retry ${attempt + 1}/${retries}`);
        await sleep(800 * (attempt + 1));
        continue;
      }

      if ((isRateLimit || isServiceUnavailable || isNotFound) && targetModel !== FAST_MODEL) {
        console.warn(`[Groq] Falling back to ${FAST_MODEL} after retries (${attempt})`);
        if (isRateLimit || isServiceUnavailable) await sleep(800);
        return await groq.chat.completions.create({ ...params, model: FAST_MODEL });
      }
      throw e;
    }
  }
}

/**
 * Robustly extract and parse a JSON object from an LLM response.
 * Handles markdown fences, trailing commas, and unescaped newlines/control chars.
 */
export function safeParseJson(raw) {
  if (!raw || typeof raw !== 'string') return null;

  // Strip markdown code fences if present
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return null;

  const candidate = match[0];
  try {
    return JSON.parse(candidate);
  } catch {
    // Attempt lightweight repair for common LLM JSON issues:
    // 1. Trailing commas before } or ]
    // 2. Missing commas between adjacent objects/arrays/strings across lines
    try {
      const repaired = candidate
        .replace(/,\s*([}\]])/g, '$1')
        .replace(/}\s*\n\s*{/g, '},\n{')
        .replace(/"\s*\n\s*"/g, '",\n"')
        .replace(/[\u0000-\u0019]+/g, ' ');
      return JSON.parse(repaired);
    } catch {
      return null;
    }
  }
}

/**
 * Call Groq and parse the first JSON object from the response.
 */
export async function groqJsonCall(params, options = {}) {
  const response = await groqCall(params, options);
  const raw = response.choices[0]?.message?.content || '';
  const data = safeParseJson(raw);
  return { data, raw };
}
