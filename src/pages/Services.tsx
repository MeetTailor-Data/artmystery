import { useEffect } from 'react';
import { gsap } from 'gsap';
import PaintCanvas from '@/components/PaintCanvas';

// Sketchy cross-hatch image placeholder
export function SketchImagePlaceholder({ 
  aspect = '60%', 
  label = 'Artwork Placeholder', 
  src 
}: { 
  aspect?: string; 
  label?: string; 
  src?: string; 
}) {
  return (
    <div 
      style={{
        position: 'relative',
        width: '100%',
        paddingBottom: aspect,
        backgroundColor: 'var(--paper-bg-dark)',
        overflow: 'hidden',
      }} 
      className="sketch-border"
    >
      {src ? (
        <img 
          src={src.replace(/^(\/images\/art-\d+)\.png$/i, '$1.webp')} 
          alt={label}
          loading="lazy"
          decoding="async"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      ) : (
        <>
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.12 }}>
            <pattern id="crosshatch" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45 0 0)">
              <line x1="0" y1="0" x2="0" y2="16" stroke="var(--charcoal)" strokeWidth="1" />
              <line x1="0" y1="0" x2="16" y2="0" stroke="var(--charcoal)" strokeWidth="0.5" />
            </pattern>
            <rect width="100%" height="100%" fill="url(#crosshatch)" />
          </svg>
          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '1rem',
            textAlign: 'center',
          }}>
            <span style={{
              fontFamily: 'var(--font-serif)',
              fontStyle: 'italic',
              fontSize: '0.85rem',
              color: 'var(--charcoal)',
              letterSpacing: '0.05em',
              opacity: 0.7
            }}>
              {label}
            </span>
          </div>
        </>
      )}
    </div>
  );
}


const servicesList = [
  {
    title: 'Custom Portrait',
    desc: 'An intimate portrait study of individuals or families, translating expressions and characters using fine pencil work or layered oil paints.',
    aspect: '65%',
    image: '/images/art-2.webp',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8 text-charcoal">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
      </svg>
    )
  },
  {
    title: 'Canvas Painting',
    desc: 'Bespoke fine art paintings created on high-grade linen canvas, rendered using oil paints or professional-grade acrylic systems.',
    aspect: '60%',
    image: '/images/art-1.webp',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8 text-charcoal">
        <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
      </svg>
    )
  },
  {
    title: 'Pencil Sketch',
    desc: 'Monochromatic drawings focusing on light, texture, and shading. Hand-drawn on premium archival heavyweight cartridge paper.',
    aspect: '70%',
    image: '/images/art-2.webp',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8 text-charcoal">
        <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" />
      </svg>
    )
  },
  {
    title: 'Wall Art',
    desc: 'Large-scale murals and custom installation pieces scaled for interior feature walls, lobbies, or corporate lounges.',
    aspect: '50%',
    image: '/images/art-4.webp',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8 text-charcoal">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-9h.75m-.75 3h.75m-.75 3h.75m3 0h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h18v18H3V3Z" />
      </svg>
    )
  },
  {
    title: 'Digital Painting',
    desc: 'Modern fine art created digitally with stylized brush strokes, prepared for canvas printing or high-quality paper publication.',
    aspect: '60%',
    image: '/images/art-3.webp',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8 text-charcoal">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25M19.5 3h-15a2.25 2.25 0 0 0-2.25 2.25v9.75a2.25 2.25 0 0 0 2.25 2.25h15a2.25 2.25 0 0 0 2.25-2.25V5.25A2.25 2.25 0 0 0 19.5 3Z" />
      </svg>
    )
  }
];

