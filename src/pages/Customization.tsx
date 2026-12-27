import { useEffect } from 'react';
import { gsap } from 'gsap';
import CommissionPlanner from '@/components/CommissionPlanner';

interface CustomizationProps {
  onSuccess: (amount: number, refImage?: string) => void;
}

export default function Customization({ onSuccess }: CustomizationProps) {
  useEffect(() => {
    gsap.fromTo('.cust-info', { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out', delay: 0.1 });
    gsap.fromTo('.cust-planner', { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out', delay: 0.2 });
  }, []);

  return (
    <div>
      {/* SPLIT LAYOUT SECTION */}
      <section className="section-padding" style={{ maxWidth: 1200, margin: '0 auto', padding: '3rem 2rem 5rem' }}>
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
                  Turnaround times typically range between <strong>4 to 6 weeks</strong> depending on the medium and scale. Finished works are safely packed in protective wooden crating and shipped with tracking information.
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
