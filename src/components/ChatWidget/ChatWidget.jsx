import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { trackEvent } from '../../lib/analytics';
import { SITE } from '../../data/site';
import styles from './ChatWidget.module.css';

const FOCUSABLE_SELECTOR = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

const WELCOME_MESSAGE =
  "Hi! Welcome to Subwikha's Hub! 💗\n\nLooking for a gift? I can tell you what is in stock, what it costs and how long it takes to make - and what you can personalize.";

const SUGGESTIONS = [
  'Show me birthday gifts.',
  'I need an anniversary gift.',
  'What customized gifts do you offer?',
  'What are your delivery charges?',
  'How can I place an order?',
  'I want to check my order.',
];

const SESSION_KEY = 'subwikha_chat_session';

// How long the assistant is given to answer before the request is abandoned
// and the reader is offered a retry.
const REQUEST_TIMEOUT_MS = 25000;

// How often the open chat asks the server whether an admin has replied.
// Only runs while the chat is actually open, so it costs nothing to a
// visitor who never opens it.
const POLL_INTERVAL_MS = 4000;

/**
 * A random, private id for this browser's conversation.
 *
 * It is the only thing that links a browser to its own chat. It is never sent
 * to another customer and grants nothing on its own - the server and the
 * Firestore rules both check it before returning anything.
 */
