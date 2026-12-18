/**
 * Shared prompt builders and legal disclaimer constants.
 */

export const LEGAL_DISCLAIMER =
  'This is legal information, not formal legal advice. Outcomes depend on facts and judicial discretion. For free legal aid, call NALSA at 15100 (https://nalsa.gov.in).';

export const DECISION_PATHS = [
  { id: 'file_fir', label: 'File FIR / Police Complaint' },
  { id: 'dv_application', label: 'DV Application (PWDVA 2005)' },
  { id: 'legal_notice_or_mediation', label: 'Legal Notice or Mediation' },
  { id: 'leave_safely', label: 'Leave Safely & Seek Shelter' },
  { id: 'wait_and_document', label: 'Wait & Document Evidence' },
];

export const PATH_IDS = DECISION_PATHS.map((p) => p.id);

export function buildAgentDecisionPrompt(domain, caseDescription, ragContext = '') {
  return `Analyze this case from your expert perspective. Evaluate each of the 5 possible action paths: ${PATH_IDS.join(', ')}.
${ragContext ? `\n${ragContext}\n` : ''}
Case: "${caseDescription}"

Return ONLY valid JSON:
{
  "domain": "${domain}",
  "stance": "Your expert assessment in 2-3 sentences",
  "key_insight": "Your single sharpest, non-obvious insight in 1-2 sentences",
  "risks_by_path": {
    "file_fir": { "rating": "favorable|moderate|high_risk", "reason": "1 sentence" },
    "dv_application": { "rating": "favorable|moderate|high_risk", "reason": "1 sentence" },
    "legal_notice_or_mediation": { "rating": "favorable|moderate|high_risk", "reason": "1 sentence" },
    "leave_safely": { "rating": "favorable|moderate|high_risk", "reason": "1 sentence" },
    "wait_and_document": { "rating": "favorable|moderate|high_risk", "reason": "1 sentence" }
  },
  "key_insights": ["insight 1", "insight 2"],
  "action_items": ["specific action 1", "specific action 2"],
  "risk_level": "low|medium|high|critical",
  "confidence": 0.0-1.0,
  "prediction": "Likely outcome from your perspective"
}`;
}

export function buildRebuttalPrompt(agent, ownFinding, otherFindings, caseDescription) {
  const othersText = otherFindings
    .map((f) => `- ${f.agent_name} (${f.domain}): Key insight: "${f.key_insight || f.stance}"`)
    .join('\n');

  return `You are ${agent.name} (${agent.domain}).
Case: "${caseDescription.slice(0, 500)}"
Your stance: "${ownFinding.stance}"
Your key insight: "${ownFinding.key_insight || ownFinding.stance}"

Other experts' key insights:
${othersText}

Respond concisely in JSON ONLY:
{
  "agrees": ["agent_domain: short reason"],
  "challenges": ["agent_domain: short counter-argument"],
  "changed_mind": "1 sentence on whether another expert changed your view, or null"
}`;
}

export function buildDecisionModeratorPrompt(caseDescription, findings, rebuttals, ragContext = '') {
  const agentSummaries = findings
    .map(
      (f) =>
        `${f.agent_name} (${f.domain}): ${f.stance}\nKey Insight: ${f.key_insight || 'N/A'}\nRisks by path: ${JSON.stringify(f.risks_by_path || {})}`
    )
    .join('\n\n');

  const rebuttalSummaries = rebuttals
    .map(
      (r) =>
        `${r.domain} rebuttal: agrees=${JSON.stringify(r.agrees)}, challenges=${JSON.stringify(r.challenges)}, changed_mind=${r.changed_mind || 'none'}`
    )
    .join('\n');

  return `Case: "${caseDescription}"
${ragContext ? `\n${ragContext}\n` : ''}
Expert Analyses:
${agentSummaries}

Rebuttal Round:
${rebuttalSummaries}

Synthesize a Decision Map comparing all 5 paths (${PATH_IDS.join(', ')}). Never claim certainty about legal outcomes.
Return ONLY valid JSON:
{
  "paths": {
    "file_fir": {
      "legal_strength": { "score": "strong|moderate|weak", "summary": "1-2 sentences" },
      "financial_impact": { "score": "low_cost|moderate_cost|high_cost", "summary": "1-2 sentences" },
      "safety_risk": { "score": "low|medium|high|critical", "summary": "1-2 sentences" },
      "time_to_relief": { "score": "fast|medium|slow", "estimate": "e.g. 1-7 days / 3-6 months" },
      "blocking_conflicts": ["conflict 1 if any"],
      "who_disagrees": ["domain: why they disagree"]
    },
    "dv_application": { "legal_strength": {"score":"","summary":""}, "financial_impact": {"score":"","summary":""}, "safety_risk": {"score":"","summary":""}, "time_to_relief": {"score":"","estimate":""}, "blocking_conflicts": [], "who_disagrees": [] },
    "legal_notice_or_mediation": { "legal_strength": {"score":"","summary":""}, "financial_impact": {"score":"","summary":""}, "safety_risk": {"score":"","summary":""}, "time_to_relief": {"score":"","estimate":""}, "blocking_conflicts": [], "who_disagrees": [] },
    "leave_safely": { "legal_strength": {"score":"","summary":""}, "financial_impact": {"score":"","summary":""}, "safety_risk": {"score":"","summary":""}, "time_to_relief": {"score":"","estimate":""}, "blocking_conflicts": [], "who_disagrees": [] },
    "wait_and_document": { "legal_strength": {"score":"","summary":""}, "financial_impact": {"score":"","summary":""}, "safety_risk": {"score":"","summary":""}, "time_to_relief": {"score":"","estimate":""}, "blocking_conflicts": [], "who_disagrees": [] }
  },
  "recommended_first_step": "Clear, trauma-informed recommended first step (no guaranteed outcomes)",
  "recommended_path": "file_fir|dv_application|legal_notice_or_mediation|leave_safely|wait_and_document",
  "what_would_change_this_advice": "Specific conditions/facts that would shift the recommendation",
  "relationships": [
    { "from": "domain_a", "to": "domain_b", "type": "agrees|conflicts|supports|challenges", "reason": "short reason" }
  ],
  "consensus_points": ["point 1", "point 2"],
  "blind_spots": ["blind spot 1", "blind spot 2"]
}`;
}

