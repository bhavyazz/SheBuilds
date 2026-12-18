/**
 * Shared Citation Verification Badges + Expandable Statute Summary Cards.
 */
export function renderCitationBadges(citations = []) {
  if (!citations.length) return '';

  return `
    <div style="margin-top: 12px; padding-top: 10px; border-top: 1px solid #f3f4f6;">
      <p style="font-size: 0.62rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #6b7280; margin-bottom: 6px;">
        Citation Verification
      </p>
      <div style="display: flex; flex-wrap: wrap; gap: 6px;">
        ${citations
          .map((c, idx) => {
            const ok = c.status === 'verified';
            const bg = ok ? '#f0fdf4' : '#fffbeb';
            const fg = ok ? '#166534' : '#92400e';
            const border = ok ? '#bbf7d0' : '#fde68a';
            const badge = ok ? '✓ Verified' : '⚠ Unverified';
            const summaryId = `cit-card-${Math.random().toString(36).slice(2, 8)}-${idx}`;
            return `
              <div style="display:inline-block;">
                <button type="button" onclick="const el=document.getElementById('${summaryId}');if(el)el.style.display=el.style.display==='none'?'block':'none';"
                  title="${c.matched ? c.matched.text_summary : 'Not found in curated corpus — verify with advocate'}"
                  style="font-size:0.7rem;font-weight:600;padding:3px 9px;border-radius:8px;background:${bg};color:${fg};border:1px solid ${border};cursor:pointer;font-family:inherit;">
                  ${c.raw} · <strong>${badge}</strong>
                </button>
                ${
                  c.matched
                    ? `<div id="${summaryId}" style="display:none;margin-top:4px;padding:8px 10px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;font-size:0.72rem;color:#374151;max-width:340px;">
                        <strong>${c.matched.act} — ${c.matched.section}: ${c.matched.title}</strong>
                        <p style="margin-top:3px;line-height:1.4;">${c.matched.text_summary}</p>
                        ${c.matched.source_url && c.matched.source_url !== 'verify' ? `<a href="${c.matched.source_url}" target="_blank" style="font-size:0.68rem;">IndiaCode Source →</a>` : ''}
                      </div>`
                    : ''
                }
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

