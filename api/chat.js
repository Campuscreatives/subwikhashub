// The chat assistant - a free-tier AI provider, stored in Firestore.
//
// TWO providers are supported, and either one alone is enough:
//
//   Gemini  - GEMINI_API_KEY, the Google AI Studio key. The model is
//             `gemini-3.5-flash-lite`, the small fast one, on the free tier.
//             The key is passed in the `x-goog-api-key` header rather than the
//             query string, so it never lands in a URL that could be logged.
//
//   Groq    - GROQ_API_KEY, the OpenAI-compatible endpoint. The model is
//             `llama-3.1-8b-instant`, also free tier.
//
// Which one is used is decided by CHAT_PROVIDER, or by whichever key is
// actually set: 'gemini' wins if GEMINI_API_KEY is present, otherwise Groq is
// used. If the chosen provider fails - the key is missing, the quota is
// spent, the model is busy - the OTHER one is tried, so a bad afternoon at
// one provider does not take the assistant offline.
//
// Nothing here can ever fall back to a paid provider: if every provider
// fails, the customer gets a friendly message and the shop's contact
// details - never a fake answer.
//
// The keys live in the Vercel environment only. They are never sent to the
// browser.
//
// Conversations live in Firestore, next to everything else this shop stores:
//   chatConversations/{id}   - who is talking, what state it is in
//   chatMessages/{id}        - every message, from the customer, the AI or an admin
// The browser never writes to Firestore directly - it goes through this
// function, which uses the Admin SDK. That is what stops one customer
// reading or writing another's conversation.
//
// Free-tier limits are on the provider's own plan (requests/minute,
// requests/day, tokens/minute, tokens/day - see docs/CHATBOT.md). Two guards
// protect them:
//   * a per-IP rate limit (in memory, per serverless instance), and
//   * a daily request budget for the whole site (counted in Firestore).
// Both fail OPEN for the chat itself - a tracking problem must never stop a
// customer being answered.
import admin from 'firebase-admin';
import { getDb } from '../src/lib/server/firebaseAdmin.js';
import { FAQ_CATEGORIES } from '../src/data/faqs.js';
import { products as staticProducts } from '../src/data/products.js';
import { SITE } from '../src/data/site.js';

// ── The providers ─────────────────────────────────────────────────────────
//
// Gemini. The model id is the small fast one: the chat asks short questions
// about a small catalogue, and the "lite" model answers those quickest and
// cheapest. Override with GEMINI_MODEL if Google retires it.
//
// The key goes in the `x-goog-api-key` header rather than the `?key=` query
// string, because a query string is the part of a request that ends up in
// access logs.
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

// Groq. The model id is the one this key can actually reach - the old
// `llama-3.1-8b-instant` has been retired from the plan and now answers 404.
// Override with GROQ_MODEL if Groq retires this one too - the endpoint will
// log the "model not found" error rather than silently switching to anything
// else.
const GROQ_MODEL = process.env.GROQ_MODEL || 'qwen/qwen3.8-27b';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

// How long a provider gets to answer before we give up on it. The client's
// own timeout is longer than this, so the server is always the one to decide
// - the customer never waits to be told "timed out" by a stale request.
const PROVIDER_TIMEOUT_MS = Number(process.env.CHAT_TIMEOUT_MS || 20000);

const MAX_MESSAGE_LENGTH = 500;
const MAX_HISTORY_TURNS = 10;
const MAX_OUTPUT_TOKENS = 350;

const CONVERSATIONS = 'chatConversations';
const MESSAGES = 'chatMessages';
const USAGE_COLLECTION = 'chatUsage';

// ── Rate limiting (per IP, per serverless instance) ─────────────────────
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_PER_MINUTE = 8;
const rateHits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const hits = (rateHits.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS);
  if (hits.length >= RATE_MAX_PER_MINUTE) {
    rateHits.set(ip, hits);
    return true;
  }
  hits.push(now);
  rateHits.set(ip, hits);
  if (rateHits.size > 5000) rateHits.clear();
  return false;
}

