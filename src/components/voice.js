/**
 * Web Speech API Voice Input (STT) + SpeechSynthesis Output (TTS)
 * Supports: English (en-IN), Hindi (hi-IN), Kannada (kn-IN), Tamil (ta-IN), Telugu (te-IN).
 */

export const VOICE_LANGS = [
  { code: 'en-IN', label: 'English' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'kn-IN', label: 'Kannada' },
  { code: 'ta-IN', label: 'Tamil' },
  { code: 'te-IN', label: 'Telugu' },
];

/**
 * Strip Markdown, repeated dashes, table pipes, and formatting symbols
 * so Web Speech API reads natural spoken sentences instead of "dash dash" or "asterisk".
 */
export function cleanTextForSpeech(raw) {
  return String(raw || '')
    // Remove code blocks and inline code backticks
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    // Convert markdown links [text](url) -> text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Remove markdown table separator rows like |---|---|
    .replace(/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/gm, ' ')
    // Replace table pipes with pauses
    .replace(/\|+/g, ', ')
    // Remove horizontal rules (---, ***, ___)
    .replace(/^\s*[-*_]{2,}\s*$/gm, '. ')
    // Remove heading markers (###, ##, #) and blockquotes (>)
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    // Remove bold/italic markers
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/[*_~]+/g, '')
    // Remove leading list bullets (-, •)
    .replace(/^\s*[-•]\s+/gm, '')
    // Replace double/em/en dashes with a natural comma pause
    .replace(/\s*(?:--+|—|–)\s*/g, ', ')
    // Turn line breaks into sentence pauses
    .replace(/\n+/g, '. ')
    // Collapse duplicate punctuation and whitespace
    .replace(/([.,!?])\s*[.,!?]+/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function attachVoiceControls(containerId, targetInputId, { showSpeak = false, getSpeakText = null } = {}) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

  container.innerHTML = `
    <select id="${containerId}-lang" style="padding:5px 8px;border:1px solid #e5e7eb;border-radius:8px;font-size:0.72rem;background:#fff;color:#374151;font-family:inherit;">
      ${VOICE_LANGS.map((l) => `<option value="${l.code}">${l.label}</option>`).join('')}
    </select>
    <button type="button" id="${containerId}-mic" class="btn btn-secondary" style="font-size:0.72rem;padding:5px 10px;">
      🎙️ Speak
    </button>
    ${showSpeak ? `<button type="button" id="${containerId}-tts" class="btn btn-secondary" style="font-size:0.72rem;padding:5px 10px;">🔊 Listen</button>` : ''}
    <span id="${containerId}-status" style="font-size:0.68rem;color:#6b7280;"></span>
  `;

  let recognition = null;
  let listening = false;
  const micBtn = document.getElementById(`${containerId}-mic`);
  const langSel = document.getElementById(`${containerId}-lang`);
  const statusEl = document.getElementById(`${containerId}-status`);

  micBtn?.addEventListener('click', () => {
    if (!SpeechRec) {
      if (statusEl) statusEl.textContent = 'Voice input requires Chrome or Edge.';
      return;
    }
    if (listening && recognition) {
      recognition.stop();
      return;
    }
    try {
      recognition = new SpeechRec();
      recognition.lang = langSel?.value || 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      listening = true;
      micBtn.textContent = '⏹ Stop';
      if (statusEl) statusEl.textContent = 'Listening...';

      recognition.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript || '';
        const input = document.getElementById(targetInputId);
        if (input && transcript) {
          input.value = input.value ? `${input.value} ${transcript}` : transcript;
          input.focus();
        }
        if (statusEl) statusEl.textContent = '';
      };
      recognition.onend = () => {
        listening = false;
        micBtn.textContent = '🎙️ Speak';
        if (statusEl && statusEl.textContent === 'Listening...') statusEl.textContent = '';
      };
      recognition.onerror = (e) => {
        listening = false;
        micBtn.textContent = '🎙️ Speak';
        if (statusEl) {
          statusEl.textContent = e.error === 'not-allowed'
            ? 'Microphone permission denied.'
            : e.error === 'no-speech'
            ? 'No speech detected.'
            : `Voice error: ${e.error}`;
        }
      };
      recognition.start();
    } catch (err) {
      listening = false;
      micBtn.textContent = '🎙️ Speak';
      if (statusEl) statusEl.textContent = `Voice unavailable: ${err.message}`;
    }
  });

  if (showSpeak) {
    const ttsBtn = document.getElementById(`${containerId}-tts`);
    ttsBtn?.addEventListener('click', () => {
      if (!window.speechSynthesis) {
        if (statusEl) statusEl.textContent = 'Text-to-speech not supported in this browser.';
        return;
      }
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
        ttsBtn.textContent = '🔊 Listen';
        if (statusEl) statusEl.textContent = '';
        return;
      }
      const rawText = getSpeakText ? getSpeakText() : '';
      const text = cleanTextForSpeech(rawText);
      if (!text) {
        if (statusEl) statusEl.textContent = 'Send a message first to listen to the reply.';
        return;
      }

      // Reset stuck speech queue on Windows/Chrome before speaking
      window.speechSynthesis.cancel();
      const targetLang = langSel?.value || 'en-IN';
      const utter = new SpeechSynthesisUtterance(text.slice(0, 2000));
      utter.lang = targetLang;
      const voices = window.speechSynthesis.getVoices() || [];
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.split('-')[0].toLowerCase()));
      if (matchedVoice) utter.voice = matchedVoice;

      utter.onend = () => {
        ttsBtn.textContent = '🔊 Listen';
        if (statusEl) statusEl.textContent = '';
      };
      utter.onerror = () => {
        ttsBtn.textContent = '🔊 Listen';
        if (statusEl) statusEl.textContent = 'Could not play audio.';
      };
      ttsBtn.textContent = '⏹ Mute';
      if (statusEl) statusEl.textContent = 'Speaking...';
      window.speechSynthesis.speak(utter);
    });
  }
}