const stepsList = [
  {
    n: '01',
    title: 'Contact & Briefing',
    body: 'Initiate the collaboration by sharing your ideas, reference images, preferred sizes, and the room environment where the final artwork will hang.',
    placeholderLabel: 'Sketch: Client inquiry & sizing outline',
    image: '/images/art-5.webp',
  },
  {
    n: '02',
    title: 'Discussion & Alignment',
    body: 'We converse about color balances, the emotional tone of the piece, and layout configurations to align on the artistic direction.',
    placeholderLabel: 'Sketch: Structural composition notes',
    image: '/images/art-4.webp',
  },
  {
    n: '03',
    title: 'Tonal Sketches',
    body: 'Before starting on canvas, Mudra creates a detailed monochrome tonal sketch to resolve the darks, lights, and layout balance.',
    placeholderLabel: 'Tonal Study: Charcoal sketch approval copy',
    image: '/images/art-2.webp',
  },
  {
    n: '04',
    title: 'Final Approval',
    body: 'You review the tonal study. Any layout or tone adjustments are made during this stage before the actual painting canvas is prepared.',
    placeholderLabel: 'Sketch: Color mixing & ground preparation',
    image: '/images/art-3.webp',
  },
  {
    n: '05',
    title: 'Canvas Execution',
    body: 'Mudra builds the painting layer by layer, starting with dark shadows, progressing to midtones, and adding highlights. Restraint is key.',
    placeholderLabel: 'Finished Canvas: Varnish & detail inspection',
    image: '/images/art-1.webp',
  },
  {
    n: '06',
    title: 'Safe Delivery',
    body: 'The painting is allowed to cure, varnished for protection, safely crated in customized protective framing, and shipped to your address.',
    placeholderLabel: 'Delivery: Archival framing & documentation',
    image: '/images/art-5.webp',
  }
];

