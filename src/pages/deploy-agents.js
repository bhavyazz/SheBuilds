/* Decision-First Multi-Agent Deployment & Decision Map */
import { renderDisclaimerBanner } from '../components/disclaimer.js';
import { renderCitationBadges } from '../components/citations.js';
import { exportActionPacketPdf } from '../utils/pdf.js';

const STAGES = ['input', 'agents', 'decision-map', 'insights'];
const PATH_META = [
  { id: 'file_fir', label: 'File FIR / Police Complaint' },
  { id: 'dv_application', label: 'DV Application (PWDVA)' },
  { id: 'legal_notice_or_mediation', label: 'Legal Notice / Mediation' },
  { id: 'leave_safely', label: 'Leave Safely & Shelter' },
  { id: 'wait_and_document', label: 'Wait & Document' },
];

let selectedNode = null;
let selectedCell = null; // { pathId, col }
let mapSubTab = 'grid'; // 'grid' | 'graph' | 'rebuttals'

let S = {
  caseText: '',
  stage: 'input',
  stageIdx: 0,
  meta: '',
  domains: [],
  findings: [],
  rebuttals: [],
  decisionMap: null,
  synthesis: null,
  status: '',
  running: false,
};

export function renderDeployAgents(root) {
  window._resetAnalysis = () => {
    selectedNode = null;
    selectedCell = null;
    mapSubTab = 'grid';
    S = { caseText: '', stage: 'input', stageIdx: 0, meta: '', domains: [], findings: [], rebuttals: [], decisionMap: null, synthesis: null, status: '', running: false };
    draw();
  };
  if (window.NyayaState?.caseContext && !S.caseText) S.caseText = window.NyayaState.caseContext;
  root.innerHTML = `<div class="page-container fade-in" id="dp-root"></div>`;
  draw();
}

