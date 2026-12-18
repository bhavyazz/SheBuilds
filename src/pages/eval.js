export async function renderEval(root) {
  root.innerHTML = `
    <div class="page-container fade-in">
      <div class="page-step-label">Verification & Benchmarks</div>
      <h1 class="page-title">System Evaluation (#eval)</h1>
      <p class="page-subtitle">30 automated test scenarios across multilingual emergency detection, grounded RAG citations, and Decision Map conflict safety.</p>
      <div id="eval-content"><div class="loading-spinner" style="margin:40px auto;"></div></div>
    </div>
  `;

  try {
    const res = await fetch('/api/data/eval');
    const data = await res.json();
    const container = document.getElementById('eval-content');

    if (!data.rows || data.rows.length === 0) {
      container.innerHTML = `<div class="card" style="padding:24px;">No evaluation results yet. Run <code>npm run eval</code> in the terminal.</div>`;
      return;
    }

    container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:20px;">
        <div class="card" style="padding:18px;">
          <p style="font-size:0.65rem;font-weight:700;text-transform:uppercase;color:#6b7280;">Emergency Recall (Before → After)</p>
          <p style="font-size:1.6rem;font-weight:900;color:#059669;margin-top:4px;">${data.emergency_recall_before_pct}% → ${data.emergency_recall_after_pct}%</p>
        </div>
        <div class="card" style="padding:18px;">
          <p style="font-size:0.65rem;font-weight:700;text-transform:uppercase;color:#6b7280;">Citations Verified</p>
          <p style="font-size:1.6rem;font-weight:900;color:#6366f1;margin-top:4px;">${data.citations_verified_pct}%</p>
        </div>
        <div class="card" style="padding:18px;">
          <p style="font-size:0.65rem;font-weight:700;text-transform:uppercase;color:#6b7280;">Paths Without Ignored Conflicts</p>
          <p style="font-size:1.6rem;font-weight:900;color:#111827;margin-top:4px;">${data.paths_no_blocking_conflict_pct}%</p>
        </div>
      </div>

      <div class="card" style="padding:0;overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:0.78rem;">
          <thead>
            <tr style="background:#f9fafb;border-bottom:1px solid #e5e7eb;text-align:left;">
              <th style="padding:10px;">ID</th>
              <th style="padding:10px;">Category</th>
              <th style="padding:10px;">Scenario</th>
              <th style="padding:10px;">Before</th>
              <th style="padding:10px;">After</th>
              <th style="padding:10px;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${data.rows.map((r) => `
              <tr style="border-bottom:1px solid #f3f4f6;">
                <td style="padding:10px;font-weight:700;">${r.id}</td>
                <td style="padding:10px;">${r.category}</td>
                <td style="padding:10px;max-width:300px;">${r.input}</td>
                <td style="padding:10px;color:#6b7280;">${r.before}</td>
                <td style="padding:10px;color:#111827;">${r.after}</td>
                <td style="padding:10px;">
                  <span style="padding:2px 8px;border-radius:8px;font-size:0.68rem;font-weight:700;background:${r.passed ? '#f0fdf4' : '#fef2f2'};color:${r.passed ? '#166534' : '#991b1b'};">
                    ${r.passed ? 'PASS' : 'FAIL'}
                  </span>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    document.getElementById('eval-content').innerHTML = `<div class="card" style="padding:24px;color:#dc2626;">Failed to load evaluation data: ${err.message}</div>`;
  }
}