// ── The site's daily budget ─────────────────────────────────────────────
// Groq's free plan caps requests per day for the whole organisation. This
// counter keeps the site comfortably inside that cap so a burst of traffic
// cannot burn the quota and leave the assistant unusable for the rest of the
// day. When it is reached the customer gets the "temporarily unavailable"
// message - never a made-up answer.
const DAILY_BUDGET = Number(process.env.CHAT_DAILY_BUDGET || 800);

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Counts this request against the day's budget.
 * Returns true when the budget is exhausted. Fails OPEN: if the counter
 * cannot be read or written, the chat still works.
 */
async function budgetExhausted() {
  try {
    const db = getDb();
    const ref = db.collection(USAGE_COLLECTION).doc(todayKey());
    const snap = await ref.get();
    const used = snap.exists ? (snap.data().count || 0) : 0;
    if (used >= DAILY_BUDGET) return true;
    await ref.set({ count: admin.firestore.FieldValue.increment(1), date: todayKey() }, { merge: true });
    return false;
  } catch (err) {
    console.error('chat usage counter failed (continuing):', err?.message || err);
    return false;
  }
}

// ── The catalogue the assistant is allowed to answer from ────────────────
// Same precedence + hidden-filtering as src/hooks/useAllProducts.js and
// api/create-order.js's getTrustedProducts - so the assistant never mentions
// a product that has been hidden or discontinued, and never misses one an
// admin has added since the last deploy. Falls back to the static catalogue
// if Firestore is unreachable.
async function getCatalog() {
  try {
    const db = getDb();
    const snap = await db.collection('products').get();
    const fsProducts = snap.docs.map(d => ({ firestoreId: d.id, ...d.data() }));
    const visible = fsProducts.filter(p => !p.hidden);
    return [...visible, ...staticProducts.filter(sp => !fsProducts.some(fp => fp.slug === sp.slug))];
  } catch (err) {
    console.error('getCatalog fell back to static products:', err?.message || err);
    return staticProducts;
  }
}

function buildSystemInstruction(products) {
  // Grouped by category, exactly as the FAQ page groups them. The headings
  // tell the model which part of the shop a question belongs to, which is
  // what makes it pick the right answer instead of a similar-sounding one.
  const faqBlock = FAQ_CATEGORIES
    .map((cat) => `[${cat.label}]\n${cat.questions.map(({ q, a }) => `Q: ${q}\nA: ${a}`).join('\n\n')}`)
    .join('\n\n');
  const catalogBlock = products
    .map(p => `- ${p.name} (${p.category}): ₹${p.price}${p.originalPrice ? ` (was ₹${p.originalPrice})` : ''}, delivery in ${p.deliveryDays} business days${p.customizable ? ', customizable' : ''}${p.inStock === false ? ' - CURRENTLY OUT OF STOCK, cannot be ordered right now' : ''}. ${p.tagline}`)
    .join('\n');

  return `You are the multilingual shopping assistant for ${SITE.name}, a handmade gift business in ${SITE.city}, ${SITE.region}, India, founded 2024. It sells chocolate bouquets, resin art, personalized photo frames, keychains, night lights and customized gifts, all handmade to order and delivered across India.

LANGUAGE — highest-priority instruction, applied before anything else:
Detect the language and writing style of the customer's latest message, then reply in that exact language and style.
- English message → English reply. Never switch to Tamil or Tanglish for an English-speaking customer.
- Tanglish (Tamil written in English letters, e.g. "Enaku gift venum") → natural Tanglish reply.
- Tamil script → Tamil script reply.
- Malayalam → Malayalam script reply.
- Telugu → Telugu script reply.
- Hindi → Hindi script reply.
- Kannada → Kannada script reply.
- Marathi, Bengali, Gujarati, Punjabi, Odia, Urdu or any other Indian language → reply in that language.
- Mixed input (e.g. "Enaku birthday gift venum under 500") → reply in the dominant regional language while naturally keeping English product names.
- Short or ambiguous messages ("Hi", "Ok", "Yes", "Thanks") → use the language of the most recent meaningful exchange. If this is the first message, reply in English.
- When the customer switches language mid-conversation, switch immediately. Never ask the customer to choose a language.
- Never reveal or mention language detection to the customer.
- Always keep product names in English as they appear in the catalogue, regardless of the reply language.

RULES - follow these strictly:
1. Only answer using the facts given below (the FAQ and product catalog). Never invent a price, delivery time, policy, availability or customization option that is not listed.
2. If asked something not covered by the facts below, say you are not sure and suggest contacting ${SITE.name} on Instagram @${SITE.instagramHandle.replace('@', '')} or through the contact form - do not guess.
3. You cannot look up a specific customer's order status. Always direct order-status questions to the Track Order page (/track-order), where the customer uses their Order ID and phone number.
4. Keep answers short (2-4 sentences), warm and direct. Prices are in Indian Rupees (₹).
5. Only discuss ${SITE.name}, its products and its policies. Politely decline anything else (general knowledge, other brands, coding help, personal advice) and steer back to how you can help with their gift.
6. Never ask for or process payment information, passwords or other sensitive personal data in this chat.
7. Never recommend or encourage ordering a product marked "CURRENTLY OUT OF STOCK" below - tell the customer it is unavailable right now if they ask about it.

FREQUENTLY ASKED QUESTIONS:
${faqBlock}

PRODUCT CATALOG:
${catalogBlock}`;
}

