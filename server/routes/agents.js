import { Router } from 'express';
import { groqCall, groqJsonCall, safeParseJson, FAST_MODEL } from '../utils/groq-helper.js';
import {
  DECISION_PATHS,
  LEGAL_DISCLAIMER,
  buildAgentDecisionPrompt,
  buildRebuttalPrompt,
  buildDecisionModeratorPrompt,
} from '../utils/prompts.js';
import { buildRagContext, verifyCitations } from '../utils/rag.js';

export const agentsRouter = Router();


/* ── Legal Domain Agent Pool ─────────────────────────────────────────── */
const AGENT_POOL = {
  legal: {
    emoji: '⚖️', color: '#6366f1',
    name: 'Legal Expert',
    systemPrompt: `You are a Legal Expert Agent specializing in Indian law affecting women.
You analyze cases through: IPC sections, PWDVA 2005, POSH Act 2013, Hindu Succession Act, CrPC, family law, constitutional rights.
You cite specific sections and legal provisions. You identify applicable laws, jurisdiction, and procedural requirements.
You are SKEPTICAL of non-legal resolutions — you believe the law must be invoked for justice.`
  },
  financial: {
    emoji: '💰', color: '#10b981',
    name: 'Financial Advisor',
    systemPrompt: `You are a Financial Expert Agent analyzing women's legal cases through an economic lens.
You focus on: maintenance rights (Section 125 CrPC), property valuation, Stridhan recovery, alimony calculation, financial abuse patterns, economic independence strategies, cost of legal proceedings.
You are SKEPTICAL of solutions that ignore the financial dimension. You believe economic empowerment is key to justice.`
  },
  psychology: {
    emoji: '🧠', color: '#8b5cf6',
    name: 'Psychological Counselor',
    systemPrompt: `You are a Psychology Expert Agent analyzing women's legal cases through a mental health and behavioral lens.
You focus on: trauma responses, gaslighting patterns, cycle of abuse, impact on children, coping strategies, emotional safety, when to seek professional help.
You are SKEPTICAL of purely procedural solutions that ignore the psychological toll. You believe healing matters as much as legal victory.`
  },
  social: {
    emoji: '🌐', color: '#f43f5e',
    name: 'Social Worker',
    systemPrompt: `You are a Social Work Expert Agent analyzing women's legal cases through a community and support lens.
You focus on: family dynamics, community resources, shelter homes, support groups, social stigma management, children's welfare, practical survival strategies.
You are SKEPTICAL of solutions that only exist on paper. You believe real-world execution and community support are what matter.`
  },
  rights: {
    emoji: '🛡️', color: '#f59e0b',
    name: 'Human Rights Advocate',
    systemPrompt: `You are a Human Rights Expert Agent analyzing women's legal cases through a constitutional and rights-based lens.
You focus on: fundamental rights violations, gender discrimination, constitutional guarantees (Article 14, 15, 21), international conventions (CEDAW), systemic injustice patterns, policy gaps.
You are SKEPTICAL of case-by-case approaches. You believe systemic advocacy and rights awareness are the real solutions.`
  },
  procedural: {
    emoji: '📋', color: '#06b6d4',
    name: 'Procedural Guide',
    systemPrompt: `You are a Procedural Expert Agent who knows exactly HOW to navigate the Indian legal system.
You focus on: step-by-step filing procedures, which forms to fill, which court to approach, timelines, document checklists, common procedural mistakes, how to deal with police/courts.
You are SKEPTICAL of theoretical advice. You believe knowing the exact process is what empowers women.`
  }
};

