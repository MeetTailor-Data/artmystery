import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SketchImagePlaceholder } from './Services';
import Testimonials from '@/components/Testimonials';
import Hero3DShowcase from '@/components/Hero3DShowcase';

gsap.registerPlugin(ScrollTrigger);

import type { Artwork } from '@/hooks/useArtCatalog';

const stats = [
  { val: 62,  label: 'Original Works' },
  { val: 15,  label: 'Exhibitions'    },
  { val: 6,   label: 'Years Active'   },
  { val: 240, label: 'Collectors'     },
];

export default function Home({ onNav, artworks }: { onNav: (p: string) => void; artworks: Artwork[] }) {
  const featuredArtworks = artworks.filter(art => art.featured);

  const heroRef    = useRef<HTMLElement>(null);
  const titleRef   = useRef<HTMLHeadingElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const subRef     = useRef<HTMLParagraphElement>(null);
  const btnGroupRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const featRef    = useRef<HTMLElement>(null);
  const philRef    = useRef<HTMLElement>(null);
  const statsRef   = useRef<HTMLElement>(null);
  useEffect(() => {
    const tl = gsap.timeline({ delay: 0.1 });
    
    tl.to(eyebrowRef.current, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' });
    
    const charLines = titleRef.current?.querySelectorAll('.char-line');
    if (charLines && charLines.length > 0) {
      tl.to(charLines, {
        y: 0,
        stagger: 0.08,
        duration: 0.85,
        ease: 'power3.out'
      }, '-=0.4');
    }
    
    tl.to(subRef.current, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, '-=0.5')
      .to(btnGroupRef.current, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, '-=0.4')
      .to(portraitRef.current, { opacity: 1, scale: 1, duration: 0.85, ease: 'back.out(1.2)' }, '-=0.6');

    gsap.fromTo('.art-card-item',
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, stagger: 0.08, duration: 0.75, ease: 'power3.out', delay: 0.25 }
    );

    statsRef.current?.querySelectorAll<HTMLElement>('.stat-num').forEach(el => {
      const target = parseInt(el.dataset.val ?? '0');
      gsap.to({ v: 0 }, {
        v: target,
        duration: 1.5,
        ease: 'power2.out',
        delay: 0.4,
        onUpdate() {
          el.textContent = Math.round((this.targets()[0] as { v: number }).v) + '';
        }
      });
    });
  }, []);

  return (
    <div>
      {/* HERO SECTION */}
      <section 
        id="hero-section"
        ref={heroRef} 
        style={{
          position: 'relative',
          minHeight: '100vh',
          display: 'grid',
          gridTemplateColumns: '1fr 1.22fr',
          alignItems: 'center',
          gap: '2.5rem',
          padding: '2.5rem 3.5rem 4rem',
          overflow: 'hidden',
          zIndex: 2,
        }}
      >
        {/* Left Side Intro Text */}
        <div style={{ position: 'relative', zIndex: 3 }}>
          <p ref={eyebrowRef} className="eyebrow" style={{ marginBottom: '1.5rem', opacity: 0, transform: 'translateY(15px)' }}>
            ArtMystery · Mudra Tailor — Contemporary Fine Art
          </p>

          <h1 ref={titleRef} style={{
            fontFamily: "var(--font-serif)",
            fontSize: 'clamp(3.3rem, 6.5vw, 5.5rem)',
            fontWeight: 700,
            lineHeight: 1.05,
            marginBottom: '1.8rem',
            color: 'var(--charcoal)'
          }}>
            <span style={{ display: 'block', overflow: 'hidden', paddingBottom: '0.2em', marginBottom: '-0.2em' }}>
              <span className="char-line" style={{ display: 'block', transform: 'translateY(115%)' }}>Capturing life</span>
            </span>
            <span style={{ display: 'block', overflow: 'hidden', paddingBottom: '0.2em', marginBottom: '-0.2em' }}>
              <span className="char-line" style={{ display: 'block', transform: 'translateY(115%)', fontStyle: 'italic', color: 'var(--pencil-gray)' }}>where carbon</span>
            </span>
            <span style={{ display: 'block', overflow: 'hidden', paddingBottom: '0.2em', marginBottom: '-0.2em' }}>
              <span className="char-line" style={{ display: 'block', transform: 'translateY(115%)' }}>meets the light.</span>
            </span>
          </h1>

          <p ref={subRef} style={{
            fontSize: 'clamp(0.85rem, 1.2vw, 1rem)',
            color: 'var(--pencil-gray)',
            opacity: 0,
            transform: 'translateY(15px)',
            marginBottom: '2rem',
            lineHeight: 1.65,
            maxWidth: '560px'
          }}>
            An organic notebook of custom paintings, portraits, and sketches crafted from warm ochres, siennas, and raw graphite.
          </p>

          <div ref={btnGroupRef} className="hero-btn-group" style={{ display: 'flex', gap: '1.2rem', opacity: 0, transform: 'translateY(15px)' }}>
            <button onClick={() => onNav('gallery')} className="btn-border">
              <span>Collection</span>
            </button>
            <button onClick={() => onNav('commissions')} className="btn-border" style={{ borderStyle: 'dashed' }}>
              <span>Commission</span>
            </button>
          </div>
        </div>

        {/* Right Side: Interactive 3D Gallery Showcase */}
        <div ref={portraitRef} style={{ display: 'flex', justifyContent: 'center', width: '100%', opacity: 0, scale: 0.95, position: 'relative' }}>
          <Hero3DShowcase artworks={artworks} onExplore={() => onNav('gallery')} />
        </div>

        {/* Scroll Hint */}
        <div className="scroll-hint" style={{
          position: 'absolute',
          bottom: '2rem',
          left: '4rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem'
        }}>
          <div style={{ width: '40px', height: '1.5px', background: 'var(--pencil-border)' }} />
          <span style={{ fontSize: '0.62rem', letterSpacing: '0.2em', color: 'var(--charcoal)', textTransform: 'uppercase' }}>Scroll down</span>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="marquee-outer">
        <div className="marquee-inner">
          {['Oil Paintings', 'Graphite Portraits', 'Wall Murals', 'Pencil Sketches', 'Watercolour Studies', 'Custom Work',
            'Oil Paintings', 'Graphite Portraits', 'Wall Murals', 'Pencil Sketches', 'Watercolour Studies', 'Custom Work'].flatMap((t, i) => [
            <span key={`t${i}`}>{t}</span>,
            <span key={`s${i}`} className="sep">·</span>
          ])}
        </div>
      </div>

      {/* SELECTED WORKS GALLERY */}
      <section ref={featRef} className="section-padding" style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ marginBottom: '4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '0.4rem' }}>Featured Creations</span>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 'clamp(2rem, 4vw, 2.8rem)', fontWeight: 300, color: 'var(--charcoal)' }}>
              Latest Studies (2025)
            </h2>
          </div>
          <button onClick={() => onNav('gallery')} style={{
            background: 'none',
            border: 'none',
            color: 'var(--charcoal)',
            borderBottom: '1px solid var(--charcoal)',
            paddingBottom: '2px',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer'
          }}>
            Explore all drawings →
          </button>
        </div>

        {/* Grid featuring hand-drawn cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '2.5rem'
        }}>
          {featuredArtworks.map((a, i) => (
            <div 
              key={i} 
              className="art-card-item sketch-border sketch-shadow-hover" 
              onClick={() => onNav('gallery')}
              style={{
                backgroundColor: 'var(--paper-bg)',
                padding: '1.2rem',
                cursor: 'pointer',
                borderRadius: i % 2 === 0 
                  ? '255px 15px 225px 15px/15px 225px 15px 255px' 
                  : '15px 225px 15px 255px/255px 15px 225px 15px'
              }}
            >
              <div style={{ marginBottom: '1rem' }}>
                <SketchImagePlaceholder aspect="85%" label={a.title} src={a.image} />
              </div>
              <h3 style={{
                fontFamily: "var(--font-serif)",
                fontSize: '1.25rem',
                fontWeight: 600,
                color: 'var(--charcoal)',
                marginBottom: '0.2rem'
              }}>
                {a.title}
              </h3>
              <span style={{
                fontSize: '0.72rem',
                color: 'var(--pencil-gray)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>
                {a.medium}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* PHILOSOPHY QUOTE SECTION */}
      <section ref={philRef} className="section-padding" style={{
        textAlign: 'center',
        borderTop: '2px solid var(--pencil-border)',
        position: 'relative'
      }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <blockquote style={{
            fontFamily: "var(--font-serif)",
            fontSize: 'clamp(1.6rem, 3vw, 2.5rem)',
            fontWeight: 300,
            lineHeight: 1.4,
            color: 'var(--charcoal)',
            marginBottom: '2rem'
          }}>
            “Drawing is not the search for form, but the search for how light resides inside charcoal particles.”
          </blockquote>
          <cite style={{
            display: 'block',
            fontSize: '0.75rem',
            letterSpacing: '0.15em',
            color: 'var(--pencil-gray)',
            textTransform: 'uppercase',
            fontStyle: 'normal',
            fontWeight: 600
          }}>
            — Mudra Tailor
          </cite>
        </div>
      </section>

      {/* STATS SECTION */}
      <section ref={statsRef} className="stats-section" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        borderTop: '2px solid var(--pencil-border)',
        borderBottom: '2px solid var(--pencil-border)',
        backgroundColor: 'var(--paper-bg-dark)'
      }}>
        {stats.map((s, i) => (
          <div key={i} className="stat-box" style={{
            padding: '3rem 1.5rem',
            textAlign: 'center',
            borderRight: i < 3 ? '1px solid var(--soft-beige)' : 'none',
          }}>
            <span className="stat-num" data-val={s.val} style={{
              fontSize: 'clamp(2.2rem, 4.5vw, 3.5rem)',
              fontWeight: 300,
              color: 'var(--charcoal)',
              marginBottom: '0.4rem',
            }}>0</span>
            <span style={{
              fontSize: '0.7rem',
              letterSpacing: '0.15em',
              color: 'var(--pencil-gray)',
              textTransform: 'uppercase',
              fontWeight: 500
            }}>{s.label}</span>
          </div>
        ))}
      </section>

      {/* TESTIMONIALS & COLLECTORS */}
      <Testimonials />

      {/* CUSTOM WORK PROMO BANNER */}
      <section style={{
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: 'var(--charcoal)',
        padding: '5rem 4rem',
      }}>
        {/* Subtle background watercolor blobs */}
        <div style={{ position: 'absolute', inset: 0, opacity: 0.06, background: 'radial-gradient(ellipse 60% 80% at 20% 50%, #C4A47C 0%, transparent 70%), radial-gradient(ellipse 50% 60% at 80% 60%, #7A4D2B 0%, transparent 70%)' }} />
        <div style={{ maxWidth: 1100, margin: '0 auto', position: 'relative', zIndex: 2 }}>
          <div className="promo-grid" style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '4rem', alignItems: 'center' }}>
            {/* Left: Headline */}
            <div>
              <p style={{ fontSize: '0.62rem', letterSpacing: '0.25em', textTransform: 'uppercase', color: 'rgba(226,204,186,0.6)', marginBottom: '1.2rem', fontWeight: 600 }}>✦ Bespoke Artwork</p>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2.2rem, 4.5vw, 3.8rem)', fontWeight: 300, color: 'var(--paper-bg)', lineHeight: 1.1, marginBottom: '1.5rem' }}>
                Every piece is made <em style={{ color: '#C4A47C' }}>for you,</em><br />by hand.
              </h2>
              <p style={{ fontSize: '0.92rem', color: 'rgba(226,204,186,0.75)', lineHeight: 1.8, maxWidth: '480px', marginBottom: '2.5rem' }}>
                Mudra takes limited custom commissions each season — fine portraits, canvas paintings, large murals, and pencil sketches. Each project is handled personally from first sketch to final varnish.
              </p>
              <button onClick={() => onNav('commissions')} className="btn-border" style={{ borderColor: 'rgba(196,164,124,0.7)', color: '#C4A47C' }}>
                <span>Start Your Commission →</span>
              </button>
            </div>
            {/* Right: Feature pills */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              {[
                { label: 'Portrait Studies',   desc: 'Charcoal & pencil on archival paper' },
                { label: 'Canvas Paintings',   desc: 'Oil & acrylic on linen canvas'        },
                { label: 'Wall Murals',         desc: 'Large-scale installations & interiors' },
                { label: 'Custom Sketches',    desc: 'Gift editions & collector prints'      },
              ].map((item, i) => (
                <div key={i} onClick={() => onNav('commissions')} style={{
                  display: 'flex', alignItems: 'center', gap: '1.2rem',
                  padding: '1rem 1.4rem',
                  borderRadius: i % 2 === 0 ? '8px 2px 8px 2px' : '2px 8px 2px 8px',
                  border: '1px solid rgba(196,164,124,0.2)',
                  backgroundColor: 'rgba(196,164,124,0.06)',
                  cursor: 'pointer',
                  transition: 'background-color 0.25s, border-color 0.25s'
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(196,164,124,0.14)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(196,164,124,0.45)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(196,164,124,0.06)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(196,164,124,0.2)'; }}
                >
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#C4A47C', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--paper-bg)', fontWeight: 600 }}>{item.label}</div>
                    <div style={{ fontSize: '0.76rem', color: 'rgba(226,204,186,0.55)', marginTop: '0.2rem' }}>{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="section-padding" style={{ textAlign: 'center' }}>
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 300, marginBottom: '1rem', color: 'var(--charcoal)' }}>
          Have a general question?
        </h2>
        <p style={{ fontSize: '0.92rem', color: 'var(--pencil-gray)', lineHeight: 1.7, maxWidth: '540px', margin: '0 auto 2.5rem' }}>
          For exhibitions, press, and collaboration inquiries, reach out directly through the contact form.
        </p>
        <button onClick={() => onNav('contact')} className="btn-border">
          <span>Get in touch</span>
        </button>
      </section>

      <style>{`
        @media (max-width: 900px) {
          #hero-section {
            grid-template-columns: 1fr !important;
            gap: 3rem !important;
            padding: 6rem 1.5rem 3rem !important;
            text-align: center;
          }
          .hero-btn-group {
            justify-content: center !important;
            flex-wrap: wrap !important;
          }
          .scroll-hint {
            display: none !important;
          }
          .promo-grid {
            grid-template-columns: 1fr !important;
            gap: 3rem !important;
          }
        }
        @media (max-width: 768px) {
          .stats-section {
            grid-template-columns: 1fr 1fr !important;
          }
          .stat-box {
            border-right: none !important;
            border-bottom: 1px solid var(--soft-beige) !important;
          }
          .stat-box:nth-child(even) {
            border-right: none !important;
          }
          .stat-box:nth-child(3), .stat-box:nth-child(4) {
            border-bottom: none !important;
          }
        }
      `}</style>
    </div>
  );
}
