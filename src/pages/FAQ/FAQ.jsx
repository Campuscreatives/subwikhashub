import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../../seo/content';
import Seo from '../../components/Seo/Seo';
import { staticHeads } from '../../lib/seo';
import { FAQ_CATEGORIES, FAQS, faqId, relatedFor } from '../../data/faqs';
import { SITE, DELIVERY_SUMMARY, whatsappLink } from '../../data/site';
import FaqSearch from '../../components/Faq/FaqSearch';
import { FaqAccordionGroup } from '../../components/Faq/FaqAccordion';
import FaqRelated from '../../components/Faq/FaqRelated';
import styles from './FAQ.module.css';

// Answer Engine Optimization (AEO) / Generative Engine Optimization (GEO) note:
// this page exists specifically so AI answer engines (ChatGPT, Perplexity, Google AI
// Overviews, Gemini, Copilot, etc.) and traditional search have a clean, direct-answer
// source to extract and cite when someone asks a natural-language question about this
// business. Every answer here is a plain, self-contained sentence or two - no marketing
// fluff, no "click here to find out" - because that's what gets quoted verbatim. Content
// (src/data/faqs.js) is sourced only from what's already true elsewhere on the site
// (PolicyPage.jsx, Checkout.jsx, About.jsx, Contact.jsx) - nothing here is invented for
// SEO purposes. The FAQPage JSON-LD (src/lib/seo.js, rendered by <Seo>) is built from the same
// FAQS array as the visible Q&A - a mismatch between what's shown and what's marked up reads as manipulative to both AI
// crawlers and Google, and defeats the purpose.
//
// Everything a reader sees is in the document before any JavaScript runs: the accordion
// is a native <details>, so a crawler that never executes a script still reads every
// question and every answer. Nothing here is content that exists only for a machine.

// The categories, with each question's position inside its category. The position
// is what makes a question's id stable (`faq-<category>-<index>`), so a "related
// question" suggestion points at the same element whether or not the page is
// filtered at the time.
const CATEGORIES = FAQ_CATEGORIES.map((cat) => ({
  ...cat,
  questions: cat.questions.map((q, index) => ({ ...q, index, category: cat.id })),
}));

const matches = (item, needle) =>
  !needle
  || item.q.toLowerCase().includes(needle)
  || item.a.toLowerCase().includes(needle);