/* ── Case Intelligence: multi-tab analysis ──────────────────────────── */
async function analyzeTab(tabType, caseDescription, courtType) {
  const tabPrompts = {
    overview: `Provide a comprehensive case overview as JSON:
{
  "case_type": "Type of legal case (e.g., Domestic Violence, Workplace Harassment)",
  "parties": ["party1 role", "party2 role"],
  "key_facts": ["fact 1", "fact 2", "fact 3", "fact 4"],
  "legal_domains": ["Criminal Law", "Family Law", etc.],
  "jurisdiction": "Which court/authority has jurisdiction",
  "ipc_sections": ["Section X - description", "Section Y - description"],
  "applicable_acts": ["Act 1 - relevance", "Act 2 - relevance"],
  "summary": "2-3 sentence plain-language summary"
}`,
    risk: `Provide a detailed risk assessment as JSON:
{
  "overall_risk": "low|medium|high|critical",
  "risk_score": 0-100,
  "physical_safety": { "level": "low|medium|high|critical", "factors": ["factor 1", "factor 2"] },
  "legal_risk": { "level": "low|medium|high", "factors": ["factor 1"] },
  "financial_risk": { "level": "low|medium|high", "factors": ["factor 1"] },
  "emotional_risk": { "level": "low|medium|high", "factors": ["factor 1"] },
  "escalation_likelihood": "low|medium|high",
  "immediate_threats": ["threat 1", "threat 2"],
  "protective_measures": ["measure 1", "measure 2", "measure 3"],
  "risk_mitigators": ["mitigator 1", "mitigator 2"]
}`,
    strength: `Provide a case strength assessment as JSON:
{
  "overall_strength": "weak|moderate|strong|very_strong",
  "strength_score": 0-100,
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "weaknesses": ["weakness 1", "weakness 2"],
  "evidence_available": ["type of evidence available"],
  "evidence_needed": ["additional evidence needed"],
  "legal_merit": "Assessment of legal merit in 2 sentences",
  "success_probability": "low|moderate|high",
  "recommendations": ["recommendation 1", "recommendation 2"]
}`,
    precedents: `Find 4-6 similar Indian legal precedents as valid JSON. Include landmark Supreme Court and High Court cases that are directly relevant. Provide concise, accurate rulings. Ensure all strings are properly JSON-escaped.
{
  "precedents": [
    {
      "case_name": "Full Case Name v. Respondent Name",
      "year": "YYYY",
      "court": "Supreme Court / High Court / District Court",
      "bench": "Justice Name(s) if landmark",
      "citation": "AIR/SCC citation if known",
      "key_ruling": "Detailed ruling in 2-3 sentences",
      "relevance": "Specific explanation of how this applies to the current case",
      "outcome": "favorable|unfavorable|mixed",
      "key_principle": "The legal principle established by this case"
    }
  ],
  "legal_trend": "Description of how courts have been ruling in similar cases over time",
  "landmark_cases": ["Most important landmark case and why it changed the legal landscape"]
}`,
    timeline: `Create a realistic legal timeline as JSON:
{
  "phases": [
    {
      "phase": "Phase name",
      "duration": "X days/weeks/months",
      "actions": ["action 1", "action 2"],
      "status": "immediate|short_term|medium_term|long_term"
    }
  ],
  "total_estimated_duration": "X months to Y months",
  "critical_deadlines": ["deadline 1 - why it matters"],
  "fast_track_options": ["option to speed up the process"]
}`,
    legalhelp: `Act as a legal research assistant for women in India. Based on the case, recommend trustworthy legal help options. Prioritize FREE legal aid first, then verified platforms. Do NOT invent fake lawyer names. Return JSON:
{
  "case_category": "The type of legal issue (e.g. Domestic Violence, Workplace Harassment, Property Dispute)",
  "lawyer_type_needed": "What specialization is needed (e.g. Family/Criminal Lawyer, Labour Lawyer)",
  "free_legal_aid": [
    {
      "name": "Organization name (e.g. NALSA, State Legal Services Authority, specific NGO)",
      "type": "government|ngo|helpline",
      "why_relevant": "Why this is relevant to this specific case",
      "services": ["What they provide - e.g. free lawyer, FIR help, shelter"],
      "contact": "Phone number, website, or how to access",
      "women_friendly": true
    }
  ],
  "lawyer_platforms": [
    {
      "name": "Platform name (e.g. LawRato, Vakil Search, Bar Council directory)",
      "type": "platform|directory|pro_bono",
      "why_relevant": "Why this platform is suitable for this case",
      "services": ["consultation", "court representation", "document drafting"],
      "access": "Website URL or how to use",
      "cost": "free|affordable|paid"
    }
  ],
  "immediate_steps": ["Step 1: What to do right now", "Step 2: Next action"],
  "safety_note": "Any safety considerations for the user"
}`,
  };

  const prompt = tabPrompts[tabType];
  if (!prompt) return null;

  // Dynamic timeline prompt based on court
  let finalPrompt = prompt;
  if (tabType === 'timeline' && courtType) {
    const courtNames = {
      district: 'District Court',
      family: 'Family Court',
      sessions: 'Sessions Court',
      high_court: 'High Court',
      supreme_court: 'Supreme Court',
      consumer: 'Consumer Forum',
      labour: 'Labour Court',
    };
    const courtName = courtNames[courtType] || 'District Court';
    finalPrompt = `Create a realistic legal timeline specifically for the ${courtName} in India.
Consider the typical processing speed, backlog, and procedures specific to ${courtName}.
Be realistic about timelines — ${courtName === 'Supreme Court' ? 'cases can take 5-10 years' : courtName === 'High Court' ? 'cases typically take 2-5 years' : courtName === 'Family Court' ? 'cases can be resolved in 6-18 months with mediation' : 'cases typically take 1-3 years'}.
Return JSON:\n{\n  "court": "${courtName}",\n  "phases": [{"phase": "Phase name", "duration": "X days/weeks/months", "actions": ["action 1"], "status": "immediate|short_term|medium_term|long_term"}],\n  "total_estimated_duration": "Realistic estimate for ${courtName}",\n  "critical_deadlines": ["deadline - why"],\n  "fast_track_options": ["option"],\n  "court_specific_notes": "Any notes specific to ${courtName} procedures"\n}`;
  }

  try {
    const { promptBlock } = buildRagContext(`${tabType} ${caseDescription}`, 6);
    const messages = [
      { role: 'system', content: `You are an expert Indian legal analyst. Analyze the case and respond with ONLY valid JSON. Cite ONLY from the retrieved statutes when mentioning sections.\n\n${promptBlock}` },
      { role: 'user', content: `Case: "${caseDescription}"\n\n${finalPrompt}` }
    ];
    const maxTokens = tabType === 'precedents' ? 3500 : 2500;

    for (let attempt = 0; attempt < 2; attempt++) {
      let response;
      try {
        response = await groqCall({
          messages,
          max_tokens: maxTokens,
          temperature: attempt === 0 ? 0.3 : 0.1,
          response_format: { type: 'json_object' },
        });
      } catch (fmtErr) {
        // Fallback if model rejects response_format
        response = await groqCall({
          messages,
          max_tokens: maxTokens,
          temperature: attempt === 0 ? 0.3 : 0.1,
        });
      }

      const raw = response.choices[0]?.message?.content || '';
      const parsed = safeParseJson(raw);
      if (parsed) return parsed;
    }
  } catch (e) {
    console.error(`Tab ${tabType} error:`, e.message);
    const msg = e.message || '';
    if (msg.includes('rate_limit') || msg.includes('Rate limit') || msg.includes('429')) {
      return { _error: 'Groq API rate limit reached. Please wait a few minutes and try again, or upgrade your Groq plan.' };
    }
    return { _error: `Analysis failed: ${msg}` };
  }
  return { _error: 'AI returned no usable data. Please try again.' };
}

