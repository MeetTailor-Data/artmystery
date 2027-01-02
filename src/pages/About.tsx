import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SketchImagePlaceholder } from './Services';
import PaintCanvas from '@/components/PaintCanvas';
import StatsGridCanvas from '@/components/StatsGridCanvas';

gsap.registerPlugin(ScrollTrigger);



const skills = [
  { label: 'Medium', val: 'Oil on Canvas' },
  { label: 'Medium', val: 'Charcoal & Pencil' },
  { label: 'Medium', val: 'Watercolour' },
  { label: 'Medium', val: 'Acrylic' },
  { label: 'Based in', val: 'Surat, Gujarat' },
  { label: 'Active since', val: '2020' },
];

const exhibitions = [
  { year: '2026', title: 'Shades of Paper & Light', desc: 'Solo Exhibition · Arthaus, Surat' },
  { year: '2025', title: 'Form & Texture', desc: 'Group Exhibition · Kala Darshan Gallery, Ahmedabad' },
  { year: '2024', title: 'The Pencil\'s Weight', desc: 'Group Exhibition · Surat Fine Arts Association' },
];

const bioBlocks: string[][] = [
  [
    'Mudra Tailor is a contemporary painter and sketch artist based in Surat, Gujarat,',
    'whose work centres on the emotional language of texture, light, and shadow.',
    'Conceived as an extension of a physical sketchbook, every piece is an organic investigation',
    'into how charcoal particles and wet paint settle onto heavy paper.',
  ],
  [
    'Trained in classical oil painting and drawn to the raw simplicity of pencil sketches,',
    'Mudra builds layered, textured compositions that reward slow, meditative looking.',
    'Her palette — neutral warm paper tones, pencil grays, and rich charcoal blacks —',
    'reflects an intuitive reading of structure and emotional weight.',
  ],
  [
    'Her work has been shown in group and solo exhibitions across Gujarat,',
    'and she accepts commission requests for original paintings and portraits',
    'for private collectors worldwide.',
  ],
];

