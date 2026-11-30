# The AI chat assistant - Gemini and Groq, free tier, on Firestore

The floating chat button on every page. It answers questions about the shop
using the site's **real** product data, keeps the conversation, and lets a
human take over.

```
Customer's browser                Vercel                 Gemini / Groq (free tier)
     │                              │                            │
     ├── POST /api/chat ───────────►│                            │
     │   { message, sessionId }     ├── generateContent ────────►│
     │                              │◄─── the answer ────────────┤
     │◄── { reply } ────────────────┤                            │
     │                              │                            │
     ├── GET ?action=history ──────►│ (Admin SDK - bypasses the   │
     │   (live admin replies)       │  Firestore rules)          │
```

---

## What you must configure yourself

There is exactly **one** credential to set, and one thing to publish.

### 1. An AI provider key (free) - required

Either one is enough. The shop currently uses **Gemini** as the main provider
and keeps **Groq** as a spare, so a busy afternoon at one does not take the
assistant offline.

**Gemini (the one this site uses)**

1. Go to <https://aistudio.google.com/apikey> and sign in with a Google
   account.
2. Press **Create API key** and copy it.
3. In Vercel: **your project → Settings → Environment Variables → Add**
   - Name: `GEMINI_API_KEY`
   - Value: `AQ.…`
   - Environment: **Production** (tick Preview too, if you want the preview
     deployments to work).

**Groq (the spare)**

1. Go to <https://console.groq.com/keys> and sign up (a GitHub or Google
   account is enough).
2. Press **Create API Key** and copy it.
3. In Vercel: **your project → Settings → Environment Variables → Add**
   - Name: `GROQ_API_KEY`
   - Value: `gsk_…`
   - Environment: **Production**.

**Both keys are free.** Neither plan needs a card. Nothing in this code can
ever fall back to a paid provider - there is no paid provider configured
anywhere.

| Variable | Default | What it is |
|---|---|---|
| `GEMINI_API_KEY` | - | The Gemini key. Without it, Groq is used instead |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | The small fast Gemini model |
| `GROQ_API_KEY` | - | The Groq key. Without it, Gemini is used instead |
| `GROQ_MODEL` | `qwen/qwen3.8-27b` | The Groq model this key can reach |
| `CHAT_PROVIDER` | - | `gemini` or `groq` - pins which one is tried first |
| `CHAT_TIMEOUT_MS` | `20000` | How long a provider gets to answer |
| `CHAT_DAILY_BUDGET` | `800` | How many answers the whole site may give per day |

**Which provider answers** is decided by `CHAT_PROVIDER`, or by whichever key
is actually set (Gemini first, because that is the key this shop has). If the
provider in front fails - the key is missing, the quota is spent, the model
is busy - the other one is tried before the customer is told anything. A
failure is never shown as an answer.

### 2. The Firestore rules - required for the chat to remember and for the
admin panel to work

The repo's rules file is [`firestore.rules`](../firestore.rules). To publish
them from a machine with the Firebase CLI logged in:

```
firebase deploy --only firestore:rules
```

or paste the file into **Firebase Console → Firestore Database → Rules →
Publish**.

There is also a script that does it with the service account, without any
interactive login:

```
node scripts/publish-firebase-rules.mjs
```

It prints the previous ruleset name so the change can be rolled back.

