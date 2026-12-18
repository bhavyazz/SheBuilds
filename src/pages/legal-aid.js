/* ═══════════════════════════════════════════════════════════════
   Legal Aid Directory — with custom emergency contacts
   ═══════════════════════════════════════════════════════════════ */

export async function renderLegalAid(root) {
  root.innerHTML = `
    <div class="page-container fade-in">
      <div class="page-step-label">Support Network</div>
      <h1 class="page-title">Legal Aid Directory</h1>
      <p class="page-subtitle">Verified helplines, organizations, and online portals. Add your own emergency contacts below.</p>
      <div class="tab-bar" id="aid-tabs"></div>
      <div id="aid-content"><div class="loading-spinner" style="margin: 40px auto;"></div></div>
    </div>
  `;

  try {
    const res = await fetch('/api/data/legal-aid');
    const data = await res.json();
    renderAidContent(data);
  } catch (err) {
    document.getElementById('aid-content').innerHTML = `<p style="color: #dc2626;">Failed to load.</p>`;
  }
}

function renderAidContent(data) {
  const tabs = document.getElementById('aid-tabs');
  const content = document.getElementById('aid-content');

  const sections = [
    { id: 'nearest', label: 'Nearest Help', data: null },
    { id: 'emergency', label: 'Emergency', data: data.emergency },
    { id: 'my-contacts', label: 'My Contacts', data: null },
    { id: 'national', label: 'National Bodies', data: data.national },
    { id: 'ngos', label: 'NGOs', data: data.ngos },
    { id: 'states', label: 'State Commissions', data: data.state_commissions },
    { id: 'portals', label: 'Online Portals', data: data.online_portals },
  ];

  let activeTab = 'emergency';
  let userLocation = null;
  let locStatus = '';

  function renderTabs() {
    tabs.innerHTML = sections.map(s => `
      <button class="tab-btn ${activeTab === s.id ? 'active' : ''}" data-tab="${s.id}">${s.label}${s.id === 'my-contacts' ? ` (${getCustomContacts().length})` : ''}</button>
    `).join('');

    tabs.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => { activeTab = btn.dataset.tab; renderTabs(); renderSection(); });
    });
  }

  function renderSection() {
    const section = sections.find(s => s.id === activeTab);
    if (!section) return;

    if (activeTab === 'nearest') {
      renderNearestHelp();
      return;
    }

    if (activeTab === 'my-contacts') {
      renderMyContacts();
      return;
    }

    if (activeTab === 'emergency' || activeTab === 'national' || activeTab === 'ngos') {
      content.innerHTML = `<div class="card-grid">${section.data.map(item => `
        <div class="resource-card">
          <div style="width: 32px; height: 32px; border-radius: 8px; background: #f3f4f6; display: flex; align-items: center; justify-content: center; margin-bottom: 8px;">
            <span style="font-weight: 800; font-size: 0.75rem; color: #374151;">${(item.name || '').charAt(0)}</span>
          </div>
          <div class="resource-name">${item.name}</div>
          <div class="resource-desc">${item.description || ''}</div>
          ${item.location ? `<p style="font-size: 0.78rem; color: #6b7280; margin-bottom: 8px;">${item.location}</p>` : ''}
          <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center;">
            ${item.number || item.phone ? `<a href="tel:${item.number || item.phone}" class="resource-phone">${item.number || item.phone}</a>` : ''}
            ${item.website ? `<a href="${item.website}" target="_blank" class="resource-link">Website →</a>` : ''}
          </div>
          ${item.services ? `<div style="margin-top: 10px; display: flex; flex-wrap: wrap; gap: 4px;">${item.services.map(s => `<span style="padding: 2px 8px; background: #f3f4f6; border-radius: 12px; font-size: 0.68rem; color: #6b7280;">${s}</span>`).join('')}</div>` : ''}
        </div>
      `).join('')}</div>`;
    } else if (activeTab === 'states') {
      content.innerHTML = `<div class="card-grid">${section.data.map(item => `
        <div class="resource-card">
          <div class="resource-name">${item.state}</div>
          <div class="resource-desc">${item.name}</div>
          <div style="margin-top: 8px;">
            ${item.website ? `<a href="${item.website}" target="_blank" class="resource-link">Website →</a>` : ''}
            ${item.phone ? `<a href="tel:${item.phone}" class="resource-phone" style="margin-left: 8px;">${item.phone}</a>` : ''}
          </div>
        </div>
      `).join('')}</div>`;
    } else if (activeTab === 'portals') {
      content.innerHTML = `<div class="card-grid">${section.data.map(item => `
        <div class="resource-card">
          <div class="resource-name">${item.name}</div>
          <div class="resource-desc">${item.description}</div>
          <a href="${item.url}" target="_blank" class="btn btn-secondary" style="margin-top: 10px; font-size: 0.78rem;">Visit Portal →</a>
        </div>
      `).join('')}</div>`;
    }
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  function renderNearestHelp() {
    const entries = [
      ...(data.national || []).map((x) => ({ ...x, category: 'National Body / Sakhi' })),
      ...(data.state_commissions || []).map((x) => ({ ...x, category: `State Commission (${x.state})` })),
      ...(data.emergency || []).filter((x) => /sakhi|one stop|nalsa/i.test(x.name || '')).map((x) => ({ ...x, category: 'Helpline / Centre' })),
    ];

    const withDist = entries.map((item) => {
      const hasCoords = typeof item.lat === 'number' && typeof item.lng === 'number';
      const distKm = hasCoords && userLocation ? haversineKm(userLocation.lat, userLocation.lng, item.lat, item.lng) : null;
      return { ...item, hasCoords, distKm };
    });

    withDist.sort((a, b) => {
      if (a.distKm !== null && b.distKm !== null) return a.distKm - b.distKm;
      if (a.distKm !== null) return -1;
      if (b.distKm !== null) return 1;
      return 0;
    });

    content.innerHTML = `
      <div class="card" style="padding:18px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <h3 style="font-size:0.95rem;margin-bottom:2px;">Nearest NALSA, State Commission &amp; Sakhi Centres</h3>
          <p style="font-size:0.76rem;color:#6b7280;">${locStatus || 'Tap "Use My Location" to sort centres with verified coordinates by distance.'}</p>
        </div>
        <button class="btn btn-primary" id="locate-help-btn" style="font-size:0.78rem;padding:8px 16px;">Use My Location</button>
      </div>
      <div class="card-grid">
        ${withDist.map((item) => {
          const phone = item.number || item.phone || '15100';
          const query = encodeURIComponent(`${item.name || ''} ${item.state || ''} India`.trim());
          const dirUrl = item.hasCoords
            ? `https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`
            : `https://www.google.com/maps/search/?api=1&query=${query}`;
          return `
            <div class="resource-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
                <span style="font-size:0.65rem;font-weight:700;text-transform:uppercase;color:#6366f1;">${item.category}</span>
                ${item.distKm !== null
                  ? `<span style="font-size:0.68rem;font-weight:700;padding:2px 8px;border-radius:10px;background:#f0fdf4;color:#166534;">${item.distKm.toFixed(1)} km</span>`
                  : `<span style="font-size:0.65rem;font-weight:600;padding:2px 8px;border-radius:10px;background:#fffbeb;color:#92400e;">Location not verified</span>`}
              </div>
              <div class="resource-name">${item.name}</div>
              <div class="resource-desc">${item.description || (item.state ? `State Commission for Women — ${item.state}` : '')}</div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;">
                <a href="tel:${phone}" class="resource-phone">Call ${phone}</a>
                <a href="${dirUrl}" target="_blank" rel="noopener" class="resource-link">Directions →</a>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    document.getElementById('locate-help-btn')?.addEventListener('click', () => {
      if (!navigator.geolocation) {
        locStatus = 'Geolocation is not supported in this browser.';
        renderNearestHelp();
        return;
      }
      locStatus = 'Requesting location...';
      renderNearestHelp();
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          userLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          locStatus = 'Sorted by distance from your current location.';
          renderNearestHelp();
        },
        () => {
          locStatus = 'Location permission denied or timed out. Showing unverified entries.';
          renderNearestHelp();
        },
        { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 }
      );
    });
  }

  function renderMyContacts() {
    const contacts = getCustomContacts();
    const trusted = window.NyayaContact?.getTrustedContact?.();
    content.innerHTML = `
      <div class="card" style="padding:20px;margin-bottom:16px;border-left:4px solid #dc2626;">
        <h3 style="font-size:0.9rem;font-weight:700;margin-bottom:4px;">Primary Trusted Contact (One-Tap Emergency Alert)</h3>
        <p style="font-size:0.74rem;color:#6b7280;margin-bottom:12px;">Stored only in this browser. Used when you tap "Alert my contact" in an emergency banner.</p>
        <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end;">
          <div>
            <label style="font-size:0.68rem;font-weight:600;color:#6b7280;display:block;margin-bottom:4px;">Name</label>
            <input class="input" id="tc-edit-name" placeholder="Trusted person name" value="${trusted?.name || ''}" />
          </div>
          <div>
            <label style="font-size:0.68rem;font-weight:600;color:#6b7280;display:block;margin-bottom:4px;">Phone Number</label>
            <input class="input" id="tc-edit-phone" placeholder="+91 98765 43210" value="${trusted?.phone || ''}" />
          </div>
          <button class="btn btn-primary" id="save-trusted-btn" style="padding:10px 18px;">Save</button>
        </div>
        <p id="tc-edit-status" style="font-size:0.72rem;margin-top:6px;color:#6b7280;"></p>
      </div>
      <div style="margin-bottom: 16px;">
        <div class="card" style="padding: 20px;">
          <h3 style="font-size: 0.88rem; font-weight: 700; margin-bottom: 12px;">Add Emergency Contact</h3>
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr auto; gap: 10px; align-items: end;">
            <div>
              <label style="font-size: 0.68rem; font-weight: 600; color: #6b7280; display: block; margin-bottom: 4px;">Name</label>
              <input class="input" id="ec-name" placeholder="Contact name" />
            </div>
            <div>
              <label style="font-size: 0.68rem; font-weight: 600; color: #6b7280; display: block; margin-bottom: 4px;">Phone Number</label>
              <input class="input" id="ec-phone" placeholder="+91 XXXXX XXXXX" />
            </div>
            <div>
              <label style="font-size: 0.68rem; font-weight: 600; color: #6b7280; display: block; margin-bottom: 4px;">Relationship</label>
              <select class="input" id="ec-relation">
                <option value="family">Family</option>
                <option value="friend">Friend</option>
                <option value="lawyer">Lawyer</option>
                <option value="counselor">Counselor</option>
                <option value="ngo">NGO Worker</option>
                <option value="other">Other</option>
              </select>
            </div>
            <button class="btn btn-primary" id="ec-add-btn" style="padding: 10px 20px;">Add</button>
          </div>
        </div>
      </div>

      ${contacts.length === 0 ? `
        <div class="card" style="text-align: center; padding: 32px; color: #9ca3af;">
          <p style="font-size: 0.88rem; margin-bottom: 4px;">No custom contacts yet</p>
          <p style="font-size: 0.75rem;">Add trusted people you can reach in an emergency</p>
        </div>
      ` : `
        <div class="card-grid">
          ${contacts.map((c, i) => {
            const relColor = c.relation === 'lawyer' ? '#6366f1' : c.relation === 'counselor' ? '#8b5cf6' : c.relation === 'ngo' ? '#10b981' : '#374151';
            return `
              <div class="resource-card" style="position: relative;">
                <button style="position: absolute; top: 12px; right: 12px; background: none; border: none; color: #d1d5db; cursor: pointer; font-size: 0.9rem;" onclick="window._deleteContact && window._deleteContact(${i})">✕</button>
                <div class="resource-name">${c.name}</div>
                <span style="font-size: 0.65rem; font-weight: 600; padding: 2px 8px; border-radius: 10px; background: ${relColor}10; color: ${relColor}; text-transform: uppercase;">${c.relation}</span>
                <div style="margin-top: 10px;">
                  <a href="tel:${c.phone}" class="resource-phone">${c.phone}</a>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;

    document.getElementById('save-trusted-btn')?.addEventListener('click', () => {
      const name = document.getElementById('tc-edit-name')?.value.trim();
      const phone = document.getElementById('tc-edit-phone')?.value.trim();
      const status = document.getElementById('tc-edit-status');
      const res = window.NyayaContact?.saveTrustedContact?.(name, phone);
      if (!res?.ok) {
        if (status) { status.textContent = res?.error || 'Invalid contact.'; status.style.color = '#dc2626'; }
        return;
      }
      if (status) { status.textContent = `✓ Saved trusted contact: ${res.contact.name} (${res.contact.phone})`; status.style.color = '#166534'; }
    });

    document.getElementById('ec-add-btn')?.addEventListener('click', () => {
      const name = document.getElementById('ec-name')?.value.trim();
      const phone = document.getElementById('ec-phone')?.value.trim();
      const relation = document.getElementById('ec-relation')?.value;
      if (!name || !phone) return alert('Please enter both name and phone number.');
      const contacts = getCustomContacts();
      contacts.push({ name, phone, relation });
      saveCustomContacts(contacts);
      renderTabs();
      renderMyContacts();
    });

    window._deleteContact = (idx) => {
      const contacts = getCustomContacts();
      contacts.splice(idx, 1);
      saveCustomContacts(contacts);
      renderTabs();
      renderMyContacts();
    };
  }

  renderTabs();
  renderSection();
}

function getCustomContacts() {
  try { return JSON.parse(localStorage.getItem('nyaya_emergency') || '[]'); }
  catch { return []; }
}

function saveCustomContacts(contacts) {
  localStorage.setItem('nyaya_emergency', JSON.stringify(contacts));
  window.NyayaState.customEmergency = contacts;
}