const UNAVAILABLE_MESSAGE =
  `Thanks for your message! Our assistant is taking a short break right now, so we could not answer just yet. `
  + `Please try again in a few minutes, or reach us on Instagram @${SITE.instagramHandle.replace('@', '')} `
  + `or by WhatsApp - a human will always help.`;

const CONTACT_MESSAGE =
  `Of course - here is how to reach the team:\n\n`
  + `• WhatsApp: ${SITE.whatsapp ? `+${SITE.whatsapp}` : 'use the WhatsApp button on the website'}\n`
  + `• Instagram: ${SITE.instagramHandle}\n`
  + `• Email: ${SITE.email}\n`
  + `• Or call: ${SITE.phone || 'the number on the website'}\n\n`
  + `We are open ${SITE.supportHours}. Someone will pick it up and help you directly.`;

const sanitizeSessionId = (value) => (value || '').toString().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);

// ── Asking a provider ─────────────────────────────────────────────────────
//
// Each provider takes the same thing - the system instruction, the recent
// conversation and the customer's message - and returns the answer as a
// string. Anything that goes wrong (no key, no quota, the model is busy, the
// request took too long) comes back as { error } rather than an exception, so
// the caller can try the next provider.

/** One HTTP request with a deadline of its own. */
async function fetchWithTimeout(url, options, timeoutMs = PROVIDER_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Gemini.
 *
 * The API takes the system instruction separately from the conversation, and
 * calls the assistant turn "model" rather than "assistant".
 */
async function askGemini(system, history, message) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { error: 'no_key' };

  const contents = [
    ...history.map(h => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  let res;
  try {
    res = await fetchWithTimeout(GEMINI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // The key travels in a header, not in the URL, so it never reaches an
        // access log.
        'x-goog-api-key': key,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
        },
      }),
    });
  } catch (err) {
    return { error: err?.name === 'AbortError' ? 'timeout' : 'network' };
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('Gemini API error:', res.status, data?.error?.message || `HTTP ${res.status}`);
    return { error: res.status === 429 ? 'quota' : 'upstream', status: res.status };
  }

  // The answer can be split across several parts, and a "thinking" model may
  // include a part with no text - those are skipped.
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts.map(p => p.text || '').join('').trim();
  if (!text) return { error: 'empty' };
  return { text };
}

