import { useEffect } from 'react';
import { gsap } from 'gsap';

interface Testimonial {
  name: string;
  role: string;
  text: string;
  rating: number;
}

const testimonialsList: Testimonial[] = [
  {
    name: 'Aarav Shah',
    role: 'Art Collector · Mumbai',
    text: '“Mudra’s portrait study captures not just the likeness, but the inner light of the subject. The custom pencil work has an incredible depth of tone that feels alive on our living room wall.”',
    rating: 5
  },
  {
    name: 'Meera Patel',
    role: 'Gallery Director · Surat',
    text: '“We commissioned a large triptych canvas painting from Mudra for our main lobby. Her command of earthy siennas and charcoal textures created a stunning, premium focal point.”',
    rating: 5
  },
  {
    name: 'Karan Malhotra',
    role: 'Private Collector · Delhi',
    text: '“Every sketch feels like a window into a raw moment. The paper grain combined with Mudra’s charcoal shading gives the artwork an authentic, tactile sketchbook feel.”',
    rating: 5
  }
];

export default function Testimonials() {
  useEffect(() => {
    gsap.fromTo('.test-card', 
      { opacity: 0, y: 25 },
      { opacity: 1, y: 0, stagger: 0.1, duration: 0.75, ease: 'power3.out', delay: 0.3 }
    );
  }, []);

  return (
    <section className="testimonials-section section-padding" style={{ borderTop: '2px solid var(--pencil-border)', backgroundColor: 'var(--paper-bg-dark)' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
          <span className="eyebrow">Collector Feedbacks</span>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 300, color: 'var(--charcoal)', marginTop: '0.5rem' }}>
            What They Say
          </h2>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '2rem'
        }}>
          {testimonialsList.map((t, i) => (
            <div key={i} className="test-card sketch-border sketch-shadow" style={{
              backgroundColor: 'var(--paper-bg)',
              padding: '2.2rem 2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.2rem',
              borderRadius: i % 2 === 0 
                ? '255px 15px 225px 15px/15px 225px 15px 255px' 
                : '15px 225px 15px 255px/255px 15px 225px 15px'
            }}>
              <div style={{ display: 'flex', gap: '0.2rem' }}>
                {Array.from({ length: t.rating }).map((_, starIndex) => (
                  <svg key={starIndex} viewBox="0 0 24 24" fill="var(--charcoal)" stroke="var(--charcoal)" strokeWidth="1.5" style={{ width: '15px', height: '15px' }}>
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                ))}
              </div>

              <p style={{
                fontFamily: 'var(--font-serif)',
                fontStyle: 'italic',
                fontSize: '1.05rem',
                lineHeight: '1.65',
                color: 'var(--charcoal)',
                flexGrow: 1
              }}>
                {t.text}
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
                <div className="sketch-border-sm" style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--soft-beige)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden'
                }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="var(--pencil-gray)" strokeWidth="1.5" style={{ width: '20px', height: '20px' }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                  </svg>
                </div>
                <div>
                  <h4 style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--charcoal)', marginBottom: '0.1rem' }}>{t.name}</h4>
                  <span style={{ fontSize: '0.72rem', color: 'var(--pencil-gray)' }}>{t.role}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
