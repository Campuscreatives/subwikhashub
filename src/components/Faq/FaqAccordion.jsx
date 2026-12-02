/**
 * The FAQ accordion.
 *
 * ── Why <details> and not a div with a click handler ──────────────────────
 *
 * Two reasons, and the second one is the important one.
 *
 * 1. It works with no JavaScript at all. The answer is in the document, the
 *    browser opens and closes it, and it is reachable by keyboard, by
 *    screen reader and by find-in-page without any of that being code.
 *
 * 2. The answer stays in the HTML. This page is prerendered at build time,
 *    and a crawler reads that file without running any of the site's
 *    JavaScript. A <details> whose <summary> is closed still has its answer
 *    text in the source, so the answer is crawlable and quotable. A div
 *    whose content is removed from the DOM until it is clicked would not be.
 *
 * That second point is what makes the FAQPage schema honest: the schema
 * describes answers that are genuinely in the page, not answers that exist
 * only for a machine.
 *
 * ── Why the open state is controlled ───────────────────────────────────────
 *
 * A native <details> keeps its own open state, and the browser toggles it
 * when the summary is clicked. But the page also needs to open a particular
 * question - that is what the "related questions" links do - and React has
 * to be told about it, or the next render would close it again.
 *
 * So the open state lives in React, and the browser's own toggle is reported
 * back through onToggle. The element is still a real <details>: it still
 * works with JavaScript disabled, it is still keyboard operable, and its
 * answer is still in the HTML.
 */
import styles from './FaqAccordion.module.css';

/**
 * One question and its answer.
 *
 * `open` is the controlled open state and `onToggle` reports the reader's
 * own clicks back to the page. `renderExtra` is called with the answer, so
 * the page can put the related questions and the contact prompt inside the
 * open answer - where a reader who has just read the answer will actually
 * see them, rather than at the bottom of a long list they have already
 * scrolled past.
 */
export default function FaqAccordion({
  question,
  answer,
  id,
  open = false,
  onToggle,
  renderExtra,
}) {
  return (
    <details
      className={styles.item}
      id={id}
      open={open}
      onToggle={(e) => onToggle?.(id, e.target.open)}
    >
      <summary className={styles.question}>
        <span className={styles.questionText}>{question}</span>
        <span className={styles.marker} aria-hidden="true" />
      </summary>
      <div className={styles.answer}>
        <p className={styles.answerText}>{answer}</p>
        {renderExtra?.()}
      </div>
    </details>
  );
}

/**
 * A list of questions, all from one category.
 *
 * `items` is a list of { q, a }. `renderExtra` receives the question, so the
 * page can offer the related questions for it.
 *
 * An item may carry its own `id`; when it does, that id is used instead of
 * the generated one. The page needs that, because the id has to stay the
 * same whether the list is filtered or not - a "related question" link that
 * pointed at a different element after a search would be broken.
 */
export function FaqAccordionGroup({
  items,
  idPrefix = 'faq',
  renderExtra,
  openFirst = true,
  openState = {},
  onToggle,
}) {
  return (
    <div className={styles.list}>
      {items.map((item, index) => {
        const id = item.id || `${idPrefix}-${index}`;
        return (
          <FaqAccordion
            key={item.q}
            id={id}
            question={item.q}
            answer={item.a}
            open={openState[id] ?? (openFirst && index === 0)}
            onToggle={onToggle}
            renderExtra={renderExtra ? () => renderExtra(item) : undefined}
          />
        );
      })}
    </div>
  );
}
