import { useEffect, useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  collection, deleteDoc, doc, getDocs, setDoc, updateDoc,
} from 'firebase/firestore';
import toast from 'react-hot-toast';
import { db } from '../../firebase';
import { auth } from '../../firebaseAuth';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import {
  DEFAULT_FEEDBACK_SETTINGS,
  FEEDBACK_CATEGORIES,
  FEEDBACK_REQUEST_STATUS,
  FEEDBACK_REQUEST_STATUS_LABELS,
  FEEDBACK_STATUS,
  FEEDBACK_STATUS_LABELS,
  RATING_LABELS,
  feedbackCategoryConfig,
} from '../../lib/feedback';
import styles from './AdminFeedback.module.css';

const COLLECTION = 'feedbacks';
const REQUESTS_COLLECTION = 'feedbackRequests';
const SETTINGS_COLLECTION = 'feedbackSettings';
const SETTINGS_DOC = 'main';

const CATEGORY_FILTERS = [
  { key: 'all', label: 'All Feedback' },
  { key: FEEDBACK_CATEGORIES.PRODUCT, label: 'Product' },
  { key: FEEDBACK_CATEGORIES.DELIVERY, label: 'Delivery' },
  { key: FEEDBACK_CATEGORIES.PACKAGING, label: 'Packaging' },
  { key: FEEDBACK_CATEGORIES.CUSTOMER_SERVICE, label: 'Customer Service' },
  { key: FEEDBACK_CATEGORIES.WEBSITE, label: 'Website' },
  { key: FEEDBACK_CATEGORIES.COMPLAINT, label: 'Complaints' },
  { key: FEEDBACK_CATEGORIES.SUGGESTION, label: 'Suggestions' },
  { key: FEEDBACK_CATEGORIES.GIFT_EXPERIENCE, label: 'Gift Experience' },
  { key: FEEDBACK_CATEGORIES.OTHER, label: 'Other' },
];

const STATUS_COLORS = {
  NEW: '#c9a84c',
  UNDER_REVIEW: '#6c8ebf',
  IN_PROGRESS: '#f5a623',
  RESOLVED: '#4ade80',
  CLOSED: '#888',
  APPROVED: '#4ade80',
  REJECTED: '#f87171',
};

const TABS = [
  { key: 'reviews', label: 'Reviews' },
  { key: 'requests', label: 'Invitations' },
  { key: 'settings', label: 'Settings' },
];

