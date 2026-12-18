import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import MiniSearch from 'minisearch';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CORPUS_PATH = path.join(__dirname, '../data/corpus.json');
const MAP_PATH = path.join(__dirname, '../data/ipc-bns-map.json');

export const corpus = JSON.parse(fs.readFileSync(CORPUS_PATH, 'utf-8'));
export const ipcBnsMap = JSON.parse(fs.readFileSync(MAP_PATH, 'utf-8'));

const miniSearch = new MiniSearch({
  fields: ['act', 'section', 'title', 'text_summary'],
  storeFields: ['id', 'act', 'section', 'title', 'text_summary', 'source_url'],
  searchOptions: {
    boost: { title: 2, section: 2, act: 1.5 },
    fuzzy: 0.2,
    prefix: true,
  },
});

miniSearch.addAll(corpus);

export function formatIpcBnsMapping() {
  return ipcBnsMap.mappings
    .map((m) => `- ${m.old} → ${m.new} (${m.topic})`)
    .join('\n');
}

/**
 * Expand common legal queries with verified statutory terms present in corpus.json.
 */
export function expandLegalQuery(query) {
  const q = String(query || '').trim();
  if (!q) return '';
  const lower = q.toLowerCase();
  const extra = [];

  if (lower.includes('dowry') || lower.includes('dowry demand')) {
    extra.push('Dowry Prohibition Act Section 3 Section 4 BNS Section 80 Dowry Death BNS Section 85 cruelty');
  }
  if (lower.includes('harassment at work') || lower.includes('workplace harassment') || lower.includes('workplace')) {
    extra.push('POSH Act 2013 Section 4 Section 9 Internal Complaints Committee sexual harassment');
  }
  if (lower.includes('maintenance') || lower.includes('separated')) {
    extra.push('BNSS Section 144 maintenance wives');
  }
  if (lower.includes('rights') || lower.includes('my rights')) {
    extra.push('PWDVA 2005 BNS Section 85 BNSS Section 144 POSH Act 2013');
  }

  return extra.length ? `${q} ${extra.join(' ')}` : q;
}

/**
 * Retrieve top-k relevant statute sections from corpus.json using MiniSearch.
 */
export function retrieveSections(query, limit = 6) {
  if (!query || !query.trim()) return [];
  const expanded = expandLegalQuery(query);
  const results = miniSearch.search(expanded, { combineWith: 'OR' });
  return results.slice(0, limit).map((r) => ({
    id: r.id,
    act: r.act,
    section: r.section,
    title: r.title,
    text_summary: r.text_summary,
    source_url: r.source_url,
    score: r.score,
  }));
}

/**
 * Build grounded RAG context block for LLM prompts.
 */
export function buildRagContext(query, limit = 6) {
  const hits = retrieveSections(query, limit);
  const sectionsBlock = hits.length
    ? hits
        .map(
          (h) =>
            `[${h.id}] ${h.act} — ${h.section} (${h.title}): ${h.text_summary}`
        )
        .join('\n')
    : 'No matching sections retrieved.';

  return {
    hits,
    promptBlock: `## IPC/CrPC TO BNS/BNSS MAPPING (Always use current BNS/BNSS sections; mention old IPC/CrPC only in parentheses if helpful)
${formatIpcBnsMapping()}

## RETRIEVED STATUTE CONTEXT (You may cite ONLY from these retrieved sections; do NOT invent section numbers)
${sectionsBlock}`,
  };
}

/**
 * Regex-extract statutory citations from text and verify each against corpus.json.
 */
export function verifyCitations(text) {
  if (!text) return { citations: [], verifiedCount: 0, unverifiedCount: 0 };

  const pattern =
    /\b(?:BNS|BNSS|IPC|CrPC|PWDVA|POSH|IT Act|Dowry Prohibition Act|Hindu Succession Act)?\s*(?:Section|Sec\.?|S\.)\s*(\d{1,3}[A-Za-z]?(?:\s*\/\s*\d{1,3}[A-Za-z]?)?)|\b(?:BNS|BNSS|IPC|CrPC|IT Act)\s+(?!20\d{2}|19\d{2})(\d{1,3}[A-Za-z]?)\b/gi;

  const seen = new Set();
  const citations = [];
  let match;

  while ((match = pattern.exec(text)) !== null) {
    const raw = match[0].trim();
    const num = (match[1] || match[2] || '').replace(/\s+/g, '').toLowerCase();
    if (!num || seen.has(raw.toLowerCase())) continue;
    seen.add(raw.toLowerCase());

    const found = corpus.find((c) => {
      const secNorm = c.section.toLowerCase().replace(/\s+/g, '');
      const actNorm = c.act.toLowerCase();
      const rawLower = raw.toLowerCase();
      const numMatch = secNorm.includes(num);
      if (!numMatch) return false;
      // If raw mentions a specific code/act, check compatibility
      if (rawLower.includes('bns') && !rawLower.includes('bnss')) return actNorm.includes('bns 2023');
      if (rawLower.includes('bnss')) return actNorm.includes('bnss');
      if (rawLower.includes('it act')) return actNorm.includes('it act');
      return true;
    });

    citations.push({
      raw,
      status: found ? 'verified' : 'unverified',
      matched: found || null,
    });
  }

  return {
    citations,
    verifiedCount: citations.filter((c) => c.status === 'verified').length,
    unverifiedCount: citations.filter((c) => c.status === 'unverified').length,
  };
}

