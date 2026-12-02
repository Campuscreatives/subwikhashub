import styles from './FaqRelated.module.css';

/**
 * The "related questions" block, shown inside an open answer.
 *
 * It sits inside the answer rather than below the list because that is where
 * a reader who has just read one answer is actually looking: they either
 * want the next related thing, or they want a person.
 *
 * The suggestions are buttons, not links, because choosing one has to open
 * that question - including when it is in another category and the reader
 * is currently filtering the page down to one.
 */
export default function FaqRelated({ questions, onJump }) {
  if (!questions?.length) return null;

  return (
    <div className={styles.related}>
      <p className={styles.label}>Related questions</p>
      <ul className={styles.list}>
        {questions.map((q) => (
          <li key={q.q}>
            <button type="button" className={styles.link} onClick={() => onJump?.(q)}>
              <span className={styles.arrow} aria-hidden="true">→</span>
              {q.q}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