export default function AdminFeedback() {
  const { checking, authed, logout } = useAdminAuth();
  const [tab, setTab] = useState('reviews');

  const [items, setItems] = useState([]);
  const [requests, setRequests] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_FEEDBACK_SETTINGS);
  const [loading, setLoading] = useState(true);

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(null);
  const [notes, setNotes] = useState('');
  const [reply, setReply] = useState('');
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState('');
  // The personal review link for an order, so it can be copied and sent by
  // hand (WhatsApp, Instagram DM) instead of by email.
  const [manualLink, setManualLink] = useState(null);

  // ── Escape key + body scroll lock when drawer is open ─────────────────
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // ── Load everything the panel needs ───────────────────────────────────
  useEffect(() => {
    if (!authed) return;

    const load = async () => {
      setLoading(true);
      try {
        const [snap, reqSnap, setSnap] = await Promise.all([
          getDocs(collection(db, COLLECTION)),
          getDocs(collection(db, REQUESTS_COLLECTION)),
          getDocs(collection(db, SETTINGS_COLLECTION)),
        ]);

        const data = snap.docs.map(d => ({ firestoreId: d.id, ...d.data() }));
        data.sort((a, b) => {
          const ta = a.created_at?.toDate?.() ?? new Date(0);
          const tb = b.created_at?.toDate?.() ?? new Date(0);
          return tb - ta;
        });
        setItems(data);

        const reqs = reqSnap.docs.map(d => ({ firestoreId: d.id, ...d.data() }));
        reqs.sort((a, b) => {
          const ta = a.sentAt?.toDate?.() ?? new Date(0);
          const tb = b.sentAt?.toDate?.() ?? new Date(0);
          return tb - ta;
        });
        setRequests(reqs);

        const setDoc_ = setSnap.docs.find(d => d.id === SETTINGS_DOC);
        if (setDoc_) setSettings({ ...DEFAULT_FEEDBACK_SETTINGS, ...setDoc_.data() });
      } catch (err) {
        console.error(err);
        toast.error('Could not load the feedback');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [authed]);

  // ── Actions ───────────────────────────────────────────────────────────
  const save = async (item, patch) => {
    setSaving(true);
    try {
      await updateDoc(doc(db, COLLECTION, item.firestoreId), {
        ...patch,
        updated_at: new Date(),
      });
      setItems(prev => prev.map(i => (i.firestoreId === item.firestoreId ? { ...i, ...patch } : i)));
      setOpen(prev => (prev && prev.firestoreId === item.firestoreId ? { ...prev, ...patch } : prev));
      toast.success('Feedback updated');
    } catch (err) {
      console.error(err);
      toast.error('Could not update the feedback');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete ${item.feedback_reference}? This cannot be undone.`)) return;
    try {
      await deleteDoc(doc(db, COLLECTION, item.firestoreId));
      setItems(prev => prev.filter(i => i.firestoreId !== item.firestoreId));
      setOpen(null);
      toast.success('Feedback deleted');
    } catch (err) {
      console.error(err);
      toast.error('Could not delete the feedback');
    }
  };

  const saveSettings = async (patch) => {
    try {
      await setDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC), {
        ...settings,
        ...patch,
        updatedAt: new Date(),
      }, { merge: true });
      setSettings(s => ({ ...s, ...patch }));
      toast.success('Settings saved');
    } catch (err) {
      console.error(err);
      toast.error('Could not save the settings');
    }
  };

  /** The admin-only calls: they need the admin's ID token. */
  const adminFetch = async (path, body, method = 'POST') => {
    const token = await auth.currentUser?.getIdToken();
    const res = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || 'That did not work.');
    return data;
  };

  const resendRequest = async (orderId) => {
    setBusy(`resend-${orderId}`);
    try {
      const data = await adminFetch('/api/feedback?action=admin.resend', { orderId });
      if (data.link) setManualLink({ orderId, link: data.link });
      toast.success(data.sent ? 'The invitation went out again' : 'The invitation was not sent');
      const snap = await getDocs(collection(db, REQUESTS_COLLECTION));
      setRequests(snap.docs.map(d => ({ firestoreId: d.id, ...d.data() })));
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Could not re-send the invitation');
    } finally {
      setBusy('');
    }
  };

  const runReminders = async () => {
    setBusy('reminders');
    try {
      const data = await adminFetch('/api/feedback?action=admin.reminders', {});
      toast.success(`${data.remindersSent || 0} reminder${data.remindersSent === 1 ? '' : 's'} sent`);
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Could not run the reminders');
    } finally {
      setBusy('');
    }
  };

  const copyManualLink = async () => {
    if (!manualLink) return;
    try {
      await navigator.clipboard.writeText(manualLink.link);
      toast.success('Link copied - paste it into a WhatsApp or DM');
    } catch {
      toast.error('Could not copy it - select the link and copy it by hand');
    }
  };

  const exportCsv = async () => {
    setBusy('export');
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/feedback?action=admin.export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('The export failed.');
      const text = await res.text();
      const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `feedback-export-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Export downloaded');
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Could not export the feedback');
    } finally {
      setBusy('');
    }
  };

  // ── Filtering ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => items.filter(item => {
    if (categoryFilter !== 'all' && item.feedback_category !== categoryFilter) return false;
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (ratingFilter !== 'all' && String(item.rating) !== ratingFilter) return false;
    const s = search.trim().toLowerCase();
    if (!s) return true;
    return (item.feedback_reference || '').toLowerCase().includes(s)
      || (item.customer_name || '').toLowerCase().includes(s)
      || (item.customer_phone || '').includes(s)
      || (item.customer_email || '').toLowerCase().includes(s)
      || (item.feedback_message || '').toLowerCase().includes(s)
      || (item.order_id || '').toLowerCase().includes(s);
  }), [items, categoryFilter, statusFilter, ratingFilter, search]);

  const stats = useMemo(() => {
    const rated = items.filter(i => i.rating);
    const avg = rated.length ? (rated.reduce((s, i) => s + i.rating, 0) / rated.length) : 0;
    return {
      total: items.length,
      average: rated.length ? `${avg.toFixed(1)}★` : '—',
      positive: items.filter(i => i.rating >= 4).length,
      negative: items.filter(i => i.rating && i.rating <= 2).length,
      pending: items.filter(i => i.status === FEEDBACK_STATUS.NEW || i.status === FEEDBACK_STATUS.UNDER_REVIEW || i.status === FEEDBACK_STATUS.IN_PROGRESS).length,
      approved: items.filter(i => i.status === FEEDBACK_STATUS.APPROVED).length,
      rejected: items.filter(i => i.status === FEEDBACK_STATUS.REJECTED).length,
      featured: items.filter(i => i.is_featured).length,
      verified: items.filter(i => i.is_verified_purchase).length,
      resolvedComplaints: items.filter(i => i.feedback_category === FEEDBACK_CATEGORIES.COMPLAINT && i.status === FEEDBACK_STATUS.RESOLVED).length,
    };
  }, [items]);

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
            <span className={styles.topLabel}>Feedback</span>
          </div>
        </div>
        <nav className={styles.topNav}>
          <NavLink to="/admin/orders"    className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Orders</NavLink>
          <NavLink to="/admin/leads"     className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Leads</NavLink>
          <NavLink to="/admin/feedback"  className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Feedback</NavLink>
          <NavLink to="/admin/products"  className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Products</NavLink>
          <NavLink to="/admin/delivery"  className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Delivery</NavLink>
          <NavLink to="/admin/settings"  className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Settings</NavLink>
          <NavLink to="/admin/analytics" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Analytics</NavLink>
          <NavLink to="/admin/gallery"   className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}>Gallery</NavLink>
        </nav>
        <div className={styles.topRight}>
          <button className={styles.refreshBtn} onClick={() => window.location.reload()} disabled={loading}>↺ Refresh</button>
          <button className={styles.logoutBtn} onClick={logout}>Logout</button>
        </div>
      </header>

      <div className={styles.content}>
        {/* ── Tabs ── */}
        <div className={styles.filterTabs}>
          {TABS.map(t => (
            <button
              key={t.key}
              className={`${styles.tab} ${tab === t.key ? styles.tabActive : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              {t.key === 'reviews' && <span className={styles.tabCount}>{items.length}</span>}
              {t.key === 'requests' && <span className={styles.tabCount}>{requests.length}</span>}
            </button>
          ))}
        </div>

        {/* ══ REVIEWS ══ */}
        {tab === 'reviews' && (
          <>
            <div className={styles.statsRow}>
              <Stat label="Total Feedback" value={stats.total} />
              <Stat label="Average Rating" value={stats.average} color={stats.average !== '—' ? '#c9a84c' : undefined} />
              <Stat label="Approved" value={stats.approved} color="#4ade80" />
              <Stat label="Rejected" value={stats.rejected} color="#f87171" />
              <Stat label="Pending" value={stats.pending} color="#f5a623" />
              <Stat label="Featured" value={stats.featured} color="#c9a84c" />
              <Stat label="Verified" value={stats.verified} color="#6c8ebf" />
              <Stat label="Positive" value={stats.positive} color="#4ade80" />
              <Stat label="Negative" value={stats.negative} color="#ef4444" />
              <Stat label="Resolved Complaints" value={stats.resolvedComplaints} color="#6c8ebf" />
            </div>

            <div className={styles.toolbar}>
              <div className={styles.filterTabs}>
                {CATEGORY_FILTERS.map(c => (
                  <button
                    key={c.key}
                    className={`${styles.tab} ${categoryFilter === c.key ? styles.tabActive : ''}`}
                    onClick={() => setCategoryFilter(c.key)}
                  >
                    {c.label}
                    <span className={styles.tabCount}>
                      {c.key === 'all' ? items.length : items.filter(i => i.feedback_category === c.key).length}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.toolbar}>
              <select className={styles.select} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="all">All statuses</option>
                {Object.entries(FEEDBACK_STATUS).map(([key, label]) => (
                  <option key={key} value={key}>{FEEDBACK_STATUS_LABELS[key] || label}</option>
                ))}
              </select>
              <select className={styles.select} value={ratingFilter} onChange={e => setRatingFilter(e.target.value)}>
                <option value="all">All ratings</option>
                {[5, 4, 3, 2, 1].map(n => (
                  <option key={n} value={String(n)}>{n}★ - {RATING_LABELS[n]}</option>
                ))}
              </select>
              <input
                className={styles.search}
                placeholder="Search name, phone, reference, order or message..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <button className={styles.refreshBtn} onClick={exportCsv} disabled={busy === 'export'}>
                {busy === 'export' ? 'Exporting…' : '⬇ Export CSV'}
              </button>
            </div>

            {loading ? (
              <div className={styles.loadingState}><div className={styles.loadingSpinner} /><p>Loading feedback...</p></div>
            ) : filtered.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>💬</span>
                <p>{items.length === 0 ? 'No feedback yet.' : 'No feedback matches these filters.'}</p>
              </div>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Customer</th>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Overall Rating</th>
                      <th>Message</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(item => (
                      <tr key={item.firestoreId} className={styles.tableRow}>
                        <td>
                          <span className={styles.ref}>{item.feedback_reference}</span>
                          {item.is_featured && <span className={styles.featuredMark}>★ Featured</span>}
                          {item.is_verified_purchase && <span className={styles.verifiedMark}>✓ Verified</span>}
                        </td>
                        <td>
                          <div className={styles.customerCell}>
                            <span className={styles.customerName}>{item.is_anonymous ? 'Anonymous' : (item.customer_name || '-')}</span>
                            <span className={styles.customerSub}>{item.customer_phone || item.customer_email || ''}</span>
                          </div>
                        </td>
                        <td>
                          <span className={styles.productCell}>{item.product_name || '-'}</span>
                        </td>
                        <td><span className={styles.category}>{item.feedback_type || item.feedback_category}</span></td>
                        <td>
                          {item.rating
                            ? <span className={styles.rating}>{item.rating}★ <small>{RATING_LABELS[item.rating]}</small></span>
                            : <span className={styles.noRating}>—</span>}
                        </td>
                        <td><span className={styles.message}>{item.feedback_message || '-'}</span></td>
                        <td>
                          <span className={styles.badge} style={{ color: STATUS_COLORS[item.status] || '#888', background: `${STATUS_COLORS[item.status] || '#888'}18`, borderColor: `${STATUS_COLORS[item.status] || '#888'}35` }}>
                            {FEEDBACK_STATUS_LABELS[item.status] || item.status}
                          </span>
                        </td>
                        <td><span className={styles.date}>{formatDate(item.created_at)}</span></td>
                        <td>
                          <button className={styles.viewBtn} onClick={() => { setOpen(item); setNotes(item.internal_notes || ''); setReply(item.admin_reply || ''); }}>Open →</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className={styles.tableFooter}>{filtered.length} of {items.length} shown</p>
              </div>
            )}
          </>
        )}

        {/* ══ INVITATIONS ══ */}
        {tab === 'requests' && (
          <>
            <div className={styles.statsRow}>
              <Stat label="Invitations Sent" value={requests.length} />
              <Stat label="Awaiting Review" value={requests.filter(r => r.status === FEEDBACK_REQUEST_STATUS.SENT).length} color="#f5a623" />
              <Stat label="Reviewed" value={requests.filter(r => r.status === FEEDBACK_REQUEST_STATUS.SUBMITTED).length} color="#4ade80" />
              <Stat label="Failed" value={requests.filter(r => r.status === FEEDBACK_REQUEST_STATUS.FAILED).length} color="#ef4444" />
            </div>

            <div className={styles.toolbar}>
              <p className={styles.toolbarNote}>
                Every delivered order is invited to review by email. The link only works for that
                order, and the raw token is never stored - only a hash of it.
              </p>
              <button className={styles.refreshBtn} onClick={runReminders} disabled={busy === 'reminders'}>
                {busy === 'reminders' ? 'Running…' : '⏰ Run reminders now'}
              </button>
            </div>

            {requests.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>✉️</span>
                <p>No review invitations have been sent yet.</p>
              </div>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Status</th>
                      <th>Sent</th>
                      <th>Expires</th>
                      <th>Reminder</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map(r => (
                      <tr key={r.firestoreId} className={styles.tableRow}>
                        <td><span className={styles.ref}>{r.orderId}</span></td>
                        <td>
                          <div className={styles.customerCell}>
                            <span className={styles.customerName}>{r.customerName || '-'}</span>
                            <span className={styles.customerSub}>{r.customerEmail || ''}</span>
                          </div>
                        </td>
                        <td>
                          <span className={styles.badge} style={{ color: requestColor(r.status), background: `${requestColor(r.status)}18`, borderColor: `${requestColor(r.status)}35` }}>
                            {FEEDBACK_REQUEST_STATUS_LABELS[r.status] || r.status}
                          </span>
                          {r.lastError && <span className={styles.requestError}>{r.lastError}</span>}
                        </td>
                        <td><span className={styles.date}>{formatDate(r.sentAt)}</span></td>
                        <td><span className={styles.date}>{formatDate(r.expiresAt)}</span></td>
                        <td><span className={styles.date}>{r.reminderSentAt ? formatDate(r.reminderSentAt) : '-'}</span></td>
                        <td>
                          <button
                            className={styles.viewBtn}
                            onClick={() => resendRequest(r.orderId)}
                            disabled={busy === `resend-${r.orderId}`}
                          >
                            {busy === `resend-${r.orderId}` ? 'Sending…' : 'Re-send →'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {manualLink && (
              <section className={styles.card}>
                <h4 className={styles.cardTitle}>🔗 The personal link for {manualLink.orderId}</h4>
                <p className={styles.hint}>
                  This link opens the review form for that one order and nothing else. It is not
                  stored anywhere - only a hash of its token is - so if you lose it, press
                  <strong> Re-send</strong> above to make a new one (the old one stops working).
                </p>
                <input
                  className={styles.numberInput}
                  readOnly
                  value={manualLink.link}
                  onFocus={e => e.target.select()}
                  aria-label="The review link"
                />
                <div className={styles.actionRow}>
                  <button className={styles.primaryBtn} onClick={copyManualLink}>📋 Copy link</button>
                  <a
                    className={styles.smallBtn}
                    href={`https://wa.me/?text=${encodeURIComponent(`Hi! We would love to hear what you thought of your gift - it takes less than a minute: ${manualLink.link}`)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    💬 Send on WhatsApp
                  </a>
                </div>
              </section>
            )}
          </>
        )}

        {/* ══ SETTINGS ══ */}
        {tab === 'settings' && (
          <div className={styles.settingsGrid}>
            <section className={styles.card}>
              <h4 className={styles.cardTitle}>⏰ The one-time reminder</h4>
              <label className={styles.checkRow}>
                <input
                  type="checkbox"
                  checked={settings.remindersEnabled !== false}
                  onChange={e => saveSettings({ remindersEnabled: e.target.checked })}
                />
                <span>
                  <span className={styles.checkTitle}>Nudge customers who have not reviewed</span>
                  <span className={styles.checkHint}>
                    One email only, sent by the daily cron. Nobody is ever emailed twice, and nobody
                    is emailed before their gift has been delivered.
                  </span>
                </span>
              </label>
              <label className={styles.fieldLabel} style={{ marginTop: 16 }}>
                Days after delivery
              </label>
              <input
                type="number"
                min="0"
                max="60"
                className={styles.numberInput}
                value={settings.reminderDays ?? 3}
                onChange={e => setSettings(s => ({ ...s, reminderDays: e.target.value }))}
              />
              <button className={styles.primaryBtn} onClick={() => saveSettings({ reminderDays: Number(settings.reminderDays) || 0 })}>
                Save days
              </button>
            </section>

            <section className={styles.card}>
              <h4 className={styles.cardTitle}>✅ Publishing</h4>
              <label className={styles.checkRow}>
                <input
                  type="checkbox"
                  checked={settings.autoApproveVerified !== false}
                  onChange={e => saveSettings({ autoApproveVerified: e.target.checked })}
                />
                <span>
                  <span className={styles.checkTitle}>Publish verified reviews automatically</span>
                  <span className={styles.checkHint}>
                    A review that arrives with a valid order token is a real purchase, so it goes
                    straight onto the site. Everything else still waits for you to approve it.
                  </span>
                </span>
              </label>
              <label className={styles.fieldLabel} style={{ marginTop: 16 }}>
                How long a review link stays valid (days)
              </label>
              <input
                type="number"
                min="1"
                max="365"
                className={styles.numberInput}
                value={settings.tokenExpiryDays ?? 30}
                onChange={e => setSettings(s => ({ ...s, tokenExpiryDays: e.target.value }))}
              />
              <button className={styles.primaryBtn} onClick={() => saveSettings({ tokenExpiryDays: Number(settings.tokenExpiryDays) || 30 })}>
                Save days
              </button>
            </section>

            <section className={styles.card}>
              <h4 className={styles.cardTitle}>🔒 How the links work</h4>
              <ul className={styles.infoList}>
                <li>Each delivered order gets one invitation, addressed to the buyer only.</li>
                <li>The link carries a random token; the database stores only its SHA-256 hash.</li>
                <li>Re-sending rotates the token - the old link stops working immediately.</li>
                <li>A customer can review an order once; the second attempt is refused.</li>
                <li>The recipient of a surprise gift is never contacted.</li>
              </ul>
            </section>
          </div>
        )}
      </div>

      {open && (
        <div className={styles.drawerOverlay} onClick={() => setOpen(null)}>
          <div className={styles.drawer} onClick={e => e.stopPropagation()} data-lenis-prevent>

            {/* ── Fixed header ── */}
            <div className={styles.drawerHead}>
              <div>
                <h3 className={styles.drawerTitle}>{open.feedback_reference}</h3>
                <p className={styles.drawerSub}>{open.feedback_type || open.feedback_category} · {formatDate(open.created_at)}</p>
              </div>
              <button className={styles.closeBtn} onClick={() => setOpen(null)}>✕</button>
            </div>

            {/* ── Scrollable body ── */}
            <div className={styles.drawerBody}>

              {/* A. Feedback Information */}
              {(() => {
                const catConfig = feedbackCategoryConfig(open.feedback_category);
                return (
                  <section className={styles.card}>
                    <h4 className={styles.cardTitle}>💬 Feedback</h4>

                    {open.rating ? (
                      <div className={styles.overallRating}>
                        <span className={styles.overallLabel}>Overall rating</span>
                        <div className={styles.starsRow}>
                          {[1,2,3,4,5].map(n => (
                            <span key={n} className={n <= open.rating ? styles.starOn : styles.starOff}>★</span>
                          ))}
                          <span className={styles.ratingNumeric}>{open.rating}/5</span>
                          <span className={styles.ratingText}>{RATING_LABELS[open.rating]}</span>
                        </div>
                      </div>
                    ) : (
                      <p className={styles.noRatingNote}>No overall rating submitted</p>
                    )}

                    {(open.product_quality_rating || open.packaging_rating || open.delivery_rating) && (
                      <div className={styles.ratingBreakdown}>
                        <MiniRating label="Product quality" value={open.product_quality_rating} />
                        <MiniRating label="Packaging" value={open.packaging_rating} />
                        <MiniRating label="Delivery" value={open.delivery_rating} />
                      </div>
                    )}

                    {catConfig && Object.keys(open.details || {}).length > 0 && (
                      <div className={styles.detailsList}>
                        {catConfig.fields.map(field => {
                          const val = open.details?.[field.key];
                          if (!val || field.key === 'productName') return null;
                          return (
                            <div key={field.key} className={styles.detailRow}>
                              <span className={styles.detailLabel}>{field.label}</span>
                              {field.type === 'rating' ? (
                                <span className={styles.detailRating}>
                                  {[1,2,3,4,5].map(n => (
                                    <span key={n} className={n <= Number(val) ? styles.starOn : styles.starOff}>★</span>
                                  ))}
                                  <span className={styles.detailRatingNum}>{val}/5</span>
                                </span>
                              ) : (
                                <span className={styles.detailValue}>{val}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {open.recommendation !== null && open.recommendation !== undefined && (
                      <p className={styles.recommendLine}>
                        {open.recommendation ? '👍 Would recommend us' : '👎 Would not recommend us'}
                      </p>
                    )}
                    {open.feedback_message && (
                      <p className={styles.messageFull}>{open.feedback_message}</p>
                    )}
                    {(open.attachment_urls || []).length > 0 && (
                      <div className={styles.attachments}>
                        {open.attachment_urls.map(url => (
                          <a key={url} href={url} target="_blank" rel="noreferrer">
                            <img src={url} alt="Feedback attachment" />
                          </a>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })()}

              {/* B. Product Information
                  product_name / product_id come from the page the customer was on
                  when they submitted. details.productName is what they typed in the
                  "Which product?" text field. These can legitimately differ — both
                  are shown with clear labels so the admin is never confused. */}
              <section className={styles.card}>
                <h4 className={styles.cardTitle}>📦 Product</h4>
                {open.product_name || open.product_id ? (
                  <>
                    <Row label="Product" value={open.product_name} />
                    <Row label="Product ID" value={open.product_id} mono />
                    {open.source_page && <Row label="Submitted from" value={open.source_page} />}
                    {open.details?.productName && open.details.productName !== open.product_name && (
                      <Row label="Customer mentioned" value={open.details.productName} />
                    )}
                  </>
                ) : (
                  <>
                    {open.details?.productName
                      ? <Row label="Customer mentioned" value={open.details.productName} />
                      : <p className={styles.noRatingNote}>No product information recorded</p>}
                    {open.source_page && <Row label="Submitted from" value={open.source_page} />}
                  </>
                )}
              </section>

              {/* C. Customer Information */}
              <section className={styles.card}>
                <h4 className={styles.cardTitle}>👤 Customer</h4>
                <Row label="Name" value={open.is_anonymous ? 'Anonymous' : open.customer_name} />
                <Row label="Phone" value={open.customer_phone} />
                <Row label="Email" value={open.customer_email} />
              </section>

              {/* D. Order Information */}
              <section className={styles.card}>
                <h4 className={styles.cardTitle}>📋 Order</h4>
                <Row label="Order reference" value={open.order_id} mono />
                <Row label="Verified purchase" value={open.is_verified_purchase ? 'Yes ✓' : 'No'} />
              </section>

              {/* E. Moderation */}
              <section className={styles.card}>
                <h4 className={styles.cardTitle}>⚙ Moderation</h4>
                <div className={styles.actionRow}>
                  {Object.entries(FEEDBACK_STATUS).map(([key, label]) => (
                    <button
                      key={key}
                      className={`${styles.smallBtn} ${open.status === key ? styles.smallBtnActive : ''}`}
                      onClick={() => save(open, { status: key })}
                      disabled={saving}
                    >
                      {FEEDBACK_STATUS_LABELS[key] || label}
                    </button>
                  ))}
                </div>
                <div className={styles.actionRow} style={{ marginTop: 12 }}>
                  <button
                    className={`${styles.smallBtn} ${open.is_featured ? styles.smallBtnActive : ''}`}
                    onClick={() => save(open, { is_featured: !open.is_featured })}
                    disabled={saving}
                  >
                    {open.is_featured ? '★ Featured' : '☆ Feature this review'}
                  </button>
                </div>
                <p className={styles.hint}>
                  Only APPROVED reviews are shown on the site — homepage, reviews page and product
                  pages all read from the same approved list.
                </p>
              </section>

              {/* F. Reply & Notes */}
              <section className={styles.card}>
                <h4 className={styles.cardTitle}>📝 Reply &amp; notes</h4>
                <label className={styles.fieldLabel}>Reply to the customer (shown under the review)</label>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  value={reply}
                  onChange={e => setReply(e.target.value)}
                  placeholder="A reply the customer can be sent…"
                />
                <button className={styles.primaryBtn} onClick={() => save(open, { admin_reply: reply })} disabled={saving}>Save reply</button>

                <label className={styles.fieldLabel} style={{ marginTop: 16 }}>Internal notes (never shown to the customer)</label>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Private notes for the team…"
                />
                <button className={styles.primaryBtn} onClick={() => save(open, { internal_notes: notes })} disabled={saving}>Save notes</button>
              </section>

            </div>{/* end drawerBody */}

            {/* ── Fixed footer ── */}
            <div className={styles.drawerFooter}>
              <button className={styles.dangerBtn} onClick={() => remove(open)}>Delete this feedback</button>
            </div>

          </div>
        </div>
      )}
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

function Row({ label, value, mono }) {
  return (
    <div className={styles.infoRow}>
      <span className={styles.rowLabel}>{label}</span>
      <span className={`${styles.rowValue} ${mono ? styles.mono : ''}`}>{value || '—'}</span>
    </div>
  );
}

function MiniRating({ label, value }) {
  return (
    <div className={styles.miniRating}>
      <span className={styles.miniRatingLabel}>{label}</span>
      <span className={styles.miniRatingValue}>{value ? `${value} ★` : '-'}</span>
    </div>
  );
}

function requestColor(status) {
  switch (status) {
    case FEEDBACK_REQUEST_STATUS.SUBMITTED: return '#4ade80';
    case FEEDBACK_REQUEST_STATUS.FAILED: return '#ef4444';
    case FEEDBACK_REQUEST_STATUS.EXPIRED: return '#f5a623';
    case FEEDBACK_REQUEST_STATUS.REVOKED: return '#888';
    default: return '#c9a84c';
  }
}

function formatDate(ts) {
  if (!ts) return '-';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
