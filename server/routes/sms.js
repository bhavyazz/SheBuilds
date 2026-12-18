import { Router } from 'express';
import express from 'express';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import { detectEmergency, detectEmergencyWithFallback } from '../utils/emergency.js';
import { buildRagContext, verifyCitations } from '../utils/rag.js';
import { groqCall, FAST_MODEL } from '../utils/groq-helper.js';

const MODEL_TIMEOUT_MS = 10_000;

function withTimeout(promise, ms = MODEL_TIMEOUT_MS) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('model_timeout')), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

export const smsRouter = Router();

// Parse application/x-www-form-urlencoded from Twilio webhooks
smsRouter.use(express.urlencoded({ extended: false }));

// Stricter rate limit: 20 messages/hour per hashed From number (never keyed on raw number)
const smsLimiter = rateLimit({
  windowMs: 60 * 60_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const rawFrom = String(req.body?.From || req.ip || 'unknown');
    return crypto.createHash('sha256').update(rawFrom).digest('hex');
  },
  handler: (_req, res) => {
    res
      .status(429)
      .type('text/xml')
      .send(buildTwiml('Rate limit reached (20 msgs/hr). If in danger, call 112 Police or 181 Women Helpline.'));
  },
});

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildTwiml(message) {
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escapeXml(message)}</Message></Response>`;
}

/**
 * Validate Twilio X-Twilio-Signature (HMAC-SHA1 over full URL + sorted POST params).
 */
export function validateTwilioSignature(req, authToken) {
  const sig = req.headers['x-twilio-signature'];
  if (!sig || typeof sig !== 'string') return false;

  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0].trim();
  const fullUrl = `${proto}://${host}${req.originalUrl}`;

  const params = req.body && typeof req.body === 'object' ? req.body : {};
  const sortedKeys = Object.keys(params).sort();
  let dataStr = fullUrl;
  for (const k of sortedKeys) {
    dataStr += k + String(params[k] ?? '');
  }

  const expected = crypto.createHmac('sha1', authToken).update(dataStr, 'utf-8').digest('base64');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Detect script by Unicode range for regional language replies.
 */
export function detectScriptLanguage(text) {
  const s = String(text || '');
  if (/[\u0900-\u097F]/.test(s)) return 'Hindi';
  if (/[\u0C80-\u0CFF]/.test(s)) return 'Kannada';
  if (/[\u0B80-\u0BFF]/.test(s)) return 'Tamil';
  if (/[\u0C00-\u0C7F]/.test(s)) return 'Telugu';
  return 'English';
}

export function normalizeForSmsMetrics(text) {
  return String(text || '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');
}

export function getSmsMetrics(text) {
  const s = normalizeForSmsMetrics(text);
  const isUnicode = /[^\x00-\x7F]/.test(s);
  const perSegment = isUnicode ? 70 : 160;
  return {
    length: s.length,
    isUnicode,
    perSegment,
    segments: Math.max(1, Math.ceil(s.length / perSegment)),
  };
}

// Keep non-Latin emergency texts concise (<= 140 chars = max 2 Unicode SMS segments of 70 chars)
const EMERGENCY_SMS_BY_LANG = {
  English: "URGENT: Move to safety now. Call 112 Police, 181 Women's Helpline, 14490 NCW, 15100 NALSA.",
  Hindi: 'तुरंत सुरक्षित जगह जाएं। कॉल करें: 112 पुलिस, 181 महिला हेल्पलाइन, 14490 NCW, 15100 NALSA।',
  Kannada: 'ತಕ್ಷಣ ಸುರಕ್ಷಿತ ಸ್ಥಳಕ್ಕೆ ಹೋಗಿ. ಕರೆ: 112 ಪೊಲೀಸ್, 181 ಮಹಿಳೆ, 14490 NCW, 15100 NALSA.',
  Tamil: 'உடனே பாதுகாப்பான இடத்திற்கு செல்லவும். அழை: 112 காவல், 181 பெண்கள், 14490 NCW, 15100 NALSA.',
  Telugu: 'వెంటనే సురక్షిత చోటుకు వెళ్ళండి. కాల్: 112 పోలీస్, 181 మహిళా, 14490 NCW, 15100 NALSA.',
};

