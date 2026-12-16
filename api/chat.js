import { buildSystemInstruction, getPersonaById } from './personas.js';

const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const SERVER_TIMEOUT_MS = 5600;
const LONG_HISTORY_THRESHOLD = 20;
const RECENT_HISTORY_WINDOW = 16;

function sanitizeReplyText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/\n{2,}/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function normalizeVietnameseForScan(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase();
}

/**
 * Normalizes raw history items from either { role: 'user'|'model', text }
 * or legacy { sender: 'user'|'peer', text }.
 */
function normalizeRawHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];

  const normalized = [];
  for (const item of rawHistory) {
    if (!item || typeof item.text !== 'string') continue;
    const text = item.text.trim();
    if (!text) continue;

    let role = null;
    if (item.role === 'user' || item.sender === 'user') {
      role = 'user';
    } else if (item.role === 'model' || item.sender === 'peer') {
      role = 'model';
    }
    if (!role) continue;

    normalized.push({ role, text });
  }
  return normalized;
}

/**
 * Extracts a concise memory summary from older turns when history exceeds 20 messages
 * so the persona remembers games, exams, courses, clubs, places, and third-party names.
 */
export function buildConversationMemorySummary(olderMessages) {
  if (!Array.isArray(olderMessages) || olderMessages.length === 0) return '';

  const topicMatchers = [
    {
      label: 'Game đã nhắc',
      keywords: [
        'valorant',
        'val',
        'lien minh',
        'lol',
        'lien quan',
        'lq',
        'tft',
        'dtcl',
        'genshin',
        'cs2',
        'csgo',
        'pubg',
        'fifa',
        'fc online',
        'minecraft',
        'roblox',
      ],
    },
    {
      label: 'Môn học / thi cử',
      keywords: [
        'kinh te luong',
        'triet',
        'vi mo',
        'vi-mo',
        'xac suat',
        'thong ke',
        'ielts',
        'tieng trung',
        'hsk',
        'excel',
        'giua ky',
        'cuoi ky',
        'kiem tra',
        'tieu luan',
        'slide',
        'thuyet trinh',
        'deadline',
      ],
    },
    {
      label: 'CLB / hoạt động',
      keywords: [
        'clb',
        'ibc',
        'sic',
        'ec',
        'phong van',
        'truot',
        'tach',
        'do',
        'thi case',
        'gym',
        'chay bo',
        'bong da',
      ],
    },
    {
      label: 'Địa điểm / ăn uống',
      keywords: [
        'chua lang',
        'ngo 91',
        'nha a',
        'nha b',
        'cang tin',
        'cang-tin',
        'thu vien',
        'highlands',
        'tra sua',
        'bun dau',
        'cafe',
      ],
    },
  ];

  const fullLower = normalizeVietnameseForScan(
    olderMessages.map((m) => m.text).join(' | ')
  );

  const extractedTags = [];
  for (const group of topicMatchers) {
    const matched = group.keywords.filter((kw) => fullLower.includes(kw));
    if (matched.length > 0) {
      extractedTags.push(`${group.label}: ${[...new Set(matched)].join(', ')}`);
    }
  }

  // Keep key short facts directly stated by the user in older turns (e.g., third-party names, specific events)
  const importantUserSnippets = olderMessages
    .filter((m) => m.role === 'user' && m.text.length >= 6)
    .slice(-5)
    .map((m) =>
      m.text.length > 85 ? `${m.text.slice(0, 82).trim()}...` : m.text
    );

  const lines = [];
  if (extractedTags.length > 0) {
    lines.push(`- Chủ đề/chi tiết cũ: ${extractedTags.join(' | ')}`);
  }
  if (importantUserSnippets.length > 0) {
    lines.push(
      `- Ý chính người dùng từng nói trước đó: ${importantUserSnippets
        .map((s) => `"${s}"`)
        .join('; ')}`
    );
  }

  return lines.join('\n').slice(0, 520);
}

/**
 * Converts normalized messages into valid alternating Gemini REST API `contents`
 * (always starts with 'user', merges consecutive same-role messages, ends with 'user').
 */
export function buildGeminiContentsWithWindow(rawHistory) {
  const allMessages = normalizeRawHistory(rawHistory);
  if (allMessages.length === 0) {
    return { contents: [], generatedMemory: '' };
  }

  let olderMessages = [];
  let recentMessages = allMessages;

  if (allMessages.length > LONG_HISTORY_THRESHOLD) {
    const splitIndex = allMessages.length - RECENT_HISTORY_WINDOW;
    olderMessages = allMessages.slice(0, splitIndex);
    recentMessages = allMessages.slice(splitIndex);
  }

  const generatedMemory = buildConversationMemorySummary(olderMessages);

  const contents = [];
  for (const msg of recentMessages) {
    // Gemini API requires conversation to start with a user turn
    if (contents.length === 0 && msg.role !== 'user') continue;

    const last = contents[contents.length - 1];
    if (last && last.role === msg.role) {
      last.parts[0].text = `${last.parts[0].text}\n${msg.text}`;
    } else {
      contents.push({
        role: msg.role,
        parts: [{ text: msg.text }],
      });
    }
  }

  return { contents, generatedMemory };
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

  const {
    personaId,
    boxId,
    currentLayer = 2,
    miniGameAnswers,
    debateAnswers,
    matchedSlots,
    selectedBox,
    history,
    messages,
    memorySummary: clientMemorySummary,
  } = body || {};

  const rawHistory = Array.isArray(history) ? history : messages;
  const { contents, generatedMemory } = buildGeminiContentsWithWindow(rawHistory);

  if (contents.length === 0) {
    res.status(400).json({ error: 'No user messages provided', fallback: true });
    return;
  }

  const combinedMemory = [clientMemorySummary, generatedMemory]
    .filter((s) => typeof s === 'string' && s.trim().length > 0)
    .join('\n')
    .trim();

  const persona = getPersonaById(personaId || boxId || selectedBox?.id);
  const systemInstructionText = buildSystemInstruction(persona, {
    currentLayer,
    miniGameAnswers: miniGameAnswers || debateAnswers,
    matchedSlots,
    selectedBox,
    memorySummary: combinedMemory,
  });

  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const generationConfig = {
    temperature: 0.85,
    topP: 0.92,
    maxOutputTokens: 200,
  };

  // Disable thinking budget on gemini-2.5-flash for ultra-fast Messenger latency
  if (model.includes('2.5')) {
    generationConfig.thinkingConfig = {
      thinkingBudget: 0,
    };
  }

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
        generationConfig,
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
      hasMemorySummary: Boolean(combinedMemory),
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
