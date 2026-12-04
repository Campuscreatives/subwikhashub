import { useState, useRef } from 'react';
import Seo from '../../components/Seo/Seo';
import { staticHeads } from '../../lib/seo';
import { SITE } from '../../data/site';
import emailjs from '@emailjs/browser';
import toast from 'react-hot-toast';
import { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY } from '../../lib/emailjsConfig';
import { isValidEmail } from '../../lib/validators';
import GiftReminder from '../../components/GiftReminder/GiftReminder';
import styles from './Contact.module.css';

export default function Contact() {
  const formRef = useRef(null);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    if (errors[name]) setErrors(err => ({ ...err, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Please enter your name';
    if (!form.email.trim()) errs.email = 'Please enter your email';
    else if (!isValidEmail(form.email)) errs.email = 'Please enter a valid email address';
    if (!form.message.trim()) errs.message = 'Please enter a message';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setLoading(true);
    try {
      await emailjs.sendForm(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        formRef.current,
        EMAILJS_PUBLIC_KEY
      );
      setSent(true);
      toast.success('Message sent! We\'ll reply within 24 hours.');
    } catch (err) {
      toast.error('Something went wrong. Please DM us on Instagram.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`page-container ${styles.contact}`}>
      <Seo head={staticHeads.contact()} />

      <div className={styles.header}>
        <span className="section-label">Get In Touch</span>
        <h1 className={styles.title}>Contact Our Gift Shop in Coimbatore</h1>
        <p className={styles.subtitle}>
          Send us a question, an idea for a custom gift, or the details of an order. We reply
          within 24 hours, Monday to Saturday.
        </p>
      </div>

      <div className={styles.inner}>
        {/* Info */}
        <div className={styles.info}>
          <div className={styles.infoCard}>
            <span className={styles.infoIcon}>📸</span>
            <div>
              <h4 className={styles.infoTitle}>Instagram</h4>
              <p className={styles.infoText}>
                <a href="https://www.instagram.com/subwikhahub" target="_blank" rel="noreferrer" style={{ color: 'var(--gold)' }}>@subwikhahub</a>
                <br />DM us for custom orders & enquiries
              </p>
            </div>
          </div>

          <div className={styles.infoCard}>
            <span className={styles.infoIcon}>◆</span>
            <div>
              <h4 className={styles.infoTitle}>Custom Orders</h4>
              <p className={styles.infoText}>
                Every gift on the site can carry your photo, a name, a date or a message. Tell us
                what you have in mind and we will tell you honestly whether we can make it.
              </p>
            </div>
          </div>

          <div className={styles.infoCard}>
            <span className={styles.infoIcon}>⏱</span>
            <div>
              <h4 className={styles.infoTitle}>Response Time</h4>
              <p className={styles.infoText}>We reply within 24 hours<br />Mon–Sat, 10am–7pm IST</p>
            </div>
          </div>

          {/* The number the shop can actually be reached on - a call or a
              WhatsApp message, both of which reach a person. */}
          {SITE.phone && (
            <div className={styles.infoCard}>
              <span className={styles.infoIcon}>✆</span>
              <div>
                <h4 className={styles.infoTitle}>Call or WhatsApp</h4>
                <p className={styles.infoText}>
                  <a href={`tel:${SITE.phone}`} style={{ color: 'var(--gold)' }}>{SITE.phoneDisplay || SITE.phone}</a>
                  <br />Fastest for order updates and custom-order questions
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Form */}
        <div className={styles.formWrap}>
          {sent ? (
            <div className={styles.thankYou}>
              <span className={styles.thankIcon}>◈</span>
              <h3>Thank You!</h3>
              <p>Your message has been received. We'll get back to you shortly.</p>
              <button className="btn-outline" onClick={() => { setSent(false); setForm({ name: '', email: '', subject: '', message: '' }); }}>
                Send Another
              </button>
            </div>
          ) : (
            <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
              <div className={styles.formGrid}>
                <div className={styles.field}>
                  <label htmlFor="contact-name">Name *</label>
                  <input id="contact-name" name="name" value={form.name} onChange={handleChange} placeholder="Your name" className={`${styles.input} ${errors.name ? styles.inputError : ''}`} aria-invalid={!!errors.name} />
                  {errors.name && <span className={styles.errorMsg}>{errors.name}</span>}
                </div>
                <div className={styles.field}>
                  <label htmlFor="contact-email">Email *</label>
                  <input id="contact-email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="your@email.com" className={`${styles.input} ${errors.email ? styles.inputError : ''}`} aria-invalid={!!errors.email} />
                  {errors.email && <span className={styles.errorMsg}>{errors.email}</span>}
                </div>
              </div>
              <div className={styles.field}>
                <label htmlFor="contact-subject">Subject</label>
                <input id="contact-subject" name="subject" value={form.subject} onChange={handleChange} placeholder="How can we help?" className={styles.input} />
              </div>
              <div className={styles.field}>
                <label htmlFor="contact-message">Message *</label>
                <textarea id="contact-message" name="message" value={form.message} onChange={handleChange} rows={5} placeholder="Tell us about your gifting needs..." className={`${styles.textarea} ${errors.message ? styles.inputError : ''}`} aria-invalid={!!errors.message} />
                {errors.message && <span className={styles.errorMsg}>{errors.message}</span>}
              </div>
              <button type="submit" className="btn-gold" style={{ width: '100%', padding: '16px' }} disabled={loading}>
                {loading ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>

      <div style={{ marginTop: 64, paddingTop: 48, borderTop: '1px solid rgba(201,168,76,0.15)' }}>
        <GiftReminder />
      </div>
    </div>
  );
}
