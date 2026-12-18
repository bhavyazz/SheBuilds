import { Router } from 'express';
import rateLimit from 'express-rate-limit';

export const alertRouter = Router();

const alertLimiter = rateLimit({
  windowMs: 10 * 60_000, // 10 minutes
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit reached: maximum 3 emergency alerts per 10 minutes.' },
});

function normalizePhone(raw) {
  const cleaned = String(raw || '').replace(/[\s\-()]/g, '');
  if (!/^\+?[1-9]\d{7,14}$/.test(cleaned)) return null;
  return cleaned.startsWith('+') ? cleaned : `+91${cleaned.length === 10 ? cleaned : cleaned.replace(/^0+/, '')}`;
}

alertRouter.post('/send', alertLimiter, async (req, res) => {
  const { to, mapsLink } = req.body || {};

  const normalizedTo = normalizePhone(to);
  if (!normalizedTo) {
    return res.status(400).json({ error: 'Invalid trusted contact phone number format. Use E.164 (e.g. +919876543210).' });
  }

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;

  if (!sid || !token || !from) {
    return res.status(503).json({
      error: 'Alert service is not configured. Missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, or TWILIO_FROM in server environment.',
    });
  }

  const isWhatsApp = from.startsWith('whatsapp:');
  const recipient = isWhatsApp && !normalizedTo.startsWith('whatsapp:') ? `whatsapp:${normalizedTo}` : normalizedTo;
  const safeMapsLink = typeof mapsLink === 'string' && mapsLink.startsWith('https://maps.google.com/')
    ? mapsLink
    : '';

  const bodyText = safeMapsLink
    ? `EMERGENCY ALERT (NyayaSahaya): Your contact tapped "Alert my contact" and may need immediate help. Location: ${safeMapsLink} | Police: 112 | Women Helpline: 181`
    : `EMERGENCY ALERT (NyayaSahaya): Your contact tapped "Alert my contact" and may need immediate help. Location unavailable. Police: 112 | Women Helpline: 181`;

  try {
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const params = new URLSearchParams({
      To: recipient,
      From: from,
      Body: bodyText,
    });

    const twilioRes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const data = await twilioRes.json().catch(() => ({}));
    if (!twilioRes.ok) {
      return res.status(twilioRes.status).json({
        error: data?.message || `Twilio returned status ${twilioRes.status}`,
      });
    }

    // Never log phone numbers or coordinates
    res.json({ ok: true, sid: data.sid || null, status: data.status || 'queued' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reach Twilio alert service.' });
  }
});