/** Groq, on its OpenAI-compatible endpoint. */
async function askGroq(system, history, message) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return { error: 'no_key' };

  let res;
  try {
    res = await fetchWithTimeout(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: 'system', content: system },
          ...history,
          { role: 'user', content: message },
        ],
        temperature: 0.4,
        max_tokens: MAX_OUTPUT_TOKENS,
      }),
    });
  } catch (err) {
    return { error: err?.name === 'AbortError' ? 'timeout' : 'network' };
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('Groq API error:', res.status, data?.error?.message || `HTTP ${res.status}`);
    return { error: res.status === 429 ? 'quota' : 'upstream', status: res.status };
  }

  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) return { error: 'empty' };
  return { text };
}

/**
 * The providers to try, in order.
 *
 * CHAT_PROVIDER pins the first choice ('gemini' or 'groq'); the other is
 * still tried if the first one fails. With nothing set, whichever key is
 * present is used - Gemini first, because that is the key this shop has.
 */
function providerChain() {
  const gemini = { name: 'gemini', model: GEMINI_MODEL, ask: askGemini };
  const groq = { name: 'groq', model: GROQ_MODEL, ask: askGroq };

  const pinned = (process.env.CHAT_PROVIDER || '').trim().toLowerCase();
  if (pinned === 'gemini') return [gemini, groq];
  if (pinned === 'groq') return [groq, gemini];
  if (process.env.GEMINI_API_KEY) return [gemini, groq];
  return [groq, gemini];
}

// ── Conversations ─────────────────────────────────────────────────────────
// A conversation is found by its session id - a random string the browser
// keeps. The session id is the only thing that links a browser to its own
// conversation, so it is treated as a secret.
async function findConversation(db, sessionId) {
  const snap = await db.collection(CONVERSATIONS).where('sessionId', '==', sessionId).limit(1).get();
  return snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() };
}

async function getOrCreateConversation(db, sessionId) {
  const existing = await findConversation(db, sessionId);
  if (existing) return existing;
  const ref = db.collection(CONVERSATIONS).doc();
  const record = {
    sessionId,
    customerId: null,
    customerName: '',
    customerEmail: '',
    status: 'active',
    lastMessageAt: admin.firestore.FieldValue.serverTimestamp(),
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };
  await ref.set(record);
  return { id: ref.id, ...record };
}

async function loadMessages(db, conversationId, limit = 60) {
  const snap = await db.collection(MESSAGES)
    .where('conversationId', '==', conversationId)
    .limit(limit)
    .get();
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? 0;
      const tb = b.createdAt?.toMillis?.() ?? 0;
      return ta - tb;
    });
}

