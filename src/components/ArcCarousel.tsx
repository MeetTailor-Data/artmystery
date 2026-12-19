import { useState, useEffect, useRef, useMemo } from 'react';
import { Heart } from 'lucide-react';
import type { Artwork } from '@/hooks/useArtCatalog';
import { SketchImagePlaceholder } from '@/pages/Services';

interface ArcCarouselProps {
  artworks: Artwork[];
  wishlist?: string[];
  onToggleWishlist?: (id: string) => void;
  onSelect: (artwork: Artwork) => void;
  onBuy: (artwork: Artwork) => void;
}

const CARDS_PER_ROUND = 10;

export default function ArcCarousel({ artworks, wishlist = [], onToggleWishlist, onSelect, onBuy }: ArcCarouselProps) {
  const [roundIndex, setRoundIndex] = useState(0);
  const [angleDeg, setAngleDeg] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  const stageRef = useRef<HTMLDivElement>(null);
  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const pausedRef = useRef(false);

  // Split artworks into rounds of 10 cards each
  const rounds = useMemo(() => {
    const chunks: Artwork[][] = [];
    for (let i = 0; i < artworks.length; i += CARDS_PER_ROUND) {
      chunks.push(artworks.slice(i, i + CARDS_PER_ROUND));
    }
    return chunks;
  }, [artworks]);

  const totalRounds = rounds.length;
  const safeRoundIndex = totalRounds > 0 ? Math.min(roundIndex, totalRounds - 1) : 0;
  const activeCards = rounds[safeRoundIndex] || [];
  const count = activeCards.length;

  useEffect(() => {
    setRoundIndex(0);
    angleRef.current = 0;
    velocityRef.current = 0;
    setAngleDeg(0);
  }, [artworks]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Scroll wheel spins ONLY the cards (prevents page from scrolling)
  useEffect(() => {
    const el = stageRef.current;
    if (!el || count <= 1) return;

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 0 || Math.abs(e.deltaX) > 0) {
        e.preventDefault();
        e.stopPropagation();
        const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        velocityRef.current += delta * 0.02;
        if (velocityRef.current > 4.5) velocityRef.current = 4.5;
        if (velocityRef.current < -4.5) velocityRef.current = -4.5;
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [count]);

  // Continuous smooth auto-spin loop
  useEffect(() => {
    if (count <= 1) return;

    let rafId = 0;
    let lastTime = performance.now();
    const baseAutoSpeed = 7.2; // calm, luxurious gallery speed (deg/sec)

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      velocityRef.current *= Math.pow(0.08, dt);
      if (Math.abs(velocityRef.current) < 0.01) velocityRef.current = 0;

      const autoDelta = pausedRef.current ? 0 : baseAutoSpeed * dt;
      const scrollDelta = velocityRef.current * 38 * dt;

      angleRef.current = (angleRef.current + autoDelta + scrollDelta) % 360;
      setAngleDeg(angleRef.current);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [count, safeRoundIndex]);

  if (artworks.length === 0) {
    return (
      <div
        style={{
          textAlign: 'center',
          padding: '4rem 0',
          fontFamily: 'var(--font-serif)',
          fontSize: '1.25rem',
          color: 'var(--pencil-gray)',
        }}
      >
        No artworks found in this category.
      </div>
    );
  }

  // Responsive wide panoramic elliptical arc — adapts smartly to card count & viewport height
  const isMobile = viewportWidth < 640;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1024;
  const cardWidth = isMobile ? 158 : isTablet ? 190 : 216;
  const cardHeight = Math.round(cardWidth * 1.22);

  // Full-width spread for 6–10 cards; tighter balanced fan when fewer cards match a filter
  const baseRadiusX = isMobile
    ? Math.max(210, viewportWidth * 0.54)
    : isTablet
      ? Math.max(360, viewportWidth * 0.46)
      : Math.min(Math.max(520, viewportWidth * 0.43), 660);
  const radiusX = count <= 5 && !isMobile ? Math.min(baseRadiusX, 230 + count * 68) : baseRadiusX;

  // Compact vertical curve so arc + price + buttons + round switcher all fit on one screen
  const radiusY = isMobile ? 88 : isTablet ? 115 : 138;
  const stageHeight = isMobile ? 305 : isTablet ? 355 : 395;
  const orbitCenterY = radiusY + Math.round(cardHeight * 0.52) + 24;

  // Find which card is closest to top center (270deg / -90deg)
  let topCardIndex = 0;
  let minTopDist = Infinity;
  for (let i = 0; i < count; i++) {
    const theta = ((i * (360 / count) + angleDeg) % 360 + 360) % 360;
    let diff = Math.abs(theta - 270);
    if (diff > 180) diff = 360 - diff;
    if (diff < minTopDist) {
      minTopDist = diff;
      topCardIndex = i;
    }
  }
  const focusedArtwork = activeCards[topCardIndex];

  const handleRoundChange = (nextRound: number) => {
    setRoundIndex(nextRound);
    angleRef.current = 0;
    velocityRef.current = 1.6;
    setAngleDeg(0);
  };

  return (
    <div style={{ width: '100%', userSelect: 'none' }}>
      {/* PANORAMIC ARC STAGE */}
      <div
        ref={stageRef}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        style={{
          position: 'relative',
          width: '100%',
          height: `${stageHeight}px`,
          overflow: 'hidden',
          overscrollBehavior: 'contain',
          touchAction: 'none',
        }}
      >
        {/* Subtle sweeping elliptical arc line */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            top: `${orbitCenterY}px`,
            transform: 'translate(-50%, -50%)',
            width: `${radiusX * 2}px`,
            height: `${radiusY * 2}px`,
            borderRadius: '50%',
            border: '1.5px dashed var(--soft-beige)',
            pointerEvents: 'none',
            opacity: 0.85,
          }}
        />

        {/* Subtle radial spotlight behind the center hero card */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            top: `${orbitCenterY - radiusY}px`,
            transform: 'translate(-50%, -50%)',
            width: isMobile ? '260px' : '420px',
            height: isMobile ? '260px' : '380px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(196, 164, 124, 0.14) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        {/* Orbiting Cards */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: `${orbitCenterY}px`,
            width: 0,
            height: 0,
          }}
        >
          {activeCards.map((art, index) => {
            const thetaDeg = ((index * (360 / Math.max(count, 1)) + angleDeg) % 360 + 360) % 360;
            const thetaRad = (thetaDeg * Math.PI) / 180;

            const x = Math.cos(thetaRad) * radiusX;
            const y = Math.sin(thetaRad) * radiusY;

            // Front/top arc factor: 1 at top center (sin = -1), 0 at bottom back (sin = +1)
            const sinVal = Math.sin(thetaRad);
            const focusFactor = (-sinVal + 1) / 2; // 0..1

            // Keep cards cleanly legible — gentle fan tilt (-14° to +14°) instead of sideways 90°!
            const cardRotate = Math.cos(thetaRad) * (isMobile ? 10 : 14) * (focusFactor * 0.85 + 0.15);

            // Smooth scale & depth hierarchy
            const scale = 0.68 + Math.pow(focusFactor, 1.35) * 0.36; // 0.68 at back -> 1.04 at front center
            const isBack = sinVal > 0.28;
            const opacity = isBack ? Math.max(0, 1 - (sinVal - 0.28) * 1.9) : 0.48 + focusFactor * 0.52;
            const zIndex = Math.round(10 + focusFactor * 90);
            const isTop = index === topCardIndex;

            return (
              <div
                key={art.id}
                onClick={() => onSelect(art)}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: `${cardWidth}px`,
                  transform: `translate3d(${x - cardWidth / 2}px, ${y - cardHeight / 2}px, 0) rotate(${cardRotate}deg) scale(${scale})`,
                  transformOrigin: 'center center',
                  opacity,
                  zIndex,
                  pointerEvents: opacity < 0.18 ? 'none' : 'auto',
                  backgroundColor: 'var(--paper-bg)',
                  padding: isMobile ? '0.6rem' : '0.85rem',
                  borderRadius: '18px',
                  border: isTop ? '2px solid var(--charcoal)' : '1px solid var(--soft-beige)',
                  boxShadow: isTop
                    ? '0 28px 60px rgba(42, 42, 42, 0.2), 0 0 0 6px rgba(196, 164, 124, 0.12)'
                    : '0 12px 30px rgba(42, 42, 42, 0.09)',
                  cursor: 'pointer',
                  willChange: 'transform, opacity',
                  transition: 'border-color 0.25s ease, box-shadow 0.3s ease',
                }}
              >
                {/* Crisp artwork image container */}
                <div
                  style={{
                    position: 'relative',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    marginBottom: isMobile ? '0.55rem' : '0.75rem',
                  }}
                >
                  <SketchImagePlaceholder aspect="90%" label={art.title} src={art.image} />
                  {onToggleWishlist && (
                    <button
                      type="button"
                      aria-label={wishlist.includes(art.id) ? 'Remove from wishlist' : 'Save to wishlist'}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(art.id);
                      }}
                      style={{
                        position: 'absolute',
                        top: '0.5rem',
                        left: '0.5rem',
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        border: 'none',
                        backgroundColor: 'rgba(255, 253, 249, 0.92)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                      }}
                    >
                      <Heart
                        size={14}
                        fill={wishlist.includes(art.id) ? '#C0392B' : 'none'}
                        color={wishlist.includes(art.id) ? '#C0392B' : '#2a2a2a'}
                      />
                    </button>
                  )}
                  {art.price && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '0.5rem',
                        right: '0.5rem',
                        backgroundColor: 'rgba(255, 253, 249, 0.92)',
                        color: 'var(--charcoal)',
                        padding: '0.18rem 0.55rem',
                        borderRadius: '999px',
                        fontSize: isMobile ? '0.58rem' : '0.66rem',
                        fontWeight: 700,
                        letterSpacing: '0.02em',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                      }}
                    >
                      ₹{art.price.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>

                {/* Clear upright card caption */}
                <h3
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: isMobile ? '0.92rem' : '1.08rem',
                    fontWeight: 600,
                    color: 'var(--charcoal)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    lineHeight: 1.2,
                  }}
                >
                  {art.title}
                </h3>
                <span
                  style={{
                    display: 'block',
                    fontSize: isMobile ? '0.55rem' : '0.62rem',
                    color: 'var(--pencil-gray)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    marginTop: '0.22rem',
                  }}
                >
                  {art.medium}
                </span>
              </div>
            );
          })}
        </div>

        {/* Soft left & right edge fades to blend wide panoramic arc seamlessly */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '0 auto 0 0',
            width: isMobile ? '28px' : '80px',
            background: 'linear-gradient(to right, var(--paper-bg), transparent)',
            pointerEvents: 'none',
            zIndex: 110,
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '0 0 0 auto',
            width: isMobile ? '28px' : '80px',
            background: 'linear-gradient(to left, var(--paper-bg), transparent)',
            pointerEvents: 'none',
            zIndex: 110,
          }}
        />
      </div>

      {/* FOCUSED ARTWORK DETAILS & ROUND SWITCHER */}
      <div
        style={{
          maxWidth: '780px',
          margin: '0 auto',
          padding: '0.2rem 1.5rem 0',
          textAlign: 'center',
          position: 'relative',
          zIndex: 120,
        }}
      >
        {focusedArtwork && (
          <div style={{ marginBottom: totalRounds > 1 ? '1rem' : '0.4rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
                padding: '0.22rem 0.85rem',
                borderRadius: '999px',
                border: '1px solid var(--soft-beige)',
                backgroundColor: 'var(--paper-bg-dark)',
                fontSize: '0.63rem',
                letterSpacing: '0.13em',
                textTransform: 'uppercase',
                color: 'var(--pencil-gray)',
                fontWeight: 600,
                marginBottom: '0.5rem',
              }}
            >
              <span>Round {safeRoundIndex + 1} / {totalRounds}</span>
              <span style={{ opacity: 0.4 }}>·</span>
              <span>{activeCards.length} Cards</span>
              <span style={{ opacity: 0.4 }}>·</span>
              <span>{isPaused ? 'Paused' : 'Scroll to Spin'}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: '0.85rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
              <h2
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 'clamp(1.55rem, 2.8vw, 2.1rem)',
                  fontWeight: 400,
                  color: 'var(--charcoal)',
                  lineHeight: 1.12,
                }}
              >
                {focusedArtwork.title}
              </h2>
              {focusedArtwork.price && (
                <span
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: 'clamp(1.15rem, 2vw, 1.45rem)',
                    fontWeight: 600,
                    color: 'var(--charcoal)',
                  }}
                >
                  ₹{focusedArtwork.price.toLocaleString('en-IN')}
                </span>
              )}
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--pencil-gray)', marginBottom: '0.95rem' }}>
              {focusedArtwork.medium}
              {focusedArtwork.desc ? ` — ${focusedArtwork.desc}` : ''}
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => onSelect(focusedArtwork)}
                className="btn-border"
                style={{ padding: '0.5rem 1.45rem', fontSize: '0.74rem' }}
              >
                <span>View Details</span>
              </button>
              {focusedArtwork.price && (
                <button
                  type="button"
                  onClick={() => onBuy(focusedArtwork)}
                  className="btn-border"
                  style={{
                    padding: '0.5rem 1.45rem',
                    fontSize: '0.74rem',
                    backgroundColor: 'var(--charcoal)',
                    color: 'var(--paper-bg)',
                  }}
                >
                  <span>Buy Now — ₹{focusedArtwork.price.toLocaleString('en-IN')}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Round Selector Pills (10 cards per round) */}
        {totalRounds > 1 && (
          <div
            style={{
              display: 'inline-flex',
              gap: '0.6rem',
              flexWrap: 'wrap',
              justifyContent: 'center',
              paddingTop: '0.8rem',
              borderTop: '1px solid var(--soft-beige)',
            }}
          >
            {rounds.map((chunk, idx) => {
              const startNum = idx * CARDS_PER_ROUND + 1;
              const endNum = startNum + chunk.length - 1;
              const isSelected = idx === safeRoundIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleRoundChange(idx)}
                  className={`filter-btn ${isSelected ? 'active' : ''}`}
                  style={{
                    borderRadius: '999px',
                    padding: '0.42rem 1.2rem',
                    fontSize: '0.72rem',
                    letterSpacing: '0.07em',
                  }}
                >
                  Round {idx + 1} ({startNum}–{endNum})
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