export default function About() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Hero entrance (immediate)
      const tl = gsap.timeline({ delay: 0.1 });
      tl.fromTo('.about-h1-line', { y: '110%' }, { y: '0%', duration: 0.85, stagger: 0.08, ease: 'power3.out' })
        .fromTo('.ab-eyebrow', { opacity: 0, y: 15 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, '-=0.45');

      // Portrait frame scroll reveal
      gsap.fromTo(
        '.ab-portrait',
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.about-grid',
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      // Heading line-by-line mask reveal on scroll
      gsap.fromTo(
        '.ab-heading-line',
        { y: '110%', opacity: 0 },
        {
          y: '0%',
          opacity: 1,
          duration: 0.8,
          stagger: 0.14,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.ab-heading',
            start: 'top 82%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      // Bio paragraphs: line-by-line scroll reveal
      gsap.utils.toArray<HTMLElement>('.ab-para').forEach((para) => {
        const lines = para.querySelectorAll('.ab-line-inner');
        gsap.fromTo(
          lines,
          { y: '110%', opacity: 0 },
          {
            y: '0%',
            opacity: 1,
            duration: 0.75,
            stagger: 0.12,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: para,
              start: 'top 85%',
              toggleActions: 'play none none reverse',
            },
          }
        );
      });

      // Skills reveal row-by-row on scroll
      gsap.fromTo(
        '.skill-item',
        { opacity: 0, y: 20, x: -12 },
        {
          opacity: 1,
          y: 0,
          x: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.skills-grid',
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      // Exhibitions heading line reveal
      gsap.fromTo(
        '.exh-heading-line',
        { y: '110%', opacity: 0 },
        {
          y: '0%',
          opacity: 1,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.exhibitions',
            start: 'top 82%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      // Exhibitions rows reveal line-by-line on scroll
      gsap.utils.toArray<HTMLElement>('.exh-row').forEach((row, i) => {
        gsap.fromTo(
          row,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            delay: i * 0.05,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: row,
              start: 'top 88%',
              toggleActions: 'play none none reverse',
            },
          }
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef}>
      {/* HERO */}
      <section className="notebook-grid" style={{
        position: 'relative',
        minHeight: '35vh',
        display: 'flex',
        alignItems: 'flex-end',
        padding: '3rem 4rem 3rem',
        borderBottom: '2px solid var(--pencil-border)',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #F6EFE2 0%, #F2E7D5 55%, #EADBC4 100%)',
      }}>
        <StatsGridCanvas />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 0,
            background:
              'radial-gradient(ellipse 46% 70% at 85% 40%, rgba(212, 168, 114, 0.24) 0%, transparent 72%), radial-gradient(ellipse 40% 55% at 12% 85%, rgba(168, 108, 72, 0.14) 0%, transparent 70%)',
          }}
        />
        {/* Dynamic watercolor blobs & artist sketch */}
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
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
          </svg>
        </div>

        <div style={{ position: 'relative', zIndex: 2 }}>
          <p className="ab-eyebrow eyebrow" style={{ marginBottom: '0.8rem' }}>Sketch Artist & Painter · Surat, Gujarat</p>
          <h1 style={{
            fontFamily: "var(--font-serif)",
            fontSize: 'clamp(3rem, 7.5vw, 6rem)',
            fontWeight: 300,
            lineHeight: 0.95,
            overflow: 'hidden'
          }}>
            <span className="about-h1-line" style={{ display: 'block', transform: 'translateY(110%)' }}>The</span>
            <span className="about-h1-line" style={{ display: 'block', transform: 'translateY(110%)', fontStyle: 'italic', color: 'var(--pencil-gray)' }}>Artist</span>
          </h1>
        </div>
      </section>

      {/* ABOUT CONTENT with full-bleed warm gallery wash & parallax drafting grid */}
      <div style={{
        position: 'relative',
        overflow: 'hidden',
        background: 'linear-gradient(180deg, #FAF6EE 0%, #F3EADF 50%, #FAF6EE 100%)',
      }}>
        <StatsGridCanvas />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 0,
            background:
              'radial-gradient(ellipse 44% 48% at 8% 30%, rgba(212, 168, 114, 0.16) 0%, transparent 72%), radial-gradient(ellipse 46% 52% at 92% 72%, rgba(168, 108, 72, 0.13) 0%, transparent 72%)',
          }}
        />
        <div className="about-grid" style={{
          position: 'relative',
          zIndex: 2,
          display: 'grid',
          gridTemplateColumns: '1fr 1.2fr',
          gap: '4.5rem',
          padding: '6rem 4rem',
          maxWidth: 1200,
          margin: '0 auto',
        }}>
        {/* Double Sketch Frame Image Placeholder */}
        <div className="ab-portrait" style={{ position: 'relative' }}>
          <div className="sketch-border-double" style={{ padding: '0.8rem', backgroundColor: 'var(--paper-bg-dark)' }}>
            <SketchImagePlaceholder aspect="115%" label="Mudra Tailor Portrait Placeholder" src="/images/hero.jpg" />
          </div>
          {/* Subtle hand-drawn border notes */}
          <div style={{
            position: 'absolute',
            bottom: '-2.5rem',
            left: '1rem',
            fontFamily: 'var(--font-serif)',
            fontStyle: 'italic',
            fontSize: '0.82rem',
            color: 'var(--pencil-gray)'
          }}>
            Fig 1. Mudra Tailor, in her Surat studio (2026).
          </div>
        </div>

        {/* Text Details in Notebook Line Style */}
        <div className="about-text">
          <h2 className="ab-heading" style={{
            fontFamily: "var(--font-serif)",
            fontSize: 'clamp(2rem, 3.5vw, 3rem)',
            fontWeight: 300,
            lineHeight: 1.15,
            marginBottom: '2rem',
            color: 'var(--charcoal)'
          }}>
            <span className="ab-line-mask">
              <span className="ab-heading-line">
                Where <em style={{ fontStyle: 'italic', color: 'var(--pencil-gray)' }}>texture</em> meets
              </span>
            </span>
            <span className="ab-line-mask">
              <span className="ab-heading-line">quiet reflection.</span>
            </span>
          </h2>

          {bioBlocks.map((lines, i) => (
            <p key={i} className="ab-para" style={{
              fontSize: '0.95rem',
              lineHeight: 1.85,
              color: 'var(--charcoal)',
              marginBottom: '1.2rem',
              opacity: 0.85
            }}>
              {lines.map((line, j) => (
                <span key={j} className="ab-line-mask">
                  <span className="ab-line-inner">{line}</span>
                </span>
              ))}
            </p>
          ))}

          <div className="skills-grid" style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '1.5rem',
            marginTop: '2.5rem'
          }}>
            {skills.map((s, i) => (
              <div key={i} className="skill-item" style={{
                borderLeft: '2.5px solid var(--pencil-border)',
                padding: '0.2rem 0 0.2rem 1.2rem'
              }}>
                <strong style={{
                  display: 'block',
                  fontSize: '0.68rem',
                  letterSpacing: '0.15em',
                  color: 'var(--charcoal)',
                  textTransform: 'uppercase',
                  marginBottom: '0.25rem'
                }}>{s.label}</strong>
                <span style={{ fontSize: '0.85rem', color: 'var(--pencil-gray)' }}>{s.val}</span>
              </div>
            ))}
          </div>
        </div>
        </div>
      </div>

      {/* EXHIBITIONS */}
      <section className="exhibitions" style={{
        position: 'relative',
        overflow: 'hidden',
        borderTop: '2px solid var(--pencil-border)',
        backgroundColor: 'var(--paper-bg-dark)',
        backgroundImage: 'radial-gradient(ellipse 52% 65% at 82% 35%, rgba(196, 164, 124, 0.18) 0%, transparent 72%), radial-gradient(ellipse 42% 55% at 15% 75%, rgba(122, 77, 43, 0.1) 0%, transparent 72%)',
      }}>
        <div className="section-padding" style={{ maxWidth: 1200, margin: '0 auto', position: 'relative', zIndex: 2 }}>
        <h2 style={{
          fontFamily: "var(--font-serif)",
          fontSize: 'clamp(2rem, 3.5vw, 2.8rem)',
          fontWeight: 300,
          marginBottom: '3rem',
          color: 'var(--charcoal)'
        }}>
          <span className="ab-line-mask">
            <span className="exh-heading-line">Exhibitions</span>
          </span>
        </h2>
        
        {exhibitions.map((e, i) => (
          <div key={i} className="exh-row" style={{
            display: 'grid',
            gridTemplateColumns: '100px 1fr',
            padding: '1.6rem 0',
            gap: '2rem',
            alignItems: 'start',
            borderBottom: '1px solid var(--soft-beige)',
          }}>
            <span style={{
              fontSize: '0.72rem',
              letterSpacing: '0.15em',
              color: 'var(--charcoal)',
              fontWeight: 700,
              textTransform: 'uppercase'
            }}>{e.year}</span>
            <div>
              <strong style={{
                fontFamily: "var(--font-serif)",
                fontSize: '1.25rem',
                fontWeight: 600,
                color: 'var(--charcoal)',
                display: 'block',
                marginBottom: '0.25rem'
              }}>{e.title}</strong>
              <span style={{ fontSize: '0.85rem', color: 'var(--pencil-gray)' }}>{e.desc}</span>
            </div>
          </div>
        ))}
        </div>
      </section>
      
      <style>{`
        .ab-line-mask {
          display: block;
          overflow: hidden;
        }
        .ab-line-inner,
        .ab-heading-line,
        .exh-heading-line {
          display: block;
          will-change: transform, opacity;
        }
        @media (max-width: 900px) {
          .about-grid {
            grid-template-columns: 1fr !important;
            gap: 4rem !important;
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
