import { useState, useRef, useEffect } from 'react';
import type { Artwork } from '@/hooks/useArtCatalog';

interface Hero3DShowcaseProps {
  artworks: Artwork[];
  onExplore: () => void;
}

const GRID = 3;
const TOTAL = GRID * GRID; // 9 3D puzzle tiles

function isSolvedOrder(order: number[]): boolean {
  return order.every((val, idx) => val === idx);
}

function makeShuffledOrder(): number[] {
  const arr = Array.from({ length: TOTAL }, (_, i) => i);
  // Real Fisher-Yates shuffle (guaranteed not already solved)
  for (let attempt = 0; attempt < 10; attempt++) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (!isSolvedOrder(arr)) return arr;
  }
  [arr[0], arr[1]] = [arr[1], arr[0]];
  return arr;
}

export default function Hero3DShowcase({ artworks, onExplore }: Hero3DShowcaseProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Pick up to 3 paintings/drawings for the 3D puzzle object (prefer art-* images, never hero.jpg)
  const paintings = artworks.filter(
    (a) => a.image && !a.image.includes('hero.jpg')
  ).slice(0, 3);

  const fallbackPainting = {
    id: 'fallback-art',
    title: 'Golden Dusk',
    category: 'paintings',
    medium: 'Oil on Canvas',
    featured: true,
    image: '/images/art-1.png',
  };

  const activeList = paintings.length > 0 ? paintings : [fallbackPainting];
  const [paintingIdx, setPaintingIdx] = useState(0);
  const currentArt = activeList[paintingIdx % activeList.length];
  const puzzleImageUrl = (currentArt.image || '/images/art-1.webp').replace(/^(\/images\/art-\d+)\.png$/i, '$1.webp');

  // Tile order: start SCRAMBLED like a real playable game!
  const [order, setOrder] = useState<number[]>(() => makeShuffledOrder());
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [tilt, setTilt] = useState({ rx: 14, ry: -18, hovering: false });

  // Re-scramble cleanly when switching paintings
  useEffect(() => {
    setSelectedSlot(null);
    setMoves(0);
    setShowPreview(false);
    setOrder(makeShuffledOrder());
  }, [paintingIdx]);

  const solved = isSolvedOrder(order);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 26 + 8,
      ry: (px - 0.5) * 32,
      hovering: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 14, ry: -18, hovering: false });
    setExploded(false);
  };

  const handleTileClick = (slotIndex: number) => {
    if (selectedSlot === null) {
      setSelectedSlot(slotIndex);
      return;
    }
    if (selectedSlot === slotIndex) {
      setSelectedSlot(null);
      return;
    }
    setOrder((prev) => {
      const next = [...prev];
      [next[selectedSlot], next[slotIndex]] = [next[slotIndex], next[selectedSlot]];
      return next;
    });
    setMoves((m) => m + 1);
    setSelectedSlot(null);
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '470px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.3rem',
        userSelect: 'none',
      }}
    >
      {/* 3D STAGE */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setExploded(true)}
        onMouseLeave={handleMouseLeave}
        className="hero-puzzle-stage hero-puzzle-desktop-only"
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1 / 1',
          maxWidth: '390px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          perspective: '1100px',
        }}
      >
        {/* Soft warm floor shadow beneath floating 3D puzzle */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            bottom: '4%',
            width: '72%',
            height: '18%',
            borderRadius: '50%',
            background: 'radial-gradient(ellipse at center, rgba(42, 42, 42, 0.24), transparent 72%)',
            filter: 'blur(12px)',
            transform: 'rotateX(75deg)',
            pointerEvents: 'none',
          }}
        />

        {/* Ambient ochre glow */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '10%',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(196, 164, 124, 0.28) 0%, transparent 70%)',
            filter: 'blur(20px)',
            pointerEvents: 'none',
          }}
        />

        {/* 3D Tilting Grid Container */}
        <div
          className={tilt.hovering ? '' : 'hero-puzzle-float'}
          style={{
            position: 'relative',
            width: '82%',
            height: '82%',
            transformStyle: 'preserve-3d',
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: tilt.hovering
              ? 'transform 0.14s ease-out'
              : 'transform 0.8s cubic-bezier(0.22, 1, 0.36, 1)',
            display: 'grid',
            gridTemplateColumns: `repeat(${GRID}, 1fr)`,
            gridTemplateRows: `repeat(${GRID}, 1fr)`,
            gap: solved ? '2px' : exploded ? '12px' : '5px',
          }}
        >
          {/* Rear backing plate in -Z space */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: '-10px',
              borderRadius: '18px',
              border: '1.5px dashed rgba(122, 77, 43, 0.45)',
              backgroundColor: 'rgba(241, 233, 220, 0.3)',
              transform: 'translateZ(-34px)',
              pointerEvents: 'none',
            }}
          />

          {order.map((pieceIndex, slotIndex) => {
            const displayIndex = showPreview ? slotIndex : pieceIndex;
            const origRow = Math.floor(displayIndex / GRID);
            const origCol = displayIndex % GRID;
            const slotRow = Math.floor(slotIndex / GRID);
            const slotCol = slotIndex % GRID;

            const isSelected = selectedSlot === slotIndex;
            // Subtle stepped Z-depth wave so it reads unmistakably as a 3D sculptural object
            const waveZ = exploded
              ? ((slotRow + slotCol) % 2 === 0 ? 28 : 14) + (pieceIndex === 4 ? 18 : 0)
              : (pieceIndex === 4 ? 12 : (slotRow === 1 || slotCol === 1 ? 6 : 0));

            const zOffset = isSelected ? waveZ + 32 : waveZ;
            const bgPosX = `${(origCol / (GRID - 1)) * 100}%`;
            const bgPosY = `${(origRow / (GRID - 1)) * 100}%`;

            return (
              <button
                key={slotIndex}
                type="button"
                onClick={() => handleTileClick(slotIndex)}
                aria-label={`Puzzle tile ${slotIndex + 1}`}
                style={{
                  position: 'relative',
                  padding: 0,
                  borderRadius: '9px',
                  border: isSelected
                    ? '2.5px solid #C4A47C'
                    : '1.5px solid rgba(42, 42, 42, 0.65)',
                  backgroundImage: `url(${puzzleImageUrl})`,
                  backgroundSize: `${GRID * 100}% ${GRID * 100}%`,
                  backgroundPosition: `${bgPosX} ${bgPosY}`,
                  backgroundRepeat: 'no-repeat',
                  backgroundColor: 'var(--paper-bg-dark)',
                  transformStyle: 'preserve-3d',
                  transform: `translateZ(${zOffset}px) ${isSelected ? 'scale(1.06)' : 'scale(1)'}`,
                  transition: 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.3s ease',
                  boxShadow: isSelected
                    ? '0 22px 38px rgba(42, 42, 42, 0.36), 0 0 0 3px rgba(196, 164, 124, 0.45)'
                    : '5px 8px 0 #2e2924, 0 14px 24px rgba(42, 42, 42, 0.22)',
                  cursor: 'pointer',
                  overflow: 'hidden',
                }}
              >
                {/* Crisp inner highlight edge for realistic 3D block feel */}
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '7px',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -2px 6px rgba(0,0,0,0.18)',
                    pointerEvents: 'none',
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* INTERACTIVE CONTROLS & ARTWORK SWITCHER */}
      <div style={{ textAlign: 'center' }}>
        <div className="hero-puzzle-desktop-only">
        <span
          style={{
            display: 'block',
            fontFamily: 'var(--font-serif)',
            fontSize: '1.1rem',
            fontWeight: 600,
            color: 'var(--charcoal)',
          }}
        >
          {currentArt.title}
        </span>
        <span
          style={{
            display: 'block',
            fontSize: '0.68rem',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: solved ? '#1E8449' : 'var(--pencil-gray)',
            fontWeight: solved ? 700 : 500,
            marginBottom: '0.75rem',
          }}
        >
          {solved
            ? `Solved in ${moves} move${moves === 1 ? '' : 's'}! Great eye`
            : selectedSlot !== null
              ? `Now tap another tile to swap · Moves: ${moves}`
              : `Tap any 2 tiles to solve · Moves: ${moves}`}
        </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setSelectedSlot(null);
              setMoves(0);
              setOrder(makeShuffledOrder());
            }}
            className="filter-btn hero-puzzle-desktop-only"
            style={{ padding: '0.35rem 0.95rem', fontSize: '0.68rem', borderRadius: '999px' }}
          >
            {solved ? 'Play Again' : 'Shuffle'}
          </button>

          {!solved && (
            <button
              type="button"
              onMouseDown={() => setShowPreview(true)}
              onMouseUp={() => setShowPreview(false)}
              onMouseLeave={() => setShowPreview(false)}
              onTouchStart={() => setShowPreview(true)}
              onTouchEnd={() => setShowPreview(false)}
              className="filter-btn hero-puzzle-desktop-only"
              style={{ padding: '0.35rem 0.95rem', fontSize: '0.68rem', borderRadius: '999px' }}
            >
              Hold Hint
            </button>
          )}

          {!solved && (
            <button
              type="button"
              onClick={() => {
                setSelectedSlot(null);
                setOrder(Array.from({ length: TOTAL }, (_, i) => i));
              }}
              className="filter-btn hero-puzzle-desktop-only"
              style={{ padding: '0.35rem 0.95rem', fontSize: '0.68rem', borderRadius: '999px' }}
            >
              Solve
            </button>
          )}

          {activeList.length > 1 && (
            <button
              type="button"
              onClick={() => setPaintingIdx((i) => (i + 1) % activeList.length)}
              className="filter-btn hero-puzzle-desktop-only"
              style={{ padding: '0.35rem 0.95rem', fontSize: '0.68rem', borderRadius: '999px' }}
            >
              Next Painting ({(paintingIdx % activeList.length) + 1}/{activeList.length})
            </button>
          )}

          <button
            type="button"
            onClick={onExplore}
            className="filter-btn active"
            style={{ padding: '0.5rem 1.4rem', fontSize: '0.74rem', borderRadius: '999px' }}
          >
            View Gallery →
          </button>
        </div>
      </div>

      <style>{`
        .hero-puzzle-float {
          animation: puzzleFloat3D 6.5s ease-in-out infinite;
        }
        @keyframes puzzleFloat3D {
          0%, 100% {
            transform: rotateX(13deg) rotateY(-17deg) translateY(0px);
          }
          50% {
            transform: rotateX(8deg) rotateY(15deg) translateY(-10px);
          }
        }
        @media (max-width: 767px) {
          .hero-puzzle-desktop-only {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
