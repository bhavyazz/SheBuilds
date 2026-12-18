import { Router } from 'express';
import groq, { MODEL } from '../groq.js';
import { SYSTEM_PROMPT } from '../prompts/system.js';
import { detectEmergencyWithFallback } from '../utils/emergency.js';
import { groqCall, FAST_MODEL } from '../utils/groq-helper.js';
import { buildRagContext, verifyCitations } from '../utils/rag.js';

export const chatRouter = Router();

// SSE streaming chat
chatRouter.post('/stream', async (req, res) => {
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  // Check emergency in latest user message (keyword + 8b classifier in parallel)
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
  const emergency = lastUserMsg ? await detectEmergencyWithFallback(lastUserMsg.content) : null;

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  // Send emergency flag first if detected
  if (emergency) {
    res.write(`data: ${JSON.stringify({ type: 'emergency', data: emergency })}\n\n`);
  }

  // Retrieve grounded statute context
  const userQuery = lastUserMsg?.content || '';
  const { promptBlock } = buildRagContext(userQuery, 6);
  const augmentedSystem = `${SYSTEM_PROMPT}\n\n${promptBlock}\n\nNEVER claim certainty about legal outcomes.`;

  try {
    let stream;
    try {
      stream = await groq.chat.completions.create({
        model: MODEL,
        messages: [{ role: 'system', content: augmentedSystem }, ...messages.slice(-12)],
        stream: true,
        max_tokens: 4096,
        temperature: 0.4,
      });
    } catch (e) {
      const msg = e?.message || '';
      const shouldFallback =
        e?.status === 429 ||
        e?.status === 404 ||
        e?.code === 'model_not_found' ||
        msg.includes('429') ||
        msg.includes('model_not_found') ||
        msg.toLowerCase().includes('does not exist');
      if (shouldFallback) {
        console.warn(`[Chat] Falling back to ${FAST_MODEL} due to ${msg}`);
        stream = await groq.chat.completions.create({
          model: FAST_MODEL,
          messages: [{ role: 'system', content: augmentedSystem }, ...messages.slice(-12)],
          stream: true,
          max_tokens: 4096,
          temperature: 0.4,
        });
      } else {
        throw e;
      }
    }

    let fullText = '';
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullText += content;
        res.write(`data: ${JSON.stringify({ type: 'token', data: content })}\n\n`);
      }
    }

    const verification = verifyCitations(fullText);
    if (verification.citations.length > 0) {
      res.write(`data: ${JSON.stringify({ type: 'citations', data: verification })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    res.end();
  } catch (err) {
    console.error('Chat stream error:', err.message);
    res.write(`data: ${JSON.stringify({ type: 'error', data: err.message })}\n\n`);
    res.end();
  }
});

// Non-streaming chat (fallback)
chatRouter.post('/', async (req, res) => {
  const { messages } = req.body;
  if (!messages?.length) return res.status(400).json({ error: 'messages required' });

  try {
    const response = await groqCall({
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages.slice(-12)],
      max_tokens: 4096,
      temperature: 0.4,
    });
    res.json({ content: response.choices[0]?.message?.content || '' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
