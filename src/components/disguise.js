/**
 * Disguise Mode (Calculator / Quick Notes) + Triple-Esc & Shake Quick Exit.
 */

let disguised = false;
let originalTitle = document.title;

export function quickExit() {
  localStorage.clear();
  sessionStorage.clear();
  window.location.replace('https://www.google.com');
}

export function initQuickExitGestures() {
  // Triple-Esc within 1.5 seconds
  let escTimes = [];
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const now = Date.now();
      escTimes = escTimes.filter((t) => now - t < 1500);
      escTimes.push(now);
      if (escTimes.length >= 3) quickExit();
    }
  });

  // DeviceMotion shake detection
  let lastShake = 0;
  window.addEventListener('devicemotion', (e) => {
    const acc = e.accelerationIncludingGravity;
    if (!acc) return;
    const magnitude = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
    if (magnitude > 42 && Date.now() - lastShake > 1000) {
      lastShake = Date.now();
      quickExit();
    }
  });
}

export function toggleDisguiseMode() {
  disguised = !disguised;
  const existing = document.getElementById('disguise-overlay');

  if (!disguised) {
    document.title = originalTitle;
    if (existing) existing.remove();
    return;
  }

  originalTitle = document.title;
  document.title = 'QuickCalc — Daily Notes';

  const overlay = document.createElement('div');
  overlay.id = 'disguise-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#f3f4f6;display:flex;align-items:center;justify-content:center;padding:24px;font-family:Inter,system-ui,sans-serif;';
  overlay.innerHTML = `
    <div style="background:#fff;border:1px solid #e5e7eb;border-radius:16px;max-width:420px;width:100%;padding:24px;box-shadow:0 10px 30px rgba(0,0,0,0.06);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <strong style="font-size:1rem;color:#111827;">QuickCalc & Notes</strong>
        <button id="disguise-return-btn" style="background:#f3f4f6;border:1px solid #e5e7eb;border-radius:8px;padding:4px 10px;font-size:0.72rem;cursor:pointer;color:#6b7280;">Return</button>
      </div>
      <input id="calc-display" readonly value="0" style="width:100%;padding:12px;font-size:1.4rem;text-align:right;border:1px solid #e5e7eb;border-radius:10px;margin-bottom:10px;font-weight:700;background:#fafafa;" />
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:16px;" id="calc-keys">
        ${['7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+','C'].map(k =>
          `<button data-key="${k}" style="padding:10px;border-radius:8px;border:1px solid #e5e7eb;background:${k==='='?'#111827':'#fff'};color:${k==='='?'#fff':'#111827'};font-weight:700;cursor:pointer;">${k}</button>`
        ).join('')}
      </div>
      <label style="font-size:0.72rem;font-weight:600;color:#6b7280;display:block;margin-bottom:4px;">Grocery / Daily Notes</label>
      <textarea rows="3" style="width:100%;padding:10px;border:1px solid #e5e7eb;border-radius:10px;font-family:inherit;font-size:0.82rem;" placeholder="Milk, rice, electricity bill..."></textarea>
    </div>
  `;

  document.body.appendChild(overlay);
  document.getElementById('disguise-return-btn')?.addEventListener('click', toggleDisguiseMode);

  let expr = '';
  const disp = document.getElementById('calc-display');
  overlay.querySelectorAll('[data-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.key;
      if (k === 'C') { expr = ''; disp.value = '0'; return; }
      if (k === '=') {
        try {
          // Safe arithmetic eval for digits and + - * / .
          if (/^[0-9+\-*/.() ]+$/.test(expr)) {
            expr = String(Function(`"use strict";return (${expr})`)());
            disp.value = expr;
          }
        } catch { disp.value = 'Error'; expr = ''; }
        return;
      }
      expr += k;
      disp.value = expr;
    });
  });
}

