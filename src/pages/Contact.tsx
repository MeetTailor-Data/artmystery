import { useEffect, useRef, useState } from 'react';
import { db } from '@/lib/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { gsap } from 'gsap';
import PaintCanvas from '@/components/PaintCanvas';
import ServiceCanvasArt from '@/components/ServiceCanvasArt';
import { useAuth } from '@/lib/AuthContext';

gsap.registerPlugin();

interface ContactProps {
  preset: { subject: string; message: string } | null;
  clearPreset: () => void;
}

export default function Contact({ preset, clearPreset }: ContactProps) {
  const { user } = useAuth();
  const [sent, setSent]       = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const clearPresetRef = useRef(clearPreset);

  useEffect(() => {
    clearPresetRef.current = clearPreset;
  }, [clearPreset]);

  useEffect(() => {
    const tl = gsap.timeline({ delay: 0.1 });
    tl.fromTo('.con-h1-line', { y: '110%' }, { y: '0%', duration: 0.85, stagger: 0.08, ease: 'power3.out' })
      .fromTo('.con-left',  { opacity: 0, y: 25 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '-=0.45')
      .fromTo('.con-form',  { opacity: 0, y: 25 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '-=0.5');
  }, []);

  useEffect(() => {
    if (preset) {
      setSubject(preset.subject);
      setMessage(preset.message);
    }
  }, [preset]);

  useEffect(() => {
    return () => { clearPresetRef.current(); };
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) {
      alert('Please sign in with Google before sending a message.');
      return;
    }
    setSending(true);
    setSendError('');

    const formData = new FormData(e.currentTarget);
    const name  = (formData.get('name')    as string) || user.displayName || '';
    const email = (user.email || (formData.get('email') as string) || '').trim().toLowerCase();
    const subj  = formData.get('subject') as string;
    const msg   = formData.get('message') as string;

    const newInquiry = {
      userId: user.uid,
      name,
      email,
      phone: '+91 (Not Provided)',
      subject: subj,
      message: msg,
      date: new Date().toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      }),
      createdAt: Date.now(),
      status: 'pending'
    };

    let dbSaved = false;
    let emailSent = false;

    // Save to Firestore for Admin Dashboard
    try {
      await addDoc(collection(db, 'inquiries'), newInquiry);
      dbSaved = true;
    } catch (err) {
      console.error('Failed to save inquiry to Firestore:', err);
    }

    // Send email via Web3Forms
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_key: 'e69bb37d-2b7e-4b6c-8e01-1b913be21712',
          name, email,
          subject: `Mudra Art Contact Inquiry: ${subj}`,
          message: msg
        })
      });
      emailSent = res.ok;
    } catch (err) {
      console.error('Failed to send email API:', err);
    }

    setSending(false);
    if (!dbSaved && !emailSent) {
      setSendError('Could not send your message right now. Please try again or email artmystery31@gmail.com directly.');
      return;
    }
    setSent(true);
    if (clearPreset) clearPreset();
  }

  return (
    <div>
      {/* HERO */}
      <section className="notebook-grid" style={{
        position: 'relative',
        minHeight: '35vh',
        display: 'flex',
        alignItems: 'flex-end',
        padding: '3rem 4rem 3rem',
        borderBottom: '2px solid var(--pencil-border)',
        overflow: 'hidden',
      }}>
        <div className="hero-artwork-bg" style={{
          position: 'absolute', top: 0, right: 0,
          width: '45%', height: '100%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          pointerEvents: 'none', zIndex: 1,
        }}>
          <PaintCanvas count={3} opacity={0.15} colors={['#C4A47C', '#7A4D2B', '#E2CCBA']} />
          <svg style={{ width: '120px', height: '120px', opacity: 0.12 }} viewBox="0 0 24 24" fill="none" stroke="var(--charcoal)" strokeWidth="1.2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
          </svg>
        </div>

        <div style={{ position: 'relative', zIndex: 2 }}>
          <p className="eyebrow" style={{ marginBottom: '0.8rem' }}>Exhibitions · Collaborations · General Inquiries</p>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 'clamp(3rem, 7.5vw, 6rem)', fontWeight: 300, lineHeight: 0.95, overflow: 'hidden' }}>
            <span className="con-h1-line" style={{ display: 'block', transform: 'translateY(110%)' }}>Get in</span>
            <span className="con-h1-line" style={{ display: 'block', transform: 'translateY(110%)', fontStyle: 'italic', color: 'var(--pencil-gray)' }}>Touch</span>
          </h1>
        </div>
      </section>

      {/* TWO-COLUMN GRID */}
      <div className="con-grid" style={{
        display: 'grid',
        gridTemplateColumns: '1.1fr 1fr',
        gap: '5rem',
        padding: '6rem 4rem',
        maxWidth: 1100,
        margin: '0 auto',
      }}>
        {/* LEFT: Illustration & Contact details */}
        <div className="con-left" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          <div style={{ position: 'relative' }} className="sketch-shadow">
            <div
              style={{
                position: 'relative',
                width: '100%',
                paddingBottom: '75%',
                backgroundColor: 'var(--paper-bg-dark)',
                overflow: 'hidden',
              }}
              className="sketch-border"
            >
              <ServiceCanvasArt variant="contact" label="Studio Correspondence — Direct Inquiries" />
            </div>
          </div>

          <div>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: '2rem', fontWeight: 600, color: 'var(--charcoal)', marginBottom: '1rem' }}>
              Direct Inquiries
            </h2>
            <p style={{ fontSize: '0.9rem', lineHeight: '1.7', color: 'var(--pencil-gray)', marginBottom: '2rem' }}>
              For general questions, exhibition proposals, or collaborations — Mudra reviews and personally replies to every message within 48 hours.
            </p>
            <p style={{ fontSize: '0.84rem', lineHeight: '1.7', color: 'var(--pencil-gray)', borderLeft: '3px solid var(--soft-beige)', paddingLeft: '1rem', fontStyle: 'italic' }}>
              Looking to commission a custom portrait or painting? Visit the <strong>Commissions</strong> page for the full planning form.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '2rem' }}>
              {[
                { label: 'Email',     val: 'artmystery31@gmail.com',     link: 'mailto:artmystery31@gmail.com'          },
                { label: 'WhatsApp',  val: 'Start a Chat',                link: 'https://wa.me/919999999999'             },
                { label: 'Instagram', val: '@mudratailor.art',             link: 'https://instagram.com/mudratailor.art'  },
                { label: 'Studio',    val: 'Surat, Gujarat, India',        link: null                                     }
              ].map((row, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: '1rem' }}>
                  <span style={{ fontSize: '0.68rem', letterSpacing: '0.15em', color: 'var(--charcoal)', fontWeight: 700, textTransform: 'uppercase', minWidth: '100px' }}>
                    {row.label}
                  </span>
                  {row.link ? (
                    <a href={row.link} target={row.label !== 'Email' ? '_blank' : undefined} rel="noopener noreferrer"
                      style={{ fontSize: '0.9rem', color: 'var(--pencil-gray)', textDecoration: 'none', borderBottom: '1px dashed var(--pencil-gray)', paddingBottom: '2px', transition: 'color 0.2s, border-color 0.2s' }}
                      onMouseEnter={e => { e.currentTarget.style.color = 'var(--charcoal)'; e.currentTarget.style.borderColor = 'var(--charcoal)'; }}
                      onMouseLeave={e => { e.currentTarget.style.color = 'var(--pencil-gray)'; e.currentTarget.style.borderColor = 'var(--pencil-gray)'; }}>
                      {row.val}
                    </a>
                  ) : (
                    <span style={{ fontSize: '0.9rem', color: 'var(--pencil-gray)' }}>{row.val}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: General message form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ padding: '2.5rem 2rem', backgroundColor: 'var(--paper-bg-dark)', borderRadius: '15px 225px 15px 255px/255px 15px 225px 15px' }} className="sketch-border">
            <form ref={formRef} className="con-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.8rem' }}>
              {sent ? (
                <div style={{ textAlign: 'center', padding: '3rem 0' }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="var(--charcoal)" strokeWidth="1.5" style={{ width: '48px', height: '48px', margin: '0 auto 1.5rem', display: 'block' }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                  <p style={{ fontFamily: "var(--font-serif)", fontSize: '1.8rem', fontWeight: 300, marginBottom: '0.8rem', color: 'var(--charcoal)' }}>
                    Message Sent
                  </p>
                  <p style={{ fontSize: '0.9rem', color: 'var(--pencil-gray)', lineHeight: 1.7 }}>
                    Thank you. Mudra has received your note and will get back to you personally within 48 hours.
                  </p>
                </div>
              ) : !user ? (
                <div style={{ textAlign: 'center', padding: '2rem 0', display: 'flex', flexDirection: 'column', gap: '1.1rem', alignItems: 'center' }}>
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', fontWeight: 600, color: 'var(--charcoal)' }}>
                    Sign in to Send a Message
                  </h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--pencil-gray)', lineHeight: 1.6, maxWidth: '300px' }}>
                    Please sign in with Google to send an inquiry or message so Mudra can reply directly to your verified account.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent('mudra-require-login', {
                          detail: { returnTo: 'contact', reason: 'Sign in or create an account to send a message.' },
                        })
                      )
                    }
                    className="btn-border"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', padding: '0.65rem 1.6rem', backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)' }}
                  >
                    <span>Sign In / Create Account</span>
                  </button>
                </div>
              ) : (
                <>
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', fontWeight: 600, color: 'var(--charcoal)', borderBottom: '1.5px solid var(--pencil-border)', paddingBottom: '0.8rem', marginBottom: '0.5rem' }}>
                    Send a Message
                  </h3>

                  <div className="form-field">
                    <label htmlFor="con-name">Your name</label>
                    <input
                      id="con-name"
                      name="name"
                      type="text"
                      defaultValue={user.displayName || ''}
                      readOnly={Boolean(user.displayName)}
                      placeholder="Ananya Shah"
                      required
                      style={user.displayName ? { opacity: 0.85, cursor: 'not-allowed' } : undefined}
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="con-email">Email address</label>
                    <input id="con-email" name="email" type="email" value={user.email || ''} readOnly required style={{ opacity: 0.85, cursor: 'not-allowed' }} />
                  </div>

                  <div className="form-field">
                    <label htmlFor="con-subject">I'm writing about</label>
                    <select id="con-subject" name="subject" value={subject} onChange={e => setSubject(e.target.value)} required style={{ appearance: 'none' }}>
                      <option value="">Select a topic</option>
                      <option value="Exhibition/Collab">Exhibition or Collaboration</option>
                      <option value="Press/Media">Press or Media</option>
                      <option value="General Query">General Enquiry</option>
                      <option value="Other">Something else</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="con-message">Message</label>
                    <textarea id="con-message" name="message" value={message} onChange={e => setMessage(e.target.value)} placeholder="What would you like to discuss?" required />
                  </div>

                  {sendError && (
                    <p style={{ fontSize: '0.8rem', color: '#C0392B', backgroundColor: '#FDEDEC', padding: '0.6rem 0.85rem', borderRadius: '6px' }}>
                      {sendError}
                    </p>
                  )}

                  <button type="submit" className="btn-border" style={{ alignSelf: 'flex-start', marginTop: '0.5rem' }} disabled={sending}>
                    <span>{sending ? 'Sending…' : 'Send Message'}</span>
                  </button>
                </>
              )}
            </form>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .con-grid {
            grid-template-columns: 1fr !important;
            gap: 4rem !important;
            padding: 4rem 1.5rem !important;
          }
        }
        @media (max-width: 768px) {
          .hero-artwork-bg svg { display: none !important; }
          .hero-artwork-bg { width: 100% !important; opacity: 0.5 !important; }
        }
      `}</style>
    </div>
  );
}