function draw() {
  const r = document.getElementById('dp-root');
  if (!r) return;
  r.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;">
      <div>
        <p class="page-step-label">Multi-Agent Reasoning System</p>
        <h1 class="page-title">Deploy Expert Agents</h1>
      </div>
      <div style="display:flex;gap:6px;align-items:center;">
        ${S.stage !== 'input' ? `<button class="btn btn-secondary" onclick="window._resetAnalysis && window._resetAnalysis()" style="font-size: 0.65rem; padding: 4px 10px; border-radius: 8px;">Reset</button>` : ''}
        ${S.stage !== 'input' ? STAGES.map((s, i) => {
          const done = i < S.stageIdx, active = s === S.stage;
          const bg = done ? '#059669' : active ? '#111827' : '#e5e7eb';
          const fg = done || active ? '#fff' : '#9ca3af';
          return `<button style="width:32px;height:32px;border-radius:50%;background:${bg};color:${fg};border:none;font-size:0.65rem;font-weight:800;cursor:pointer;" onclick="window._goStage&&window._goStage('${s}',${i})">${i + 1}</button>`;
        }).join('') : ''}
      </div>
    </div>
    ${S.status ? `<div style="display:flex;align-items:center;gap:8px;margin-bottom:16px;"><div class="loading-spinner" style="width:16px;height:16px;border-width:2px;"></div><span style="font-size:0.78rem;color:#6b7280;">${S.status}</span></div>` : ''}
    <div id="stage-content"></div>`;

  const c = document.getElementById('stage-content');
  if (!c) return;
  switch (S.stage) {
    case 'input': c.innerHTML = renderInput(); bindInput(); break;
    case 'agents': c.innerHTML = renderAgents(); break;
    case 'decision-map': c.innerHTML = renderDecisionMapView(); bindDecisionMapEvents(); break;
    case 'insights': c.innerHTML = renderInsights(); bindInsightsEvents(); break;
  }
}

window._goStage = (s, i) => { if (i <= S.stageIdx) { S.stage = s; draw(); } };
window.S_stageIdx = (i) => { S.stageIdx = Math.max(S.stageIdx, i); S.stage = STAGES[i]; draw(); };

function renderInput() {
  return `<div class="card" style="padding:32px;max-width:640px;">
    <div class="feature-icon-box" style="width:48px;height:48px;font-size:1rem;margin-bottom:16px;">1</div>
    <h3 style="font-size:1.1rem;margin-bottom:4px;">Describe Your Case</h3>
    <p style="font-size:0.78rem;color:#6b7280;margin-bottom:16px;">6 specialized AI agents will evaluate 5 action paths, challenge each other in a rebuttal round, and build a Decision Map.</p>
    <textarea class="textarea" id="dp-input" rows="6" placeholder="Describe your situation in detail...">${S.caseText}</textarea>
    <div style="display:flex;gap:8px;margin-top:10px;align-items:center;" id="dp-voice-bar"></div>
    <button class="btn btn-primary" id="dp-go" style="margin-top:14px;width:100%;padding:14px;">Deploy Expert Agents</button>
  </div>`;
}

function bindInput() {
  document.getElementById('dp-go')?.addEventListener('click', startPipeline);
  if (window._attachVoiceToCaseInput) window._attachVoiceToCaseInput('dp-voice-bar', 'dp-input');
}

function renderAgents() {
  return `<div style="margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;">
    <div><p class="page-step-label">Stage 2 of 4</p><h2 style="font-size:1.1rem;">Agent Analysis</h2></div>
    ${S.meta ? `<span style="font-size:0.68rem;color:#6b7280;max-width:340px;text-align:right;line-height:1.4;">${S.meta}</span>` : ''}
  </div>
  <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:16px;">${S.domains.map(d => `<span class="domain-tag" style="background:${d.color};">${d.name}</span>`).join('')}</div>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;">
    ${S.domains.map(d => {
      const f = S.findings.find(x => x.domain === d.id);
      if (!f) return `<div class="card" style="padding:20px;border-left:3px solid ${d.color};"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;"><div style="width:28px;height:28px;border-radius:8px;background:${d.color}15;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.75rem;color:${d.color};">${d.name.charAt(0)}</div><span style="font-weight:700;font-size:0.82rem;">${d.name}</span></div><div style="display:flex;align-items:center;gap:6px;"><div class="loading-spinner" style="width:14px;height:14px;border-width:2px;"></div><span style="font-size:0.72rem;color:#9ca3af;">Analyzing...</span></div></div>`;
      const rc = f.risk_level === 'critical' ? '#dc2626' : f.risk_level === 'high' ? '#d97706' : f.risk_level === 'medium' ? '#6366f1' : '#10b981';
      const conf = f.confidence || 0.7;
      return `<div class="card" style="padding:20px;border-left:3px solid ${d.color};cursor:pointer;" onclick="this.querySelector('.agent-detail').style.display=this.querySelector('.agent-detail').style.display==='none'?'block':'none'">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
          <div style="width:28px;height:28px;border-radius:8px;background:${d.color}15;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.75rem;color:${d.color};">${d.name.charAt(0)}</div>
          <span style="font-weight:700;font-size:0.82rem;">${f.agent_name || d.name}</span>
          <span style="margin-left:auto;font-size:0.58rem;font-weight:700;padding:2px 8px;border-radius:10px;background:${rc}12;color:${rc};text-transform:uppercase;">${f.risk_level || 'medium'}</span>
        </div>
        <p style="font-size:0.75rem;color:#4b5563;line-height:1.5;margin-bottom:8px;">${f.stance || ''}</p>
        ${f.key_insight ? `<p style="font-size:0.72rem;color:${d.color};font-weight:600;margin-bottom:8px;">Key Insight: ${f.key_insight}</p>` : ''}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"><span style="font-size:0.6rem;font-weight:700;color:#9ca3af;text-transform:uppercase;">Confidence</span><span style="font-size:0.62rem;font-weight:700;color:${d.color};">${Math.round(conf * 100)}%</span></div>
        <div style="height:4px;background:#f3f4f6;border-radius:2px;overflow:hidden;"><div style="height:100%;width:${conf * 100}%;background:${d.color};border-radius:2px;"></div></div>
        <div class="agent-detail" style="display:none;margin-top:12px;border-top:1px solid #f3f4f6;padding-top:10px;">
          <p style="font-size:0.6rem;font-weight:700;color:#9ca3af;text-transform:uppercase;margin-bottom:4px;">Action Items</p>
          ${(f.action_items || f.key_insights || []).map(k => `<div class="key-factor">${k}</div>`).join('')}
        </div>
        <p style="font-size:0.62rem;color:#d1d5db;margin-top:8px;">Click to expand</p>
      </div>`;
    }).join('')}
  </div>
  ${S.decisionMap ? `<div style="text-align:center;margin-top:20px;"><button class="btn btn-primary" onclick="window.S_stageIdx(2);">Open Decision Map →</button></div>` : ''}`;
}

function cellColor(score, col) {
  const s = (score || '').toLowerCase();
  if (col === 'safety_risk') {
    if (s === 'low') return { bg: '#f0fdf4', fg: '#166534', border: '#bbf7d0' };
    if (s === 'medium') return { bg: '#fffbeb', fg: '#92400e', border: '#fde68a' };
    return { bg: '#fef2f2', fg: '#991b1b', border: '#fecaca' };
  }
  if (col === 'legal_strength') {
    if (s === 'strong') return { bg: '#f0fdf4', fg: '#166534', border: '#bbf7d0' };
    if (s === 'moderate') return { bg: '#fffbeb', fg: '#92400e', border: '#fde68a' };
    return { bg: '#fef2f2', fg: '#991b1b', border: '#fecaca' };
  }
  if (col === 'financial_impact') {
    if (s.includes('low')) return { bg: '#f0fdf4', fg: '#166534', border: '#bbf7d0' };
    if (s.includes('moderate')) return { bg: '#fffbeb', fg: '#92400e', border: '#fde68a' };
    return { bg: '#fef2f2', fg: '#991b1b', border: '#fecaca' };
  }
  // time_to_relief
  if (s === 'fast') return { bg: '#eff6ff', fg: '#1e40af', border: '#bfdbfe' };
  if (s === 'medium') return { bg: '#fffbeb', fg: '#92400e', border: '#fde68a' };
  return { bg: '#f3f4f6', fg: '#374151', border: '#e5e7eb' };
}

function renderDecisionMapView() {
  const dm = S.decisionMap;
  if (!dm) return '<p style="color:#9ca3af;">Building Decision Map...</p>';

  return `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
      <div>
        <p class="page-step-label" style="color:#6366f1;">Stage 3 of 4</p>
        <h2 style="font-size:1.15rem;">Decision Map — Path Comparison</h2>
        <p style="font-size:0.78rem;color:#6b7280;">Click any cell to inspect which agents argued for or against that path and why.</p>
      </div>
      <div class="tab-bar" style="margin-bottom:0;">
        <button class="tab-btn ${mapSubTab === 'grid' ? 'active' : ''}" data-subtab="grid">Decision Grid</button>
        <button class="tab-btn ${mapSubTab === 'rebuttals' ? 'active' : ''}" data-subtab="rebuttals">Rebuttals (${S.rebuttals.length})</button>
        <button class="tab-btn ${mapSubTab === 'graph' ? 'active' : ''}" data-subtab="graph">Knowledge Graph</button>
      </div>
    </div>

    ${mapSubTab === 'grid' ? renderDecisionGrid(dm) : mapSubTab === 'rebuttals' ? renderRebuttalsTab() : renderGraph(dm)}

    ${S.synthesis ? `<div style="text-align:center;margin-top:20px;"><button class="btn btn-primary" onclick="window.S_stageIdx(3);">View Final Insights →</button></div>` : ''}
    ${dm.citations?.citations?.length ? renderCitationBadges(dm.citations.citations) : ''}
    ${renderDisclaimerBanner()}
  `;
}

function renderDecisionGrid(dm) {
  const paths = dm.paths || {};
  const cols = [
    { id: 'legal_strength', label: 'Legal' },
    { id: 'financial_impact', label: 'Money' },
    { id: 'safety_risk', label: 'Safety' },
    { id: 'time_to_relief', label: 'Time' },
  ];

  const rowsHtml = PATH_META.map((pm) => {
    const p = paths[pm.id] || {};
    const isRec = dm.recommended_path === pm.id;
    const hasConflict = (p.blocking_conflicts || []).length > 0;

    return `
      <tr style="border-bottom:1px solid #f3f4f6;background:${isRec ? '#f5f3ff' : '#fff'};">
        <td style="padding:14px 12px;vertical-align:top;min-width:190px;">
          <div style="font-weight:700;font-size:0.84rem;color:#111827;">${pm.label}</div>
          ${isRec ? `<span style="display:inline-block;margin-top:4px;font-size:0.58rem;font-weight:800;padding:2px 8px;border-radius:8px;background:#6366f1;color:#fff;">RECOMMENDED FIRST</span>` : ''}
          ${hasConflict ? `<span style="display:inline-block;margin-top:4px;font-size:0.58rem;font-weight:700;padding:2px 8px;border-radius:8px;background:#fef2f2;color:#dc2626;border:1px solid #fecaca;">${p.blocking_conflicts.length} Conflict(s)</span>` : ''}
        </td>
        ${cols.map((col) => {
          const cell = p[col.id] || {};
          const score = cell.score || 'n/a';
          const text = cell.summary || cell.estimate || '';
          const clr = cellColor(score, col.id);
          const isSel = selectedCell && selectedCell.pathId === pm.id && selectedCell.col === col.id;
          return `
            <td style="padding:8px;vertical-align:top;">
              <button class="dm-cell-btn" data-path="${pm.id}" data-col="${col.id}" style="width:100%;text-align:left;padding:10px;border-radius:10px;background:${clr.bg};border:${isSel ? '2px solid #111827' : `1px solid ${clr.border}`};cursor:pointer;font-family:inherit;transition:all 150ms;">
                <div style="font-size:0.65rem;font-weight:800;text-transform:uppercase;color:${clr.fg};margin-bottom:3px;">${String(score).replace(/_/g, ' ')}</div>
                <div style="font-size:0.72rem;color:#374151;line-height:1.4;">${text}</div>
              </button>
            </td>
          `;
        }).join('')}
      </tr>
    `;
  }).join('');

  return `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
      <div class="card" style="padding:18px;border-left:4px solid #059669;">
        <p style="font-size:0.62rem;font-weight:800;text-transform:uppercase;color:#059669;margin-bottom:4px;">Recommended First Step</p>
        <p style="font-size:0.86rem;color:#111827;font-weight:600;line-height:1.5;">${dm.recommended_first_step || ''}</p>
      </div>
      <div class="card" style="padding:18px;border-left:4px solid #d97706;">
        <p style="font-size:0.62rem;font-weight:800;text-transform:uppercase;color:#d97706;margin-bottom:4px;">What Would Change This Advice</p>
        <p style="font-size:0.82rem;color:#374151;line-height:1.5;">${dm.what_would_change_this_advice || ''}</p>
      </div>
    </div>

    <div class="card" style="padding:0;overflow-x:auto;margin-bottom:16px;">
      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr style="background:#f9fafb;border-bottom:1px solid #e5e7eb;text-align:left;">
            <th style="padding:12px;font-size:0.68rem;font-weight:800;text-transform:uppercase;color:#6b7280;">Action Path</th>
            <th style="padding:12px;font-size:0.68rem;font-weight:800;text-transform:uppercase;color:#6b7280;">Legal</th>
            <th style="padding:12px;font-size:0.68rem;font-weight:800;text-transform:uppercase;color:#6b7280;">Money</th>
            <th style="padding:12px;font-size:0.68rem;font-weight:800;text-transform:uppercase;color:#6b7280;">Safety</th>
            <th style="padding:12px;font-size:0.68rem;font-weight:800;text-transform:uppercase;color:#6b7280;">Time</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>

    ${selectedCell ? renderCellDetailDrawer(dm) : ''}
  `;
}

function renderCellDetailDrawer(dm) {
  const pm = PATH_META.find((x) => x.id === selectedCell.pathId);
  const pathData = dm.paths?.[selectedCell.pathId] || {};
  const agentArgs = S.findings.map((f) => {
    const r = f.risks_by_path?.[selectedCell.pathId];
    return { name: f.agent_name, domain: f.domain, color: f.color, rating: r?.rating || 'n/a', reason: r?.reason || f.stance };
  });

  return `
    <div class="card slide-up" style="padding:20px;border-left:4px solid #111827;margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <div>
          <p style="font-size:0.62rem;font-weight:800;text-transform:uppercase;color:#6366f1;">Cell Inspection: ${selectedCell.col.replace(/_/g, ' ')}</p>
          <h3 style="font-size:1rem;">${pm?.label || selectedCell.pathId}</h3>
        </div>
        <button class="btn btn-secondary" id="close-cell-drawer" style="font-size:0.72rem;padding:4px 10px;">Close</button>
      </div>

      ${(pathData.blocking_conflicts || []).length ? `
        <div style="padding:10px 12px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;margin-bottom:12px;">
          <p style="font-size:0.62rem;font-weight:800;color:#991b1b;text-transform:uppercase;">Blocking Conflicts</p>
          ${pathData.blocking_conflicts.map((c) => `<p style="font-size:0.78rem;color:#991b1b;margin-top:3px;">• ${c}</p>`).join('')}
        </div>
      ` : ''}

      ${(pathData.who_disagrees || []).length ? `
        <div style="padding:10px 12px;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;margin-bottom:12px;">
          <p style="font-size:0.62rem;font-weight:800;color:#92400e;text-transform:uppercase;">Who Disagrees</p>
          ${pathData.who_disagrees.map((w) => `<p style="font-size:0.78rem;color:#92400e;margin-top:3px;">• ${w}</p>`).join('')}
        </div>
      ` : ''}

      <p style="font-size:0.65rem;font-weight:800;text-transform:uppercase;color:#6b7280;margin-bottom:8px;">Agent Positions on This Path</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;">
        ${agentArgs.map((a) => `
          <div style="padding:10px;border:1px solid #e5e7eb;border-radius:10px;border-left:3px solid ${a.color};">
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
              <strong style="font-size:0.76rem;color:${a.color};">${a.name}</strong>
              <span style="font-size:0.6rem;font-weight:700;text-transform:uppercase;color:#374151;">${String(a.rating).replace(/_/g, ' ')}</span>
            </div>
            <p style="font-size:0.74rem;color:#4b5563;line-height:1.45;">${a.reason}</p>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderRebuttalsTab() {
  if (!S.rebuttals.length) return '<div class="card" style="padding:24px;color:#9ca3af;">No rebuttal data yet.</div>';
  return `
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;">
      ${S.rebuttals.map((r) => {
        const d = S.domains.find((x) => x.id === r.domain) || { color: '#6b7280', name: r.agent_name };
        const hasContent = (r.agrees?.length || 0) + (r.challenges?.length || 0) > 0 || r.changed_mind;
        return `
          <div class="card" style="padding:18px;border-left:3px solid ${d.color};">
            <h4 style="font-size:0.88rem;color:${d.color};margin-bottom:8px;">${r.agent_name || d.name}</h4>
            ${r.agrees?.length ? `<p style="font-size:0.65rem;font-weight:700;color:#059669;text-transform:uppercase;">Agrees</p>${r.agrees.map((a) => `<p style="font-size:0.75rem;color:#374151;margin:2px 0 6px;">+ ${a}</p>`).join('')}` : ''}
            ${r.challenges?.length ? `<p style="font-size:0.65rem;font-weight:700;color:#dc2626;text-transform:uppercase;margin-top:6px;">Challenges</p>${r.challenges.map((c) => `<p style="font-size:0.75rem;color:#374151;margin:2px 0 6px;">- ${c}</p>`).join('')}` : ''}
            ${r.changed_mind ? `<div style="margin-top:8px;padding:8px;background:#f5f3ff;border-radius:8px;font-size:0.74rem;color:#5b21b6;"><strong>Changed mind:</strong> ${r.changed_mind}</div>` : ''}
            ${!hasContent ? `<p style="font-size:0.75rem;color:#9ca3af;font-style:italic;">No peer rebuttals recorded for this agent.</p>` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function buildGraphLinks(dm, nodes) {
  const findNode = (key) => {
    if (!key) return null;
    const k = String(key).toLowerCase().trim();
    return nodes.find((x) =>
      x.id === k ||
      x.name?.toLowerCase() === k ||
      x.id.includes(k) ||
      x.name?.toLowerCase().includes(k)
    );
  };

  const links = [];
  const seen = new Set();
  const addLink = (fromId, toId, type, reason) => {
    if (!fromId || !toId || fromId === toId) return;
    const key = `${fromId}->${toId}:${type}`;
    if (seen.has(key)) return;
    seen.add(key);
    links.push({ from: fromId, to: toId, type, reason });
  };

  // 1. Explicit relationships from decisionMap if present
  for (const rel of (dm?.relationships || [])) {
    const a = findNode(rel.from);
    const b = findNode(rel.to);
    if (a && b) addLink(a.id, b.id, rel.type || 'supports', rel.reason || '');
  }

  // 2. Derive real edges from S.rebuttals (agrees & challenges)
  const domainAliases = {
    legal: ['legal', 'ipc', 'law', 'bns', 'statute'],
    financial: ['financial', 'money', 'alimony', 'maintenance', 'economic'],
    psychology: ['psych', 'mental', 'trauma', 'counselor', 'emotional'],
    social: ['social', 'community', 'shelter', 'support'],
    rights: ['human rights', 'rights', 'constitutional', 'advocate'],
    procedural: ['procedural', 'procedure', 'filing', 'process', 'court'],
  };

  for (const reb of (S.rebuttals || [])) {
    const src = findNode(reb.domain);
    if (!src) continue;

    const matchTargets = (text, type) => {
      const lower = String(text || '').toLowerCase();
      let matched = false;
      for (const nd of nodes) {
        if (nd.id === src.id) continue;
        const aliases = domainAliases[nd.id] || [nd.id];
        if (lower.includes(nd.name.toLowerCase()) || aliases.some((a) => lower.includes(a))) {
          addLink(src.id, nd.id, type, text);
          matched = true;
        }
      }
      return matched;
    };

    for (const ag of (reb.agrees || [])) {
      matchTargets(ag, 'agrees');
    }
    for (const ch of (reb.challenges || [])) {
      matchTargets(ch, 'challenges');
    }
  }

  // 3. Fallback: if still sparse, connect agents based on recommended_path alignment
  if (links.length === 0 && nodes.length > 1) {
    const recPath = dm?.recommended_path;
    const supporters = [];
    const skeptics = [];
    for (const f of (S.findings || [])) {
      const rating = String(f.risks_by_path?.[recPath]?.rating || '').toLowerCase();
      if (['high_risk', 'critical', 'poor', 'weak', 'unfavorable'].some((w) => rating.includes(w))) {
        skeptics.push(f);
      } else {
        supporters.push(f);
      }
    }
    for (let i = 0; i < supporters.length - 1; i++) {
      addLink(supporters[i].domain, supporters[i + 1].domain, 'supports', `Aligned on ${recPath || 'recommended path'}`);
    }
    for (const sk of skeptics) {
      if (supporters[0]) {
        addLink(sk.domain, supporters[0].domain, 'conflicts', sk.risks_by_path?.[recPath]?.reason || 'Divergent risk assessment');
      }
    }
  }

  return links;
}

function renderGraph(dm) {
  const w = 620, h = 460, n = S.domains.length || 1, cx = w / 2, cy = h / 2 - 12, r = 155;
  const nodes = S.domains.map((d, i) => ({
    ...d,
    x: cx + r * Math.cos((2 * Math.PI * i) / n - Math.PI / 2),
    y: cy + r * Math.sin((2 * Math.PI * i) / n - Math.PI / 2),
  }));
  const relColors = { conflicts: '#ef4444', challenges: '#f59e0b', agrees: '#10b981', supports: '#3b82f6' };
  const links = buildGraphLinks(dm, nodes);

  const selF = selectedNode ? S.findings.find((f) => f.domain === selectedNode) : null;
  const selD = selectedNode ? S.domains.find((d) => d.id === selectedNode) : null;
  const selLinks = selectedNode ? links.filter((l) => l.from === selectedNode || l.to === selectedNode) : [];

  return `<div style="display:grid;grid-template-columns:${selF ? '1fr 320px' : '1fr'};gap:16px;">
    <div class="card" style="padding:20px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <span style="font-size:0.72rem;color:#6b7280;">Click any agent node to inspect its stance and inter-agent relationships (${links.length} connections).</span>
        <div style="display:flex;gap:12px;font-size:0.68rem;font-weight:600;color:#4b5563;">
          <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:10px;height:3px;background:#10b981;display:inline-block;"></span>Agrees</span>
          <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:10px;height:3px;background:#3b82f6;display:inline-block;"></span>Supports</span>
          <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:10px;height:3px;background:#f59e0b;display:inline-block;"></span>Challenges</span>
          <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:10px;height:3px;background:#ef4444;display:inline-block;"></span>Conflicts</span>
        </div>
      </div>
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;max-height:460px;">
        <defs>
          ${Object.entries(relColors).map(([type, color]) => `
            <marker id="arrow-${type}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="${color}" opacity="0.8"/>
            </marker>
          `).join('')}
        </defs>
        ${links.map((l, idx) => {
          const a = nodes.find((x) => x.id === l.from);
          const b = nodes.find((x) => x.id === l.to);
          if (!a || !b) return '';
          const c = relColors[l.type] || '#9ca3af';
          const isHighlighted = !selectedNode || l.from === selectedNode || l.to === selectedNode;
          // Slight quadratic curve offset so bidirectional edges don't overlap
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const offset = (idx % 2 === 0 ? 1 : -1) * 18;
          const qx = mx - (dy / len) * offset;
          const qy = my + (dx / len) * offset;
          // Shorten end point so arrow stops at circle edge (r=28)
          const endX = b.x - (dx / len) * 32;
          const endY = b.y - (dy / len) * 32;
          return `<path d="M ${a.x} ${a.y} Q ${qx} ${qy} ${endX} ${endY}" fill="none" stroke="${c}" stroke-width="${isHighlighted ? 2.4 : 1.2}" opacity="${isHighlighted ? 0.78 : 0.18}" marker-end="url(#arrow-${l.type})"><title>${a.name} ${l.type} ${b.name}: ${l.reason || ''}</title></path>`;
        }).join('')}
        ${nodes.map((nd) => {
          const sel = nd.id === selectedNode;
          return `<g class="graph-node" data-id="${nd.id}" style="cursor:pointer;">
            <circle cx="${nd.x}" cy="${nd.y}" r="${sel ? 34 : 28}" fill="${sel ? nd.color : '#ffffff'}" stroke="${nd.color}" stroke-width="3"/>
            <text x="${nd.x}" y="${nd.y + 4}" text-anchor="middle" style="font-size:13px;font-weight:800;fill:${sel ? '#ffffff' : nd.color};pointer-events:none;">${nd.name.charAt(0)}</text>
            <text x="${nd.x}" y="${nd.y + 46}" text-anchor="middle" style="font-size:11px;font-weight:600;fill:#374151;pointer-events:none;">${nd.name}</text>
          </g>`;
        }).join('')}
      </svg>
    </div>
    ${selF && selD ? `<div class="card" style="padding:18px;border-left:3px solid ${selD.color};align-self:start;">
      <h4 style="color:${selD.color};margin-bottom:8px;">${selF.agent_name}</h4>
      <p style="font-size:0.78rem;color:#374151;line-height:1.5;margin-bottom:12px;">${selF.stance}</p>
      ${selLinks.length ? `
        <p style="font-size:0.62rem;font-weight:800;text-transform:uppercase;color:#6b7280;margin-bottom:6px;">Connections (${selLinks.length})</p>
        <div style="display:flex;flex-direction:column;gap:6px;max-height:240px;overflow-y:auto;">
          ${selLinks.map((l) => {
            const otherId = l.from === selectedNode ? l.to : l.from;
            const other = nodes.find((x) => x.id === otherId);
            const c = relColors[l.type] || '#6b7280';
            return `<div style="padding:7px 9px;background:#f9fafb;border-radius:8px;border-left:3px solid ${c};font-size:0.72rem;color:#374151;">
              <strong style="color:${c};text-transform:uppercase;font-size:0.62rem;">${l.type}</strong> ${l.from === selectedNode ? '→' : '←'} <strong>${other?.name || otherId}</strong>
              ${l.reason ? `<p style="margin-top:2px;color:#4b5563;line-height:1.35;">${l.reason}</p>` : ''}
            </div>`;
          }).join('')}
        </div>
      ` : ''}
    </div>` : ''}
  </div>`;
}

function bindDecisionMapEvents() {
  document.querySelectorAll('[data-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => { mapSubTab = btn.dataset.subtab; draw(); });
  });
  document.querySelectorAll('.dm-cell-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCell = { pathId: btn.dataset.path, col: btn.dataset.col };
      draw();
    });
  });
  document.getElementById('close-cell-drawer')?.addEventListener('click', () => {
    selectedCell = null;
    draw();
  });
  document.querySelectorAll('.graph-node').forEach((g) => {
    g.addEventListener('click', () => {
      selectedNode = selectedNode === g.dataset.id ? null : g.dataset.id;
      draw();
    });
  });
}

function renderInsights() {
  const s = S.synthesis;
  if (!s) return '<p style="color:#9ca3af;">Generating insights...</p>';
  const sevC = s.severity === 'critical' ? '#dc2626' : s.severity === 'urgent' ? '#d97706' : '#6366f1';
  return `
    <div style="margin-bottom:16px;"><p class="page-step-label" style="color:#d97706;">Stage 4 of 4</p><h2 style="font-size:1.1rem;">Final Assessment & Action Packet</h2></div>
    <div class="card" style="margin-bottom:16px;overflow:hidden;">
      <div style="padding:24px;background:linear-gradient(135deg,${sevC}08,${sevC}02);border-bottom:1px solid ${sevC}15;">
        <p style="font-size:0.62rem;font-weight:700;color:${sevC};text-transform:uppercase;">Severity: ${s.severity || 'urgent'}</p>
        <p style="font-size:0.95rem;color:#374151;line-height:1.7;margin-top:8px;">${s.overall_assessment || ''}</p>
      </div>
      <div style="padding:24px;">
        <p style="font-size:0.6rem;font-weight:700;text-transform:uppercase;color:#059669;margin-bottom:8px;">Immediate Actions</p>
        ${(s.immediate_actions || []).map((a, i) => `<div style="margin-bottom:8px;font-size:0.84rem;color:#374151;"><strong>${i + 1}.</strong> ${a}</div>`).join('')}
      </div>
    </div>
    <div class="card" style="padding:24px;margin-bottom:16px;">
      <h3 style="font-size:1rem;margin-bottom:6px;">One-Click Action Packet (PDF)</h3>
      <p style="font-size:0.78rem;color:#6b7280;margin-bottom:14px;">Bundle your personalised safety plan, chronology, recommended legal draft, nearest State Commission / Sakhi centre, and translated draft into one PDF.</p>
      <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end;">
        <div>
          <label style="font-size:0.7rem;font-weight:600;color:#374151;display:block;margin-bottom:4px;">Your State / UT</label>
          <select class="input" id="packet-state">
            <option value="Delhi">Delhi</option>
            <option value="Maharashtra">Maharashtra</option>
            <option value="Karnataka">Karnataka</option>
            <option value="Tamil Nadu">Tamil Nadu</option>
            <option value="Telangana">Telangana</option>
            <option value="Uttar Pradesh">Uttar Pradesh</option>
            <option value="West Bengal">West Bengal</option>
            <option value="Gujarat">Gujarat</option>
            <option value="Rajasthan">Rajasthan</option>
            <option value="Kerala">Kerala</option>
          </select>
        </div>
        <div>
          <label style="font-size:0.7rem;font-weight:600;color:#374151;display:block;margin-bottom:4px;">Translate Draft To</label>
          <select class="input" id="packet-lang">
            <option value="Hindi">Hindi</option>
            <option value="Kannada">Kannada</option>
            <option value="Tamil">Tamil</option>
            <option value="Telugu">Telugu</option>
            <option value="Bengali">Bengali</option>
            <option value="Marathi">Marathi</option>
            <option value="Gujarati">Gujarati</option>
            <option value="Malayalam">Malayalam</option>
            <option value="Punjabi">Punjabi</option>
            <option value="Odia">Odia</option>
            <option value="Urdu">Urdu</option>
            <option value="English">English (No translation)</option>
          </select>
        </div>
        <button class="btn btn-primary" id="action-packet-btn" style="padding:10px 18px;">Download Action Packet PDF</button>
      </div>
      <div id="action-packet-status" style="margin-top:10px;font-size:0.75rem;color:#6b7280;"></div>
    </div>

    <div class="card" style="text-align:center;padding:28px;">
      <h3 style="font-size:1rem;margin-bottom:12px;">Next Steps</h3>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;" id="insights-actions">
        <button class="btn btn-primary" onclick="window.NyayaState=window.NyayaState||{};window.NyayaState.sendToChat=true;navigateTo('chat')">Discuss with AI Chat</button>
        <button class="btn btn-secondary" onclick="navigateTo('drafts')">Generate Complaint</button>
      </div>
    </div>
    ${renderDisclaimerBanner()}
  `;
}

function bindInsightsEvents() {
  document.getElementById('action-packet-btn')?.addEventListener('click', generateActionPacket);
}

async function generateActionPacket() {
  const btn = document.getElementById('action-packet-btn');
  const statusEl = document.getElementById('action-packet-status');
  const stateName = document.getElementById('packet-state')?.value || 'Delhi';
  const targetLang = document.getElementById('packet-lang')?.value || 'Hindi';

  btn.disabled = true;
  btn.textContent = 'Building Packet...';

  try {
    const recPath = S.decisionMap?.recommended_path || 'dv_application';
    const draftTypeMap = {
      file_fir: 'police_complaint',
      dv_application: 'dv_application',
      legal_notice_or_mediation: 'legal_notice',
      leave_safely: 'dv_application',
      wait_and_document: 'police_complaint',
    };
    const draftType = draftTypeMap[recPath] || 'dv_application';

    statusEl.textContent = '1/4 Gathering chronology & nearest legal aid centre...';
    const [aidRes, chronRes] = await Promise.all([
      fetch('/api/data/legal-aid').then((r) => r.json()).catch(() => ({})),
      window.NyayaState?.chronology
        ? Promise.resolve({ chronology: window.NyayaState.chronology })
        : fetch('/api/agents/chronology', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ caseDescription: S.caseText }),
          }).then((r) => r.json()).catch(() => ({ chronology: null })),
    ]);

    const stateComm = (aidRes.state_commissions || []).find((c) =>
      c.state?.toLowerCase().includes(stateName.toLowerCase())
    );
    const nearestCenter = stateComm
      ? `${stateComm.name} (${stateComm.state}) — Phone: ${stateComm.phone || '15100'} | ${stateComm.website || 'https://nalsa.gov.in'} | Sakhi One Stop Centre via 181`
      : `NALSA / District Legal Services Authority (${stateName}): 15100 | Sakhi One Stop Centre via Women Helpline 181`;

    statusEl.textContent = '2/4 Generating recommended legal draft...';
    const draftResp = await fetch('/api/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: draftType, details: S.caseText }),
    });
    const draftRes = await draftResp.json();
    if (!draftResp.ok) throw new Error(draftRes.error || 'Failed to generate legal draft');
    const draft = draftRes.draft || '';

    let translatedDraft = '';
    if (draft && targetLang !== 'English') {
      statusEl.textContent = `3/4 Translating draft to ${targetLang}...`;
      const trResp = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: draft.slice(0, 3500), sourceLang: 'English', targetLang }),
      });
      const trRes = await trResp.json();
      if (trResp.ok) {
        translatedDraft = trRes.translated || '';
      }
    }

    statusEl.textContent = '4/4 Exporting PDF...';
    const safetyPlan = [
      S.decisionMap?.recommended_first_step ? `Recommended First Step: ${S.decisionMap.recommended_first_step}` : '',
      ...(S.synthesis?.immediate_actions || []).map((a, i) => `${i + 1}. ${a}`),
    ].filter(Boolean).join('\n');

    exportActionPacketPdf({
      safetyPlan,
      chronology: chronRes.chronology,
      draft,
      translatedDraft,
      targetLang,
      nearestCenter,
    });
    statusEl.textContent = '✓ Action Packet PDF downloaded.';
  } catch (err) {
    statusEl.textContent = `Error building packet: ${err.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Download Action Packet PDF';
  }
}

async function startPipeline() {
  const input = document.getElementById('dp-input');
  const text = input?.value.trim();
  if (!text || text.length < 10) return alert('Please describe your situation in more detail.');
  S.caseText = text;
  S.running = true;
  S.stage = 'agents';
  S.stageIdx = 1;
  S.meta = '';
  S.domains = [];
  S.findings = [];
  S.rebuttals = [];
  S.decisionMap = null;
  S.synthesis = null;
  S.status = 'Starting pipeline...';
  window.NyayaState.caseContext = text;
  draw();

  try {
    const res = await fetch('/api/agents/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ caseDescription: text }),
    });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        try { handleEvent(JSON.parse(line.slice(6))); } catch {}
      }
    }
  } catch (err) {
    S.status = `Error: ${err.message}`;
    draw();
  }
  S.running = false;
}

function handleEvent(ev) {
  switch (ev.type) {
    case 'stage': S.status = ev.message; draw(); break;
    case 'domains_selected': S.domains = ev.domains; S.meta = ev.reasoning || ''; draw(); break;
    case 'agent_complete': if (ev.finding) S.findings.push(ev.finding); draw(); break;
    case 'rebuttals': S.rebuttals = ev.rebuttals || []; draw(); break;
    case 'decision_map':
      S.decisionMap = ev.decisionMap;
      window.NyayaState.decisionMap = ev.decisionMap;
      S.stageIdx = Math.max(S.stageIdx, 2);
      S.stage = 'decision-map';
      draw();
      break;
    case 'synthesis': S.synthesis = ev.synthesis; window.NyayaState.synthesis = ev.synthesis; S.status = ''; S.stageIdx = 3; draw(); break;
    case 'done': S.status = ''; S.running = false; draw(); break;
    case 'error': S.status = `Error: ${ev.message}`; draw(); break;
  }
}
