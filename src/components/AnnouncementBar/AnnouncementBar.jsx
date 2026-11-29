import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import styles from './AnnouncementBar.module.css';

// Every line here has to be true as written. The delivery charge is worked
// out from the customer's PIN code at checkout, so the bar cannot promise a
// free-shipping threshold the shop has not actually set.
const MESSAGES = [
  { icon: '✦', text: 'Made to order in Coimbatore · Nothing bought in and repackaged' },
  { icon: '🎁', text: 'Delivery charge worked out from your PIN code · Free collection from our studio' },
  { icon: '🎮', text: 'Play & Win up to 10% OFF · Visit the Game Zone', to: '/game' },
  { icon: '◆', text: 'Every order wrapped in paper and ribbon, with a handwritten card' },
];

export default function AnnouncementBar() {
  const [idx, setIdx] = useState(0);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setIdx(i => (i + 1) % MESSAGES.length);
        setFade(true);
      }, 300);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const msg = MESSAGES[idx];
  const className = `${styles.msg} ${fade ? styles.msgVisible : styles.msgHidden}`;

  return (
    <div className={styles.bar}>
      <div className={styles.track}>
        {msg.to ? (
          <Link to={msg.to} className={className}>
            <span className={styles.icon}>{msg.icon}</span>
            {msg.text}
          </Link>
        ) : (
          <p className={className}>
            <span className={styles.icon}>{msg.icon}</span>
            {msg.text}
          </p>
        )}
      </div>
      <div className={styles.dots}>
        {MESSAGES.map((_, i) => (
          <button key={i} className={`${styles.dot} ${i === idx ? styles.dotActive : ''}`} onClick={() => { setIdx(i); setFade(true); }} />
        ))}
      </div>
    </div>
  );
}
