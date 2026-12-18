/* ═══════════════════════════════════════════════════════════════
   Chat Page — Retains case context, emoji-free, SSE streaming
   ═══════════════════════════════════════════════════════════════ */
import { renderCitationBadges } from '../components/citations.js';
import { attachVoiceControls } from '../components/voice.js';

let messages = [];
let isStreaming = false;
let contextApplied = false;

const STARTERS = [
  { text: 'My husband is being abusive and I don\'t know what to do' },
  { text: 'I\'m being sexually harassed at work by my boss' },
  { text: 'My brothers are denying me my share of family property' },
  { text: 'I want to file for divorce — what are my rights?' },
  { text: 'Someone is sharing my private photos online' },
  { text: 'My in-laws are demanding more dowry and threatening me' },
];

export function renderChat(root) {
  root.innerHTML = `<div class="chat-container" id="chat-container"></div>`;

  // If navigated from insights "Discuss with AI" button, force send context
  if (window.NyayaState?.sendToChat) {
    window.NyayaState.sendToChat = false;
    contextApplied = false;
    messages = [];
  }

  // Apply case context if available and not yet applied
  if (window.NyayaState?.caseContext && !contextApplied && messages.length === 0) {
    contextApplied = true;
    const ctx = window.NyayaState.caseContext;
    messages.push({
      role: 'user',
      content: `I've already analyzed my case. Here's the context:\n\n${ctx}\n\nPlease use this information to help me. What are my legal options?`
    });
    renderChatUI();
    streamResponse();
    return;
  }

  renderChatUI();
}

function renderChatUI() {
  const container = document.getElementById('chat-container');
  if (!container) return;

  if (!navigator.onLine) {
    container.innerHTML = `
      <div class="chat-welcome">
        <div style="padding:18px 20px;background:#fffbeb;border:1px solid #fde68a;border-radius:14px;max-width:480px;margin:0 auto 20px;">
          <h3 style="font-size:0.95rem;color:#92400e;margin-bottom:6px;">Offline Mode — AI Chat Unavailable</h3>
          <p style="font-size:0.8rem;color:#78350f;line-height:1.5;">AI legal chat requires an internet connection. Your cached rights guides and emergency helplines remain available offline.</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px;">
            <a href="tel:112" class="emergency-contact-btn">Police: 112</a>
            <a href="tel:181" class="emergency-contact-btn">Women's Helpline: 181</a>
            <a href="tel:15100" class="emergency-contact-btn">NALSA: 15100</a>
          </div>
          <button class="btn btn-secondary" onclick="navigateTo('rights')" style="margin-top:12px;font-size:0.78rem;">View Cached Rights</button>
        </div>
      </div>
    `;
    return;
  }

  if (messages.length === 0) {
    const hasContext = !!window.NyayaState?.caseContext;
    container.innerHTML = `
      <div class="chat-welcome">
        <div style="margin-bottom: 16px;">
          <div style="width: 48px; height: 48px; border-radius: 14px; background: #111827; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;">
            <span style="color: white; font-size: 0.9rem; font-weight: 800;">NS</span>
          </div>
          <h2>How can I help you?</h2>
          <p>Describe your situation in your own words. I'll identify your legal rights and guide you step by step.</p>
          ${hasContext ? `
            <div style="margin-top: 12px; padding: 12px; background: #eef2ff; border: 1px solid #c7d2fe; border-radius: 12px; max-width: 480px;">
              <p style="font-size: 0.75rem; color: #4f46e5; font-weight: 600; margin-bottom: 4px;">Case context available</p>
              <p style="font-size: 0.72rem; color: #6b7280;">Your case analysis data will be used to provide personalized guidance.</p>
              <button class="btn btn-primary" id="use-context-btn" style="margin-top: 8px; font-size: 0.78rem; padding: 8px 16px;">
                Continue with analyzed case
              </button>
            </div>
          ` : ''}
        </div>
        <div class="starter-prompts">
          ${STARTERS.map((s, i) => `
            <button class="starter-btn" data-idx="${i}">${s.text}</button>
          `).join('')}
        </div>
      </div>
      ${chatInputHTML()}
    `;
    container.querySelectorAll('.starter-btn').forEach(btn => {
      btn.addEventListener('click', () => sendMessage(STARTERS[btn.dataset.idx].text));
    });
    document.getElementById('use-context-btn')?.addEventListener('click', () => {
      contextApplied = true;
      const ctx = window.NyayaState.caseContext;
      sendMessage(`I've already analyzed my case. Here's the situation:\n\n${ctx}\n\nBased on this, what are my legal options and what should I do first?`);
    });
  } else {
    container.innerHTML = `
      <div class="chat-messages" id="chat-messages">
        ${messages.map(m => renderMessage(m)).join('')}
        ${isStreaming ? '<div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>' : ''}
      </div>
      ${chatInputHTML()}
    `;
    const msgContainer = document.getElementById('chat-messages');
    if (msgContainer) msgContainer.scrollTop = msgContainer.scrollHeight;

    document.getElementById('new-chat-btn')?.addEventListener('click', () => {
      messages = [];
      contextApplied = false;
      renderChatUI();
    });
  }

  bindInput();
  bindAlertButtons();
}

function chatInputHTML() {
  return `
    <div class="chat-input-area">
      <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap;" id="chat-voice-bar"></div>
      <div class="chat-input-wrap">
        <input type="text" class="chat-input" id="chat-input" placeholder="Describe your situation..." ${isStreaming ? 'disabled' : ''} />
        <button class="chat-send-btn" id="chat-send" ${isStreaming ? 'disabled' : ''}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg>
        </button>
      </div>
      ${messages.length > 0 ? `<div style="text-align: center; margin-top: 6px;"><button style="background: none; border: none; color: #d1d5db; font-size: 0.68rem; cursor: pointer; font-family: inherit;" id="new-chat-btn">New conversation</button></div>` : ''}
    </div>
  `;
}

