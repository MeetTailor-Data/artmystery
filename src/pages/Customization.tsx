import { useEffect } from 'react';
import { gsap } from 'gsap';
import CommissionPlanner from '@/components/CommissionPlanner';
import PaintCanvas from '@/components/PaintCanvas';

interface CustomizationProps {
  onSuccess: (amount: number, refImage?: string) => void;
}

export default function Customization({ onSuccess }: CustomizationProps) {
  useEffect(() => {
    gsap.fromTo('.cust-h1-line', { y: '110%' }, { y: '0%', duration: 0.85, ease: 'power3.out', delay: 0.1 });
    gsap.fromTo('.cust-info', { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out', delay: 0.25 });
    gsap.fromTo('.cust-planner', { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out', delay: 0.35 });
  }, []);

  return (
    <div>
      {/* PAGE HERO */}
      <section className="notebook-grid" style={{
        position: 'relative',
        minHeight: '30vh',
        display: 'flex',
        alignItems: 'flex-end',
        padding: '3rem 4rem 3rem',
        borderBottom: '2px solid var(--pencil-border)',
        overflow: 'hidden',
      }}>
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
          <PaintCanvas count={2} opacity={0.12} colors={['#C4A47C', '#7A4D2B']} />
          <svg style={{ width: '120px', height: '120px', opacity: 0.1 }} viewBox="0 0 24 24" fill="none" stroke="var(--charcoal)" strokeWidth="1.2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 0 0-3.078-3.078a3 3 0 0 0-3.078 3.078c0 1.621 1.258 2.96 2.832 3.064M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9s4.03-9 9-9c2.12 0 4.07.73 5.61 1.96M12 7c.55 0 1-.45 1-1s-.45-1-1-1s-1 .45-1 1s.45 1 1 1ZM7.5 10.5c.55 0 1-.45 1-1s-.45-1-1-1s-1 .45-1 1s.45 1 1 1Z" />
          </svg>
        </div>

        <div style={{ position: 'relative', zIndex: 2 }}>
          <p className="eyebrow" style={{ marginBottom: '0.8rem' }}>Co-create a custom masterpiece</p>
          <h1 style={{
            fontFamily: "var(--font-serif)",
            fontSize: 'clamp(3rem, 7vw, 5.5rem)',
            fontWeight: 300,
            lineHeight: 0.95,
            overflow: 'hidden'
          }}>
            <span className="cust-h1-line" style={{ display: 'block', transform: 'translateY(110%)' }}>Bespoke</span>
            <span className="cust-h1-line" style={{ display: 'block', transform: 'translateY(110%)', fontStyle: 'italic', color: 'var(--pencil-gray)' }}>Commissions</span>
          </h1>
        </div>
      </section>

      {/* SPLIT LAYOUT SECTION */}
      <section className="section-padding" style={{ maxWidth: 1200, margin: '0 auto', padding: '5rem 2rem' }}>
        <div className="cust-grid" style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1.2fr',
          gap: '5rem',
          alignItems: 'start'
        }}>
          {/* LEFT COLUMN: GUIDELINES & EXPLANATION */}
          <div className="cust-info" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--charcoal)', marginBottom: '1.2rem' }}>
                Why Commission a Custom Piece?
              </h2>
              <p style={{ color: 'var(--pencil-gray)', fontSize: '0.94rem', lineHeight: 1.8 }}>
                A custom commission allows you to translate personal memories, architectural heritages, or specific emotional spaces into a timeless piece of fine art. Mudra works closely with each client through sketches, color studies, and detailed canvas executions.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ borderBottom: '1px solid var(--soft-beige)', paddingBottom: '1.2rem' }}>
                <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'var(--charcoal)', marginBottom: '0.4rem' }}>
                  Premium Archival Materials
                </h4>
                <p style={{ color: 'var(--pencil-gray)', fontSize: '0.86rem', lineHeight: 1.6 }}>
                  All sketches use heavy-weight acid-free cotton paper, while canvas paintings are executed using fine artist-grade pigments (oil or acrylic) and treated with archival varnish.
                </p>
              </div>

              <div style={{ borderBottom: '1px solid var(--soft-beige)', paddingBottom: '1.2rem' }}>
                <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'var(--charcoal)', marginBottom: '0.4rem' }}>
                  Progress Updates & Iterations
                </h4>
                <p style={{ color: 'var(--pencil-gray)', fontSize: '0.86rem', lineHeight: 1.6 }}>
                  You are involved at every critical stage. Mudra submits structural pencil thumbnails and tonal studies for approval before moving to color paints.
                </p>
              </div>

              <div>
                <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'var(--charcoal)', marginBottom: '0.4rem' }}>
                  Timeline & Shipping
                </h4>
                <p style={{ color: 'var(--pencil-gray)', fontSize: '0.86rem', lineHeight: 1.6 }}>
                  Turnaround times typically range between **4 to 6 weeks** depending on the medium and scale. Finished works are safely packed in protective wooden crating and shipped with tracking information.
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: COMMISSION PLANNER WIZARD */}
          <div className="cust-planner">
            <CommissionPlanner onSuccess={onSuccess} />
          </div>
        </div>
      </section>

      <style>{`
        @media (max-width: 900px) {
          .cust-grid {
            grid-template-columns: 1fr !important;
            gap: 4rem !important;
          }
        }
      `}</style>
    </div>
  );
}
