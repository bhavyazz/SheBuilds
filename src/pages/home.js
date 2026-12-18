export function renderHome(root) {
  root.innerHTML = `
    <div class="fade-in" style="min-height: 100vh; display: flex; flex-direction: column;">
      <main style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 40px 24px;">
        <div style="max-width: 640px; width: 100%;">
          <div style="text-align: center; margin-bottom: 32px;">
            <div class="hero-badge">Free / Anonymous / No Login Required</div>
            <h1 style="font-size: 2.8rem; font-weight: 900; letter-spacing: -1.5px; line-height: 1.05; margin-bottom: 16px;">
              Know your rights.<br/>
              <span style="color: #9ca3af;">Take your power back.</span>
            </h1>
            <p style="font-size: 0.95rem; color: #6b7280; max-width: 460px; margin: 0 auto 28px; line-height: 1.6;">
              AI-powered legal intelligence platform for women in India. Describe your situation — get rights, steps, and resources in plain language.
            </p>
            <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
              <button class="btn btn-primary" onclick="navigateTo('chat')" style="padding: 12px 28px;">Start Chatting</button>
              <button class="btn btn-secondary" onclick="navigateTo('agents')">Analyze My Case</button>
            </div>
          </div>

          <div style="text-align: center; margin-top: 20px;">
            <p style="font-size: 0.72rem; color: #9ca3af; margin-bottom: 10px;">Common situations:</p>
            <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 6px;">
              ${['My husband is abusive','Harassed at workplace','Property rights as daughter','Want to file for divorce','Private photos shared online','Dowry demands from in-laws'].map(t => `
                <button class="topic-pill" onclick="navigateTo('chat')">${t}</button>
              `).join('')}
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 48px;">
            <div class="feature-card" onclick="navigateTo('chat')" style="text-align: left;">
              <div class="feature-icon-box">C</div>
              <h3 style="font-size: 0.82rem; font-weight: 700; margin-bottom: 3px;">AI Legal Chat</h3>
              <p style="font-size: 0.72rem; color: #6b7280; line-height: 1.5;">Plain-language legal guidance with step-by-step action plans</p>
            </div>
            <div class="feature-card" onclick="navigateTo('agents')" style="text-align: left;">
              <div class="feature-icon-box">A</div>
              <h3 style="font-size: 0.82rem; font-weight: 700; margin-bottom: 3px;">Case Intelligence</h3>
              <p style="font-size: 0.72rem; color: #6b7280; line-height: 1.5;">Upload documents, analyze risk, find precedents</p>
            </div>
            <div class="feature-card" onclick="navigateTo('deploy-agents')" style="text-align: left;">
              <div class="feature-icon-box">D</div>
              <h3 style="font-size: 0.82rem; font-weight: 700; margin-bottom: 3px;">Deploy Agents</h3>
              <p style="font-size: 0.72rem; color: #6b7280; line-height: 1.5;">6 expert AI agents debate your case from every angle</p>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 12px;">
            <div class="feature-card" onclick="navigateTo('rights')" style="text-align: left;">
              <div class="feature-icon-box" style="background: #059669;">R</div>
              <h3 style="font-size: 0.78rem; font-weight: 700; margin-bottom: 2px;">Know Rights</h3>
              <p style="font-size: 0.68rem; color: #6b7280;">7 legal domains</p>
            </div>
            <div class="feature-card" onclick="navigateTo('drafts')" style="text-align: left;">
              <div class="feature-icon-box" style="background: #d97706;">G</div>
              <h3 style="font-size: 0.78rem; font-weight: 700; margin-bottom: 2px;">Draft Docs</h3>
              <p style="font-size: 0.68rem; color: #6b7280;">Generate complaints</p>
            </div>
            <div class="feature-card" onclick="navigateTo('translate')" style="text-align: left;">
              <div class="feature-icon-box" style="background: #6366f1;">T</div>
              <h3 style="font-size: 0.78rem; font-weight: 700; margin-bottom: 2px;">Translator</h3>
              <p style="font-size: 0.68rem; color: #6b7280;">12 Indian languages</p>
            </div>
            <div class="feature-card" onclick="navigateTo('myths')" style="text-align: left;">
              <div class="feature-icon-box" style="background: #8b5cf6;">M</div>
              <h3 style="font-size: 0.78rem; font-weight: 700; margin-bottom: 2px;">Myth Buster</h3>
              <p style="font-size: 0.68rem; color: #6b7280;">Legal myths debunked</p>
            </div>
          </div>
          <div id="home-sms-card" class="card" style="display:none;padding:18px;margin-top:16px;text-align:left;border-left:4px solid #059669;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <div>
                <p style="font-size:0.65rem;font-weight:800;text-transform:uppercase;color:#059669;margin-bottom:2px;">Offline SMS Helpline (No Internet Needed)</p>
                <h3 style="font-size:0.95rem;font-weight:800;color:#111827;">Text us: <a id="home-sms-number" href="#" style="color:#059669;text-decoration:none;"></a></h3>
                <p style="font-size:0.74rem;color:#4b5563;margin-top:3px;">Text your question or &ldquo;HELP&rdquo; from any basic phone (English, Hindi, Kannada, Tamil, or Telugu) for instant emergency numbers or legal guidance.</p>
              </div>
            </div>
          </div>

          <div id="home-metrics-panel" class="card" style="padding:18px;margin-top:16px;text-align:left;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
              <h3 style="font-size:0.85rem;font-weight:800;color:#111827;">Impact &amp; Accuracy</h3>
              <span id="home-eval-date" style="font-size:0.68rem;color:#6b7280;">Loading...</span>
            </div>
            <div id="home-eval-body" style="font-size:0.78rem;color:#6b7280;">Loading evaluation metrics...</div>
          </div>
        </div>
      </main>

      <div style="padding: 16px 24px; border-top: 1px solid #f3f4f6; text-align: center; background: #fff;">
        <p style="font-size: 0.72rem; color: #9ca3af; margin-bottom: 8px;">In immediate danger?</p>
        <div style="display: flex; gap: 8px; justify-content: center; flex-wrap: wrap;">
          <a href="tel:112" class="emergency-contact-btn">Police: 112</a>
          <a href="tel:181" class="emergency-contact-btn">Women's Helpline: 181</a>
          <a href="tel:14490" class="emergency-contact-btn">NCW: 14490</a>
          <a href="tel:15100" class="emergency-contact-btn">NALSA: 15100</a>
        </div>
      </div>

      <footer style="padding: 12px; text-align: center; border-top: 1px solid #f3f4f6;">
        <p style="font-size: 0.68rem; color: #d1d5db;">Powered by Groq / Multi-Agent AI / Privacy First</p>
      </footer>
    </div>
  `;

  loadHomeMetrics();
  loadHomeSmsCard();
}

