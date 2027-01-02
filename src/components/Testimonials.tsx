import { useEffect, useState } from 'react';
import { gsap } from 'gsap';
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/AuthContext';

interface Testimonial {
  id?: string;
  userId?: string;
  name: string;
  role: string;
  text: string;
  rating: number;
  createdAt?: number;
}

const defaultTestimonials: Testimonial[] = [
  {
    id: 'default-1',
    name: 'Aarav Shah',
    role: 'Art Collector · Mumbai',
    text: 'Mudra’s portrait study captures not just the likeness, but the inner light of the subject. The custom pencil work has an incredible depth of tone that feels alive on our living room wall.',
    rating: 5,
  },
  {
    id: 'default-2',
    name: 'Meera Patel',
    role: 'Gallery Director · Surat',
    text: 'We commissioned a large triptych canvas painting from Mudra for our main lobby. Her command of earthy siennas and charcoal textures created a stunning, premium focal point.',
    rating: 5,
  },
  {
    id: 'default-3',
    name: 'Karan Malhotra',
    role: 'Private Collector · Delhi',
    text: 'Every sketch feels like a window into a raw moment. The paper grain combined with Mudra’s charcoal shading gives the artwork an authentic, tactile sketchbook feel.',
    rating: 5,
  },
];

export default function Testimonials() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Testimonial[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [text, setText] = useState('');
  const [rating, setRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);

  const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim().toLowerCase();
  const isAdmin = Boolean(user && adminEmail && user.email?.toLowerCase() === adminEmail);

  // Responsive cards per slide (3 desktop, 2 tablet, 1 mobile)
  useEffect(() => {
    const updateCount = () => {
      const w = window.innerWidth;
      setVisibleCount(w >= 960 ? 3 : w >= 640 ? 2 : 1);
    };
    updateCount();
    window.addEventListener('resize', updateCount);
    return () => window.removeEventListener('resize', updateCount);
  }, []);

  useEffect(() => {
    gsap.fromTo(
      '.test-card',
      { opacity: 0, y: 25 },
      { opacity: 1, y: 0, stagger: 0.1, duration: 0.75, ease: 'power3.out', delay: 0.3 }
    );
  }, []);

  // Pre-fill verified name when user signs in
  useEffect(() => {
    if (user?.displayName) {
      setName(user.displayName);
    }
  }, [user]);

  // Real-time Firestore listener for submitted reviews
  useEffect(() => {
    const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Testimonial, 'id'>),
        }));
        setReviews(list);
      },
      (err) => {
        console.error('Failed to load reviews:', err);
      }
    );
    return () => unsub();
  }, []);

  const handleOpenForm = () => {
    if (!user) {
      window.dispatchEvent(
        new CustomEvent('mudra-require-login', {
          detail: {
            returnTo: 'home',
            reason: 'Sign in to write a review and share your experience.',
          },
        })
      );
      return;
    }
    setSuccess(false);
    setError('');
    setShowForm((prev) => !prev);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      handleOpenForm();
      return;
    }
    const cleanName = name.trim();
    const cleanRole = role.trim() || 'Art Collector';
    const cleanText = text.trim();

    if (!cleanName || !cleanText) {
      setError('Please enter both your name and review.');
      return;
    }
    if (cleanText.length > 1000) {
      setError('Review must be 1000 characters or fewer.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await addDoc(collection(db, 'reviews'), {
        userId: user.uid,
        name: cleanName.slice(0, 80),
        role: cleanRole.slice(0, 80),
        text: cleanText.slice(0, 1000),
        rating: Math.max(1, Math.min(5, Math.round(rating))),
        createdAt: Date.now(),
      });
      setRole('');
      setText('');
      setRating(5);
      setSlideIdx(0);
      setSuccess(true);
      setShowForm(false);
    } catch (err) {
      console.error('Failed to submit review:', err);
      setError('Could not save your review right now. Please make sure the updated Firestore rules are published.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
    } catch (err) {
      console.error('Failed to delete review:', err);
    }
  };

  const allTestimonials = [...reviews, ...defaultTestimonials];
  const maxSlide = Math.max(0, allTestimonials.length - visibleCount);
  const currentSlide = Math.min(slideIdx, maxSlide);
  const slideWidthPct = 100 / visibleCount;

  return (
    <section
      className="testimonials-section section-padding"
      style={{ borderTop: '2px solid var(--pencil-border)', backgroundColor: 'var(--paper-bg-dark)' }}
    >
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <span className="eyebrow">Collector Feedbacks</span>
          <h2
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(2rem, 4vw, 3rem)',
              fontWeight: 300,
              color: 'var(--charcoal)',
              marginTop: '0.5rem',
            }}
          >
            What They Say
          </h2>

          <div style={{ marginTop: '1.25rem' }}>
            <button
              type="button"
              onClick={handleOpenForm}
              className="btn-border"
              style={{ padding: '0.55rem 1.4rem', fontSize: '0.78rem' }}
            >
              <span>
                {showForm ? 'Cancel' : user ? 'Write a Review' : 'Sign in to Write a Review'}
              </span>
            </button>
          </div>

          {success && (
            <p
              style={{
                marginTop: '0.9rem',
                fontSize: '0.84rem',
                color: '#2E6B47',
                fontWeight: 600,
              }}
            >
              Thank you! Your review is now live below.
            </p>
          )}
        </div>

        {/* Review Submission Form (only shown when signed in & toggled open) */}
        {showForm && user && (
          <div
            className="sketch-border sketch-shadow"
            style={{
              maxWidth: '560px',
              margin: '0 auto 3rem',
              padding: '2rem',
              backgroundColor: 'var(--paper-bg)',
            }}
          >
            <h3
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '1.5rem',
                fontWeight: 600,
                color: 'var(--charcoal)',
                marginBottom: '1rem',
                borderBottom: '1px solid var(--soft-beige)',
                paddingBottom: '0.6rem',
              }}
            >
              Share Your Review
            </h3>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              {/* Star Rating Picker */}
              <div>
                <span
                  style={{
                    display: 'block',
                    fontSize: '0.68rem',
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: 'var(--pencil-gray)',
                    marginBottom: '0.45rem',
                    fontWeight: 600,
                  }}
                >
                  Rating
                </span>
                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} out of 5`}
                      onClick={() => setRating(star)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: '0.15rem',
                        cursor: 'pointer',
                        lineHeight: 1,
                      }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill={star <= rating ? 'var(--charcoal)' : 'none'}
                        stroke="var(--charcoal)"
                        strokeWidth="1.5"
                        style={{ width: '24px', height: '24px', display: 'block' }}
                      >
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                      </svg>
                    </button>
                  ))}
                  <span style={{ fontSize: '0.78rem', color: 'var(--pencil-gray)', marginLeft: '0.4rem' }}>
                    {rating}/5
                  </span>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="review-name">Your name</label>
                <input
                  id="review-name"
                  type="text"
                  value={user.displayName || name}
                  onChange={(e) => setName(e.target.value)}
                  readOnly={Boolean(user.displayName)}
                  placeholder="Aarav Shah"
                  maxLength={80}
                  required
                  style={user.displayName ? { opacity: 0.85, cursor: 'not-allowed' } : undefined}
                />
              </div>

              <div className="form-field">
                <label htmlFor="review-role">Role / City (optional)</label>
                <input
                  id="review-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Art Collector · Surat"
                  maxLength={80}
                />
              </div>

              <div className="form-field">
                <label htmlFor="review-text">Your review</label>
                <textarea
                  id="review-text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Share your thoughts about the artwork or experience…"
                  maxLength={1000}
                  rows={4}
                  required
                />
              </div>

              {error && (
                <p style={{ fontSize: '0.8rem', color: '#C0392B', fontWeight: 600 }}>
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-border"
                style={{ alignSelf: 'flex-start' }}
              >
                <span>{submitting ? 'Posting…' : 'Post Review'}</span>
              </button>
            </form>
          </div>
        )}

        {/* Horizontal Slider (Newest first) */}
        <div style={{ position: 'relative' }}>
          <div style={{ overflow: 'hidden', padding: '0.5rem 0 1.5rem' }}>
            <div
              style={{
                display: 'flex',
                transform: `translateX(-${currentSlide * slideWidthPct}%)`,
                transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {allTestimonials.map((t, i) => {
                const isFirestoreReview = Boolean(t.id && !t.id.startsWith('default-'));
                const canDelete = isFirestoreReview && user && (user.uid === t.userId || isAdmin);

                return (
                  <div
                    key={t.id || i}
                    style={{
                      flex: `0 0 ${slideWidthPct}%`,
                      minWidth: 0,
                      padding: '0 0.85rem',
                      boxSizing: 'border-box',
                      display: 'flex',
                    }}
                  >
                    <div
                      className="test-card sketch-border sketch-shadow"
                      style={{
                        width: '100%',
                        backgroundColor: 'var(--paper-bg)',
                        padding: '2.2rem 2rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1.2rem',
                        borderRadius:
                          i % 2 === 0
                            ? '255px 15px 225px 15px/15px 225px 15px 255px'
                            : '15px 225px 15px 255px/255px 15px 225px 15px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', gap: '0.2rem' }}>
                          {Array.from({ length: Math.max(1, Math.min(5, t.rating || 5)) }).map((_, starIndex) => (
                            <svg
                              key={starIndex}
                              viewBox="0 0 24 24"
                              fill="var(--charcoal)"
                              stroke="var(--charcoal)"
                              strokeWidth="1.5"
                              style={{ width: '15px', height: '15px' }}
                            >
                              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                            </svg>
                          ))}
                        </div>

                        {canDelete && t.id && (
                          <button
                            type="button"
                            onClick={() => handleDelete(t.id!)}
                            style={{
                              background: 'none',
                              border: 'none',
                              fontSize: '0.68rem',
                              letterSpacing: '0.08em',
                              textTransform: 'uppercase',
                              color: 'var(--pencil-gray)',
                              cursor: 'pointer',
                              textDecoration: 'underline',
                            }}
                          >
                            Delete
                          </button>
                        )}
                      </div>

                      <p
                        style={{
                          fontFamily: 'var(--font-serif)',
                          fontStyle: 'italic',
                          fontSize: '1.05rem',
                          lineHeight: '1.65',
                          color: 'var(--charcoal)',
                          flexGrow: 1,
                        }}
                      >
                        “{t.text}”
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
                        <div
                          className="sketch-border-sm"
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--soft-beige)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                            flexShrink: 0,
                          }}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="var(--pencil-gray)"
                            strokeWidth="1.5"
                            style={{ width: '20px', height: '20px' }}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                            />
                          </svg>
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <h4 style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--charcoal)', marginBottom: '0.1rem' }}>
                            {t.name}
                          </h4>
                          <span style={{ fontSize: '0.72rem', color: 'var(--pencil-gray)' }}>{t.role}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Slide Navigation Controls */}
          {maxSlide > 0 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1.2rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                aria-label="Previous reviews"
                onClick={() => setSlideIdx((s) => Math.max(0, s - 1))}
                disabled={currentSlide === 0}
                className="sketch-border-sm"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: currentSlide === 0 ? 'transparent' : 'var(--paper-bg)',
                  color: 'var(--charcoal)',
                  fontSize: '1.1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: currentSlide === 0 ? 'not-allowed' : 'pointer',
                  opacity: currentSlide === 0 ? 0.35 : 1,
                  transition: 'opacity 0.2s, transform 0.2s',
                }}
              >
                ←
              </button>

              <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                {Array.from({ length: maxSlide + 1 }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to review slide ${idx + 1}`}
                    onClick={() => setSlideIdx(idx)}
                    style={{
                      width: idx === currentSlide ? '24px' : '8px',
                      height: '8px',
                      borderRadius: '999px',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      backgroundColor: idx === currentSlide ? 'var(--charcoal)' : 'var(--soft-beige)',
                      transition: 'width 0.3s ease, background-color 0.3s ease',
                    }}
                  />
                ))}
              </div>

              <button
                type="button"
                aria-label="Next reviews"
                onClick={() => setSlideIdx((s) => Math.min(maxSlide, s + 1))}
                disabled={currentSlide === maxSlide}
                className="sketch-border-sm"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: currentSlide === maxSlide ? 'transparent' : 'var(--paper-bg)',
                  color: 'var(--charcoal)',
                  fontSize: '1.1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: currentSlide === maxSlide ? 'not-allowed' : 'pointer',
                  opacity: currentSlide === maxSlide ? 0.35 : 1,
                  transition: 'opacity 0.2s, transform 0.2s',
                }}
              >
                →
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