function bindInput() {
  const input = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send');
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !isStreaming) {
      e.preventDefault();
      sendMessage(input.value.trim());
    }
  });
  sendBtn?.addEventListener('click', () => {
    if (!isStreaming) sendMessage(document.getElementById('chat-input')?.value.trim());
  });
  attachVoiceControls('chat-voice-bar', 'chat-input', {
    showSpeak: true,
    getSpeakText: () => {
      const last = [...messages].reverse().find((m) => m.role === 'assistant');
      return last?.content || '';
    },
  });
  input?.focus();
}

function renderEmergencyBannerHtml(emergency) {
  if (!emergency) return '';
  const contact = window.NyayaContact?.getTrustedContact?.();
  return `
    <div class="emergency-banner">
      <h3>Your safety comes first</h3>
      <div class="emergency-contacts">
        ${emergency.contacts.map(c => `<a href="tel:${c.number}" class="emergency-contact-btn">${c.name}: ${c.number}</a>`).join('')}
        <button type="button" class="alert-contact-btn" style="padding:8px 14px;border-radius:10px;border:none;background:#991b1b;color:#fff;font-size:0.78rem;font-weight:700;cursor:pointer;font-family:inherit;">
          ${contact ? `Alert ${escapeHtml(contact.name)}` : 'Alert my contact'}
        </button>
      </div>
      <div class="alert-contact-status" style="font-size:0.72rem;margin-top:6px;color:#7f1d1d;"></div>
    </div>
  `;
}

function getBrowserLocation(timeoutMs = 7000) {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60000 }
    );
  });
}

async function handleAlertContactClick(btn) {
  const banner = btn.closest('.emergency-banner');
  const statusEl = banner?.querySelector('.alert-contact-status');
  const contact = window.NyayaContact?.getTrustedContact?.();

  if (!contact) {
    if (statusEl) {
      statusEl.innerHTML = 'No trusted contact saved. Add one in <strong>Legal Aid → My Contacts</strong> or on the profile screen.';
    }
    return;
  }

  btn.disabled = true;
  const origText = btn.textContent;
  btn.textContent = 'Getting location...';
  if (statusEl) statusEl.textContent = 'Requesting your location permission...';

  const loc = await getBrowserLocation(7000);
  const mapsLink = loc ? `https://maps.google.com/?q=${loc.lat},${loc.lng}` : '';

  btn.textContent = 'Sending alert...';
  if (statusEl) statusEl.textContent = loc ? 'Sending alert with location...' : 'Location unavailable — sending alert without coordinates...';

  try {
    const res = await fetch('/api/alert/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: contact.phone, mapsLink }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    if (statusEl) statusEl.textContent = `✓ Emergency alert sent to ${contact.name}.`;
  } catch (err) {
    if (statusEl) statusEl.textContent = `Could not send alert: ${err.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = origText;
  }
}

function bindAlertButtons() {
  document.querySelectorAll('.alert-contact-btn').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => handleAlertContactClick(btn));
  });
}

function renderMessage(msg) {
  if (msg.role === 'user') {
    return `<div class="message user">${escapeHtml(msg.content)}</div>`;
  }
  const emergencyHtml = renderEmergencyBannerHtml(msg.emergency);
  return `<div class="message assistant">${emergencyHtml}<div class="msg-content">${renderMarkdown(msg.content)}</div>${msg.citations ? renderCitationBadges(msg.citations.citations) : ''}</div>`;
}

async function streamResponse() {
  const assistantMsg = { role: 'assistant', content: '', emergency: null };
  messages.push(assistantMsg);
  isStreaming = true;
  renderChatUI();

  try {
    const response = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: messages.slice(0, -1).map(m => ({ role: m.role, content: m.content })) }),
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        try {
          const data = JSON.parse(line.slice(6));
          if (data.type === 'emergency') { assistantMsg.emergency = data.data; updateLastMessage(assistantMsg); }
          else if (data.type === 'token') { assistantMsg.content += data.data; updateLastMessage(assistantMsg); }
          else if (data.type === 'citations') { assistantMsg.citations = data.data; updateLastMessage(assistantMsg); }
          else if (data.type === 'error') { assistantMsg.content += `\n\nError: ${data.data}`; updateLastMessage(assistantMsg); }
        } catch (e) {}
      }
    }
  } catch (err) {
    assistantMsg.content = `Connection error: ${err.message}. Check that the server is running.`;
    updateLastMessage(assistantMsg);
  }

  isStreaming = false;
  renderChatUI();
}

async function sendMessage(text) {
  if (!text || isStreaming) return;
  messages.push({ role: 'user', content: text });
  await streamResponse();
}

function updateLastMessage(msg) {
  const msgContainer = document.getElementById('chat-messages');
  if (!msgContainer) return;
  const allMsgs = msgContainer.querySelectorAll('.message');
  const lastMsg = allMsgs[allMsgs.length - 1];
  if (lastMsg?.classList.contains('assistant')) {
    const emergencyHtml = renderEmergencyBannerHtml(msg.emergency);
    lastMsg.innerHTML = `${emergencyHtml}<div class="msg-content">${renderMarkdown(msg.content)}</div>${msg.citations ? renderCitationBadges(msg.citations.citations) : ''}`;
    bindAlertButtons();
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }
}

function renderMarkdown(text) {
  if (!text) return '';
  let html = text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^\d+\.\s(.+)$/gm, '<li>$1</li>')
    .replace(/^[-•]\s(.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

  // Paragraph handling
  return html.split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
}

function escapeHtml(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
