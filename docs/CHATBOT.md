# The AI chat assistant - Groq free tier, on Firestore

The floating chat button on every page. It answers questions about the shop
using the site's **real** product data, keeps the conversation, and lets a
human take over.

```
Customer's browser                Vercel                    Groq (free tier)
     │                              │                            │
     ├── POST /api/chat ───────────►│                            │
     │   { message, sessionId }     ├── GET chat.completions ───►│
     │                              │◄─── the answer ────────────┤
     │◄── { reply } ────────────────┤                            │
     │                              │                            │
     ├── onSnapshot ──► Firestore ◄─┤ writes chatConversations   │
     │   (live admin replies)       │ and chatMessages          │
```

---

## What you must configure yourself

There is exactly **one** credential to set, and one thing to publish.

### 1. The Groq API key (free) - required

1. Go to <https://console.groq.com/keys> and sign up (a GitHub or Google
   account is enough).
2. Press **Create API Key** and copy it.
3. In Vercel: **your project → Settings → Environment Variables → Add**
   - Name: `GROQ_API_KEY`
   - Value: `gsk_…`
   - Environment: **Production** (tick Preview too, if you want the preview
     deployments to work).

**This key is free.** Groq's free plan needs no card and no paid tier. The
requests cost nothing. Nothing in this code can ever fall back to a paid
provider - there is no paid provider configured anywhere.

Optional, if Groq retires the model in future:

| Variable | Default | What it is |
|---|---|---|
| `GROQ_MODEL` | `llama-3.1-8b-instant` | The free-tier chat model |
| `CHAT_DAILY_BUDGET` | `800` | How many answers the whole site may give per day |

### 2. The Firestore rules - required for the chat to remember and for the
admin panel to work

The chat stores two collections that the repo's rules file knows about but
the live database does not yet. Publish them:

```
firebase deploy --only firestore:rules
```

or paste [`firestore.rules`](../firestore.rules) into **Firebase Console →
Firestore Database → Rules → Publish**.

Until that is done:
- the chat still answers (the assistant's answers do not need Firestore),
- but the conversation is **not saved**, the admin panel shows nothing, and
  an admin's reply is not delivered live.

### 3. The notification address - only if you want the admin emailed

In `/admin/settings`, set the address notifications go to. The chat itself
does not send email.

---

## The free tier, and its limits

Groq's free plan (developer plan) is per **organisation**, and the limits are
per model. The model this site uses, `llama-3.1-8b-instant`, is one of the
free-tier models. Two guards sit in front of it so the quota cannot be
burned by accident:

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
