import { useEffect, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { gsap } from 'gsap';
import { SketchImagePlaceholder } from './Services';
import ArcCarousel from '@/components/ArcCarousel';
import { Heart } from 'lucide-react';

import type { Artwork } from '@/hooks/useArtCatalog';

const filters = [
  { id: 'all', label: 'All Works' },
  { id: 'featured', label: 'Featured Artwork' },
  { id: 'paintings', label: 'Paintings' },
  { id: 'portraits', label: 'Portraits' },
  { id: 'sketches', label: 'Pencil Sketches' },
  { id: 'custom', label: 'Custom Paintings' }
];

const ITEMS_PER_PAGE = 8;

export default function Gallery({
  onInquire,
  artworks,
  wishlist = [],
  onToggleWishlist,
  onBuyArtwork,
}: {
  onInquire: (subject: string, message: string) => void;
  artworks: Artwork[];
  wishlist?: string[];
  onToggleWishlist?: (id: string) => void;
  onBuyArtwork: (artwork: Artwork) => void;
}) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'arc' | 'grid'>('arc');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);

  // Filter artworks based on choice
  const filteredArtworks = useMemo(() => {
    if (activeFilter === 'all') return artworks;
    if (activeFilter === 'featured') return artworks.filter(a => a.featured);
    return artworks.filter(a => a.category === activeFilter);
  }, [activeFilter, artworks]);

  // Reset pagination when filter changes
  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
  }, [activeFilter]);

  // Artworks currently visible
  const visibleArtworks = useMemo(() => {
    return filteredArtworks.slice(0, visibleCount);
  }, [filteredArtworks, visibleCount]);

  useEffect(() => {
    if (viewMode !== 'grid') return;
    // Fade in loaded/filtered cards
    gsap.fromTo('.g-card-wrapper', 
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.45, stagger: 0.04, ease: 'power2.out' }
    );
  }, [visibleArtworks, viewMode]);

  useEffect(() => {
    if (selectedArtwork) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedArtwork]);

  function handleLoadMore() {
    setVisibleCount(prev => Math.min(prev + ITEMS_PER_PAGE, filteredArtworks.length));
  }

  return (
    <div>
      {/* COMPACT FILTER & VIEW BAR */}
      <div className="gallery-filter-bar" style={{
        padding: '0.85rem 2rem',
        display: 'flex',
        gap: '0.6rem',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid var(--soft-beige)',
        backgroundColor: 'var(--paper-bg-dark)'
      }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {filters.map(f => (
            <button 
              key={f.id} 
              className={`filter-btn ${activeFilter === f.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(f.id)}
              style={{ padding: '0.4rem 1rem', fontSize: '0.72rem' }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
          <button
            type="button"
            className={`filter-btn ${viewMode === 'arc' ? 'active' : ''}`}
            onClick={() => setViewMode('arc')}
            style={{ padding: '0.4rem 1rem', fontSize: '0.72rem' }}
          >
            Arc View
          </button>
          <button
            type="button"
            className={`filter-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            style={{ padding: '0.4rem 1rem', fontSize: '0.72rem' }}
          >
            Grid View
          </button>
        </div>
      </div>

      {/* GALLERY CONTENT */}
      {viewMode === 'arc' ? (
        <section style={{
          minHeight: 'calc(100vh - 132px)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '1.2rem 0 2rem',
          overflow: 'hidden',
        }}>
          <ArcCarousel
            artworks={filteredArtworks}
            wishlist={wishlist}
            onToggleWishlist={onToggleWishlist}
            onSelect={(art) => setSelectedArtwork(art)}
            onBuy={(art) => onBuyArtwork(art)}
          />
        </section>
      ) : (
      <section className="section-padding" style={{ maxWidth: 1200, margin: '0 auto' }}>
        {visibleArtworks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 0', fontFamily: 'var(--font-serif)', fontSize: '1.25rem', color: 'var(--pencil-gray)' }}>
            No artworks found in this category.
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '2.5rem'
          }}>
            {visibleArtworks.map((a, i) => (
              <div 
                key={a.id} 
                className="g-card-wrapper sketch-border sketch-shadow-hover"
                onClick={() => setSelectedArtwork(a)}
                style={{
                  backgroundColor: 'var(--paper-bg)',
                  padding: '1.2rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  cursor: 'pointer',
                  borderRadius: i % 2 === 0 
                    ? '255px 15px 225px 15px/15px 225px 15px 255px' 
                    : '15px 225px 15px 255px/255px 15px 225px 15px'
                }}
              >
                {/* Sketch Frame Image Placeholder with lazy loading */}
                <SketchImagePlaceholder aspect="85%" label={a.title} src={a.image} />

                <div>
                  <h3 style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1.3rem',
                    fontWeight: 600,
                    color: 'var(--charcoal)',
                    marginBottom: '0.2rem'
                  }}>
                    {a.title}
                  </h3>
                  <span style={{
                    fontSize: '0.68rem',
                    color: 'var(--pencil-gray)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    fontWeight: 700,
                    display: 'block',
                    marginBottom: '0.5rem'
                  }}>
                    {a.medium}
                  </span>
                  {a.desc && (
                    <p style={{
                      fontSize: '0.82rem',
                      lineHeight: '1.5',
                      color: 'var(--pencil-gray)'
                    }}>
                      {a.desc}
                    </p>
                  )}
                  {a.price && (
                    <div style={{ marginTop: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', fontWeight: 600, color: 'var(--charcoal)' }}>
                        ₹{a.price.toLocaleString('en-IN')}
                      </span>
                      <button
                        onClick={(e) => { e.stopPropagation(); onBuyArtwork(a); }}
                        className="btn-border"
                        style={{ padding: '0.35rem 0.9rem', fontSize: '0.7rem' }}
                      >
                        <span>Buy Now</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* PAGINATION / LOAD MORE BUTTON */}
        {filteredArtworks.length > visibleCount && (
          <div style={{ textAlign: 'center', marginTop: '4rem' }}>
            <button onClick={handleLoadMore} className="btn-border">
              <span>Load More Pieces</span>
            </button>
            <p style={{ fontSize: '0.78rem', color: 'var(--pencil-gray)', marginTop: '1rem' }}>
              Showing {visibleCount} of {filteredArtworks.length} artworks
            </p>
          </div>
        )}
      </section>
      )}

      {/* ARTWORK LIGHTBOX MODAL */}
      {selectedArtwork && createPortal(
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(42, 42, 42, 0.45)',
          backdropFilter: 'blur(4px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
        }}
        onClick={() => setSelectedArtwork(null)}>
          <div style={{
            backgroundColor: 'var(--paper-bg)',
            maxWidth: '600px',
            width: '100%',
            padding: '2.5rem 2rem 2rem',
            position: 'relative',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}
          className="sketch-border sketch-shadow"
          onClick={e => e.stopPropagation()}>
            
            {/* Close Button */}
            <button style={{
              position: 'absolute',
              top: '1rem',
              right: '1.2rem',
              background: 'none',
              border: 'none',
              fontSize: '1.6rem',
              color: 'var(--charcoal)',
              cursor: 'pointer',
              lineHeight: 1,
              padding: '0.2rem',
            }}
            onClick={() => setSelectedArtwork(null)}>
              ✕
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="sketch-border-sm" style={{ padding: '0.8rem', backgroundColor: 'var(--paper-bg-dark)' }}>
                <SketchImagePlaceholder aspect="75%" label={selectedArtwork.title} src={selectedArtwork.image} />
              </div>

              <div>
                <span className="eyebrow" style={{ color: 'var(--pencil-gray)', fontSize: '0.68rem', display: 'block', marginBottom: '0.3rem' }}>
                  {selectedArtwork.category} · 2024-2025 Collection
                </span>
                
                <h2 style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '2rem',
                  fontWeight: 600,
                  color: 'var(--charcoal)',
                  marginBottom: '0.8rem'
                }}>
                  {selectedArtwork.title}
                </h2>
                
                <div style={{
                  borderTop: '1px solid var(--soft-beige)',
                  borderBottom: '1px solid var(--soft-beige)',
                  padding: '0.8rem 0',
                  margin: '1rem 0',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  rowGap: '0.4rem',
                  fontSize: '0.8rem',
                  color: 'var(--pencil-gray)'
                }}>
                  <span><strong>Medium:</strong> {selectedArtwork.medium.split('·')[0].trim()}</span>
                  <span><strong>Size:</strong> {selectedArtwork.medium.includes('·') ? selectedArtwork.medium.split('·').slice(1).join('·').trim() : 'Custom / On Request'}</span>
                  <span><strong>Status:</strong> {selectedArtwork.price ? 'Available for Purchase' : 'Original Available'}</span>
                  <span><strong>Inquiry ID:</strong> MT-{selectedArtwork.id.slice(0, 6)}</span>
                  {selectedArtwork.price && (
                    <span style={{ gridColumn: '1 / -1' }}>
                      <strong>Price:</strong>{' '}
                      <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--charcoal)', fontWeight: 700 }}>
                        ₹{selectedArtwork.price.toLocaleString('en-IN')}
                      </span>
                    </span>
                  )}
                </div>

                <p style={{
                  fontSize: '0.88rem',
                  lineHeight: '1.65',
                  color: 'var(--pencil-gray)',
                  marginBottom: '1.8rem'
                }}>
                  {selectedArtwork.desc || "This custom drawing study explores the intersections of light, shadow, and heavy paper textures. Created personally by Mudra Tailor using a combination of graphite, soft charcoal pencils, and dry brush blending."}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {selectedArtwork.price && (
                    <button
                      onClick={() => {
                        onBuyArtwork(selectedArtwork);
                        setSelectedArtwork(null);
                      }}
                      className="btn-border"
                      style={{ width: '100%', padding: '0.7rem 1.2rem', fontSize: '0.78rem', backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)', whiteSpace: 'nowrap' }}
                    >
                      <span>Buy Now — ₹{selectedArtwork.price.toLocaleString('en-IN')}</span>
                    </button>
                  )}
                  <button 
                    onClick={() => {
                      const subject = selectedArtwork.medium.toLowerCase().includes('oil') || selectedArtwork.medium.toLowerCase().includes('canvas') ? 'Canvas Painting' : 'Pencil Sketch';
                      onInquire(subject, `Hi Mudra, I am interested in inquiring about the original artwork "${selectedArtwork.title}" (${selectedArtwork.medium}). Please share pricing and shipping details.`);
                      setSelectedArtwork(null);
                    }}
                    className="btn-border"
                    style={{ width: '100%', padding: '0.7rem 1.2rem', fontSize: '0.76rem', whiteSpace: 'nowrap' }}
                  >
                    <span>Inquire About This Piece</span>
                  </button>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    {onToggleWishlist && (
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(selectedArtwork.id)}
                        className="btn-border"
                        style={{ flex: 1, minWidth: '110px', maxWidth: '180px', padding: '0.55rem 1rem', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', whiteSpace: 'nowrap' }}
                      >
                        <Heart
                          size={15}
                          fill={wishlist.includes(selectedArtwork.id) ? '#C0392B' : 'none'}
                          color={wishlist.includes(selectedArtwork.id) ? '#C0392B' : 'currentColor'}
                        />
                        <span>{wishlist.includes(selectedArtwork.id) ? 'Saved' : 'Like'}</span>
                      </button>
                    )}
                    <button 
                      onClick={() => setSelectedArtwork(null)}
                      className="btn-border"
                      style={{ flex: 1, minWidth: '110px', maxWidth: '180px', padding: '0.55rem 1rem', fontSize: '0.74rem', borderStyle: 'dashed', whiteSpace: 'nowrap' }}
                    >
                      <span>Close</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>,
        document.body
      )}

      <style>{`
        @media (max-width: 768px) {
          .gallery-filter-bar {
            padding: 0.75rem 1rem !important;
          }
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