/* ── Rebuttal Round (parallel with 300ms stagger) ────────────────────── */
async function runRebuttals(caseDescription, findings) {
  const tasks = findings.map((ownFinding, idx) => async () => {
    await new Promise((r) => setTimeout(r, idx * 300));
    const agent = AGENT_POOL[ownFinding.domain];
    const otherFindings = findings.filter((f) => f.domain !== ownFinding.domain);
    const messages = [
      { role: 'system', content: `${agent.systemPrompt}\nRespond ONLY with valid JSON.` },
      { role: 'user', content: buildRebuttalPrompt({ ...agent, domain: ownFinding.domain }, ownFinding, otherFindings, caseDescription) },
    ];
    try {
      let { data } = await groqJsonCall({
        model: FAST_MODEL,
        messages,
        max_tokens: 1200,
        temperature: 0.4,
        response_format: { type: 'json_object' },
      });
      // Fallback to primary model if FAST_MODEL returned empty/unparseable output
      if (!data || (!data.agrees?.length && !data.challenges?.length)) {
        const retry = await groqJsonCall({
          messages,
          max_tokens: 1000,
          temperature: 0.3,
          response_format: { type: 'json_object' },
        });
        if (retry.data) data = retry.data;
      }
      if (data) {
        return {
          domain: ownFinding.domain,
          agent_name: ownFinding.agent_name,
          agrees: Array.isArray(data.agrees) ? data.agrees : [],
          challenges: Array.isArray(data.challenges) ? data.challenges : [],
          changed_mind: data.changed_mind && data.changed_mind !== 'null' ? data.changed_mind : null,
        };
      }
    } catch (e) {
      console.error(`Rebuttal ${ownFinding.domain} error:`, e.message);
    }
    return { domain: ownFinding.domain, agent_name: ownFinding.agent_name, agrees: [], challenges: [], changed_mind: null };
  });

  return Promise.all(tasks.map((fn) => fn()));
}

