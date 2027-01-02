import { useEffect, useRef, useState } from 'react';
import { Palette, Check } from 'lucide-react';

interface PaletteTheme {
  id: string;
  name: string;
  subtitle: string;
  swatches: [string, string, string];
  vars: Record<string, string>;
}

const STORAGE_KEY = 'mudra_color_palette_v1';

const PALETTES: PaletteTheme[] = [
  {
    id: 'parchment',
    name: 'Parchment',
    subtitle: 'Classic sketchbook',
    swatches: ['#FAF6EE', '#C4A47C', '#2A2A2A'],
    vars: {
      '--paper-bg': '#FAF6EE',
      '--paper-bg-dark': '#F3ECE0',
      '--paper-lines': '#E5DCCB',
      '--charcoal': '#2A2A2A',
      '--pencil-gray': '#666666',
      '--soft-beige': '#E6DFCE',
      '--pencil-border': '#3A3A3A',
    },
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    subtitle: 'Warm clay & espresso',
    swatches: ['#FBF1EB', '#B85A42', '#331F1A'],
    vars: {
      '--paper-bg': '#FBF1EB',
      '--paper-bg-dark': '#F3DFD3',
      '--paper-lines': '#E5C7B6',
      '--charcoal': '#331F1A',
      '--pencil-gray': '#785247',
      '--soft-beige': '#E8CBB9',
      '--pencil-border': '#5A3328',
    },
  },
  {
    id: 'sage',
    name: 'Sage Studio',
    subtitle: 'Botanical olive linen',
    swatches: ['#F4F6F1', '#5E785D', '#1F2A22'],
    vars: {
      '--paper-bg': '#F4F6F1',
      '--paper-bg-dark': '#E6EBE1',
      '--paper-lines': '#CFD8C7',
      '--charcoal': '#1F2A22',
      '--pencil-gray': '#546458',
      '--soft-beige': '#D3DCCB',
      '--pencil-border': '#2E4033',
    },
  },
  {
    id: 'indigo',
    name: 'Indigo Ink',
    subtitle: 'Fountain pen on rag',
    swatches: ['#F3F6FA', '#3B5E8C', '#182436'],
    vars: {
      '--paper-bg': '#F3F6FA',
      '--paper-bg-dark': '#E4EAF2',
      '--paper-lines': '#CBD6E4',
      '--charcoal': '#182436',
      '--pencil-gray': '#4D5E75',
      '--soft-beige': '#CFD9E6',
      '--pencil-border': '#24364F',
    },
  },
];

function applyPalette(palette: PaletteTheme) {
  const root = document.documentElement;
  Object.entries(palette.vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
}

export default function PaletteSwitcher() {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>('parchment');
  const boxRef = useRef<HTMLDivElement>(null);

  // Restore saved palette on initial load
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const found = PALETTES.find((p) => p.id === saved) || PALETTES[0];
      setActiveId(found.id);
      applyPalette(found);
    } catch {
      applyPalette(PALETTES[0]);
    }
  }, []);

  // Close popover when clicking outside
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const selectPalette = (palette: PaletteTheme) => {
    setActiveId(palette.id);
    applyPalette(palette);
    try {
      localStorage.setItem(STORAGE_KEY, palette.id);
    } catch {
      // Ignore storage errors (private mode / quota)
    }
    setOpen(false);
  };

  const active = PALETTES.find((p) => p.id === activeId) || PALETTES[0];

  return (
    <div
      ref={boxRef}
      className="palette-switcher-root"
      style={{
        position: 'fixed',
        left: '1.5rem',
        bottom: '1.5rem',
        zIndex: 999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '0.6rem',
      }}
    >
      {/* Swatch menu popover */}
      {open && (
        <div
          role="menu"
          aria-label="Choose website color palette"
          className="sketch-border palette-switcher-menu"
          style={{
            width: '228px',
            maxWidth: 'calc(100vw - 2rem)',
            padding: '0.75rem',
            backgroundColor: 'var(--paper-bg)',
            boxShadow: '0 16px 36px rgba(0, 0, 0, 0.18)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.4rem',
          }}
        >
          <span
            style={{
              fontSize: '0.62rem',
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: 'var(--pencil-gray)',
              fontWeight: 700,
              padding: '0.15rem 0.35rem 0.35rem',
              borderBottom: '1px solid var(--soft-beige)',
              marginBottom: '0.15rem',
            }}
          >
            Studio Palette
          </span>

          {PALETTES.map((p) => {
            const isActive = p.id === activeId;
            return (
              <button
                key={p.id}
                type="button"
                role="menuitem"
                onClick={() => selectPalette(p)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  padding: '0.5rem 0.55rem',
                  borderRadius: '8px',
                  border: isActive ? '1.5px solid var(--charcoal)' : '1px solid transparent',
                  backgroundColor: isActive ? 'var(--paper-bg-dark)' : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background-color 0.2s ease, border-color 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'var(--paper-bg-dark)';
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                  {/* 3-dot swatch strip */}
                  <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                    {p.swatches.map((hex, i) => (
                      <span
                        key={hex}
                        style={{
                          width: '14px',
                          height: '14px',
                          borderRadius: '50%',
                          backgroundColor: hex,
                          border: '1px solid rgba(0,0,0,0.18)',
                          marginLeft: i === 0 ? 0 : '-5px',
                          display: 'inline-block',
                        }}
                      />
                    ))}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--charcoal)', lineHeight: 1.15 }}>
                      {p.name}
                    </div>
                    <div style={{ fontSize: '0.64rem', color: 'var(--pencil-gray)', lineHeight: 1.2 }}>
                      {p.subtitle}
                    </div>
                  </div>
                </div>
                {isActive && <Check size={14} strokeWidth={2.2} style={{ color: 'var(--charcoal)', flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      )}

      {/* Compact floating palette trigger pill */}
      <button
        type="button"
        className="palette-switcher-btn"
        aria-label="Change color palette"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.45rem',
          padding: '0.52rem 0.9rem',
          borderRadius: '999px',
          border: '1.5px solid var(--pencil-border)',
          backgroundColor: 'var(--paper-bg)',
          color: 'var(--charcoal)',
          boxShadow: '0 8px 22px rgba(0, 0, 0, 0.14)',
          cursor: 'pointer',
          fontSize: '0.68rem',
          fontWeight: 600,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = '0 12px 26px rgba(0, 0, 0, 0.18)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = '0 8px 22px rgba(0, 0, 0, 0.14)';
        }}
      >
        <Palette size={15} strokeWidth={1.8} />
        <span style={{ display: 'inline-flex', alignItems: 'center' }}>
          {active.swatches.map((hex, i) => (
            <span
              key={hex}
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: hex,
                border: '1px solid rgba(0,0,0,0.2)',
                marginLeft: i === 0 ? 0 : '-3px',
              }}
            />
          ))}
        </span>
      </button>

      <style>{`
        @media (max-width: 640px) {
          .palette-switcher-root {
            left: 0.85rem !important;
            bottom: 0.85rem !important;
          }
          .palette-switcher-btn {
            padding: 0.48rem 0.72rem !important;
          }
          .palette-switcher-menu {
            width: 210px !important;
          }
        }
      `}</style>
    </div>
  );
}
