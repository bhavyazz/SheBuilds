import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import { smsRouter, getSmsMetrics, detectScriptLanguage, buildSectionFallback } from '../routes/sms.js';
import { buildRagContext } from '../utils/rag.js';

const OLD_GENERIC_FALLBACK = 'Call NALSA 15100 or Women Helpline 181 for free legal aid. Info only.';

const TEST_MESSAGES = [
  { body: 'What are my rights for workplace harassment?', expectedLang: 'English', isEmergency: false, expectPattern: /POSH|Section\s*(4|9|12|75)/i },
  { body: 'Can I get maintenance from my husband if we are separated?', expectedLang: 'English', isEmergency: false, expectPattern: /BNSS.*144|Section\s*144/i },
  { body: 'What is the punishment for dowry demand?', expectedLang: 'English', isEmergency: false, expectPattern: /Dowry Prohibition|Section\s*3|Section\s*4|BNS.*80|BNS.*85/i },
  { body: 'मुझे कार्यस्थल पर उत्पीड़न के बारे में बताइए', expectedLang: 'Hindi', isEmergency: false, expectPattern: /POSH|Section\s*(4|9|12)|धारा\s*(4|9|12)|कार्यस्थल|आंतरिक समिति/i },
  { body: 'ನನ್ನ ಹಕ್ಕುಗಳ ಬಗ್ಗೆ ಹೇಳಿ', expectedLang: 'Kannada', isEmergency: false, expectPattern: null },
  { body: 'Help he is hitting me', expectedLang: 'English', isEmergency: true, expectPattern: /112/ },
];

function unescapeXml(str) {
  return String(str || '')
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function extractTwimlMessage(xml) {
  const m = String(xml || '').match(/<Message>([\s\S]*?)<\/Message>/i);
  return m ? unescapeXml(m[1]).trim() : '';
}

function signTwilio(url, params, authToken) {
  const sortedKeys = Object.keys(params).sort();
  let dataStr = url;
  for (const k of sortedKeys) {
    dataStr += k + String(params[k] ?? '');
  }
  return crypto.createHmac('sha1', authToken).update(dataStr, 'utf-8').digest('base64');
}

async function main() {
  if (!process.env.TWILIO_AUTH_TOKEN) {
    process.env.TWILIO_AUTH_TOKEN = 'test_twilio_auth_token_for_local_eval';
  }
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  let server = null;
  let webhookUrl = process.env.SMS_TEST_URL || 'http://127.0.0.1:3001/api/sms/webhook';
  let usingLiveServer = false;

  if (process.env.SMS_TEST_LOCAL !== '1') {
    try {
      const health = await fetch('http://127.0.0.1:3001/api/health');
      if (health.ok) usingLiveServer = true;
    } catch {}
  }

  if (!usingLiveServer) {
    const app = express();
    app.use('/api/sms', smsRouter);
    server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const { port } = server.address();
    webhookUrl = `http://127.0.0.1:${port}/api/sms/webhook`;
  }

  let failed = 0;
  console.log(`\n=== NyayaSahaya SMS Webhook Test (${usingLiveServer ? 'Live Server :3001' : 'Local Express'}) ===\n`);

  try {
    for (let i = 0; i < TEST_MESSAGES.length; i++) {
      const tc = TEST_MESSAGES[i];
      const params = {
        Body: tc.body,
        From: `+91990000000${i}`, // unique synthetic test number per case
      };
      const sig = signTwilio(webhookUrl, params, authToken);

      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'X-Twilio-Signature': sig,
        },
        body: new URLSearchParams(params).toString(),
      });

      const rawXml = await res.text();
      const reply = extractTwimlMessage(rawXml);
      const metrics = getSmsMetrics(reply);
      const maxAllowed = tc.isEmergency
        ? (tc.expectedLang === 'English' ? 160 : 210)
        : (tc.expectedLang === 'English' ? 480 : 210);

      const errors = [];
      if (res.status !== 200) errors.push(`HTTP ${res.status}`);
      if (!reply) errors.push('Empty TwiML reply');
      if (!tc.isEmergency && reply === OLD_GENERIC_FALLBACK) errors.push('Returned generic fallback');
      if (!tc.isEmergency && /not in context|do not cover|does not specify|जानकारी नहीं है|ಮಾಹಿತಿ ಇಲ್ಲ/i.test(reply)) {
        errors.push('Returned not-in-context despite matching corpus sections');
      }
      if (tc.expectPattern && !tc.expectPattern.test(reply)) {
        errors.push(`Missing expected legal reference (${tc.expectPattern})`);
      }
      if (metrics.length > maxAllowed) errors.push(`Length ${metrics.length} > ${maxAllowed}`);
      if (tc.expectedLang !== 'English') {
        const replyLang = detectScriptLanguage(reply);
        if (replyLang === 'English') errors.push(`Expected ${tc.expectedLang} script, got English`);
      }

      const status = errors.length === 0 ? 'PASS' : `FAIL (${errors.join('; ')})`;
      if (errors.length > 0) failed++;

      console.log(`[${i + 1}] ${status}`);
      console.log(`    Input (${tc.expectedLang}): ${tc.body}`);
      console.log(`    Reply (${metrics.length} chars, ${metrics.segments} ${metrics.isUnicode ? 'Unicode' : 'GSM'} segment(s)): ${reply}\n`);
    }
    // Verify Hindi model-down fallback (with hits & with empty hits)
    const { hits: hiHits } = buildRagContext('workplace sexual harassment POSH', 3);
    const hiSectionFallback = buildSectionFallback(hiHits, 210, 'Hindi');
    const hiEmptyFallback = buildSectionFallback([], 210, 'Hindi');
    const hiOk = detectScriptLanguage(hiSectionFallback) === 'Hindi' && detectScriptLanguage(hiEmptyFallback) === 'Hindi' && hiEmptyFallback.includes('15100');
    console.log(`[7] ${hiOk ? 'PASS' : 'FAIL'} (Hindi model-down fallback)`);
    console.log(`    With RAG hit (${hiSectionFallback.length} chars): ${hiSectionFallback}`);
    console.log(`    Empty RAG    (${hiEmptyFallback.length} chars): ${hiEmptyFallback}\n`);
    if (!hiOk) failed++;
  } finally {
    if (server) server.close();
  }

  if (failed > 0) {
    console.error(`SMS test suite failed: ${failed}/${TEST_MESSAGES.length} case(s) failed.`);
    process.exit(1);
  }
  console.log(`All ${TEST_MESSAGES.length}/${TEST_MESSAGES.length} SMS test cases passed.\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