/* ── Decision Map Moderator (70b) ────────────────────────────────────── */
async function runDecisionMap(caseDescription, findings, rebuttals) {
  try {
    const { promptBlock } = buildRagContext(caseDescription, 6);
    const { data, raw } = await groqJsonCall({
      messages: [
        {
          role: 'system',
          content: 'You are a neutral legal decision moderator for women in India. Compare action paths objectively, highlight blocking conflicts, and never claim certainty about legal outcomes. Return ONLY valid JSON.',
        },
        { role: 'user', content: buildDecisionModeratorPrompt(caseDescription, findings, rebuttals, promptBlock) },
      ],
      max_tokens: 3000,
      temperature: 0.3,
    });
    if (data && data.paths) {
      data.disclaimer = LEGAL_DISCLAIMER;
      data.citations = verifyCitations(raw);
      return data;
    }
  } catch (e) {
    console.error('Decision Map error:', e.message);
  }

  // Safe structural fallback
  const fallbackPaths = {};
  for (const p of DECISION_PATHS) {
    fallbackPaths[p.id] = {
      legal_strength: { score: 'moderate', summary: 'Requires case-specific legal review.' },
      financial_impact: { score: 'moderate_cost', summary: 'Free legal aid available via NALSA (15100).' },
      safety_risk: { score: 'medium', summary: 'Assess immediate physical safety before acting.' },
      time_to_relief: { score: 'medium', estimate: 'Varies by jurisdiction' },
      blocking_conflicts: [],
      who_disagrees: [],
    };
  }
  return {
    paths: fallbackPaths,
    recommended_first_step: 'Ensure immediate safety and consult a free NALSA panel advocate (15100).',
    recommended_path: 'leave_safely',
    what_would_change_this_advice: 'Presence of immediate physical danger or availability of documentary evidence.',
    relationships: [],
    consensus_points: [],
    blind_spots: [],
    disclaimer: LEGAL_DISCLAIMER,
  };
}

/* ── Meta Agent: always deploy ALL 6 expert agents ──────────────────── */
async function selectDomains(caseDescription) {
  // Always use all 6 agents for comprehensive analysis
  const allAgents = Object.keys(AGENT_POOL);
  let reasoning = 'All 6 expert agents deployed for comprehensive multi-perspective analysis covering legal, financial, psychological, social, human rights, and procedural dimensions.';

  try {
    const response = await groqCall({
      messages: [{
        role: 'system',
        content: 'You explain why all expert agents are relevant to a legal case. Return ONLY valid JSON.'
      }, {
        role: 'user',
        content: `Case: "${caseDescription}"\n\nAll 6 agents (legal, financial, psychology, social, rights, procedural) will analyze this case. Explain briefly why each is relevant.\n\nReturn JSON: {"reasoning": "2-3 sentence explanation of why comprehensive coverage matters for this case"}`
      }],
      max_tokens: 200,
      temperature: 0.3,
    });
    const raw = response.choices[0]?.message?.content || '';
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) { reasoning = JSON.parse(match[0]).reasoning || reasoning; }
  } catch (e) { console.error('Meta agent error:', e.message); }

  return { agents: allAgents, reasoning };
}