export default function FAQ() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  // Which questions the reader has opened, by id. It is held here rather
  // than in the DOM so that opening a question from a "related questions"
  // link survives the next render instead of being closed again by it.
  const [openState, setOpenState] = useState({});
  // The question we are about to move to. Held in state (rather than acted on
  // directly) so the move happens after React has put the target on the page.
  const [pendingJump, setPendingJump] = useState(null);

  const needle = query.trim().toLowerCase();

  // The categories that still have something to show, with the questions
  // that match. An empty search and no category selected shows everything.
  const visible = useMemo(
    () =>
      CATEGORIES.map((cat) => ({
        ...cat,
        questions: cat.questions.filter(
          (item) => (activeCategory === 'all' || cat.id === activeCategory) && matches(item, needle),
        ),
      })).filter((cat) => cat.questions.length > 0),
    [needle, activeCategory],
  );

  // How many questions each category holds, given the current search. The
  // number on a tab tells the reader what is behind it before they click.
  const counts = useMemo(() => {
    const out = {};
    for (const cat of CATEGORIES) {
      out[cat.id] = cat.questions.filter((item) => matches(item, needle)).length;
    }
    return out;
  }, [needle]);

  const resultCount = visible.reduce((n, cat) => n + cat.questions.length, 0);

  // The reader opened or closed a question.
  const onToggle = useCallback((id, open) => {
    setOpenState((prev) => (prev[id] === open ? prev : { ...prev, [id]: open }));
  }, []);

  // Put the question we are jumping to in the middle of the screen, with the
  // keyboard focus on it - so a reader who used a screen reader lands on the
  // question they chose, not back at the top of the page.
  useEffect(() => {
    if (!pendingJump) return;
    const el = document.getElementById(pendingJump.id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.querySelector('summary')?.focus({ preventScroll: true });
    }
    setPendingJump(null);
  }, [pendingJump, visible]);

  const jumpTo = (target) => {
    const id = faqId(target.category, target.index);
    setQuery('');
    setActiveCategory(target.category);
    // Open it in React, so the next render does not close it again.
    setOpenState((prev) => ({ ...prev, [id]: true }));
    setPendingJump({ id });
  };

  const chooseCategory = (id) => {
    setActiveCategory(id);
    if (id !== 'all') {
      requestAnimationFrame(() => {
        document.getElementById(`faq-category-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const wa = whatsappLink('Hi! I have a question about a gift.');

  return (
    <div className={`page-container ${styles.page}`}>
      <Seo head={staticHeads.faq(FAQS)} />

      <Breadcrumbs LinkComp={Link} items={[{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }]} />

      <div className={styles.header}>
        <span className="section-label">Help Center</span>
        <h1 className={styles.title}>Frequently Asked Questions</h1>
        <p className={styles.subtitle}>
          Direct answers about ordering custom gifts, making time, delivery across India,
          payment, returns and picking the right gift.
        </p>
      </div>

      {/* The answer-first paragraph. An answer engine quotes the sentence that
          answers the question, so it is written to stand on its own. */}
      <p className={styles.lead}>
        {SITE.name} is a handmade gift studio in {SITE.city}, {SITE.region}, and delivers
        across {SITE.countryName}. {DELIVERY_SUMMARY} Payment is through Razorpay (UPI, cards,
        net banking, wallets) - you can pay the whole order at checkout, or pay an advance of
        25% or 50% now and the balance in cash on delivery.
      </p>

      <FaqSearch
        categories={CATEGORIES.map((c) => ({ id: c.id, label: c.label, count: counts[c.id] }))}
        query={query}
        onQueryChange={setQuery}
        activeCategory={activeCategory}
        onCategoryChange={chooseCategory}
        resultCount={resultCount}
        totalCount={FAQS.length}
      />

      {visible.length === 0 ? (
        <div className={styles.empty}>
          <h2 className={styles.emptyTitle}>No question matches that yet</h2>
          <p className={styles.emptyText}>
            We have not written that one down, but we answer every message - usually within
            24 hours, {SITE.supportHours}.
          </p>
          <div className={styles.emptyActions}>
            <Link to="/contact" className="btn-gold">Ask us directly</Link>
            <button type="button" className="btn-outline" onClick={() => { setQuery(''); setActiveCategory('all'); }}>
              Show all questions
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.sections}>
          {visible.map((cat) => (
            <section
              key={cat.id}
              className={styles.section}
              id={`faq-category-${cat.id}`}
              aria-labelledby={`faq-category-${cat.id}-heading`}
            >
              <h2 className={styles.sectionTitle} id={`faq-category-${cat.id}-heading`}>
                {cat.label}
              </h2>
              <p className={styles.sectionBlurb}>{cat.blurb}</p>
              <FaqAccordionGroup
                items={cat.questions.map((item) => ({ ...item, id: faqId(cat.id, item.index) }))}
                idPrefix={`faq-${cat.id}`}
                // The first question of the first category starts open, so
                // the page shows what an answer looks like rather than a
                // wall of closed rows.
                openFirst={!needle && cat.id === visible[0].id}
                openState={openState}
                onToggle={onToggle}
                renderExtra={(item) => (
                  <FaqRelated
                    questions={relatedFor(cat.id, 3, item.q)}
                    onJump={jumpTo}
                  />
                )}
              />
            </section>
          ))}
        </div>
      )}

      <section className={styles.cta} aria-labelledby="faq-cta-heading">
        <h2 className={styles.ctaTitle} id="faq-cta-heading">Still have a question?</h2>
        <p className={styles.ctaText}>
          We reply within 24 hours, {SITE.supportHours}. Call or WhatsApp {SITE.phoneDisplay},
          message {SITE.instagramHandle}, or send us a note.
        </p>
        <div className={styles.ctaActions}>
          <Link to="/contact" className="btn-gold">Send a message</Link>
          {wa && (
            <a href={wa} className="btn-outline" target="_blank" rel="noopener noreferrer">
              WhatsApp {SITE.phoneDisplay}
            </a>
          )}
          <a href={SITE.instagramUrl} className="btn-outline" target="_blank" rel="noopener noreferrer">
            Instagram {SITE.instagramHandle}
          </a>
        </div>
        <p className={styles.ctaFoot}>
          Looking for something specific? Browse the <Link to="/shop" className={styles.ctaLink}>shop</Link>,
          find a gift with the <Link to="/gift-finder" className={styles.ctaLink}>gift finder</Link>, or
          check <Link to="/shipping" className={styles.ctaLink}>shipping</Link> and
          {' '}<Link to="/returns" className={styles.ctaLink}>returns</Link>.
        </p>
      </section>
    </div>
  );
}
