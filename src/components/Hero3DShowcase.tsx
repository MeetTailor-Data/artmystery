import { useState, useRef, useEffect } from 'react';
import type { Artwork } from '@/hooks/useArtCatalog';

interface Hero3DShowcaseProps {
  artworks: Artwork[];
  onExplore: () => void;
}

function toWebp(src: string | undefined): string {
  return (src || '/images/art-1.webp').replace(/^(\/images\/art-\d+)\.png$/i, '$1.webp');
}

export default function Hero3DShowcase({ artworks, onExplore }: Hero3DShowcaseProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const paintings = artworks
    .filter((a) => a.image && !a.image.includes('hero.jpg'))
    .slice(0, 4);

  const fallbackList: Artwork[] = [
    {
      id: 'fallback-1',
      title: 'Golden Dusk',
      category: 'paintings',
      medium: 'Oil on Canvas · 90×120cm',
      featured: true,
      image: '/images/art-1.webp',
      price: 18500,
    },
    {
      id: 'fallback-2',
      title: 'The Old Elder',
      category: 'portraits',
      medium: 'Charcoal on Paper · 50×65cm',
      featured: true,
      image: '/images/art-2.webp',
      price: 12000,
    },
    {
      id: 'fallback-3',
      title: 'Into the Canopy',
      category: 'paintings',
      medium: 'Acrylic on Canvas · 70×90cm',
      featured: true,
      image: '/images/art-3.webp',
      price: 15500,
    },
  ];

  const deck = paintings.length > 0 ? paintings : fallbackList;
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tilt, setTilt] = useState({ rx: -4, ry: 7, glareX: 35, glareY: 28, hovering: false });

  // Gentle auto-cycle through paintings when not hovered
  useEffect(() => {
    if (paused || deck.length <= 1) return;
    const id = setInterval(() => {
      setActiveIdx((i) => (i + 1) % deck.length);
    }, 4200);
    return () => clearInterval(id);
  }, [paused, deck.length]);

  const currentArt = deck[activeIdx % deck.length];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 18,
      glareX: Math.round(px * 100),
      glareY: Math.round(py * 100),
      hovering: true,
    });
  };

  const handleMouseLeave = () => {
    setPaused(false);
    setTilt({ rx: -4, ry: 7, glareX: 35, glareY: 28, hovering: false });
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '470px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.4rem',
        userSelect: 'none',
      }}
    >
      {/* 3D FLOATING PAINTING DECK (Desktop/Tablet only) */}
      <div
        ref={containerRef}
        onMouseEnter={() => setPaused(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="hero-deck-stage hero-deck-desktop-only"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '390px',
          aspectRatio: '4 / 4.35',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          perspective: '1200px',
        }}
      >
        {/* Warm ambient spotlight behind paintings */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '8% 4%',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(196, 164, 124, 0.3) 0%, transparent 72%)',
            filter: 'blur(22px)',
            pointerEvents: 'none',
          }}
        />

        {/* Soft floor shadow */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            bottom: '1%',
            width: '74%',
            height: '14%',
            borderRadius: '50%',
            background: 'radial-gradient(ellipse at center, rgba(42, 42, 42, 0.22), transparent 72%)',
            filter: 'blur(12px)',
            pointerEvents: 'none',
          }}
        />

        {/* Stacked 3D museum-framed paintings */}
        <div
          className={tilt.hovering ? '' : 'hero-deck-float'}
          style={{
            position: 'relative',
            width: '84%',
            height: '88%',
            transformStyle: 'preserve-3d',
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: tilt.hovering
              ? 'transform 0.14s ease-out'
              : 'transform 0.8s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {deck.map((art, idx) => {
            const pos = (idx - activeIdx + deck.length) % deck.length;
            const isFront = pos === 0;
            const translateX = pos === 0 ? 0 : pos === 1 ? 26 : pos === 2 ? -24 : 10;
            const translateY = pos * 6;
            const translateZ = -pos * 34;
            const rotateZ = pos === 0 ? 0 : pos === 1 ? 5.5 : pos === 2 ? -5 : 2;
            const scale = Math.max(0.84, 1 - pos * 0.055);
            const opacity = pos > 2 ? 0 : 1 - pos * 0.16;

            return (
              <div
                key={art.id}
                onClick={() => (isFront ? onExplore() : setActiveIdx(idx))}
                style={{
                  position: 'absolute',
                  inset: 0,
                  padding: '13px',
                  borderRadius: '18px',
                  background: 'linear-gradient(145deg, #fffdf9, #f1e8da)',
                  border: isFront ? '1.5px solid var(--charcoal)' : '1px solid var(--soft-beige)',
                  boxShadow: isFront
                    ? '0 30px 64px rgba(42, 42, 42, 0.24), inset 0 1px 0 rgba(255,255,255,0.9)'
                    : '0 16px 34px rgba(42, 42, 42, 0.14)',
                  transform: `translate3d(${translateX}px, ${translateY}px, ${translateZ}px) rotate(${rotateZ}deg) scale(${scale})`,
                  opacity,
                  zIndex: deck.length - pos,
                  cursor: 'pointer',
                  transition:
                    'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.55s ease, box-shadow 0.4s ease',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    borderRadius: '11px',
                    overflow: 'hidden',
                    backgroundColor: 'var(--paper-bg-dark)',
                  }}
                >
                  <img
                    src={toWebp(art.image)}
                    alt={art.title}
                    decoding="async"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      transform: isFront && tilt.hovering ? 'scale(1.04)' : 'scale(1)',
                      transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />

                  {/* Dynamic light sheen on the active painting */}
                  {isFront && (
                    <div
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.24) 0%, transparent 55%)`,
                        pointerEvents: 'none',
                      }}
                    />
                  )}

                  {/* Minimal museum caption overlay on the front painting */}
                  {isFront && (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        padding: '2.4rem 1rem 0.9rem',
                        background: 'linear-gradient(to top, rgba(20, 16, 13, 0.78), transparent)',
                        color: '#fffdf9',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-end',
                        gap: '0.6rem',
                      }}
                    >
                      <div style={{ textAlign: 'left', minWidth: 0 }}>
                        <span
                          style={{
                            display: 'block',
                            fontFamily: 'var(--font-serif)',
                            fontSize: '1.25rem',
                            fontWeight: 500,
                            lineHeight: 1.1,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {art.title}
                        </span>
                        <span
                          style={{
                            fontSize: '0.6rem',
                            letterSpacing: '0.1em',
                            textTransform: 'uppercase',
                            opacity: 0.85,
                          }}
                        >
                          {art.medium}
                        </span>
                      </div>
                      {art.price && (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '0.25rem 0.65rem',
                            borderRadius: '999px',
                            backgroundColor: 'rgba(255, 253, 249, 0.92)',
                            color: '#1f1914',
                            flexShrink: 0,
                          }}
                        >
                          ₹{art.price.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* DOT INDICATORS + VIEW GALLERY BUTTON */}
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem' }}>
        {deck.length > 1 && (
          <div className="hero-deck-desktop-only" style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
            {deck.map((art, i) => (
              <button
                key={art.id}
                type="button"
                aria-label={`Show ${art.title}`}
                onClick={() => setActiveIdx(i)}
                style={{
                  width: i === activeIdx ? '24px' : '8px',
                  height: '8px',
                  borderRadius: '999px',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  backgroundColor: i === activeIdx ? 'var(--charcoal)' : 'var(--soft-beige)',
                  transition: 'width 0.3s ease, background-color 0.3s ease',
                }}
              />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onExplore}
          className="filter-btn active"
          style={{ padding: '0.52rem 1.5rem', fontSize: '0.74rem', borderRadius: '999px' }}
        >
          View Gallery →
        </button>

        {currentArt && (
          <span
            className="hero-deck-desktop-only"
            style={{
              fontSize: '0.64rem',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'var(--pencil-gray)',
            }}
          >
            Original Fine Art · Click painting to explore
          </span>
        )}
      </div>

      <style>{`
        .hero-deck-float {
          animation: heroDeckFloat 6.5s ease-in-out infinite;
        }
        @keyframes heroDeckFloat {
          0%, 100% { transform: rotateX(-3deg) rotateY(6deg) translateY(0px); }
          50% { transform: rotateX(3deg) rotateY(-5deg) translateY(-9px); }
        }
        @media (max-width: 767px) {
          .hero-deck-desktop-only {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
