/* ═══════════════════════════════════════════════════════════════
   Guided e-FIR / Police Complaint Checklist
   ═══════════════════════════════════════════════════════════════ */

export async function renderEfir(root) {
  const prefill = window.NyayaState?.caseContext || '';

  root.innerHTML = `
    <div class="page-container fade-in">
      <div class="page-step-label">Guided Filing</div>
      <h1 class="page-title">Guided e-FIR &amp; Police Complaint</h1>
      <p class="page-subtitle">Step-by-step preparation, complaint draft generation, state e-portal links, and what to bring to the station.</p>

      <!-- Step 1: What to Prepare -->
      <div class="card" style="padding:20px;margin-bottom:16px;border-left:4px solid #6366f1;">
        <h3 style="font-size:0.95rem;margin-bottom:10px;">Step 1: What to Prepare</h3>
        <div style="display:grid;gap:8px;font-size:0.82rem;color:#374151;">
          <label style="display:flex;gap:8px;align-items:flex-start;"><input type="checkbox" /> <span>Write down exact <strong>dates, times, and locations</strong> of every incident in chronological order.</span></label>
          <label style="display:flex;gap:8px;align-items:flex-start;"><input type="checkbox" /> <span>Note full <strong>names, relationships, and addresses</strong> of accused persons and any witnesses.</span></label>
          <label style="display:flex;gap:8px;align-items:flex-start;"><input type="checkbox" /> <span>Preserve <strong>digital evidence</strong> (screenshots with URLs/timestamps, WhatsApp exports, call logs, bank UTRs) without editing originals.</span></label>
          <label style="display:flex;gap:8px;align-items:flex-start;"><input type="checkbox" /> <span>For physical injury, visit a government or private hospital for a <strong>Medico-Legal Case (MLC) / OPD injury report</strong>.</span></label>
        </div>
      </div>

      <!-- Step 2: Generate Police Complaint Draft -->
      <div class="card" style="padding:20px;margin-bottom:16px;border-left:4px solid #059669;">
        <h3 style="font-size:0.95rem;margin-bottom:6px;">Step 2: Generate Police Complaint Draft</h3>
        <p style="font-size:0.76rem;color:#6b7280;margin-bottom:10px;">Reuses the AI Draft Generator (<code>police_complaint</code>) grounded in BNS/BNSS sections.</p>
        <textarea class="textarea" id="efir-details" rows="4" placeholder="Describe what happened, dates, locations, and evidence available...">${prefill.replace(/</g, '&lt;')}</textarea>
        <div style="display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap;">
          <button class="btn btn-primary" id="efir-gen-btn" style="font-size:0.8rem;padding:9px 18px;">Generate Police Complaint Draft</button>
          <span id="efir-draft-status" style="font-size:0.75rem;color:#6b7280;"></span>
        </div>
        <div id="efir-draft-output" style="display:none;margin-top:12px;padding:14px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;white-space:pre-wrap;font-size:0.8rem;line-height:1.55;color:#111827;"></div>
      </div>

      <!-- Step 3: Where to File -->
      <div class="card" style="padding:20px;margin-bottom:16px;border-left:4px solid #d97706;">
        <h3 style="font-size:0.95rem;margin-bottom:6px;">Step 3: Where to File (Police Station / e-Portal)</h3>
        <p style="font-size:0.78rem;color:#4b5563;margin-bottom:12px;">
          You can file a <strong>Zero FIR</strong> at any police station regardless of jurisdiction under BNSS Section 173, or use your state/national police citizen portal below.
        </p>
        <div id="efir-portals-list" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;">
          <p style="font-size:0.78rem;color:#9ca3af;">Loading portals...</p>
        </div>
      </div>

      <!-- Step 4: What to Bring -->
      <div class="card" style="padding:20px;border-left:4px solid #111827;">
        <h3 style="font-size:0.95rem;margin-bottom:10px;">Step 4: What to Bring to the Police Station</h3>
        <ul style="padding-left:18px;font-size:0.82rem;color:#374151;line-height:1.7;">
          <li><strong>Two signed copies</strong> of your written complaint (keep the second copy stamped with DD/acknowledgement number).</li>
          <li><strong>Government ID proof</strong> (Aadhaar, PAN, Voter ID, or Passport).</li>
          <li><strong>Medical records / MLC report</strong> and photographs of any injuries.</li>
          <li><strong>Printed copies + USB/cloud backup</strong> of chat logs, emails, bank statements, or Stridhan invoices.</li>
          <li>Remember: You are entitled to a <strong>free copy of the FIR</strong> immediately after registration. If refused, escalate to the SP/DCP or call <strong>181 / 112</strong>.</li>
        </ul>
      </div>
    </div>
  `;

  document.getElementById('efir-gen-btn')?.addEventListener('click', async () => {
    const details = document.getElementById('efir-details')?.value.trim();
    const statusEl = document.getElementById('efir-draft-status');
    const outEl = document.getElementById('efir-draft-output');
    if (!details || details.length < 10) {
      if (statusEl) statusEl.textContent = 'Please enter at least 10 characters describing the incident.';
      return;
    }
    const btn = document.getElementById('efir-gen-btn');
    btn.disabled = true;
    if (statusEl) statusEl.textContent = 'Generating complaint draft...';
    try {
      const res = await fetch('/api/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'police_complaint', details }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Draft generation failed');
      if (outEl) {
        outEl.textContent = data.draft || '';
        outEl.style.display = 'block';
      }
      if (statusEl) statusEl.textContent = '✓ Draft ready below.';
    } catch (err) {
      if (statusEl) statusEl.textContent = `Error: ${err.message}`;
    } finally {
      btn.disabled = false;
    }
  });

  try {
    const res = await fetch('/api/data/efir-portals');
    const data = await res.json();
    const listEl = document.getElementById('efir-portals-list');
    if (listEl) {
      listEl.innerHTML = (data.portals || []).map((p) => `
        <div style="padding:12px;border:1px solid #e5e7eb;border-radius:10px;background:#fff;">
          <div style="margin-bottom:4px;">
            <strong style="font-size:0.8rem;color:#111827;">${p.state}</strong>
          </div>
          <p style="font-size:0.74rem;color:#4b5563;margin-bottom:8px;">${p.portal_name}</p>
          <a href="${p.url}" target="_blank" rel="noopener" class="resource-link" style="font-size:0.74rem;">Open Portal →</a>
        </div>
      `).join('');
    }
  } catch {
    const listEl = document.getElementById('efir-portals-list');
    if (listEl) listEl.innerHTML = '<p style="font-size:0.78rem;color:#dc2626;">Could not load portal list.</p>';
  }
}
