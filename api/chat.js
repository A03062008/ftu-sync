import { buildSystemInstruction, getPersonaById } from './personas.js';

const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const SERVER_TIMEOUT_MS = 5200;
const MAX_HISTORY_TURNS = 16;

function sanitizeReplyText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/\n{2,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildGeminiContents(messages) {
  if (!Array.isArray(messages)) return [];

  const chatMessages = messages
    .filter(
      (msg) =>
        msg &&
        (msg.sender === 'user' || msg.sender === 'peer') &&
        typeof msg.text === 'string' &&
        msg.text.trim().length > 0
    )
    .slice(-MAX_HISTORY_TURNS);

  const contents = [];
  for (const msg of chatMessages) {
    const role = msg.sender === 'user' ? 'user' : 'model';
    const text = msg.text.trim();

    // Ensure conversation begins with a user turn for Gemini API
    if (contents.length === 0 && role !== 'user') continue;

    // Merge consecutive messages with the same role
    const last = contents[contents.length - 1];
    if (last && last.role === role) {
      last.parts[0].text = `${last.parts[0].text}\n${text}`;
    } else {
      contents.push({
        role,
        parts: [{ text }],
      });
    }
  }

  return contents;
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed', fallback: true });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured',
      fallback: true,
    });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ error: 'Invalid JSON body', fallback: true });
      return;
    }
  }

  const { boxId, selectedBox, debateAnswers, messages } = body || {};
  const contents = buildGeminiContents(messages);

  if (contents.length === 0) {
    res.status(400).json({ error: 'No user messages provided', fallback: true });
    return;
  }

  const persona = getPersonaById(boxId || selectedBox?.id);
  const systemInstructionText = buildSystemInstruction(persona, {
    selectedBox,
    debateAnswers,
  });

  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), SERVER_TIMEOUT_MS);

  try {
    const geminiResponse = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstructionText }],
        },
        contents,
        generationConfig: {
          temperature: 0.65,
          maxOutputTokens: 250,
          thinkingConfig: {
            thinkingBudget: 0,
          },
        },
      }),
    });

    if (!geminiResponse.ok) {
      res.status(geminiResponse.status).json({
        error: 'Gemini API request failed',
        fallback: true,
      });
      return;
    }

    const data = await geminiResponse.json();
    const rawReply = data?.candidates?.[0]?.content?.parts
      ?.map((part) => (typeof part.text === 'string' ? part.text : ''))
      .join(' ')
      .trim();

    const reply = sanitizeReplyText(rawReply);

    if (!reply) {
      res.status(502).json({
        error: 'Empty reply from Gemini API',
        fallback: true,
      });
      return;
    }

    res.status(200).json({
      reply,
      personaId: persona.id,
      model,
    });
  } catch (err) {
    const isTimeout = err && err.name === 'AbortError';
    res.status(isTimeout ? 504 : 502).json({
      error: isTimeout ? 'Gemini API request timed out' : 'Upstream request error',
      fallback: true,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