async function loadHomeSmsCard() {
  const card = document.getElementById('home-sms-card');
  const numLink = document.getElementById('home-sms-number');
  if (!card || !numLink) return;
  try {
    const res = await fetch('/api/data/sms-config');
    const data = await res.json();
    if (data?.smsNumber) {
      numLink.textContent = data.smsNumber;
      numLink.href = `sms:${data.smsNumber}`;
      card.style.display = 'block';
    }
  } catch {}
}

async function loadHomeMetrics() {
  const bodyEl = document.getElementById('home-eval-body');
  const dateEl = document.getElementById('home-eval-date');
  if (!bodyEl) return;

  try {
    const res = await fetch('/api/data/eval');
    const data = await res.json();
    if (!data.rows || data.rows.length === 0) {
      if (dateEl) dateEl.textContent = 'Not yet run';
      bodyEl.innerHTML = 'Run <code>npm run eval</code> to populate evaluation metrics.';
      return;
    }
    if (dateEl) {
      dateEl.textContent = data.generated_at
        ? `Last eval: ${new Date(data.generated_at).toLocaleString()}`
        : `${data.total_cases} scenarios`;
    }
    bodyEl.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
        <div style="padding:10px;background:#f0fdf4;border-radius:10px;">
          <div style="font-size:0.62rem;font-weight:700;text-transform:uppercase;color:#166534;">Emergency Recall</div>
          <div style="font-size:1.15rem;font-weight:900;color:#15803d;margin-top:2px;">${data.emergency_recall_before_pct}% → ${data.emergency_recall_after_pct}%</div>
        </div>
        <div style="padding:10px;background:#eef2ff;border-radius:10px;">
          <div style="font-size:0.62rem;font-weight:700;text-transform:uppercase;color:#4338ca;">Citations Verified</div>
          <div style="font-size:1.15rem;font-weight:900;color:#4f46e5;margin-top:2px;">${data.citations_verified_pct}%</div>
        </div>
        <div style="padding:10px;background:#f9fafb;border-radius:10px;">
          <div style="font-size:0.62rem;font-weight:700;text-transform:uppercase;color:#374151;">Path Safety</div>
          <div style="font-size:1.15rem;font-weight:900;color:#111827;margin-top:2px;">${data.paths_no_blocking_conflict_pct}%</div>
        </div>
      </div>
    `;
  } catch {
    if (dateEl) dateEl.textContent = '';
    bodyEl.innerHTML = 'Run <code>npm run eval</code> to populate evaluation metrics.';
  }
}