export default function Services({ onNav }: { onNav: (p: string) => void }) {
  useEffect(() => {
    gsap.fromTo('.srv-h1-line', { y: '110%' }, { y: '0%', duration: 0.85, stagger: 0.1, ease: 'power3.out', delay: 0.1 });
    gsap.fromTo('.srv-card', { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.7, ease: 'power3.out', delay: 0.3 });
    gsap.fromTo('.proc-step', { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out', delay: 0.5 });
  }, []);

  return (
    <div>
      {/* PAGE HERO */}
      <section className="notebook-grid" style={{
        position: 'relative',
        minHeight: '35vh',
        display: 'flex',
        alignItems: 'flex-end',
        padding: '3rem 4rem 3rem',
        borderBottom: '2px solid var(--pencil-border)',
        overflow: 'hidden',
      }}>
        {/* Dynamic watercolor blobs & palette sketch */}
        <div className="hero-artwork-bg" style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '45%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          zIndex: 1,
        }}>
          <PaintCanvas count={3} opacity={0.15} colors={['#C4A47C', '#7A4D2B', '#E2CCBA']} />
          <svg style={{ width: '120px', height: '120px', opacity: 0.12 }} viewBox="0 0 24 24" fill="none" stroke="var(--charcoal)" strokeWidth="1.2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 0 0-3.078-3.078a3 3 0 0 0-3.078 3.078c0 1.621 1.258 2.96 2.832 3.064M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9s4.03-9 9-9c2.12 0 4.07.73 5.61 1.96M12 7c.55 0 1-.45 1-1s-.45-1-1-1s-1 .45-1 1s.45 1 1 1ZM7.5 10.5c.55 0 1-.45 1-1s-.45-1-1-1s-1 .45-1 1s.45 1 1 1ZM16.5 10.5c.55 0 1-.45 1-1s-.45-1-1-1s-1 .45-1 1s.45 1 1 1ZM18 15a1.5 1.5 0 1 1-3 0a1.5 1.5 0 0 1 3 0Z" />
          </svg>
        </div>

        <div style={{ position: 'relative', zIndex: 2 }}>
          <p className="eyebrow" style={{ marginBottom: '0.8rem' }}>Creative Offerings & Process</p>
          <h1 style={{
            fontFamily: "var(--font-serif)",
            fontSize: 'clamp(3rem, 7vw, 6rem)',
            fontWeight: 300,
            lineHeight: 0.95,
            overflow: 'hidden'
          }}>
            <span className="srv-h1-line" style={{ display: 'block', transform: 'translateY(110%)' }}>Artistic</span>
            <span className="srv-h1-line" style={{ display: 'block', transform: 'translateY(110%)', fontStyle: 'italic', color: 'var(--pencil-gray)' }}>Services</span>
          </h1>
        </div>
      </section>

      {/* SERVICES CARDS */}
      <section className="section-padding" style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '2.5rem'
        }}>
          {servicesList.map((s, i) => (
            <div 
              key={i} 
              className="srv-card sketch-border sketch-shadow-hover"
              onClick={() => {
                const mediumId = s.title.toLowerCase().includes('portrait') ? 'charcoal' :
                                 s.title.toLowerCase().includes('canvas') ? 'oil' :
                                 s.title.toLowerCase().includes('sketch') ? 'charcoal' :
                                 s.title.toLowerCase().includes('wall') ? 'acrylic' : 'oil';
                onNav(`commission:${mediumId}`);
              }}
              style={{
                backgroundColor: 'var(--paper-bg)',
                padding: '2rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.2rem',
                alignItems: 'flex-start',
                cursor: 'pointer'
              }}
            >
              <div 
                className="sketch-border-sm" 
                style={{ 
                  padding: '0.6rem', 
                  backgroundColor: 'var(--paper-bg-dark)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center' 
                }}
              >
                {s.icon}
              </div>

              <div>
                <h3 style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.5rem',
                  fontWeight: 600,
                  color: 'var(--charcoal)',
                  marginBottom: '0.5rem'
                }}>
                  {s.title}
                </h3>
                <p style={{
                  fontSize: '0.88rem',
                  lineHeight: '1.7',
                  color: 'var(--pencil-gray)'
                }}>
                  {s.desc}
                </p>
              </div>

              <div style={{ width: '100%', marginTop: 'auto' }}>
                <SketchImagePlaceholder aspect={s.aspect} label={s.title} src={s.image} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* THE CREATIVE PROCESS TIMELINE */}
      <section style={{ borderTop: '2px solid var(--pencil-border)', backgroundColor: 'var(--charcoal)', padding: '6rem 2rem 5rem' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
            <p style={{ fontSize: '0.62rem', letterSpacing: '0.25em', textTransform: 'uppercase', color: 'rgba(226,204,186,0.55)', marginBottom: '1rem', fontWeight: 600 }}>How a commissioned artwork is born</p>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2.2rem, 5vw, 3.5rem)', color: 'var(--paper-bg)', fontWeight: 300, fontStyle: 'italic' }}>
              The Creative Journey
            </h2>
          </div>

          <div className="proc-list" style={{ maxWidth: 1000, margin: '0 auto' }}>
            {stepsList.map((s, i) => (
              <div 
                key={i} 
                className="proc-step" 
                style={{
                  display: 'grid',
                  gridTemplateColumns: '80px 1.2fr 1fr',
                  gap: '3rem',
                  padding: '3rem 0',
                  borderBottom: i < stepsList.length - 1 ? '1px solid rgba(255,255,255,0.1)' : 'none',
                  alignItems: 'start'
                }}
              >
                {/* Step Number in Hand-Drawn circle */}
                <div className="sketch-border" style={{
                  width: '64px',
                  height: '64px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'rgba(196,164,124,0.12)',
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.8rem',
                  fontWeight: 300,
                  color: '#C4A47C',
                  borderWidth: '1.5px',
                  borderColor: 'rgba(196,164,124,0.4)',
                  borderRadius: i % 2 === 0 
                    ? '220px 20px 240px 10px/12px 250px 18px 230px' 
                    : '15px 225px 15px 255px/255px 15px 225px 15px'
                }}>
                  {s.n}
                </div>

                {/* Description details */}
                <div style={{ paddingRight: '1rem' }}>
                  <h3 style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: '1.8rem',
                    fontWeight: 600,
                    color: 'var(--paper-bg)',
                    marginBottom: '1rem'
                  }}>
                    {s.title}
                  </h3>
                  <p style={{
                    fontSize: '0.92rem',
                    lineHeight: 1.8,
                    color: 'rgba(226,204,186,0.72)'
                  }}>
                    {s.body}
                  </p>
                </div>

                {/* Right Step Artwork Frame */}
                <div style={{ width: '100%', maxWidth: '280px', justifySelf: 'end' }}>
                  <div style={{
                    position: 'relative',
                    width: '100%',
                    paddingBottom: '65%',
                    backgroundColor: 'rgba(196,164,124,0.07)',
                    border: '1.5px solid rgba(196,164,124,0.35)',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    boxShadow: '0 14px 28px rgba(0,0,0,0.28)',
                  }}>
                    <img
                      src={s.image}
                      alt={s.title}
                      loading="lazy"
                      decoding="async"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <style>{`
        @media (max-width: 900px) {
          .proc-step {
            grid-template-columns: 1fr !important;
            gap: 1.5rem !important;
            padding: 3rem 1.5rem !important;
          }
          .proc-step > div:last-child {
            justify-self: start !important;
            max-width: 100% !important;
          }
        }
        @media (max-width: 768px) {
          .hero-artwork-bg svg {
            display: none !important;
          }
          .hero-artwork-bg {
            width: 100% !important;
            opacity: 0.5 !important;
          }
        }
      `}</style>
    </div>
  );
}