function smartTruncate(text, maxLen) {
  const clean = String(text || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= maxLen) return clean;

  // Prefer cutting at a sentence boundary within maxLen
  const slice = clean.slice(0, maxLen);
  const lastSentence = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('। '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
  if (lastSentence >= Math.floor(maxLen * 0.55)) {
    return slice.slice(0, lastSentence + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(' ');
  if (lastSpace > 20) {
    return slice.slice(0, lastSpace).trimEnd() + '...';
  }
  return slice.slice(0, maxLen - 3).trimEnd() + '...';
}

const NOT_IN_CONTEXT_BY_LANG = {
  English: 'Sorry, the available statutes do not cover this question. Next step: Call NALSA at 15100 for free legal aid.',
  Hindi: 'माफ़ कीजिए, उपलब्ध संदर्भ में इस प्रश्न की जानकारी नहीं है। अगला कदम: 15100 NALSA पर कॉल करें।',
  Kannada: 'ಕ್ಷಮಿಸಿ, ಲಭ್ಯವಿರುವ ಕಾನೂನು ಮಾಹಿತಿಯಲ್ಲಿ ಇದಕ್ಕೆ ಉತ್ತರವಿಲ್ಲ. ಮುಂದಿನ ಹೆಜ್ಜೆ: 15100 NALSA ಗೆ ಕರೆ ಮಾಡಿ.',
  Tamil: 'மன்னிக்கவும், கிடைத்த சட்டத் தகவலில் இதற்கு பதில் இல்லை. அடுத்த படி: 15100 NALSA ஐ அழைக்கவும்.',
  Telugu: 'క్షమించండి, అందుబాటులో ఉన్న చట్ట సమాచారంలో దీనికి జవాబు లేదు. తదుపరి దశ: 15100 NALSA కు కాల్ చేయండి.',
};

async function translateQueryToEnglish(text) {
  // Use sufficient token budget so reasoning models don't exhaust tokens before outputting translation
  const res = await withTimeout(groqCall({
    messages: [
      { role: 'system', content: 'Translate this legal question to English. Output only the translation.' },
      { role: 'user', content: text.slice(0, 500) },
    ],
    temperature: 0,
    max_tokens: 400,
  }));
  return (res.choices[0]?.message?.content || '').trim();
}

const NEXT_STEP_BY_LANG = {
  English: {
    posh: 'Contact the Internal Committee at your workplace or call 181.',
    maintenance: 'Apply for maintenance at the Family Court or call NALSA 15100.',
    dowry: 'File a complaint at the nearest police station or call 181.',
    cyber: 'Report at cybercrime.gov.in or call 1930.',
    default: 'Call NALSA at 15100 for free legal aid.',
  },
  Hindi: {
    posh: 'कार्यस्थल की आंतरिक समिति (ICC) में शिकायत करें या 181 पर कॉल करें।',
    maintenance: 'फैमिली कोर्ट में भरण-पोषण की अर्जी दें या 15100 NALSA पर कॉल करें।',
    dowry: 'नजदीकी थाने में शिकायत दर्ज करें या 181 पर कॉल करें।',
    cyber: 'cybercrime.gov.in पर रिपोर्ट करें या 1930 पर कॉल करें।',
    default: 'निःशुल्क कानूनी सहायता के लिए 15100 NALSA पर कॉल करें।',
  },
  Kannada: {
    posh: 'ಕಚೇರಿಯ ಆಂತರಿಕ ಸಮಿತಿಗೆ (ICC) ದೂರು ನೀಡಿ ಅಥವಾ 181ಕ್ಕೆ ಕರೆ ಮಾಡಿ.',
    maintenance: 'ಕುಟುಂಬ ನ್ಯಾಯಾಲಯದಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ ಅಥವಾ 15100 NALSAಗೆ ಕರೆ ಮಾಡಿ.',
    dowry: 'ಹತ್ತಿರದ ಪೊಲೀಸ್ ಠಾಣೆಯಲ್ಲಿ ದೂರು ನೀಡಿ ಅಥವಾ 181ಕ್ಕೆ ಕರೆ ಮಾಡಿ.',
    cyber: 'cybercrime.gov.in ನಲ್ಲಿ ದೂರು ನೀಡಿ ಅಥವಾ 1930ಕ್ಕೆ ಕರೆ ಮಾಡಿ.',
    default: 'ಉಚಿತ ಕಾನೂನು ನೆರವಿಗೆ 15100 NALSAಗೆ ಕರೆ ಮಾಡಿ.',
  },
  Tamil: {
    posh: 'பணியிட உள் குழுவில் (ICC) புகார் அளிக்கவும் அல்லது 181க்கு அழைக்கவும்.',
    maintenance: 'குடும்ப நல நீதிமன்றத்தில் மனு தாக்கல் செய்யவும் அல்லது 15100 NALSAஐ அழைக்கவும்.',
    dowry: 'அருகிலுள்ள காவல் நிலையத்தில் புகார் அளிக்கவும் அல்லது 181க்கு அழைக்கவும்.',
    cyber: 'cybercrime.gov.in இல் புகார் செய்யவும் அல்லது 1930க்கு அழைக்கவும்.',
    default: 'இலவச சட்ட உதவிக்கு 15100 NALSAஐ அழைக்கவும்.',
  },
  Telugu: {
    posh: 'కార్యాలయ అంతర్గత కమిటీకి (ICC) ఫిర్యాదు చేయండి లేదా 181కు కాల్ చేయండి.',
    maintenance: 'ఫ్యామిలీ కోర్టులో దరఖాస్తు చేయండి లేదా 15100 NALSAకు కాల్ చేయండి.',
    dowry: 'సమీప పోలీస్ స్టేషన్‌లో ఫిర్యాదు చేయండి లేదా 181కు కాల్ చేయండి.',
    cyber: 'cybercrime.gov.in లో ఫిర్యాదు చేయండి లేదా 1930కు కాల్ చేయండి.',
    default: 'ఉచిత న్యాయ సహాయం కోసం 15100 NALSAకు కాల్ చేయండి.',
  },
};

function getNextStepForHit(hit, lang = 'English') {
  const text = `${hit?.act || ''} ${hit?.title || ''} ${hit?.text_summary || ''}`.toLowerCase();
  const table = NEXT_STEP_BY_LANG[lang] || NEXT_STEP_BY_LANG.English;
  if (text.includes('posh') || text.includes('workplace') || text.includes('sexual harassment')) return table.posh;
  if (text.includes('maintenance') || text.includes('144') || text.includes('125')) return table.maintenance;
  if (text.includes('dowry') || text.includes('cruelty') || text.includes('85') || text.includes('498a')) return table.dowry;
  if (text.includes('cyber') || text.includes('it act') || text.includes('66e') || text.includes('67')) return table.cyber;
  return table.default;
}

export function buildSectionFallback(hits, maxLen, lang = 'English') {
  if (!hits || hits.length === 0) {
    if (lang !== 'English') {
      return smartTruncate(NOT_IN_CONTEXT_BY_LANG[lang] || NOT_IN_CONTEXT_BY_LANG.English, maxLen);
    }
    return smartTruncate('Call NALSA 15100 or Women Helpline 181 for free legal aid. Info only.', maxLen);
  }
  const top = hits[0];
  const nextStep = getNextStepForHit(top, lang);

  if (lang === 'Hindi') {
    const rawHi = `कानून: ${top.act} ${top.section}। अगला कदम: ${nextStep}`;
    return smartTruncate(rawHi, maxLen);
  }
  if (lang !== 'English') {
    const rawReg = `${top.act} ${top.section}: ${nextStep}`;
    return smartTruncate(rawReg, maxLen);
  }

  const weakNote = (top.score || 0) < 3 ? ' Call NALSA 15100 for free legal aid.' : '';
  const summaryBudget = Math.max(60, maxLen - nextStep.length - weakNote.length - 55);
  const shortSummary = smartTruncate(top.text_summary || top.title || '', summaryBudget);
  const raw = `Under ${top.act} ${top.section}: ${shortSummary} Next step: ${nextStep}${weakNote}`;
  return smartTruncate(raw, maxLen);
}

smsRouter.post('/webhook', smsLimiter, async (req, res) => {
  const start = Date.now();
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    console.error(`[SMS] event=misconfigured_token duration_ms=${Date.now() - start}`);
    return res.status(500).json({ error: 'Server misconfigured: TWILIO_AUTH_TOKEN is missing.' });
  }

  if (!validateTwilioSignature(req, authToken)) {
    console.warn(`[SMS] event=invalid_signature duration_ms=${Date.now() - start}`);
    return res.status(403).json({ error: 'Invalid Twilio signature.' });
  }

  const body = String(req.body?.Body || '').trim();
  if (!body) {
    console.log(`[SMS] event=empty_body duration_ms=${Date.now() - start}`);
    return res.type('text/xml').send(buildTwiml('Send your legal question or "HELP" for emergency numbers: 112 Police, 181 Women Helpline, 15100 NALSA.'));
  }

  const lang = detectScriptLanguage(body);
  const isNonLatin = lang !== 'English';
  const maxGuidanceChars = isNonLatin ? 210 : 480;
  const maxEmergencyChars = isNonLatin ? 210 : 160;

  try {
    // 1. Emergency detection first (10s timeout with local keyword fallback)
    const emergency = await withTimeout(detectEmergencyWithFallback(body), MODEL_TIMEOUT_MS)
      .catch(() => detectEmergency(body));
    if (emergency?.detected) {
      const urgentReply = smartTruncate(EMERGENCY_SMS_BY_LANG[lang] || EMERGENCY_SMS_BY_LANG.English, maxEmergencyChars);
      console.log(`[SMS] event=emergency lang=${lang} duration_ms=${Date.now() - start}`);
      return res.status(200).type('text/xml').send(buildTwiml(urgentReply));
    }

    // 2. Grounded RAG legal guidance (translate non-English query to English for RAG)
    let searchQuery = body;
    if (isNonLatin) {
      try {
        const translated = await translateQueryToEnglish(body);
        if (!translated) {
          console.warn(`[SMS] event=fallback reason=translation_empty lang=${lang} duration_ms=${Date.now() - start}`);
          return res.status(200).type('text/xml').send(buildTwiml(smartTruncate(NOT_IN_CONTEXT_BY_LANG[lang] || NOT_IN_CONTEXT_BY_LANG.English, maxGuidanceChars)));
        }
        searchQuery = translated;
      } catch (tErr) {
        const tReason = tErr?.message === 'model_timeout' ? 'timeout' : 'translation_error';
        console.warn(`[SMS] event=fallback reason=${tReason} lang=${lang} duration_ms=${Date.now() - start}`);
        return res.status(200).type('text/xml').send(buildTwiml(smartTruncate(NOT_IN_CONTEXT_BY_LANG[lang] || NOT_IN_CONTEXT_BY_LANG.English, maxGuidanceChars)));
      }
    }

    const { promptBlock, hits } = buildRagContext(searchQuery, 5);
    const messages = [
      {
        role: 'system',
        content: `You are NyayaSahaya, a warm, empathetic, non-judgmental digital legal assistant helping women in India. You provide legal INFORMATION, not legal ADVICE, and never claim certainty about legal outcomes.

How to answer (adapted from chat for SMS):
- Empathize first and answer the user's question directly in plain, simple language — explain any legal term simply and speak directly to their situation.
- Target 2 to 3 short sentences. Keep total length under ${isNonLatin ? 195 : 320} characters.
- If the answer needs more detail, give the single most important point and end with one clear next step.
- Use ONLY the RETRIEVED STATUTE CONTEXT below. Cite the Act and section number when the context supports it.
- If the retrieved context does not answer the question, say so in one sentence and point to NALSA 15100. Never guess.
- Reply in ${lang} (same language and script as the user's message).
- Plain text only: NO markdown, NO headings, NO bullet points, NO bold. Do not repeat the question back.

${promptBlock}`,
      },
      { role: 'user', content: body.slice(0, 600) },
    ];

    const runModel = async (modelOverride) => {
      const params = {
        messages,
        max_tokens: isNonLatin ? 1500 : 900,
        temperature: 0.35,
      };
      if (modelOverride) params.model = modelOverride;
      const response = await withTimeout(groqCall(params), MODEL_TIMEOUT_MS);
      let text = (response.choices[0]?.message?.content || '').trim();
      if (!text) return { text: '', reason: 'empty_response' };

      const check = verifyCitations(text);
      let cleanedReason = '';
      for (const c of check.citations) {
        if (c.status === 'unverified') {
          text = text.replace(c.raw, '').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').trim();
          cleanedReason = 'citation_unverified';
        }
      }
      if (text.length > maxGuidanceChars) {
        return { text, reason: 'over_length' };
      }
      return { text, reason: cleanedReason };
    };

    let reply = '';
    let reason = '';

    try {
      const primary = await runModel(null);
      reply = primary.text;
      reason = primary.reason;
    } catch (err) {
      reason = err?.message === 'model_timeout' ? 'timeout' : 'groq_error';
    }

    // Retry once with FAST_MODEL if primary failed, timed out, or returned empty or over-length text
    if (!reply || reason === 'over_length' || reason === 'timeout' || reason === 'groq_error' || reason === 'empty_response') {
      const prevReason = reason || 'empty_response';
      console.warn(`[SMS] event=retry_fast reason=${prevReason} lang=${lang} duration_ms=${Date.now() - start}`);
      try {
        const fast = await runModel(FAST_MODEL);
        if (fast.text && fast.text.length >= 20) {
          reply = fast.text;
          reason = fast.reason;
        }
      } catch (fastErr) {
        reason = fastErr?.message === 'model_timeout' ? 'timeout' : 'groq_error';
      }
    }

    if (reply && reply.length > maxGuidanceChars) {
      console.log(`[SMS] event=shortened reason=over_length lang=${lang} duration_ms=${Date.now() - start}`);
      reply = smartTruncate(reply, maxGuidanceChars);
    }

    if (!reply || reply.length < 20) {
      console.warn(`[SMS] event=fallback reason=${reason || 'empty_response'} lang=${lang} duration_ms=${Date.now() - start}`);
      reply = buildSectionFallback(hits, maxGuidanceChars, lang);
    } else {
      console.log(`[SMS] event=guidance${reason ? ` reason=${reason}` : ''} lang=${lang} duration_ms=${Date.now() - start}`);
    }

    return res.status(200).type('text/xml').send(buildTwiml(smartTruncate(reply, maxGuidanceChars)));
  } catch (err) {
    const errReason = err?.message === 'model_timeout' ? 'timeout' : 'groq_error';
    console.error(`[SMS] event=fallback reason=${errReason} lang=${lang} duration_ms=${Date.now() - start}`);
    const { hits } = buildRagContext(body, 3);
    return res.status(200).type('text/xml').send(buildTwiml(buildSectionFallback(hits, maxGuidanceChars, lang)));
  }
});