/* ── Run single agent ────────────────────────────────────────────────── */
async function runAgent(domain, caseDescription) {
  const agent = AGENT_POOL[domain];
  if (!agent) return null;

  try {
    const { promptBlock } = buildRagContext(caseDescription, 6);
    const { data: finding } = await groqJsonCall({
      messages: [
        { role: 'system', content: agent.systemPrompt },
        { role: 'user', content: buildAgentDecisionPrompt(domain, caseDescription, promptBlock) },
      ],
      max_tokens: 1200,
      temperature: 0.4,
    });

    if (finding) {
      finding.domain = domain;
      finding.agent_name = agent.name;
      finding.emoji = agent.emoji;
      finding.color = agent.color;
      finding.key_insight = finding.key_insight || finding.stance;
      return finding;
    }
  } catch (e) { console.error(`Agent ${domain} error:`, e.message); }

  return {
    domain, agent_name: agent.name, emoji: agent.emoji, color: agent.color,
    stance: `Analysis from ${agent.name} perspective.`,
    key_insight: `Analysis from ${agent.name} perspective.`,
    risks_by_path: {},
    key_insights: ['Analysis pending'], action_items: ['Consult a professional'],
    risk_level: 'medium', priority_score: 50, confidence: 0.5,
    prediction: 'Need more information.'
  };
}

/* ── Synthesis ─────────────────────────────────────────────────────── */
async function synthesizeFindings(caseDescription, findings) {
  const agentSummaries = findings.map(f =>
    `${f.emoji} ${f.agent_name}: ${f.stance}\nKey: ${(f.key_insights || []).join('; ')}\nActions: ${(f.action_items || []).join('; ')}`
  ).join('\n\n');

  try {
    const response = await groqCall({
      messages: [{
        role: 'system',
        content: 'You synthesize multiple expert analyses into one clear, actionable summary. Be empathetic, clear, and practical. Return ONLY valid JSON.'
      }, {
        role: 'user',
        content: `Case: "${caseDescription}"

Expert Analyses:
${agentSummaries}

Synthesize into JSON:
{
  "overall_assessment": "2-3 sentence summary",
  "severity": "informational|urgent|emergency",
  "immediate_actions": ["action 1", "action 2", "action 3"],
  "key_laws": [{"name": "Law Name", "section": "Section X"}],
  "timeline": "expected timeline",
  "empowerment_note": "encouraging message",
  "consensus_points": ["where agents agreed"],
  "conflict_points": ["where agents disagreed"],
  "what_each_domain_missed": {"domain": "what they missed"}
}`
      }],
      max_tokens: 2000,
      temperature: 0.3,
    });

    const raw = response.choices[0]?.message?.content || '';
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
  } catch (e) { console.error('Synthesis error:', e.message); }

  return {
    overall_assessment: 'Multiple experts have analyzed your case.',
    severity: 'urgent',
    immediate_actions: findings.flatMap(f => f.action_items || []).slice(0, 5),
    key_laws: [], timeline: 'Varies', empowerment_note: 'You are not alone.',
    consensus_points: [], conflict_points: [],
  };
}

/* ═══════════════════════════════════════════════════════════════════════
   ROUTES
   ═══════════════════════════════════════════════════════════════════════ */

