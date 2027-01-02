import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, addDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { useAuth } from '@/lib/AuthContext';
import { safeImageUrl } from '@/lib/security';

interface CommissionPlannerProps {
  onSuccess: (amount: number, refImage?: string) => void;
}

const MEDIUMS = [
  { id: 'oil',       name: 'Oil on Canvas',               basePrice: 18000, desc: 'Rich, layered, and durable classical technique.' },
  { id: 'acrylic',   name: 'Acrylic on Canvas',            basePrice: 14000, desc: 'Vibrant colors, modern look, quick drying.' },
  { id: 'watercolour', name: 'Watercolour study',          basePrice: 9000,  desc: 'Fluid, soft, translucent details on cotton paper.' },
  { id: 'charcoal',  name: 'Charcoal & Graphite Sketch',  basePrice: 6500,  desc: 'High contrast, dramatic shadows, graphite textures.' },
];

const SIZES = [
  { id: 'small',  name: 'Small (8" × 10")',           mult: 1.0, desc: 'Perfect for small tables, desks, and gift studies.' },
  { id: 'medium', name: 'Medium (12" × 16")',          mult: 1.4, desc: 'Great for bedrooms, study areas, and wall frames.' },
  { id: 'large',  name: 'Large (18" × 24")',           mult: 1.9, desc: 'Ideal statement piece for living rooms and features.' },
  { id: 'mural',  name: 'Mural/Large Canvas (36" × 48")', mult: 3.5, desc: 'Large scale corporate feature or lounge highlight.' },
];

const FRAMES = [
  { id: 'none',    name: 'Unframed / Canvas edge only',       price: 0,    desc: 'Raw canvas edges painted neutrally.' },
  { id: 'charcoal', name: 'Sleek Charcoal Wooden Frame',      price: 1800, desc: 'Minimalist dark wood outline.' },
  { id: 'oak',     name: 'Premium Oak Frame (Warm Honey)',    price: 3200, desc: 'Classic heavy wood frame with premium backing.' },
];

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function compressImage(file: File, maxDim = 1600, quality = 0.85): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > h) { if (w > maxDim) { h = Math.round((h * maxDim) / w); w = maxDim; } }
        else        { if (h > maxDim) { w = Math.round((w * maxDim) / h); h = maxDim; } }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(event.target?.result as string); return; }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(event.target?.result as string);
      img.src = event.target?.result as string;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

const DRAFT_KEY = 'mudra_commission_draft_v1';

