import { useState, useEffect, useRef, useMemo } from 'react';
import { Heart, Search, X } from 'lucide-react';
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
  const [mobileQuery, setMobileQuery] = useState('');
  const [mobileSort, setMobileSort] = useState<'default' | 'price-asc' | 'price-desc' | 'title'>('default');
  const [mobileLimit, setMobileLimit] = useState(12);
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  const stageRef = useRef<HTMLDivElement>(null);
  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const pausedRef = useRef(false);
  const dragXRef = useRef<number | null>(null);
  const isMobile = viewportWidth < 640;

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
    setMobileLimit(12);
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

  // Desktop/tablet wheel listener — spins only the cards
  useEffect(() => {
    const el = stageRef.current;
    if (!el || count <= 1 || isMobile) return;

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
  }, [count, isMobile]);

  // Continuous auto-spin loop (desktop/tablet only — mobile uses native 60fps touch snap-scroll)
  useEffect(() => {
    if (count <= 1 || isMobile) return;

    let rafId = 0;
    let lastTime = performance.now();
    const baseAutoSpeed = 7.2;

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
  }, [count, safeRoundIndex, isMobile]);

  if (artworks.length === 0) {
    return (
      <div
        style={{
          textAlign: 'center',
          padding: '4rem 1.5rem',
          fontFamily: 'var(--font-serif)',
          fontSize: '1.25rem',
          color: 'var(--pencil-gray)',
        }}
      >
        No artworks found in this category.
      </div>
    );
  }

  // ─── MOBILE: SCALABLE SEARCH + SORT + 2-COLUMN GRID + LOAD MORE ──────────
  if (isMobile) {
    const q = mobileQuery.trim().toLowerCase();
    const filteredMobile = artworks.filter((art) => {
      if (!q) return true;
      return (
        (art.title || '').toLowerCase().includes(q) ||
        (art.medium || '').toLowerCase().includes(q) ||
        (art.category || '').toLowerCase().includes(q) ||
        (art.desc || '').toLowerCase().includes(q)
      );
    });

    const sortedMobile = [...filteredMobile].sort((a, b) => {
      if (mobileSort === 'price-asc') return (a.price ?? Infinity) - (b.price ?? Infinity);
      if (mobileSort === 'price-desc') return (b.price ?? -1) - (a.price ?? -1);
      if (mobileSort === 'title') return (a.title || '').localeCompare(b.title || '');
      return 0;
    });

    const visibleMobile = sortedMobile.slice(0, mobileLimit);

    return (
      <div style={{ width: '100%', padding: '0 0.9rem 2rem' }}>
        {/* Search + Sort Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '0.9rem' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              color="var(--pencil-gray)"
              style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="search"
              value={mobileQuery}
              onChange={(e) => {
                setMobileQuery(e.target.value);
                setMobileLimit(12);
              }}
              placeholder="Search title, medium, style…"
              style={{
                width: '100%',
                padding: '0.62rem 2.3rem 0.62rem 2.35rem',
                fontSize: '0.84rem',
                borderRadius: '999px',
                border: '1.5px solid var(--pencil-border)',
                backgroundColor: 'var(--paper-bg)',
                color: 'var(--charcoal)',
                outline: 'none',
              }}
            />
            {mobileQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setMobileQuery('')}
                style={{
                  position: 'absolute',
                  right: '0.65rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  padding: '0.2rem',
                  color: 'var(--pencil-gray)',
                  display: 'flex',
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.68rem', color: 'var(--pencil-gray)', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600 }}>
              Showing {visibleMobile.length} of {sortedMobile.length}
            </span>

            <select
              aria-label="Sort artworks"
              value={mobileSort}
              onChange={(e) => setMobileSort(e.target.value as typeof mobileSort)}
              style={{
                padding: '0.32rem 0.65rem',
                fontSize: '0.72rem',
                borderRadius: '999px',
                border: '1px solid var(--pencil-border)',
                backgroundColor: 'var(--paper-bg)',
                color: 'var(--charcoal)',
                outline: 'none',
              }}
            >
              <option value="default">Sort: Featured</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
              <option value="title">Name: A → Z</option>
            </select>
          </div>
        </div>

        {/* Empty search state */}
        {visibleMobile.length === 0 ? (
          <div className="sketch-border" style={{ padding: '2.5rem 1.2rem', textAlign: 'center', color: 'var(--pencil-gray)' }}>
            <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'var(--charcoal)', marginBottom: '0.4rem' }}>
              No matching artworks
            </p>
            <p style={{ fontSize: '0.8rem', marginBottom: '1rem' }}>
              Try a different keyword or clear the search.
            </p>
            <button type="button" onClick={() => setMobileQuery('')} className="btn-border" style={{ padding: '0.45rem 1.2rem', fontSize: '0.74rem' }}>
              <span>Clear Search</span>
            </button>
          </div>
        ) : (
          <>
            {/* Compact 2-Column Touch Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {visibleMobile.map((art) => (
                <div
                  key={art.id}
                  onClick={() => onSelect(art)}
                  style={{
                    backgroundColor: 'var(--paper-bg)',
                    padding: '0.55rem',
                    borderRadius: '14px',
                    border: '1.2px solid var(--pencil-border)',
                    boxShadow: '0 6px 16px rgba(42, 42, 42, 0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.45rem',
                  }}
                >
                  <div style={{ position: 'relative', borderRadius: '9px', overflow: 'hidden' }}>
                    <SketchImagePlaceholder aspect="100%" label={art.title} src={art.image} />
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
                          top: '0.35rem',
                          left: '0.35rem',
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          border: 'none',
                          backgroundColor: 'rgba(255, 253, 249, 0.94)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Heart
                          size={13}
                          fill={wishlist.includes(art.id) ? '#C0392B' : 'none'}
                          color={wishlist.includes(art.id) ? '#C0392B' : '#2a2a2a'}
                        />
                      </button>
                    )}
                    {art.price && (
                      <span
                        style={{
                          position: 'absolute',
                          bottom: '0.35rem',
                          right: '0.35rem',
                          backgroundColor: 'rgba(255, 253, 249, 0.94)',
                          color: 'var(--charcoal)',
                          padding: '0.12rem 0.45rem',
                          borderRadius: '999px',
                          fontSize: '0.62rem',
                          fontWeight: 700,
                        }}
                      >
                        ₹{art.price.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <h3
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '0.96rem',
                        fontWeight: 600,
                        color: 'var(--charcoal)',
                        lineHeight: 1.2,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {art.title}
                    </h3>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '0.56rem',
                        color: 'var(--pencil-gray)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        marginTop: '0.1rem',
                      }}
                    >
                      {art.medium}
                    </span>
                  </div>

                  {art.price && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onBuy(art);
                      }}
                      className="btn-border"
                      style={{
                        marginTop: 'auto',
                        width: '100%',
                        padding: '0.35rem 0.5rem',
                        fontSize: '0.62rem',
                        backgroundColor: 'var(--charcoal)',
                        color: 'var(--paper-bg)',
                      }}
                    >
                      <span>Buy Now</span>
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Load More Button for large catalogs */}
            {sortedMobile.length > visibleMobile.length && (
              <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
                <button
                  type="button"
                  onClick={() => setMobileLimit((n) => n + 12)}
                  className="btn-border"
                  style={{ width: '100%', padding: '0.65rem 1.2rem', fontSize: '0.76rem' }}
                >
                  <span>Load More ({sortedMobile.length - visibleMobile.length} remaining)</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // ─── DESKTOP & TABLET: PANORAMIC AUTO-SPINNING CARD ARC CAROUSEL ──────────
  const isTablet = viewportWidth < 1024;
  const cardWidth = isTablet ? 190 : 216;
  const cardHeight = Math.round(cardWidth * 1.22);

  const baseRadiusX = isTablet
    ? Math.max(360, viewportWidth * 0.46)
    : Math.min(Math.max(520, viewportWidth * 0.43), 660);
  const radiusX = count <= 5 ? Math.min(baseRadiusX, 230 + count * 68) : baseRadiusX;
  const radiusY = isTablet ? 115 : 138;
  const stageHeight = isTablet ? 355 : 395;
  const orbitCenterY = radiusY + Math.round(cardHeight * 0.52) + 24;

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

  // Pointer drag support for touchscreens/tablets
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragXRef.current = e.clientX;
    setIsPaused(true);
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragXRef.current === null) return;
    const dx = e.clientX - dragXRef.current;
    dragXRef.current = e.clientX;
    velocityRef.current = Math.max(-4.5, Math.min(4.5, dx * 0.14));
    angleRef.current = (angleRef.current + dx * 0.25) % 360;
  };
  const handlePointerUp = () => {
    dragXRef.current = null;
    setIsPaused(false);
  };

  return (
    <div style={{ width: '100%', userSelect: 'none' }}>
      <div
        ref={stageRef}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => {
          dragXRef.current = null;
          setIsPaused(false);
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        style={{
          position: 'relative',
          width: '100%',
          height: `${stageHeight}px`,
          overflow: 'hidden',
          overscrollBehavior: 'contain',
          touchAction: 'pan-y',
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
            const sinVal = Math.sin(thetaRad);
            const focusFactor = (-sinVal + 1) / 2;
            const cardRotate = Math.cos(thetaRad) * 14 * (focusFactor * 0.85 + 0.15);
            const scale = 0.68 + Math.pow(focusFactor, 1.35) * 0.36;
            const isBack = sinVal > 0.28;
            const opacity = isBack ? Math.max(0, 1 - (sinVal - 0.28) * 1.9) : 0.48 + focusFactor * 0.52;
            const zIndex = Math.round(10 + focusFactor * 90);
            const isTop = index === topCardIndex;

            if (opacity <= 0.04) return null;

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
                  padding: '0.85rem',
                  borderRadius: '18px',
                  border: isTop ? '2px solid var(--charcoal)' : '1px solid var(--soft-beige)',
                  boxShadow: isTop
                    ? '0 22px 46px rgba(42, 42, 42, 0.18)'
                    : '0 8px 20px rgba(42, 42, 42, 0.08)',
                  cursor: 'pointer',
                  willChange: 'transform, opacity',
                }}
              >
                <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', marginBottom: '0.75rem' }}>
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
                        fontSize: '0.66rem',
                        fontWeight: 700,
                      }}
                    >
                      ₹{art.price.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>

                <h3
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1.08rem',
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
                    fontSize: '0.62rem',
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

        {/* Edge fades */}
        <div aria-hidden="true" style={{ position: 'absolute', inset: '0 auto 0 0', width: '70px', background: 'linear-gradient(to right, var(--paper-bg), transparent)', pointerEvents: 'none', zIndex: 110 }} />
        <div aria-hidden="true" style={{ position: 'absolute', inset: '0 0 0 auto', width: '70px', background: 'linear-gradient(to left, var(--paper-bg), transparent)', pointerEvents: 'none', zIndex: 110 }} />
      </div>

      {/* Focused Artwork Info & Round Switcher */}
      <div style={{ maxWidth: '780px', margin: '0 auto', padding: '0.2rem 1.5rem 0', textAlign: 'center', position: 'relative', zIndex: 120 }}>
        {focusedArtwork && (
          <div style={{ marginBottom: totalRounds > 1 ? '1rem' : '0.4rem' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem', padding: '0.22rem 0.85rem', borderRadius: '999px', border: '1px solid var(--soft-beige)', backgroundColor: 'var(--paper-bg-dark)', fontSize: '0.63rem', letterSpacing: '0.13em', textTransform: 'uppercase', color: 'var(--pencil-gray)', fontWeight: 600, marginBottom: '0.5rem' }}>
              <span>Round {safeRoundIndex + 1} / {totalRounds}</span>
              <span style={{ opacity: 0.4 }}>·</span>
              <span>{activeCards.length} Cards</span>
              <span style={{ opacity: 0.4 }}>·</span>
              <span>{isPaused ? 'Paused' : 'Scroll to Spin'}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: '0.85rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.55rem, 2.8vw, 2.1rem)', fontWeight: 400, color: 'var(--charcoal)', lineHeight: 1.12 }}>
                {focusedArtwork.title}
              </h2>
              {focusedArtwork.price && (
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.15rem, 2vw, 1.45rem)', fontWeight: 600, color: 'var(--charcoal)' }}>
                  ₹{focusedArtwork.price.toLocaleString('en-IN')}
                </span>
              )}
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--pencil-gray)', marginBottom: '0.95rem' }}>
              {focusedArtwork.medium}{focusedArtwork.desc ? ` — ${focusedArtwork.desc}` : ''}
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => onSelect(focusedArtwork)} className="btn-border" style={{ padding: '0.5rem 1.45rem', fontSize: '0.74rem' }}>
                <span>View Details</span>
              </button>
              {focusedArtwork.price && (
                <button type="button" onClick={() => onBuy(focusedArtwork)} className="btn-border" style={{ padding: '0.5rem 1.45rem', fontSize: '0.74rem', backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)' }}>
                  <span>Buy Now — ₹{focusedArtwork.price.toLocaleString('en-IN')}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {totalRounds > 1 && (
          <div style={{ display: 'inline-flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center', paddingTop: '0.8rem', borderTop: '1px solid var(--soft-beige)' }}>
            {rounds.map((chunk, idx) => {
              const startNum = idx * CARDS_PER_ROUND + 1;
              const endNum = startNum + chunk.length - 1;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleRoundChange(idx)}
                  className={`filter-btn ${idx === safeRoundIndex ? 'active' : ''}`}
                  style={{ borderRadius: '999px', padding: '0.42rem 1.2rem', fontSize: '0.72rem', letterSpacing: '0.07em' }}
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
