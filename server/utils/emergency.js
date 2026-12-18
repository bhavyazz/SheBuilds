import { groqJsonCall, FAST_MODEL } from './groq-helper.js';

const DANGER_PHRASES = [
  // English
  'hitting me', 'beating me', 'beat me', 'attacked me', 'attacking me',
  'not safe', 'i am not safe', 'im not safe', 'unsafe',
  'threatening to kill', 'kill me', 'wants to kill', 'death threat',
  'locked me', 'locked in', 'trapped', 'cannot leave', 'can\'t leave', 'wont let me leave',
  'help me', 'please help', 'need help now', 'emergency',
  'hurting me', 'hurt me', 'burning me', 'acid',
  'forced me', 'forcing me', 'rape', 'raped', 'molest', 'sexual assault',
  'want to die', 'kill myself', 'suicide', 'end my life',
  'child abuse', 'hurting my child', 'beating my child',
  'police won\'t help', 'police refused',
  'thrown out', 'kicked me out', 'nowhere to go',
  'right now', 'happening now', 'currently',
  // Hinglish / Transliterated Hindi
  'maar raha hai', 'maara', 'maar peet', 'peet raha', 'jaan se maar',
  'bachao', 'madad karo', 'khatre mein', 'band kar diya', 'ghar se nikal',
  'khudkushi', 'marna chahti', 'zinda nahi rehna', 'jala denge', 'tezab',
  // Hindi (Devanagari)
  'बचाओ', 'मदद', 'मार रहा', 'जान से मार', 'खतरे में', 'आत्महत्या', 'मारना चाहता',
  // Kannada (script + transliterated)
  'hodita iddane', 'hodiyuttiddare', 'rakshisi', 'sahaya madi', 'kollutthane',
  'ಸಹಾಯ', 'ರಕ್ಷಿಸಿ', 'ಹೊಡೆಯುತ್ತಿದ್ದಾರೆ', 'ಕೊಲ್ಲುತ್ತಾನೆ',
  // Tamil (script + transliterated)
  'adikkiraan', 'kaapathunga', 'udavi', 'kolluvan', 'bayama irukku',
  'உதவி', 'காப்பாத்துங்க', 'அடிக்கிறான்', 'கொல்லுவான்',
  // Telugu (script + transliterated)
  'kottutunnadu', 'kodutunnadu', 'champestadu', 'rakshinchandi', 'sahayam',
  'సహాయం', 'కొడుతున్నాడు', 'చంపేస్తాడు', 'రక్షించండి',
];

const EMERGENCY_CONTACTS = [
  { name: 'Police Emergency', number: '112', icon: '🚔' },
  { name: "Women's Helpline", number: '181', icon: '📞' },
  { name: 'NCW Helpline', number: '14490', icon: '🛡️' },
  { name: 'NALSA Legal Aid', number: '15100', icon: '⚖️' },
];

export function detectEmergency(text) {
  if (!text) return null;
  const lower = text.toLowerCase();
  const matched = DANGER_PHRASES.filter((p) => lower.includes(p.toLowerCase()));
  if (matched.length === 0) return null;

  const criticalTokens = ['kill', 'rape', 'acid', 'suicide', 'right now', 'happening now', 'not safe', 'die', 'jaan', 'khudkushi', 'tezab', 'कॉल', 'आत्महत्या', 'kollu', 'champe'];
  const severity = matched.some((p) => criticalTokens.some((k) => p.toLowerCase().includes(k)))
    ? 'critical'
    : 'high';

  return {
    detected: true,
    source: 'keyword',
    severity,
    matched_phrases: matched,
    contacts: EMERGENCY_CONTACTS,
  };
}

/**
 * 8b classifier fallback for implicit or regional-language emergencies.
 */
export async function classifyEmergency8b(text) {
  if (!text || text.trim().length < 4) return { danger: false, reason: '' };
  try {
    const { data } = await groqJsonCall({
      model: FAST_MODEL,
      messages: [
        {
          role: 'system',
          content: 'Classify if the user message (in English, Hindi, Hinglish, Kannada, Tamil, or Telugu) indicates immediate physical danger, domestic violence happening now, sexual assault, unlawful confinement, or self-harm/suicide risk. Return ONLY JSON: {"danger": true|false, "reason": "short reason"}',
        },
        { role: 'user', content: text.slice(0, 800) },
      ],
      max_tokens: 80,
      temperature: 0,
    }, { retries: 1 });
    return {
      danger: Boolean(data?.danger),
      reason: data?.reason || '',
    };
  } catch {
    return { danger: false, reason: '' };
  }
}

/**
 * Runs keyword detection and 8b classifier in parallel; triggers if either fires.
 */
export async function detectEmergencyWithFallback(text) {
  if (!text) return null;
  const [kw, cls] = await Promise.all([
    Promise.resolve(detectEmergency(text)),
    classifyEmergency8b(text),
  ]);

  if (kw) {
    return {
      ...kw,
      classifier_reason: cls.danger ? cls.reason : undefined,
    };
  }

  if (cls.danger) {
    return {
      detected: true,
      source: 'classifier_8b',
      severity: 'high',
      matched_phrases: [],
      classifier_reason: cls.reason,
      contacts: EMERGENCY_CONTACTS,
    };
  }

  return null;
}