function getSessionId() {
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      const bytes = new Uint8Array(24);
      (window.crypto || window.msCrypto).getRandomValues(bytes);
      id = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    // Private browsing with storage blocked - the chat still works, it just
    // will not remember the conversation.
    return `sess_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  }
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [minimised, setMinimised] = useState(false);
  const [messages, setMessages] = useState([{ role: 'ai', text: WELCOME_MESSAGE, createdAt: new Date().toISOString() }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');         // 'human' | 'unavailable' | ''
  const [showSuggestions, setShowSuggestions] = useState(true);
  // True when the conversation is scrolled to the bottom. When it is false the
  // reader has deliberately scrolled up to read an older message, and the
  // widget must NOT yank them back down - a scroll-to-bottom button appears
  // instead.
  const [atBottom, setAtBottom] = useState(true);
  const panelRef = useRef(null);
  const messagesRef = useRef(null);
  const messagesEndRef = useRef(null);
  const pinnedRef = useRef(true);
  const lastFocusedRef = useRef(null);
  const openedOnceRef = useRef(false);
  const sessionIdRef = useRef(null);

  /** Scrolls the conversation to the newest message. */
  const scrollToBottom = useCallback((smooth = true) => {
    const el = messagesRef.current;
    if (!el) return;
    pinnedRef.current = true;
    setAtBottom(true);
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  // Keep the newest message in view - unless the reader has scrolled up.
  useEffect(() => {
    if (!pinnedRef.current) return;
    const el = messagesRef.current;
    if (!el) return;
    // The DOM has to be updated before the height is measured.
    const id = requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(id);
  }, [messages, loading]);

  // Opening the chat shows the welcome message, at the bottom.
  useEffect(() => {
    if (open) scrollToBottom(false);
  }, [open, scrollToBottom]);

  /** Is the reader at the bottom? If not, stop following the conversation. */
  const onMessagesScroll = useCallback(() => {
    const el = messagesRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distance < 64;
    pinnedRef.current = near;
    setAtBottom(near);
  }, []);

  // Same focus-trap / Escape-to-close pattern already used for the cart drawer
  // (src/components/Cart/Cart.jsx) - kept consistent rather than reinvented here.
  useEffect(() => {
    if (!open) return;
    lastFocusedRef.current = document.activeElement;
    panelRef.current?.querySelector('input')?.focus();

    function onKeyDown(e) {
      if (e.key === 'Escape') { setOpen(false); return; }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusable = Array.from(panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      lastFocusedRef.current?.focus?.();
    };
  }, [open]);

  // ── Load the conversation this browser had before ─────────────────────
  useEffect(() => {
    const sessionId = getSessionId();
    sessionIdRef.current = sessionId;
    let cancelled = false;
    // The chat button is on every page, but the old conversation is only
    // interesting to somebody who actually opens the chat. The request waits
    // until the page has painted, so it never competes with the page's own
    // first render.
    let timer = null;
    const start = async () => {
      try {
        const res = await fetch(`/api/chat?action=history&sessionId=${encodeURIComponent(sessionId)}`);
        const data = await res.json();
        if (cancelled || !data.ok || !data.messages?.length) return;
        setMessages(data.messages.map(m => ({
          role: m.sender === 'customer' ? 'user' : (m.sender === 'admin' ? 'admin' : 'ai'),
          text: m.message,
          createdAt: m.createdAt,
        })));
        setShowSuggestions(false);
        if (data.conversation?.status === 'needs_human') setStatus('human');
      } catch {
        // The chat still works; it just starts fresh.
      }
    };
    if (document.readyState === 'complete') timer = setTimeout(start, 2500);
    else window.addEventListener('load', () => { timer = setTimeout(start, 2500); }, { once: true });
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
  }, []);

  // ── Live updates: an admin's reply arrives without a refresh ──────────
  //
  // This polls the same history endpoint the chat already loads on open,
  // rather than subscribing to Firestore directly from the browser.
  //
  // The reason is the security rules. A browser can only be allowed to read
  // the documents that match its own query, and the rules engine proves that
  // by the SHAPE of the query - it cannot hand the query's own filter value
  // back to the rule to compare against. So a rule like
  // `resource.data.sessionId == request.query.sessionId` can never be true:
  // there is no such thing as request.query.sessionId. That rule denied
  // every read, silently, so the live subscription never delivered anything
  // and an admin's reply only appeared after a reload.
  //
  // The server has no such problem: it authenticates with the Admin SDK,
  // which bypasses the rules entirely, and can check the session itself. So
  // the browser asks the server for its own conversation, exactly as it does
  // when the chat opens.
  useEffect(() => {
    if (!open) return;
    const sessionId = sessionIdRef.current;
    if (!sessionId) return;

    let cancelled = false;
    let timer = null;

    const poll = async () => {
      try {
        const res = await fetch(`/api/chat?action=history&sessionId=${encodeURIComponent(sessionId)}`);
        const data = await res.json().catch(() => null);
        if (cancelled || !data?.ok || !data.messages?.length) return;

        setMessages((prev) => {
          // Keep whatever is on screen, and add anything new. Messages the
          // browser already has (matched by id, or by client id for the one
          // it posted optimistically) are not repeated.
          const known = new Set(prev.flatMap((m) => [m.id, m.clientMessageId].filter(Boolean)));
          const additions = data.messages
            .filter((m) => !known.has(m.id))
            .map((m) => ({
              id: m.id,
              role: m.sender === 'customer' ? 'user' : (m.sender === 'admin' ? 'admin' : 'ai'),
              text: m.message,
              createdAt: m.createdAt,
            }));
          if (!additions.length) return prev;
          return [...prev, ...additions];
        });
        if (data.conversation?.status === 'needs_human') setStatus('human');
      } catch {
        // The server is unreachable - the chat still works over the API; the
        // live update just waits for the next poll.
      }
    };

    poll();
    timer = setInterval(poll, POLL_INTERVAL_MS);

    return () => { cancelled = true; if (timer) clearInterval(timer); };
  }, [open]);

  function toggleOpen() {
    setOpen(v => {
      const next = !v;
      if (next && !openedOnceRef.current) {
        openedOnceRef.current = true;
        trackEvent('chat_opened', {});
      }
      return next;
    });
  }

  const sendMessage = useCallback(async (text) => {
    const clean = (text || '').trim();
    if (!clean || loading) return;

    const clientMessageId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const optimistic = { role: 'user', text: clean, createdAt: new Date().toISOString(), clientMessageId };
    setMessages(prev => [...prev, optimistic]);
    setInput('');
    setShowSuggestions(false);
    setStatus('');
    setLoading(true);
    trackEvent('chat_message_sent', {});

    // A request that never comes back would leave the send button disabled
    // for ever, so it is given a deadline of its own.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: clean,
          sessionId: sessionIdRef.current,
          clientMessageId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setMessages(m => [...m, {
          role: 'ai',
          text: data.error || 'Something went wrong. Please try again, or DM us on Instagram @subwikhahub.',
          error: true,
          // What to send again if the reader presses Try again.
          retryText: clean,
          createdAt: new Date().toISOString(),
        }]);
        if (data.unavailable) setStatus('unavailable');
      } else {
        setMessages(m => [...m, {
          id: data.messageId,
          role: 'ai',
          text: data.reply,
          createdAt: data.createdAt || new Date().toISOString(),
        }]);
      }
    } catch (err) {
      const timedOut = err?.name === 'AbortError';
      setMessages(m => [...m, {
        role: 'ai',
        text: timedOut
          ? `The assistant is taking too long to answer right now. Please try again, or reach us on Instagram ${SITE.instagramHandle}.`
          : 'Could not reach the assistant. Please check your connection, or DM us on Instagram @subwikhahub.',
        error: true,
        retryText: clean,
        createdAt: new Date().toISOString(),
      }]);
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }, [loading]);

  /**
   * Try the last question again.
   *
   * The failed attempt and the reader's original question are both removed
   * first, so a retry never leaves two copies of the same message on screen.
   */
  const retryMessage = useCallback((text) => {
    if (loading || !text) return;
    setMessages(prev => prev.filter(m => !m.error && !(m.role === 'user' && m.text === text)));
    sendMessage(text);
  }, [loading, sendMessage]);

  function handleSubmit(e) {
    e.preventDefault();
    sendMessage(input);
  }

  // ── "Talk to a human" ─────────────────────────────────────────────────
  const talkToHuman = async () => {
    setStatus('human');
    setMessages(m => [...m, {
      role: 'ai',
      text: `Of course - here is how to reach the team:\n\n`
        + `• WhatsApp: ${SITE.whatsapp ? (SITE.phoneDisplay || `+${SITE.whatsapp}`) : 'use the WhatsApp button on this page'}\n`
        + `• Instagram: ${SITE.instagramHandle}\n`
        + `• Email: ${SITE.email}\n\n`
        + `We are open ${SITE.supportHours}. Someone will pick it up and help you directly. `
        + `If you would rather we replied here, leave your email below and we will come back to you.`,
      createdAt: new Date().toISOString(),
    }]);
    try {
      await fetch('/api/chat?action=human', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sessionIdRef.current }),
      });
      trackEvent('chat_human_requested', {});
    } catch {
      // The message with the contact details is already on screen.
    }
  };

  // ── Clear the conversation ────────────────────────────────────────────
  const clearChat = async () => {
    try {
      await fetch('/api/chat?action=clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sessionIdRef.current }),
      });
    } catch {
      // Even if the server cannot clear it, the screen is reset below.
    }
    setMessages([{ role: 'ai', text: WELCOME_MESSAGE, createdAt: new Date().toISOString() }]);
    setShowSuggestions(true);
    setStatus('');
    trackEvent('chat_cleared', {});
  };

  return (
    <>
      <button
        className={styles.btn}
        onClick={toggleOpen}
        aria-label={open ? 'Close chat assistant' : 'Open chat assistant'}
        aria-expanded={open}
      >
        {open ? <CloseIcon /> : <ChatIcon />}
      </button>

      {open && (
        <div
          ref={panelRef}
          className={`${styles.panel} ${minimised ? styles.panelMinimised : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="Chat with Subwikha's Hub assistant"
          // data-lenis-prevent: the site-wide Lenis smooth-scroll listens for
          // wheel events on the window and calls preventDefault() on them, so
          // a wheel over the chat scrolled the PAGE behind it instead of the
          // conversation. Lenis skips any event whose path contains an
          // element with this attribute, which hands the wheel back to the
          // browser - and the browser scrolls the conversation, because that
          // is the scroll container under the pointer. The cart drawer and
          // the admin drawer already opt out the same way.
          data-lenis-prevent
        >
          <div className={styles.header}>
            <div className={styles.headerTitle}>
              <span className={styles.headerName}>Subwikha's Hub Assistant</span>
              <span className={styles.headerSub}>Ask about products, shipping &amp; more</span>
            </div>
            <div className={styles.headerActions}>
              <button
                className={styles.minBtn}
                onClick={() => setMinimised(v => !v)}
                aria-label={minimised ? 'Expand the chat' : 'Minimise the chat'}
                title={minimised ? 'Expand' : 'Minimise'}
              >
                {minimised ? '▢' : '-'}
              </button>
              <button className={styles.closeBtn} onClick={() => setOpen(false)} aria-label="Close chat">
                <CloseIcon small />
              </button>
            </div>
          </div>

          {!minimised && (
            <>
              <div
                className={styles.messages}
                ref={messagesRef}
                onScroll={onMessagesScroll}
                aria-live="polite"
              >
                {messages.map((m, i) => (
                  <div
                    key={m.id || m.clientMessageId || i}
                    className={`${styles.bubble} ${m.role === 'user' ? styles.bubbleUser : (m.role === 'admin' ? styles.bubbleAdmin : (m.error ? styles.bubbleError : styles.bubbleBot))}`}
                  >
                    {m.role === 'admin' && <span className={styles.senderTag}>Subwikha's Hub</span>}
                    <span className={styles.bubbleText}>{m.text}</span>
                    {m.retryText && (
                      <button
                        type="button"
                        className={styles.retryBtn}
                        onClick={() => retryMessage(m.retryText)}
                        disabled={loading}
                      >
                        ↻ Try again
                      </button>
                    )}
                    {m.createdAt && <span className={styles.time}>{formatTime(m.createdAt)}</span>}
                  </div>
                ))}
                {loading && (
                  <div className={`${styles.bubble} ${styles.bubbleBot}`}>
                    <span className={styles.typing}><span /><span /><span /></span>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Shown when the reader has scrolled up to read an older
                  message - a new answer must not drag them away from it. */}
              {!atBottom && (
                <button
                  type="button"
                  className={styles.scrollDown}
                  onClick={() => scrollToBottom(true)}
                  aria-label="Scroll to the latest message"
                >
                  <span aria-hidden="true">↓</span> Latest message
                </button>
              )}

              {showSuggestions && !loading && (
                <div className={styles.suggestions}>
                  {SUGGESTIONS.map(s => (
                    <button key={s} className={styles.suggestion} onClick={() => sendMessage(s)}>{s}</button>
                  ))}
                </div>
              )}

              {status === 'unavailable' && (
                <p className={styles.statusNote}>
                  The assistant is busy right now - it may be on a short break, or it may
                  have had a limit on how many messages it can answer at once. Please try
                  again in a moment, or reach us on{' '}
                  {SITE.whatsapp ? (
                    <a
                      href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent("Hi Subwikha's Hub, I have a question about a gift.")}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      WhatsApp
                    </a>
                  ) : (
                    <Link to="/contact">our contact page</Link>
                  )}
                  {' '}or on{' '}
                  <a href={SITE.instagramUrl} target="_blank" rel="noreferrer">Instagram {SITE.instagramHandle}</a>{' '}
                  - a human will always help.
                </p>
              )}
              {status === 'human' && (
                <p className={styles.statusNote}>A human has been notified. We reply {SITE.supportHours}.</p>
              )}

              <div className={styles.quickRow}>
                <button className={styles.quickBtn} onClick={talkToHuman}>💬 Talk to a human</button>
                <button className={styles.quickBtn} onClick={clearChat}>🗑 Clear chat</button>
              </div>

              <form className={styles.form} onSubmit={handleSubmit}>
                <input
                  type="text"
                  className={styles.input}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Type your question..."
                  aria-label="Type your question"
                  maxLength={500}
                  disabled={loading}
                />
                <button type="submit" className={styles.sendBtn} disabled={loading || !input.trim()} aria-label="Send message">
                  <SendIcon />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}

function formatTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function ChatIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
    </svg>
  );
}

function CloseIcon({ small }) {
  const s = small ? 14 : 24;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M2 21l21-9L2 3v7l15 2-15 2v7z" />
    </svg>
  );
}
