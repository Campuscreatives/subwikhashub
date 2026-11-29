import { useEffect, useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where,
} from 'firebase/firestore';
import toast from 'react-hot-toast';
import { db } from '../../firebase';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import styles from './AdminChat.module.css';

const CONVERSATIONS = 'chatConversations';
const MESSAGES = 'chatMessages';

const STATUS_LABELS = {
  active: 'Active',
  needs_human: 'Waiting for a human',
  resolved: 'Resolved',
};

const STATUS_COLORS = {
  active: '#6c8ebf',
  needs_human: '#f5a623',
  resolved: '#4ade80',
};

export default function AdminChat() {
  const { checking, authed, logout } = useAdminAuth();
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  // Which conversation the message list currently belongs to. Adjusting the
  // state when the selection changes (rather than inside an effect) avoids
  // showing the previous conversation's messages for a frame.
  const [messagesFor, setMessagesFor] = useState(null);
  if (selected && selected.id !== messagesFor) {
    setMessagesFor(selected.id);
    setMessages([]);
  }

  // ── The conversation list, live ────────────────────────────────────────
  useEffect(() => {
    if (!authed) return;
    let cancelled = false;

    const listQuery = query(collection(db, CONVERSATIONS), orderBy('lastMessageAt', 'desc'));
    const unsubscribe = onSnapshot(
      listQuery,
      (snapshot) => {
        if (cancelled) return;
        const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setConversations(data);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        if (!cancelled) {
          setLoading(false);
          toast.error('Could not load the conversations — are the Firestore rules published?');
        }
      },
    );

    return () => { cancelled = true; unsubscribe(); };
  }, [authed]);

  // ── The messages of the selected conversation, live ────────────────────
  useEffect(() => {
    if (!selected) return;
    let cancelled = false;

    const messagesQuery = query(
      collection(db, MESSAGES),
      where('conversationId', '==', selected.id),
    );
    const unsubscribe = onSnapshot(
      messagesQuery,
      (snapshot) => {
        if (cancelled) return;
        const data = snapshot.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() ?? 0;
            const tb = b.createdAt?.toMillis?.() ?? 0;
            return ta - tb;
          });
        setMessages(data);
      },
      (err) => console.error(err),
    );

    return () => { cancelled = true; unsubscribe(); };
  }, [selected]);

  const filtered = useMemo(() => conversations.filter(c => {
    if (filter === 'needs_human') return c.status === 'needs_human';
    if (filter === 'active') return c.status === 'active';
    if (filter === 'resolved') return c.status === 'resolved';
    return true;
  }).filter(c => {
    const s = search.trim().toLowerCase();
    if (!s) return true;
    return (c.customerName || '').toLowerCase().includes(s)
      || (c.customerEmail || '').toLowerCase().includes(s)
      || (c.id || '').toLowerCase().includes(s);
  }), [conversations, filter, search]);

  const stats = useMemo(() => ({
    total: conversations.length,
    waiting: conversations.filter(c => c.status === 'needs_human').length,
    active: conversations.filter(c => c.status === 'active').length,
    resolved: conversations.filter(c => c.status === 'resolved').length,
  }), [conversations]);

  const sendReply = async (e) => {
    e.preventDefault();
    const text = reply.trim();
    if (!text || !selected) return;
    setSending(true);
    try {
      await db.collection(MESSAGES).add({
        conversationId: selected.id,
        sessionId: selected.sessionId,
        sender: 'admin',
        message: text,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, CONVERSATIONS, selected.id), {
        status: 'active',
        updatedAt: serverTimestamp(),
        lastMessageAt: serverTimestamp(),
      });
      setReply('');
    } catch (err) {
      console.error(err);
      toast.error('The reply could not be sent');
    } finally {
      setSending(false);
    }
  };

  const setStatus = async (status) => {
    if (!selected) return;
    try {
      await updateDoc(doc(db, CONVERSATIONS, selected.id), { status, updatedAt: serverTimestamp() });
      toast.success(status === 'resolved' ? 'Conversation resolved' : 'Conversation reopened');
    } catch (err) {
      console.error(err);
      toast.error('Could not update the conversation');
    }
  };

  if (checking || !authed) {
    return (
      <div className={styles.loadingState}>
        <div className={styles.loadingSpinner} />
        <p>Checking admin session...</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.topLeft}>
          <img src="/logo.png" alt="" className={styles.topLogo} />
          <div className={styles.topText}>
            <span className={styles.topBrand}>Subwikha's Hub</span>
            <span className={styles.topLabel}>Chats</span>
          </div>
        </div>
        <nav className={styles.topNav}>
          <NavLink to="/admin/orders"    className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Orders</NavLink>
          <NavLink to="/admin/leads"     className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Leads</NavLink>
          <NavLink to="/admin/feedback"  className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Feedback</NavLink>
          <NavLink to="/admin/chat"      className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Chats</NavLink>
          <NavLink to="/admin/products"  className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Products</NavLink>
          <NavLink to="/admin/delivery"  className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Delivery</NavLink>
          <NavLink to="/admin/settings"  className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Settings</NavLink>
          <NavLink to="/admin/analytics" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Analytics</NavLink>
          <NavLink to="/admin/gallery"   className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Gallery</NavLink>
        </nav>
        <div className={styles.topRight}>
          <button className={styles.logoutBtn} onClick={logout}>Logout</button>
        </div>
      </header>

      <div className={styles.content}>
        <div className={styles.statsRow}>
          <Stat label="Conversations" value={stats.total} />
          <Stat label="Waiting for a human" value={stats.waiting} color="#f5a623" />
          <Stat label="Active" value={stats.active} color="#6c8ebf" />
          <Stat label="Resolved" value={stats.resolved} color="#4ade80" />
        </div>

        <div className={styles.layout}>
          {/* ── The list ── */}
          <div className={styles.listPane}>
            <div className={styles.listHead}>
              <select className={styles.select} value={filter} onChange={e => setFilter(e.target.value)}>
                <option value="all">All conversations</option>
                <option value="needs_human">Waiting for a human</option>
                <option value="active">Active</option>
                <option value="resolved">Resolved</option>
              </select>
              <input
                className={styles.search}
                placeholder="Search name, email or id..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            {loading ? (
              <div className={styles.loadingState}><div className={styles.loadingSpinner} /><p>Loading chats...</p></div>
            ) : filtered.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>💬</span>
                <p>{conversations.length === 0 ? 'No chats yet.' : 'No chats match that filter.'}</p>
              </div>
            ) : (
              <div className={styles.list}>
                {filtered.map(c => (
                  <button
                    key={c.id}
                    className={`${styles.listItem} ${selected?.id === c.id ? styles.listItemActive : ''}`}
                    onClick={() => setSelected(c)}
                  >
                    <div className={styles.listItemTop}>
                      <span className={styles.listItemName}>
                        {c.customerName || c.customerEmail || 'Anonymous customer'}
                      </span>
                      <span
                        className={styles.badge}
                        style={{
                          color: STATUS_COLORS[c.status] || '#888',
                          background: `${STATUS_COLORS[c.status] || '#888'}18`,
                          borderColor: `${STATUS_COLORS[c.status] || '#888'}35`,
                        }}
                      >
                        {STATUS_LABELS[c.status] || c.status}
                      </span>
                    </div>
                    <span className={styles.listItemMeta}>
                      {c.customerEmail || c.id.slice(0, 8)} · {formatDate(c.lastMessageAt)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── The conversation ── */}
          <div className={styles.thread}>
            {!selected ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>👈</span>
                <p>Choose a conversation to read it.</p>
              </div>
            ) : (
              <>
                <div className={styles.threadHead}>
                  <div>
                    <h3 className={styles.threadTitle}>
                      {selected.customerName || 'Anonymous customer'}
                    </h3>
                    <p className={styles.threadSub}>
                      {selected.customerEmail || 'No email given'} · started {formatDate(selected.createdAt)}
                      {selected.humanRequestedAt && ` · asked for a human ${formatDate(selected.humanRequestedAt)}`}
                    </p>
                  </div>
                  <div className={styles.threadActions}>
                    {selected.status === 'resolved' ? (
                      <button className={styles.smallBtn} onClick={() => setStatus('active')}>Reopen</button>
                    ) : (
                      <button className={styles.smallBtn} onClick={() => setStatus('resolved')}>✓ Mark resolved</button>
                    )}
                  </div>
                </div>

                <div className={styles.messages}>
                  {messages.map(m => (
                    <div
                      key={m.id}
                      className={`${styles.bubble} ${m.sender === 'customer' ? styles.bubbleUser : (m.sender === 'admin' ? styles.bubbleAdmin : styles.bubbleAi)}`}
                    >
                      <span className={styles.senderTag}>
                        {m.sender === 'customer' ? 'Customer' : (m.sender === 'admin' ? 'You' : 'Assistant')}
                      </span>
                      <span className={styles.bubbleText}>{m.message}</span>
                      <span className={styles.time}>{formatTime(m.createdAt)}</span>
                    </div>
                  ))}
                  {messages.length === 0 && <p className={styles.threadEmpty}>No messages in this conversation.</p>}
                </div>

                <form className={styles.replyBox} onSubmit={sendReply}>
                  <textarea
                    className={styles.textarea}
                    rows={3}
                    value={reply}
                    onChange={e => setReply(e.target.value)}
                    placeholder="Reply to the customer — they see it in the chat straight away..."
                    aria-label="Your reply"
                  />
                  <button className={styles.primaryBtn} type="submit" disabled={sending || !reply.trim()}>
                    {sending ? 'Sending…' : 'Send reply'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div className={styles.statCard}>
      <span className={styles.statValue} style={color ? { color } : {}}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}

function formatDate(ts) {
  if (!ts) return '—';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function formatTime(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}
