import { useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { Clock, CheckCircle, Palette, Package } from 'lucide-react';
import { submitOrder, type SavedOrder } from '@/lib/orderStore';
import { generateOrderId, safeImageUrl } from '@/lib/security';
import { useAuth } from '@/lib/AuthContext';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { sendBrowserNotification, getNotificationPermission, requestNotificationPermission, isNotificationSupported } from '@/lib/notifications';

interface PaymentProps {
  amount: number;
  description: string;
  refImage?: string;
  onDone: () => void;
}

const UPI_ID = 'mudra@upi'; // 🔁 Replace with your real UPI ID
const QR_IMAGE = '/images/upi-qr.png'; // 🔁 Replace with your real QR code image

export default function Payment({ amount, description, refImage, onDone }: PaymentProps) {
  const { user, signInWithGoogle } = useAuth();
  const [step, setStep] = useState<'form' | 'pay' | 'done'>('form');
  const [orderId, setOrderId] = useState('');
  const [cloudSynced, setCloudSynced] = useState(true);
  const [orderCopied, setOrderCopied] = useState(false);

  // Customer info (auto-filled when signed in with Google)
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(() => {
    try {
      return localStorage.getItem('mudra_user_phone') || '';
    } catch {
      return '';
    }
  });
  const [utr, setUtr] = useState('');

  useEffect(() => {
    if (user) {
      if (!name && user.displayName) setName(user.displayName);
      if (!email && user.email) setEmail(user.email);
      // Auto-fill saved phone number from user profile (Firestore + instant localStorage cache)
      getDoc(doc(db, 'users', user.uid))
        .then((snap) => {
          const savedPhone = snap.exists() ? (snap.data()?.phone as string | undefined) : undefined;
          if (savedPhone) {
            setPhone((prev) => prev || savedPhone);
            try { localStorage.setItem('mudra_user_phone', savedPhone); } catch {}
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    gsap.fromTo('.pay-card', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', delay: 0.1 });
  }, []);

  const copyUPI = () => {
    navigator.clipboard.writeText(UPI_ID).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  // Step 1: Validate & proceed to QR
  const handleProceedToPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert('Please sign in with Google first to place an order.');
      return;
    }
    const cleanPhone = phone.trim();
    if (cleanPhone) {
      try { localStorage.setItem('mudra_user_phone', cleanPhone); } catch {}
      setDoc(doc(db, 'users', user.uid), { phone: cleanPhone, displayName: name.trim(), email: user.email }, { merge: true }).catch(() => {});
    }
    setStep('pay');
    window.scrollTo(0, 0);
  };

  // Step 2: Customer confirms payment, saves order
  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert('Please sign in with Google before submitting your order.');
      setStep('form');
      return;
    }
    const cleanUtr = utr.trim();
    if (!Number.isFinite(amount) || amount <= 0) {
      alert('Invalid order amount. Please restart checkout.');
      return;
    }
    if (!/^[A-Za-z0-9]{8,30}$/.test(cleanUtr)) {
      alert('Please enter a valid UTR / Transaction Reference number (8–30 letters or digits, no spaces).');
      return;
    }
    setSubmitting(true);

    const validatedRefImage = safeImageUrl(refImage);
    const newOrderId = generateOrderId();
    const order: SavedOrder = {
      id: newOrderId,
      orderId: newOrderId,
      userId: user?.uid || undefined,
      customerName: name.trim(),
      customerEmail: (user?.email || email).trim().toLowerCase(),
      customerPhone: phone.trim(),
      amount,
      description,
      utrReference: cleanUtr,
      upiId: UPI_ID,
      refImage: (validatedRefImage && validatedRefImage.length < 950000) ? validatedRefImage : '',
      status: 'pending_verification',
      adminNote: '',
      date: new Date().toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }),
      createdAt: Date.now(),
    };

    try {
      const result = await submitOrder(order);
      setOrderId(result.orderId);
      setCloudSynced(result.syncedToCloud);
      sendBrowserNotification(
        'Order Placed!',
        `Order ${result.orderId} (₹${amount.toLocaleString('en-IN')}) received. We will verify your payment shortly.`
      );
      setStep('done');
      window.scrollTo(0, 0);
    } catch (err) {
      console.error('Failed to submit order:', err);
      alert('Something went wrong saving your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 1.5rem' }}>
      <div
        className="pay-card sketch-border-lg sketch-shadow"
        style={{ backgroundColor: 'var(--paper-bg)', maxWidth: '500px', width: '100%', padding: '3rem 2.5rem' }}
      >

        {/* ─── STEP 1: SIGN-IN GATE + CUSTOMER DETAILS FORM ─── */}
        {step === 'form' && !user && (
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            <span className="eyebrow" style={{ display: 'block' }}>Account Required</span>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.9rem', fontWeight: 300, color: 'var(--charcoal)' }}>
              Sign in to Continue
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--pencil-gray)', lineHeight: 1.6 }}>
              To complete your purchase of <strong>₹{amount.toLocaleString('en-IN')}</strong> and keep your order &amp; receipt private, please sign in with Google.
            </p>
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent('mudra-require-login', {
                    detail: { returnTo: 'payment', reason: 'Sign in or create an account to complete your purchase securely.' },
                  })
                )
              }
              className="btn-border"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', padding: '0.75rem 1.8rem', margin: '0.5rem auto 0', backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)' }}
            >
              <span>Sign In / Create Account</span>
            </button>
            <button type="button" onClick={onDone} className="btn-border" style={{ borderStyle: 'dashed', margin: '0 auto', padding: '0.45rem 1.4rem', fontSize: '0.74rem' }}>
              <span>← Back</span>
            </button>
          </div>
        )}

        {step === 'form' && user && (
          <form onSubmit={handleProceedToPay} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '0.5rem' }}>
              <span className="eyebrow" style={{ display: 'block', marginBottom: '0.3rem' }}>Order Details</span>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', fontWeight: 300, color: 'var(--charcoal)', marginBottom: '0.4rem' }}>
                Your Information
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--pencil-gray)' }}>{description}</p>
            </div>

            {/* Amount Badge */}
            <div style={{
              backgroundColor: 'var(--paper-bg-dark)', border: '2px solid var(--pencil-border)',
              borderRadius: '8px', padding: '0.8rem 1.5rem', textAlign: 'center'
            }}>
              <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--pencil-gray)', display: 'block' }}>
                Amount to Pay
              </span>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--charcoal)', fontWeight: 600 }}>
                ₹{amount.toLocaleString('en-IN')}
              </span>
            </div>

            {!user && (
              <div style={{
                backgroundColor: 'var(--paper-bg-dark)',
                border: '1.5px dashed var(--pencil-border)',
                borderRadius: '8px',
                padding: '0.9rem 1rem',
                textAlign: 'center',
              }}>
                <p style={{ fontSize: '0.78rem', color: 'var(--pencil-gray)', marginBottom: '0.6rem' }}>
                  Sign in with Google to save this order privately to your account &amp; auto-fill details.
                </p>
                <button
                  type="button"
                  onClick={() => signInWithGoogle().catch(() => {})}
                  className="btn-border"
                  style={{ fontSize: '0.76rem', padding: '0.45rem 1.2rem' }}
                >
                  <span>Sign in with Google</span>
                </button>
              </div>
            )}

            <div className="form-field">
              <label htmlFor="pay-name">Full Name *</label>
              <input
                id="pay-name" type="text" placeholder="Ananya Shah"
                value={name} onChange={e => setName(e.target.value)} required
              />
            </div>

            <div className="form-field">
              <label htmlFor="pay-email">Email Address *</label>
              <input
                id="pay-email" type="email" placeholder="you@example.com"
                value={email} onChange={e => setEmail(e.target.value)} required readOnly
                style={{ opacity: 0.85, cursor: 'not-allowed' }}
              />
              <span style={{ fontSize: '0.68rem', color: 'var(--pencil-gray)', display: 'block', marginTop: '0.2rem' }}>
                Linked to your signed-in Google account.
              </span>
            </div>

            <div className="form-field">
              <label htmlFor="pay-phone">Phone / WhatsApp *</label>
              <input
                id="pay-phone" type="tel" placeholder="+91 98765 43210"
                value={phone} onChange={e => setPhone(e.target.value)} required
              />
            </div>

            <button type="submit" className="btn-border" style={{ marginTop: '0.5rem' }}>
              <span>Continue to Payment →</span>
            </button>
          </form>
        )}

        {/* ─── STEP 2: QR CODE + PAYMENT CONFIRMATION ─── */}
        {step === 'pay' && (
          <form onSubmit={handleConfirmPayment} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ textAlign: 'center' }}>
              <span className="eyebrow" style={{ display: 'block', marginBottom: '0.3rem' }}>Scan &amp; Pay</span>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', fontWeight: 300, color: 'var(--charcoal)', marginBottom: '0.3rem' }}>
                Complete Payment
              </h2>
            </div>

            {/* Amount */}
            <div style={{
              backgroundColor: 'var(--paper-bg-dark)', border: '2px solid var(--pencil-border)',
              borderRadius: '8px', padding: '0.6rem 1.5rem', textAlign: 'center'
            }}>
              <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--pencil-gray)', display: 'block' }}>
                Pay Exactly
              </span>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--charcoal)', fontWeight: 600 }}>
                ₹{amount.toLocaleString('en-IN')}
              </span>
            </div>

            {/* QR Code */}
            <div style={{ textAlign: 'center' }}>
              <div className="sketch-border" style={{
                display: 'inline-block', padding: '1rem', backgroundColor: '#fff', borderRadius: '4px'
              }}>
                <img
                  src={QR_IMAGE}
                  alt="UPI QR Code"
                  width={180}
                  height={180}
                  decoding="async"
                  fetchPriority="high"
                  style={{ width: '180px', height: '180px', display: 'block', objectFit: 'contain' }}
                />
              </div>
            </div>

            {/* UPI ID */}
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '0.78rem', color: 'var(--pencil-gray)', marginBottom: '0.4rem' }}>Or pay using UPI ID:</p>
              <button type="button" onClick={copyUPI} style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                background: 'var(--paper-bg-dark)', border: '1.5px dashed var(--pencil-border)',
                borderRadius: '6px', padding: '0.5rem 1.2rem', cursor: 'pointer',
                fontFamily: 'monospace', fontSize: '1rem', color: 'var(--charcoal)', fontWeight: 600,
              }}>
                {UPI_ID}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '14px', height: '14px', opacity: 0.6 }}>
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
              </button>
              {copied && <span style={{ display: 'block', fontSize: '0.75rem', color: '#4CAF50', marginTop: '0.3rem', fontWeight: 600 }}>✓ Copied!</span>}
            </div>

            {/* Steps */}
            <div className="sketch-border" style={{
              padding: '1rem', backgroundColor: 'var(--paper-bg-dark)',
              fontSize: '0.82rem', color: 'var(--pencil-gray)', lineHeight: 1.8
            }}>
              <strong style={{ display: 'block', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--charcoal)', marginBottom: '0.3rem' }}>
                Steps
              </strong>
              1. Open GPay / PhonePe / Paytm / BHIM<br />
              2. Scan QR or enter UPI ID above<br />
              3. Pay exactly ₹{amount.toLocaleString('en-IN')}<br />
              4. Copy the <strong>UTR / Reference Number</strong> from success screen<br />
              5. Paste it below and confirm
            </div>

            {/* UTR Reference - KEY SECURITY FIELD */}
            <div className="form-field">
              <label htmlFor="pay-utr">
                UTR / Transaction Reference No. *
              </label>
              <input
                id="pay-utr"
                type="text"
                placeholder="e.g. 406812345678 or T2607191234567"
                value={utr}
                onChange={e => setUtr(e.target.value)}
                required
                style={{ fontFamily: 'monospace', letterSpacing: '0.05em' }}
              />
              <span style={{ fontSize: '0.68rem', color: 'var(--pencil-gray)', display: 'block', marginTop: '0.25rem' }}>
                Found in your UPI app under payment receipt / transaction details. This helps Mudra verify your payment.
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <button
                type="submit"
                className="btn-border"
                style={{ width: '100%', padding: '0.75rem 1.2rem', fontSize: '0.78rem', backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)', whiteSpace: 'nowrap' }}
                disabled={submitting}
              >
                <span>{submitting ? 'Saving Order…' : "✓ I've Paid — Submit Order"}</span>
              </button>
              <button
                type="button"
                onClick={() => setStep('form')}
                className="btn-border"
                style={{ width: '100%', padding: '0.55rem 1.2rem', fontSize: '0.74rem', borderStyle: 'dashed', whiteSpace: 'nowrap' }}
              >
                <span>← Back to Details</span>
              </button>
            </div>

            <p style={{ fontSize: '0.7rem', color: 'var(--pencil-gray)', textAlign: 'center', lineHeight: 1.6 }}>
              Your order is saved only after submitting. Mudra will verify your UTR number within 24 hours.
            </p>
          </form>
        )}

        {/* ─── STEP 3: SUCCESS + ORDER ID ─── */}
        {step === 'done' && (
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%',
              backgroundColor: '#e8f5e9', border: '2px solid #4CAF50',
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto',
            }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#4CAF50" strokeWidth="2.5" style={{ width: '32px', height: '32px' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 300, color: 'var(--charcoal)', marginBottom: '0.5rem' }}>
                Order Placed!
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--pencil-gray)', lineHeight: 1.7 }}>
                Mudra will verify your UPI payment (UTR) within <strong>24 hours</strong> and confirm your order.
              </p>
            </div>

            {/* Order ID - BIG */}
            <div style={{
              backgroundColor: 'var(--paper-bg-dark)', border: '2px solid var(--pencil-border)',
              borderRadius: '8px', padding: '1.5rem',
            }}>
              <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--pencil-gray)', display: 'block', marginBottom: '0.4rem' }}>
                Your Order ID
              </span>
              <span style={{
                fontFamily: 'monospace', fontSize: '1.8rem', fontWeight: 700,
                color: 'var(--charcoal)', letterSpacing: '0.08em', display: 'block'
              }}>
                {orderId}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(orderId).then(() => {
                    setOrderCopied(true);
                    setTimeout(() => setOrderCopied(false), 2000);
                  });
                }}
                className="btn-border"
                style={{ marginTop: '0.75rem', padding: '0.3rem 1rem', fontSize: '0.7rem' }}
              >
                <span>{orderCopied ? '✓ Copied Order ID' : 'Copy Order ID'}</span>
              </button>
              <span style={{ fontSize: '0.72rem', color: 'var(--pencil-gray)', display: 'block', marginTop: '0.5rem' }}>
                Save this ID to track your order status.
              </span>
            </div>

            {!cloudSynced && (
              <div style={{
                backgroundColor: '#FDEDEC',
                border: '1.5px solid #E74C3C',
                color: '#B03A2E',
                borderRadius: '8px',
                padding: '0.9rem 1rem',
                fontSize: '0.8rem',
                lineHeight: 1.5,
                textAlign: 'left',
              }}>
                <strong>Warning:</strong> Your order could not be saved to the cloud database right now (saved on this browser only). Please screenshot this Order ID and message Mudra on WhatsApp/Email with your UTR number so she receives it.
              </div>
            )}

            <div className="sketch-border" style={{
              padding: '1rem', backgroundColor: 'var(--paper-bg-dark)',
              fontSize: '0.82rem', color: 'var(--pencil-gray)', lineHeight: 1.8, textAlign: 'left'
            }}>
              <strong style={{ display: 'block', color: 'var(--charcoal)', marginBottom: '0.5rem' }}>What happens next?</strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
                  <Clock size={15} style={{ color: '#E67E22', flexShrink: 0, marginTop: '2px' }} />
                  <span>Mudra verifies your UPI payment (UTR: <code style={{ fontFamily: 'monospace' }}>{utr}</code>)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
                  <CheckCircle size={15} style={{ color: '#27AE60', flexShrink: 0, marginTop: '2px' }} />
                  <span>Order confirmed → You can track status on the <strong>Track Order</strong> page</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
                  <Palette size={15} style={{ color: 'var(--charcoal)', flexShrink: 0, marginTop: '2px' }} />
                  <span>Mudra starts working on your artwork</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
                  <Package size={15} style={{ color: 'var(--pencil-gray)', flexShrink: 0, marginTop: '2px' }} />
                  <span>Delivered with shipping details</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
              {isNotificationSupported() && getNotificationPermission() === 'default' && (
                <button
                  type="button"
                  onClick={() => requestNotificationPermission()}
                  className="btn-border"
                  style={{ width: '100%', padding: '0.6rem 1rem', fontSize: '0.76rem', backgroundColor: '#FEF3E2', borderColor: '#E67E22', color: '#A04000' }}
                >
                  <span>Enable Alerts — Know When Payment Is Accepted</span>
                </button>
              )}
              <button
                onClick={() => {
                  // Navigate to order tracking - dispatch event App will catch
                  window.dispatchEvent(new CustomEvent('mudra-navigate', { detail: 'track' }));
                }}
                className="btn-border"
                style={{ flex: 1 }}
              >
                <span>Track My Order</span>
              </button>
              <button onClick={onDone} className="btn-border" style={{ borderStyle: 'dashed', flex: 1 }}>
                <span>Back to Home</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