/* ── Chronology: POST /api/agents/chronology ────────────────────────── */
agentsRouter.post('/chronology', async (req, res) => {
  const { caseDescription } = req.body;
  if (!caseDescription || caseDescription.trim().length < 10) {
    return res.status(400).json({ error: 'caseDescription is required (min 10 chars).' });
  }

  try {
    const { promptBlock } = buildRagContext(caseDescription, 6);
    const { data } = await groqJsonCall({
      messages: [
        {
          role: 'system',
          content: `You extract a court-ready chronological timeline of incidents for Indian legal proceedings. Cite ONLY from the retrieved statutes.\n\n${promptBlock}\n\nReturn ONLY valid JSON.`,
        },
        {
          role: 'user',
          content: `Extract all dated or sequenced incidents from this narrative and evidence. For each incident, identify any evidence mentioned and flag evidence gaps with concrete suggestions (e.g., medical record, WhatsApp messages, bank statement, witness).

Narrative & Evidence:
"${caseDescription.slice(0, 8000)}"

Return JSON:
{
  "incidents": [
    {
      "date": "Date or approximate timeframe (e.g. 2023-05-14 or Early 2023)",
      "incident": "Factual description of what happened",
      "evidence_available": "Evidence mentioned or 'None mentioned'",
      "relevant_section": "Applicable BNS/BNSS/PWDVA/POSH section",
      "gap_warning": "If no evidence mentioned, e.g. 'No evidence for 2023 incident, suggest: medical record, messages' — else null"
    }
  ],
  "missing_evidence_summary": ["Overall evidence gap 1", "Overall evidence gap 2"]
}`,
        },
      ],
      max_tokens: 2000,
      temperature: 0.2,
    });

    if (data && Array.isArray(data.incidents)) {
      return res.json({ chronology: data, disclaimer: LEGAL_DISCLAIMER });
    }
    res.json({ chronology: { incidents: [], missing_evidence_summary: [] }, disclaimer: LEGAL_DISCLAIMER });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── Tab analysis: POST /api/agents/tab ─────────────────────────────── */
agentsRouter.post('/tab', async (req, res) => {
  const { tab, caseDescription, court } = req.body;
  if (!tab || !caseDescription) return res.status(400).json({ error: 'Missing tab or caseDescription' });

  const result = await analyzeTab(tab, caseDescription, court);
  if (result && result._error) {
    return res.json({ tab, data: null, error: result._error });
  }
  res.json({ tab, data: result });
});

/* ── Full pipeline: POST /api/agents/analyze ─────────────────────────── */
agentsRouter.post('/analyze', async (req, res) => {
  const { caseDescription } = req.body;
  if (!caseDescription || caseDescription.trim().length < 10) {
    return res.status(400).json({ error: 'Please describe your situation in at least a few sentences.' });
  }

  // SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const emit = (type, data) => res.write(`data: ${JSON.stringify({ type, ...data })}\n\n`);

  try {
    // Stage 1: Meta agent
    emit('stage', { stage: 'meta', message: '🤖 Meta Agent analyzing your case...' });
    const { agents: selectedDomains, reasoning } = await selectDomains(caseDescription);
    emit('domains_selected', {
      domains: selectedDomains.map(d => ({
        id: d, name: AGENT_POOL[d]?.name || d,
        emoji: AGENT_POOL[d]?.emoji || '🔍', color: AGENT_POOL[d]?.color || '#6b7280',
      })),
      reasoning
    });

    // Stage 2: Run agents sequentially with small delay to avoid TPM limits
    emit('stage', { stage: 'agents', message: `Deploying ${selectedDomains.length} expert agents...` });
    const findings = [];
    for (const domain of selectedDomains) {
      emit('agent_start', { domain, name: AGENT_POOL[domain]?.name, emoji: AGENT_POOL[domain]?.emoji });
      const finding = await runAgent(domain, caseDescription);
      if (finding) { findings.push(finding); emit('agent_complete', { domain, finding }); }
      await new Promise(r => setTimeout(r, 800)); // stagger to respect TPM limits
    }

    // Stage 3: Parallel 8b Rebuttal Round (300ms stagger)
    emit('stage', { stage: 'rebuttals', message: '⚡ Agents reviewing peer insights & issuing rebuttals...' });
    const rebuttals = await runRebuttals(caseDescription, findings);
    emit('rebuttals', { rebuttals });

    // Stage 4: Decision Map Moderator (70b)
    emit('stage', { stage: 'decision_map', message: '🗺️ Building Decision Map across 5 action paths...' });
    const decisionMap = await runDecisionMap(caseDescription, findings, rebuttals);
    emit('decision_map', { decisionMap });

    // Stage 5: Synthesis
    emit('stage', { stage: 'synthesis', message: '📊 Synthesizing final assessment...' });
    const synthesis = await synthesizeFindings(caseDescription, findings);
    emit('synthesis', { synthesis });

    emit('done', { findings, rebuttals, decisionMap, synthesis });
    res.end();
  } catch (err) {
    console.error('Agent pipeline error:', err);
    emit('error', { message: err.message });
    res.end();
  }
});

// Available agents
agentsRouter.get('/pool', (_req, res) => {
  const pool = Object.entries(AGENT_POOL).map(([id, a]) => ({
    id, name: a.name, emoji: a.emoji, color: a.color
  }));
  res.json(pool);
});
