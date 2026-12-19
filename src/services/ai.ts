import {
  AiConfig,
  AiProviderId,
  ChatMessage,
  DayRecord,
  EntryCategory,
  Language,
  NoteCategory,
  NoteRecord,
} from '../types';
import { currentTimeHHMM } from '../utils/dates';

export const PROVIDER_MODELS: Record<AiProviderId, string[]> = {
  gemini: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
  grok: ['grok-3-mini', 'grok-3', 'grok-2-latest'],
  claude: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-20241022'],
  chatgpt: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
};

export type AiJournalAction =
  | {
      type: 'add_entry';
      date: string;
      time: string;
      category: EntryCategory;
      text: string;
    }
  | {
      type: 'update_summary';
      date: string;
      summary: string;
    }
  | {
      type: 'add_reminder';
      title: string;
      time: string;
      repeatDaily?: boolean;
    }
  | {
      type: 'save_note';
      title: string;
      category: NoteCategory;
      content: string;
    };

export interface AiTurnResult {
  reply: string;
  actions: AiJournalAction[];
}

function buildSystemPrompt(
  selectedDate: string,
  days: Record<string, DayRecord>,
  notes: NoteRecord[],
  lang: Language
): string {
  const recentDates = Object.keys(days)
    .sort()
    .slice(-7);

  const recentContext = recentDates
    .map((d) => {
      const rec = days[d];
      const badges = rec.badges.map((b) => `${b.label} (Day ${b.day})`).join(', ');
      const entries = rec.entries.map((e) => `  - ${e.time} [${e.category}] ${e.text}`).join('\n');
      return `Date ${d}:\n${badges ? `  Trackers: ${badges}\n` : ''}${rec.summary ? `  Summary: ${rec.summary}\n` : ''}${entries || '  (no entries)'}`;
    })
    .join('\n\n');

  const notesContext = notes
    .slice(0, 8)
    .map((n) => `Note "${n.title}" [${n.category}]: ${n.content.slice(0, 400)}`)
    .join('\n');

  const langRule =
    lang === 'pl'
      ? 'Respond warmly, concisely, and naturally in Polish (use feminine past tense like "Dopisałam", "Zapisano" if appropriate).'
      : 'Respond warmly, concisely, and naturally in English.';

  return [
    `You are a supportive, zero-judgment personal & health journal assistant inside Calm Journal.`,
    langRule,
    `Currently selected journal date: ${selectedDate}. Current local time: ${currentTimeHHMM()}.`,
    '',
    'When the user reports a meal, snack, medication, supplement, symptom, sleep note, reminder, or asks you to log something, include a fenced JSON block at the very end of your reply using EXACTLY this format:',
    '```journal_actions',
    '[',
    '  { "type": "add_entry", "date": "YYYY-MM-DD", "time": "HH:MM", "category": "meal|medication|symptom|note", "text": "..." }',
    ']',
    '```',
    'Supported actions:',
    '- {"type":"add_entry","date":"YYYY-MM-DD","time":"HH:MM","category":"meal"|"medication"|"symptom"|"note","text":"..."}',
    '- {"type":"update_summary","date":"YYYY-MM-DD","summary":"..."}',
    '- {"type":"add_reminder","title":"...","time":"HH:MM","repeatDaily":false}',
    '- {"type":"save_note","title":"...","category":"diet"|"symptoms"|"tests"|"general","content":"..."}',
    'Only include ```journal_actions when there is actually something to record or update. If the user is only asking a question, reply normally without the block.',
    '',
    '--- Recent Journal Context ---',
    recentContext || '(empty journal so far)',
    notesContext ? `\n--- Saved Notes ---\n${notesContext}` : '',
  ].join('\n');
}

function parseActionsFromReply(raw: string): AiTurnResult {
  const regex = /```journal_actions\s*([\s\S]*?)```/i;
  const match = raw.match(regex);
  if (!match) {
    return { reply: raw.trim(), actions: [] };
  }

  let actions: AiJournalAction[] = [];
  try {
    const parsed = JSON.parse(match[1].trim());
    if (Array.isArray(parsed)) {
      actions = parsed.filter((item) => item && typeof item.type === 'string');
    }
  } catch {
    actions = [];
  }

  const reply = raw.replace(regex, '').trim();
  return { reply: reply || 'Done!', actions };
}

async function callGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: { role: 'user' | 'assistant'; content: string }[]
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini error (${res.status}): ${err.slice(0, 220)}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
}

async function callOpenAICompatible(
  endpoint: string,
  providerLabel: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: { role: 'user' | 'assistant'; content: string }[]
): Promise<string> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`${providerLabel} error (${res.status}): ${err.slice(0, 220)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content || '';
}

async function callClaude(
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: { role: 'user' | 'assistant'; content: string }[]
): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Claude error (${res.status}): ${err.slice(0, 220)}`);
  }

  const data = (await res.json()) as {
    content?: { type: string; text?: string }[];
  };
  return data.content?.filter((b) => b.type === 'text').map((b) => b.text || '').join('') || '';
}

export async function sendAiMessage(params: {
  config: AiConfig;
  history: ChatMessage[];
  userText: string;
  selectedDate: string;
  days: Record<string, DayRecord>;
  notes: NoteRecord[];
  lang: Language;
}): Promise<AiTurnResult> {
  const { config, history, userText, selectedDate, days, notes, lang } = params;
  const apiKey = (config.apiKeys[config.provider] || '').trim();
  if (!apiKey) {
    throw new Error('No API key configured for the selected provider.');
  }

  const model = config.model || PROVIDER_MODELS[config.provider][0];
  const systemPrompt = buildSystemPrompt(selectedDate, days, notes, lang);
  const recentMessages = [
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user' as const, content: userText },
  ];

  let rawText = '';
  if (config.provider === 'gemini') {
    rawText = await callGemini(apiKey, model, systemPrompt, recentMessages);
  } else if (config.provider === 'grok') {
    rawText = await callOpenAICompatible(
      'https://api.x.ai/v1/chat/completions',
      'Grok',
      apiKey,
      model,
      systemPrompt,
      recentMessages
    );
  } else if (config.provider === 'chatgpt') {
    rawText = await callOpenAICompatible(
      'https://api.openai.com/v1/chat/completions',
      'ChatGPT',
      apiKey,
      model,
      systemPrompt,
      recentMessages
    );
  } else {
    rawText = await callClaude(apiKey, model, systemPrompt, recentMessages);
  }

  return parseActionsFromReply(rawText);
}

export async function testAiConnection(config: AiConfig): Promise<void> {
  const apiKey = (config.apiKeys[config.provider] || '').trim();
  if (!apiKey) throw new Error('Enter an API key first.');
  const model = config.model || PROVIDER_MODELS[config.provider][0];
  const ping = [{ role: 'user' as const, content: 'Reply with OK.' }];

  if (config.provider === 'gemini') {
    await callGemini(apiKey, model, 'Reply briefly.', ping);
  } else if (config.provider === 'grok') {
    await callOpenAICompatible('https://api.x.ai/v1/chat/completions', 'Grok', apiKey, model, 'Reply briefly.', ping);
  } else if (config.provider === 'chatgpt') {
    await callOpenAICompatible('https://api.openai.com/v1/chat/completions', 'ChatGPT', apiKey, model, 'Reply briefly.', ping);
  } else {
    await callClaude(apiKey, model, 'Reply briefly.', ping);
  }
}