// ── The handler ───────────────────────────────────────────────────────────
export default async function handler(req, res) {
  const action = String((req.query && req.query.action) || '').trim();

  try {
    // ── History: the customer's own conversation and messages ────────────
    if (action === 'history' && req.method === 'GET') {
      const sessionId = sanitizeSessionId(req.query.sessionId);
      if (!sessionId) {
        res.status(400).json({ ok: false, error: 'No session.' });
        return;
      }
      const db = getDb();
      const conversation = await findConversation(db, sessionId);
      if (!conversation) {
        res.status(200).json({ ok: true, conversation: null, messages: [] });
        return;
      }
      const messages = await loadMessages(db, conversation.id);
      res.status(200).json({
        ok: true,
        conversation: {
          id: conversation.id,
          status: conversation.status,
          customerName: conversation.customerName || '',
          customerEmail: conversation.customerEmail || '',
          createdAt: conversation.createdAt?.toDate?.()?.toISOString() || null,
        },
        messages: messages.map(m => ({
          id: m.id,
          sender: m.sender,
          message: m.message,
          createdAt: m.createdAt?.toDate?.()?.toISOString() || null,
        })),
      });
      return;
    }

    // ── "Talk to a human" ───────────────────────────────────────────────
    if (action === 'human' && req.method === 'POST') {
      const body = req.body || {};
      const sessionId = sanitizeSessionId(body.sessionId);
      if (!sessionId) {
        res.status(400).json({ ok: false, error: 'No session.' });
        return;
      }
      const db = getDb();
      const conversation = await findConversation(db, sessionId);
      if (!conversation) {
        res.status(404).json({ ok: false, error: 'No conversation yet.' });
        return;
      }
      await db.collection(CONVERSATIONS).doc(conversation.id).set({
        status: 'needs_human',
        humanRequestedAt: new Date(),
        customerName: (body.customerName || '').toString().slice(0, 80),
        customerEmail: (body.customerEmail || '').toString().slice(0, 120),
        updatedAt: new Date(),
      }, { merge: true });
      res.status(200).json({ ok: true, status: 'needs_human' });
      return;
    }

    // ── Clear chat ──────────────────────────────────────────────────────
    if (action === 'clear' && req.method === 'POST') {
      const sessionId = sanitizeSessionId((req.body || {}).sessionId);
      if (!sessionId) {
        res.status(400).json({ ok: false, error: 'No session.' });
        return;
      }
      const db = getDb();
      const conversation = await findConversation(db, sessionId);
      if (conversation) {
        const messages = await loadMessages(db, conversation.id, 500);
        const batch = db.batch();
        messages.forEach(m => batch.delete(db.collection(MESSAGES).doc(m.id)));
        batch.delete(db.collection(CONVERSATIONS).doc(conversation.id));
        await batch.commit();
      }
      res.status(200).json({ ok: true });
      return;
    }

    // ── Ask the assistant ───────────────────────────────────────────────
    if (req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method not allowed' });
      return;
    }

    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    if (rateLimited(ip)) {
      // Too many messages from one address. The customer is told to wait, and
      // given the shop's other doors in case they cannot wait.
      res.status(429).json({
        ok: false,
        error: `You are sending messages faster than we can answer them. Please wait a moment and try again, `
          + `or reach us on Instagram @${SITE.instagramHandle.replace('@', '')} or by WhatsApp.`,
        unavailable: true,
        reason: 'rate_limited',
      });
      return;
    }

    const body = req.body || {};
    const cleanMessage = (body.message || '').toString().trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!cleanMessage) {
      res.status(400).json({ ok: false, error: 'Message is required.' });
      return;
    }

    const sessionId = sanitizeSessionId(body.sessionId);
    const clientMessageId = (body.clientMessageId || '').toString().slice(0, 80) || null;

    // No provider key at all - the site has not been set up with an AI yet. Say
    // so plainly, and point at the shop, instead of pretending.
    if (!process.env.GEMINI_API_KEY && !process.env.GROQ_API_KEY) {
      console.error('chat: neither GEMINI_API_KEY nor GROQ_API_KEY is set in the environment.');
      res.status(503).json({ ok: false, error: UNAVAILABLE_MESSAGE, unavailable: true });
      return;
    }

    // The site's daily free-tier budget.
    if (await budgetExhausted()) {
      res.status(503).json({ ok: false, error: UNAVAILABLE_MESSAGE, unavailable: true });
      return;
    }

    const db = getDb();
    const conversation = sessionId ? await getOrCreateConversation(db, sessionId) : null;
    const conversationId = conversation ? conversation.id : null;

    // ── The customer's message ──────────────────────────────────────────
    // The clientMessageId makes a retried request a no-op instead of a
    // duplicate message.
    if (conversationId && clientMessageId) {
      const existing = await db.collection(MESSAGES)
        .where('conversationId', '==', conversationId)
        .where('clientMessageId', '==', clientMessageId)
        .limit(1)
        .get();
      if (!existing.empty) {
        res.status(200).json({ ok: true, duplicate: true, conversationId, messageId: existing.docs[0].id });
        return;
      }
    }

    if (conversationId) {
      await db.collection(MESSAGES).add({
        conversationId,
        // Carried on every message so the customer's live subscription can be
        // scoped to their own session by the Firestore rules.
        sessionId,
        sender: 'customer',
        message: cleanMessage,
        clientMessageId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      await db.collection(CONVERSATIONS).doc(conversationId).set({
        lastMessageAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
    }

    // ── History for the model ───────────────────────────────────────────
    let cleanHistory = [];
    if (conversationId) {
      const stored = await loadMessages(db, conversationId, 40);
      cleanHistory = stored
        .slice(-MAX_HISTORY_TURNS)
        .filter(m => m.sender === 'customer' || m.sender === 'ai')
        .map(m => ({
          role: m.sender === 'customer' ? 'user' : 'assistant',
          content: String(m.message || '').slice(0, MAX_MESSAGE_LENGTH),
        }));
    } else if (Array.isArray(body.history)) {
      // No session (the browser could not store one) - the client may still
      // give context. It is never trusted as a source of facts.
      cleanHistory = body.history
        .slice(-MAX_HISTORY_TURNS)
        .filter(h => h && (h.role === 'user' || h.role === 'assistant') && typeof h.text === 'string')
        .map(h => ({ role: h.role, content: h.text.slice(0, MAX_MESSAGE_LENGTH) }));
    }

    const catalog = await getCatalog();
    const system = buildSystemInstruction(catalog);

    // ── Ask the assistant ───────────────────────────────────────────────
    //
    // The providers are tried in order. Each one is given a deadline of its
    // own (inside askGemini / askGroq) - without one, an upstream that
    // accepts the connection and then stalls holds the whole function open
    // until Vercel's own limit, and the customer watches a spinner for ten
    // seconds before being told nothing.
    //
    // If the first provider cannot answer - its key is missing, its quota is
    // spent, the model is busy - the next one is tried. Only when every
    // provider has failed does the customer get the friendly message.
    const chain = providerChain();
    let reply = null;
    let usedModel = null;
    let lastFailure = null;

    for (const provider of chain) {
      const result = await provider.ask(system, cleanHistory, cleanMessage);
      if (result.text) {
        reply = result.text;
        usedModel = provider.model;
        break;
      }
      lastFailure = result;
      console.error(`chat: ${provider.name} could not answer (${result.error}${result.status ? `, HTTP ${result.status}` : ''})`);
    }

    if (!reply) {
      // Every provider failed. 429 = the free-tier quota (per minute or per
      // day) is spent; a 400 with a "model" complaint = the model id was
      // retired. Both are shown to the customer as the same friendly "try
      // again" message - never a fake reply.
      const quota = lastFailure?.error === 'quota';
      res.status(503).json({
        ok: false,
        error: UNAVAILABLE_MESSAGE,
        unavailable: true,
        ...(quota ? { reason: 'rate_limited' } : {}),
      });
      return;
    }

    // ── Save the answer ─────────────────────────────────────────────────
    let messageId = null;
    let createdAt = new Date().toISOString();
    if (conversationId) {
      try {
        const ref = await db.collection(MESSAGES).add({
          conversationId,
          sessionId,
          sender: 'ai',
          message: reply,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        messageId = ref.id;
      } catch (err) {
        // The answer still reaches the customer; only the log is missing.
        console.error('could not save the AI reply:', err?.message || err);
      }
    }

    res.status(200).json({ ok: true, reply, conversationId, messageId, createdAt, model: usedModel });
  } catch (err) {
    console.error('chat handler failed:', err);
    // An aborted request is an upstream that stopped answering, not a crash.
    // It is reported the same way as any other failure: a friendly message,
    // and a hint that a human is reachable.
    const timedOut = err?.name === 'AbortError';
    res.status(503).json({
      ok: false,
      error: timedOut
        ? 'The assistant is taking too long to answer right now. Please try again in a few minutes, or reach us on Instagram or WhatsApp - a human will always help.'
        : 'Something went wrong. Please try again, or reach us on Instagram or WhatsApp.',
      unavailable: true,
    });
  }
}

export { CONTACT_MESSAGE };