Until that is done:
- the chat still answers (the assistant's answers do not need Firestore),
- but the conversation is **not saved**, the admin panel shows nothing, and
  an admin's reply is not delivered live.

### 3. The notification address - only if you want the admin emailed

In `/admin/settings`, set the address notifications go to. The chat itself
does not send email.

---

## The free tier, and its limits

Both free plans cap requests per **organisation**, and the limits are per
model. Two guards sit in front of them so the quota cannot be burned by
accident:

| Guard | Where | What it does |
|---|---|---|
| Per-IP rate limit | `api/chat.js` | 8 messages per IP per minute |
| Daily site budget | `api/chat.js` + `chatUsage` | 800 answers per day for the whole site (`CHAT_DAILY_BUDGET`) |

When either is hit, the customer gets a friendly message and the shop's
contact details - **never a made-up answer**:

> Thanks for your message! Our assistant is taking a short break right now,
> so we could not answer just yet. Please try again in a few minutes, or
> reach us on Instagram @subwikhahub or by WhatsApp - a human will always
> help.

Check how much of the day's budget is gone in the admin panel (**Chats** →
the counters at the top), or in Firestore → `chatUsage` → today's document.

**What the free tier means for you in practice:** a busy day could use up
the budget early. Raise `CHAT_DAILY_BUDGET` if you trust the traffic, lower
it if you want to be careful. The assistant is a convenience - every answer
it gives also has a human path behind it.

---

## Where the data lives

Two Firestore collections, next to everything else the shop stores:

**`chatConversations/{id}`**

| Field | Meaning |
|---|---|
| `sessionId` | The random id that links a browser to its own chat |
| `customerName`, `customerEmail` | Only if the customer gave them |
| `status` | `active` · `needs_human` · `resolved` |
| `lastMessageAt` | Used to order the list in the admin panel |
| `createdAt`, `updatedAt` | |

**`chatMessages/{id}`**

| Field | Meaning |
|---|---|
| `conversationId` | Which conversation it belongs to |
| `sessionId` | Copied on every message so the rules can scope the read |
| `sender` | `customer` · `ai` · `admin` |
| `message` | The text |
| `clientMessageId` | Set by the browser, so a retried request is not a duplicate |

### Who can see what

- The **customer** can read their own conversation and their own messages -
  and only by querying on their own random `sessionId`. Guessing someone
  else's id is the only way in, and it is 48 random hex characters.
- The **customer cannot write to Firestore at all.** Every message, and the
  status change, goes through `api/chat.js`, which uses the Admin SDK.
- The **admin** can read everything and post replies, under the same
  `isAdmin()` check every other admin page uses.
- The **AI** never sees another customer's conversation: the history it is
  given is read from the server, filtered to that one conversation.

---

## What the assistant is allowed to say

The system prompt is built from the site's own data, so it cannot drift from
what the shop actually sells:

- the **FAQ list** (`src/data/faqs.js`),
- the **live product catalogue** - Firestore first, so an admin's edit is
  picked up immediately, falling back to `src/data/products.js`,
- the **delivery charges** from `src/data/site.js`.

It is told, explicitly, to:

- never invent a price, a delivery time, an availability or a policy;
- send order-status questions to **/track-order** (it has no way to look up
  an order, and is told not to guess);
- reply in the language the customer used - **English, Tamil or Tanglish**;
- keep answers to 2–4 sentences.

---

## The admin panel

**`/admin/chat`** - the list of conversations on the left (filter by status,
search by name or email), the conversation on the right, with a reply box.
Your reply appears in the customer's open chat straight away, through
Firestore's live subscription.

---

## Testing it

1. Open the site and press the gold chat button.
2. Type "What are your delivery charges?" - the answer must quote the real
   charges (₹45 / ₹90 / ₹150 / ₹200) and the free studio collection.
3. Try "vaangottu enna gift kudunga?" (Tanglish) - it should answer in
   Tanglish.
4. Press **💬 Talk to a human** - the conversation turns `needs_human` and
   appears in `/admin/chat` under *Waiting for a human*.
5. Reply from `/admin/chat` - it appears in the customer's chat without a
   refresh.
6. Refresh the page - the conversation is still there.
7. Press **🗑 Clear chat** - it is wiped.

If step 2 does not answer, the answer is in the Vercel function logs:
**your project → Logs → the chat function**. It says exactly which guard
stopped it (`GROQ_API_KEY is not set`, `Groq API error: 429`, and so on).
