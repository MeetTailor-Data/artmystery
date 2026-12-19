import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SketchImagePlaceholder } from './Services';
import PaintCanvas from '@/components/PaintCanvas';

gsap.registerPlugin(ScrollTrigger);

const steps = [
  {
    n: '01',
    title: 'Contact',
    body: 'Initiate the collaboration by sharing your ideas, reference images, preferred sizes, and the room environment where the final artwork will hang.',
    placeholderLabel: 'Sketch: Client inquiry & sizing outline'
  },
  {
    n: '02',
    title: 'Discussion',
    body: 'We converse about color balances, the emotional tone of the piece, and layout configurations to align on the artistic direction.',
    placeholderLabel: 'Sketch: Structural composition notes'
  },
  {
    n: '03',
    title: 'Sketch',
    body: 'Before starting on canvas, Mudra creates a detailed monochrome tonal sketch to resolve the darks, lights, and layout balance.',
    placeholderLabel: 'Tonal Study: Charcoal sketch approval copy'
  },
  {
    n: '04',
    title: 'Approval',
    body: 'You review the tonal study. Any layout or tone adjustments are made during this stage before the actual painting canvas is prepared.',
    placeholderLabel: 'Sketch: Color mixing & ground preparation'
  },
  {
    n: '05',
    title: 'Final Artwork',
    body: 'Mudra builds the painting layer by layer, starting with dark shadows, progressing to midtones, and adding highlights. Restraint is key.',
    placeholderLabel: 'Finished Canvas: Varnish & detail inspection'
  },
  {
    n: '06',
    title: 'Delivery',
    body: 'The painting is allowed to cure, varnished for protection, safely crated in customized protective framing, and shipped to your address.',
    placeholderLabel: 'Delivery: Archival framing & documentation'
  }
];

export default function Process({ onNav }: { onNav: (p: string) => void }) {
  useEffect(() => {
    const tl = gsap.timeline({ delay: 0.1 });
    
    tl.fromTo('.proc-h1-line', { y: '110%' }, { y: '0%', duration: 0.85, stagger: 0.08, ease: 'power3.out' })
      .fromTo('.proc-step', { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out' }, '-=0.45');
  }, []);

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
        {/* Dynamic watercolor blobs & journal sketch */}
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
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" />
          </svg>
        </div>

        <div style={{ position: 'relative', zIndex: 2 }}>
          <p className="eyebrow" style={{ marginBottom: '0.8rem' }}>How a commissioned artwork is born</p>
          <h1 style={{
            fontFamily: "var(--font-serif)",
            fontSize: 'clamp(3rem, 7.5vw, 6rem)',
            fontWeight: 300,
            lineHeight: 0.95,
            overflow: 'hidden'
          }}>
            <span className="proc-h1-line" style={{ display: 'block', transform: 'translateY(110%)' }}>The</span>
            <span className="proc-h1-line" style={{ display: 'block', transform: 'translateY(110%)', fontStyle: 'italic', color: 'var(--pencil-gray)' }}>Process</span>
          </h1>
        </div>
      </section>

      {/* TIMELINE LIST */}
      <div className="proc-list" style={{ padding: '6rem 4rem', maxWidth: 1000, margin: '0 auto' }}>
        {steps.map((s, i) => (
          <div 
            key={i} 
            className="proc-step" 
            style={{
              display: 'grid',
              gridTemplateColumns: '80px 1fr 1fr',
              gap: '3rem',
              padding: '4rem 0',
              borderBottom: i < steps.length - 1 ? '1px solid var(--soft-beige)' : 'none',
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
              backgroundColor: 'var(--paper-bg-dark)',
              fontFamily: 'var(--font-serif)',
              fontSize: '1.8rem',
              fontWeight: 300,
              color: 'var(--pencil-gray)',
              borderWidth: '1.5px',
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
                color: 'var(--charcoal)',
                marginBottom: '1rem'
              }}>
                {s.title}
              </h3>
              <p style={{
                fontSize: '0.92rem',
                lineHeight: 1.8,
                color: 'var(--pencil-gray)',
                opacity: 0.95
              }}>
                {s.body}
              </p>
            </div>

            {/* Sketch Image Placeholder */}
            <div>
              <SketchImagePlaceholder aspect="50%" label={s.placeholderLabel} />
            </div>
          </div>
        ))}
      </div>

      {/* CTA */}
      <section className="section-padding" style={{
        textAlign: 'center',
        borderTop: '2px solid var(--pencil-border)',
        backgroundColor: 'var(--paper-bg-dark)'
      }}>
        <h2 style={{
          fontFamily: "var(--font-serif)",
          fontSize: 'clamp(2rem, 4.5vw, 3.2rem)',
          fontWeight: 300,
          marginBottom: '1rem',
          color: 'var(--charcoal)'
        }}>
          Ready to commission?
        </h2>
        <p style={{ fontSize: '0.92rem', color: 'var(--pencil-gray)', marginBottom: '2.5rem', lineHeight: 1.7, maxWidth: '580px', margin: '0 auto 2.5rem' }}>
          Mudra Tailor takes only a limited number of custom commissions per quarter to ensure focused devotion to each piece.
        </p>
        <button onClick={() => onNav('contact')} className="btn-border">
          <span>Start a conversation</span>
        </button>
      </section>

      <style>{`
        @media (max-width: 820px) {
          .proc-step {
            grid-template-columns: 1fr !important;
            gap: 1.5rem !important;
            padding: 3rem 0 !important;
          }
          .proc-list {
            padding: 4rem 1.5rem !important;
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