export default function CommissionPlanner({ onSuccess }: CommissionPlannerProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [medium, setMedium] = useState(MEDIUMS[0]);
  const [size, setSize] = useState(SIZES[1]);
  const [frame, setFrame] = useState(FRAMES[0]);
  const [desc, setDesc] = useState('');
  const [refImageName, setRefImageName] = useState('');
  const [refImageBase64, setRefImageBase64] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [clientName, setClientName] = useState(user?.displayName || '');
  const [clientEmail, setClientEmail] = useState(user?.email || '');
  const [clientPhone, setClientPhone] = useState(() => {
    try {
      return localStorage.getItem('mudra_user_phone') || '';
    } catch {
      return '';
    }
  });
  const [submitting, setSubmitting] = useState(false);

  // Restore saved draft (medium/size/frame + jump straight to Step 4) after sign-in
  useEffect(() => {
    if (!user) return;
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as { mediumId?: string; sizeId?: string; frameId?: string; resumeStep?: number };
      const m = MEDIUMS.find((item) => item.id === draft.mediumId);
      const s = SIZES.find((item) => item.id === draft.sizeId);
      const f = FRAMES.find((item) => item.id === draft.frameId);
      if (m) setMedium(m);
      if (s) setSize(s);
      if (f) setFrame(f);
      if (draft.resumeStep === 4) setStep(4);
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore malformed draft
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      if (user.displayName) setClientName(user.displayName);
      if (user.email) setClientEmail(user.email);
      getDoc(doc(db, 'users', user.uid))
        .then((snap) => {
          const savedPhone = snap.exists() ? (snap.data()?.phone as string | undefined) : undefined;
          if (savedPhone) {
            setClientPhone((prev) => prev || savedPhone);
            try { localStorage.setItem('mudra_user_phone', savedPhone); } catch {}
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const estPrice = Math.round(medium.basePrice * size.mult) + frame.price;
  const advanceAmount = Math.round(estPrice / 2);

  const requireLoginForDetails = () => {
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          mediumId: medium.id,
          sizeId: size.id,
          frameId: frame.id,
          resumeStep: 4,
        })
      );
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(
      new CustomEvent('mudra-require-login', {
        detail: {
          returnTo: 'commissions',
          reason: 'Please sign in or create an account before entering your details so we can pre-fill and verify your info.',
        },
      })
    );
  };

  const nextStep = () => {
    if (step === 3 && !user) {
      requireLoginForDetails();
      return;
    }
    setStep((s) => Math.min(s + 1, 5));
  };
  const prevStep = () => setStep((s) => Math.max(s - 1, 1));

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError('');
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setUploadError('Please upload a JPG, PNG, WebP, or GIF image (SVG and other file types are blocked).');
      e.target.value = '';
      setRefImageName('');
      setRefImageBase64('');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('Image is too large. Please upload a file under 10 MB.');
      e.target.value = '';
      setRefImageName('');
      setRefImageBase64('');
      return;
    }
    setRefImageName(file.name);
    try {
      const compressed = await compressImage(file);
      const safe = safeImageUrl(compressed);
      if (!safe) {
        setUploadError('Could not process this image safely. Please try a different JPG or PNG file.');
        setRefImageName('');
        setRefImageBase64('');
        return;
      }
      setRefImageBase64(safe);
    } catch {
      setUploadError('Could not read this image file. Please try another photo.');
      setRefImageName('');
      setRefImageBase64('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert('Please sign in with Google before submitting a commission request.');
      return;
    }
    setSubmitting(true);

    const verifiedEmail = (user.email || clientEmail).trim().toLowerCase();
    const cleanPhone = clientPhone.trim();
    if (cleanPhone) {
      try { localStorage.setItem('mudra_user_phone', cleanPhone); } catch {}
      setDoc(
        doc(db, 'users', user.uid),
        { phone: cleanPhone, displayName: clientName.trim(), email: verifiedEmail },
        { merge: true }
      ).catch(() => {});
    }
    const commissionSummary = `Commission – ${medium.name} · ${size.name} · ${frame.name}\nEstimated price: ₹${estPrice.toLocaleString('en-IN')}\nAdvance (50%): ₹${advanceAmount.toLocaleString('en-IN')}\nClient notes: ${desc || 'None'}\nReference file: ${refImageName || 'None'}\nClient: ${clientName} | ${verifiedEmail} | ${cleanPhone}`;

    const validatedRefImage = safeImageUrl(refImageBase64);
    const firestoreRefImage = validatedRefImage && validatedRefImage.length < 900000 ? validatedRefImage : '';

    // Save inquiry to Firestore linked to authenticated userId
    try {
      await addDoc(collection(db, 'inquiries'), {
        userId: user.uid,
        name: clientName.trim(),
        email: verifiedEmail,
        phone: cleanPhone,
        subject: `Commission – ${medium.name}`,
        message: commissionSummary,
        refImage: firestoreRefImage,
        date: new Date().toLocaleDateString('en-IN', {
          day: '2-digit', month: 'short', year: 'numeric',
          hour: '2-digit', minute: '2-digit',
        }),
        createdAt: Date.now(),
        status: 'new',
      });
    } catch (err) {
      console.error('Failed to save commission inquiry to Firestore:', err);
    }

    // Email via Web3Forms
    try {
      const form = new FormData();
      form.append('access_key', 'e69bb37d-2b7e-4b6c-8e01-1b913be21712');
      form.append('name', clientName.trim());
      form.append('email', verifiedEmail);
      form.append('subject', `New Commission from ${clientName.trim()} — Mudra Tailor`);
      form.append('message', commissionSummary);
      await fetch('https://api.web3forms.com/submit', { method: 'POST', body: form });
    } catch (err) {
      console.error('Web3Forms email failed:', err);
    }

    setSubmitting(false);
    // Pass advance amount and refImage up to App → Payment
    onSuccess(advanceAmount, firestoreRefImage || undefined);
  };

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      {/* Step indicator */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            style={{
              flex: 1, height: '4px', borderRadius: '2px',
              backgroundColor: n <= step ? 'var(--charcoal)' : 'var(--pencil-border)',
              transition: 'background-color 0.3s',
            }}
          />
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        {/* STEP 1 – Medium */}
        {step === 1 && (
          <div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', color: 'var(--charcoal)', marginBottom: '0.4rem' }}>
              Step 1: Choose Your Medium
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--pencil-gray)', marginBottom: '1.5rem' }}>
              Each medium carries a distinct artistic character and finish.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {MEDIUMS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMedium(m)}
                  className="sketch-border"
                  style={{
                    background: medium.id === m.id ? 'var(--paper-bg-dark)' : 'transparent',
                    border: `2px solid ${medium.id === m.id ? 'var(--charcoal)' : 'var(--pencil-border)'}`,
                    padding: '1rem 1.2rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  <strong style={{ display: 'block', fontSize: '0.95rem', color: 'var(--charcoal)', marginBottom: '0.2rem' }}>{m.name}</strong>
                  <span style={{ fontSize: '0.78rem', color: 'var(--pencil-gray)' }}>{m.desc} — Base: ₹{m.basePrice.toLocaleString('en-IN')}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2 – Size */}
        {step === 2 && (
          <div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', color: 'var(--charcoal)', marginBottom: '0.4rem' }}>
              Step 2: Canvas Dimensions
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--pencil-gray)', marginBottom: '1.5rem' }}>
              Size affects final pricing and how the piece will fill your space.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSize(s)}
                  className="sketch-border"
                  style={{
                    background: size.id === s.id ? 'var(--paper-bg-dark)' : 'transparent',
                    border: `2px solid ${size.id === s.id ? 'var(--charcoal)' : 'var(--pencil-border)'}`,
                    padding: '1rem 1.2rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  <strong style={{ display: 'block', fontSize: '0.95rem', color: 'var(--charcoal)', marginBottom: '0.2rem' }}>{s.name}</strong>
                  <span style={{ fontSize: '0.78rem', color: 'var(--pencil-gray)' }}>{s.desc} — Multiplier: ×{s.mult}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 3 – Frame */}
        {step === 3 && (
          <div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', color: 'var(--charcoal)', marginBottom: '0.4rem' }}>
              Step 3: Framing Choice
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--pencil-gray)', marginBottom: '1.5rem' }}>
              The frame completes the artwork's presentation.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {FRAMES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFrame(f)}
                  className="sketch-border"
                  style={{
                    background: frame.id === f.id ? 'var(--paper-bg-dark)' : 'transparent',
                    border: `2px solid ${frame.id === f.id ? 'var(--charcoal)' : 'var(--pencil-border)'}`,
                    padding: '1rem 1.2rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  <strong style={{ display: 'block', fontSize: '0.95rem', color: 'var(--charcoal)', marginBottom: '0.2rem' }}>{f.name}</strong>
                  <span style={{ fontSize: '0.78rem', color: 'var(--pencil-gray)' }}>{f.desc}{f.price > 0 ? ` — +₹${f.price.toLocaleString('en-IN')}` : ' — Included'}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 4 – Client details + description + reference (requires sign-in first) */}
        {step === 4 && (
          !user ? (
            <div className="sketch-border" style={{
              padding: '2.4rem 1.8rem',
              backgroundColor: 'var(--paper-bg-dark)',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1rem',
            }}>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', color: 'var(--charcoal)' }}>
                Sign in to Continue
              </h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--pencil-gray)', lineHeight: 1.6, maxWidth: '400px' }}>
                Please sign in or create an account before Step 4 so your verified name, email, and saved phone number are filled automatically.
              </p>
              <button
                type="button"
                onClick={requireLoginForDetails}
                className="btn-border"
                style={{ fontSize: '0.76rem', padding: '0.6rem 1.6rem', backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)' }}
              >
                <span>Sign In / Create Account</span>
              </button>
            </div>
          ) : (
            <div>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', color: 'var(--charcoal)', marginBottom: '0.4rem' }}>
                Step 4: Your Details & Reference
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--pencil-gray)', marginBottom: '1.5rem' }}>
                Your verified account details are pre-filled below. Add your vision &amp; reference photo to continue.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                <div className="form-field">
                  <label htmlFor="comp-desc">Description / Vision *</label>
                  <textarea
                    id="comp-desc"
                    placeholder="Describe your subject, mood, color preferences, any special details..."
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    style={{ minHeight: '90px' }}
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Reference Photo (optional)</label>
                  <div style={{
                    position: 'relative', border: '2px dashed var(--pencil-border)',
                    borderRadius: '6px', padding: '1rem 1.2rem', cursor: 'pointer', backgroundColor: 'var(--paper-bg-dark)',
                  }}>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleFileChange}
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '0.82rem', color: 'var(--pencil-gray)' }}>
                      {refImageName ? `✓ Selected: ${refImageName}` : 'Click to Upload Reference Photo (JPG, PNG, WebP, GIF · max 10 MB)'}
                    </span>
                  </div>
                  {uploadError && (
                    <span style={{ fontSize: '0.76rem', color: '#C0392B', display: 'block', marginTop: '0.4rem' }}>
                      {uploadError}
                    </span>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                  <div className="form-field">
                    <label htmlFor="comp-name">Your Name *</label>
                    <input
                      type="text"
                      id="comp-name"
                      value={user.displayName || clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      readOnly={Boolean(user.displayName)}
                      required
                      style={user.displayName ? { opacity: 0.82, cursor: 'not-allowed' } : undefined}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="comp-phone">WhatsApp / Phone *</label>
                    <input type="tel" id="comp-phone" placeholder="+91..." value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} required />
                  </div>
                </div>
                <div className="form-field">
                  <label htmlFor="comp-email">Verified Email Address *</label>
                  <input
                    type="email"
                    id="comp-email"
                    value={user.email || clientEmail}
                    readOnly
                    required
                    style={{ opacity: 0.82, cursor: 'not-allowed' }}
                  />
                </div>
              </div>
            </div>
          )
        )}

        {/* STEP 5 – Review & confirm */}
        {step === 5 && (
          <div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', color: 'var(--charcoal)', marginBottom: '0.4rem' }}>
              Step 5: Review & Send Request
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--pencil-gray)', marginBottom: '1.5rem' }}>
              Confirm your planned choices and pay the 50% advance to secure your commission.
            </p>

            <div className="sketch-border" style={{
              backgroundColor: 'var(--paper-bg-dark)', padding: '1.5rem',
              fontSize: '0.88rem', display: 'flex', flexDirection: 'column', gap: '0.8rem', marginBottom: '2rem',
            }}>
              {[
                ['Medium', medium.name],
                ['Dimensions', `${size.name} (×${size.mult})`],
                ['Framing', frame.name],
                ...(refImageName ? [['Reference file', refImageName]] : []),
              ].map(([label, val]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{label}:</span><strong>{val}</strong>
                </div>
              ))}

              <div style={{ height: '1.5px', background: 'var(--soft-beige)', margin: '0.5rem 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontFamily: 'var(--font-serif)' }}>
                <span>Estimated Total:</span>
                <strong>₹{estPrice.toLocaleString('en-IN')}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontFamily: 'var(--font-serif)', color: 'var(--charcoal)' }}>
                <span>Advance to Pay (50%):</span>
                <strong style={{ color: 'var(--charcoal)' }}>₹{advanceAmount.toLocaleString('en-IN')}</strong>
              </div>
              <span style={{ fontSize: '0.72rem', color: 'var(--pencil-gray)', fontStyle: 'italic' }}>
                *Final price may vary. Delivery charges quoted separately.
              </span>
            </div>

            {!user && (
              <div style={{
                padding: '1rem',
                border: '1.5px dashed var(--pencil-border)',
                borderRadius: '8px',
                backgroundColor: 'var(--paper-bg-dark)',
                textAlign: 'center',
              }}>
                <p style={{ fontSize: '0.8rem', color: 'var(--pencil-gray)', marginBottom: '0.6rem' }}>
                  Please sign in with Google to submit your commission request and save it to your account.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent('mudra-require-login', {
                        detail: { returnTo: 'commissions', reason: 'Sign in or create an account to submit your commission inquiry.' },
                      })
                    )
                  }
                  className="btn-border"
                  style={{ fontSize: '0.76rem', padding: '0.5rem 1.4rem', backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)' }}
                >
                  <span>Sign In / Create Account</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          marginTop: '2.5rem', borderTop: '1px solid var(--soft-beige)', paddingTop: '1.5rem',
        }}>
          {step > 1 ? (
            <button type="button" onClick={prevStep} className="btn-border" style={{ borderStyle: 'dashed' }}>
              <span>← Back</span>
            </button>
          ) : <div />}

          {step < 5 ? (
            <button
              type="button"
              onClick={nextStep}
              className="btn-border"
              disabled={step === 4 && (!user || !clientName || !(user?.email || clientEmail) || !clientPhone || !desc)}
              style={{ opacity: step === 4 && (!user || !clientName || !(user?.email || clientEmail) || !clientPhone || !desc) ? 0.5 : 1 }}
            >
              <span>{step === 3 && !user ? 'Sign In to Continue →' : 'Next →'}</span>
            </button>
          ) : (
            <button type="submit" className="btn-border" disabled={submitting || !user} style={{ opacity: !user ? 0.5 : 1 }}>
              <span>{submitting ? 'Sending & Preparing Payment…' : '✓ Confirm & Pay Advance →'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
