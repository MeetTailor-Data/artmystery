import { useEffect, useRef, useState } from 'react';
import { Palette, Check, Sun, Moon } from 'lucide-react';

interface PaletteTheme {
  id: string;
  name: string;
  subtitle: string;
  swatches: [string, string, string];
  lightVars: Record<string, string>;
  darkVars: Record<string, string>;
}

const PALETTE_KEY = 'mudra_color_palette_v1';
const MODE_KEY = 'mudra_theme_mode_v1';

const PALETTES: PaletteTheme[] = [
  {
    id: 'parchment',
    name: 'Parchment',
    subtitle: 'Classic sketchbook',
    swatches: ['#FAF6EE', '#C4A47C', '#2A2A2A'],
    lightVars: {
      '--paper-bg': '#FAF6EE',
      '--paper-bg-dark': '#F3ECE0',
      '--paper-lines': '#E5DCCB',
      '--charcoal': '#2A2A2A',
      '--pencil-gray': '#666666',
      '--soft-beige': '#E6DFCE',
      '--pencil-border': '#3A3A3A',
    },
    darkVars: {
      '--paper-bg': '#171513',
      '--paper-bg-dark': '#211E1A',
      '--paper-lines': '#312C26',
      '--charcoal': '#F2ECE1',
      '--pencil-gray': '#B8AEA0',
      '--soft-beige': '#352F28',
      '--pencil-border': '#8A7E6E',
    },
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    subtitle: 'Warm clay & espresso',
    swatches: ['#FBF1EB', '#B85A42', '#331F1A'],
    lightVars: {
      '--paper-bg': '#FBF1EB',
      '--paper-bg-dark': '#F3DFD3',
      '--paper-lines': '#E5C7B6',
      '--charcoal': '#331F1A',
      '--pencil-gray': '#785247',
      '--soft-beige': '#E8CBB9',
      '--pencil-border': '#5A3328',
    },
    darkVars: {
      '--paper-bg': '#1A1210',
      '--paper-bg-dark': '#261A17',
      '--paper-lines': '#3A2823',
      '--charcoal': '#F7EAE3',
      '--pencil-gray': '#C9A79B',
      '--soft-beige': '#3D2A24',
      '--pencil-border': '#A06D5D',
    },
  },
  {
    id: 'sage',
    name: 'Sage Studio',
    subtitle: 'Botanical olive linen',
    swatches: ['#F4F6F1', '#5E785D', '#1F2A22'],
    lightVars: {
      '--paper-bg': '#F4F6F1',
      '--paper-bg-dark': '#E6EBE1',
      '--paper-lines': '#CFD8C7',
      '--charcoal': '#1F2A22',
      '--pencil-gray': '#546458',
      '--soft-beige': '#D3DCCB',
      '--pencil-border': '#2E4033',
    },
    darkVars: {
      '--paper-bg': '#111613',
      '--paper-bg-dark': '#1A221D',
      '--paper-lines': '#29352E',
      '--charcoal': '#EBF0E9',
      '--pencil-gray': '#A5B4A8',
      '--soft-beige': '#2A362E',
      '--pencil-border': '#6F8874',
    },
  },
  {
    id: 'indigo',
    name: 'Indigo Ink',
    subtitle: 'Fountain pen on rag',
    swatches: ['#F3F6FA', '#3B5E8C', '#182436'],
    lightVars: {
      '--paper-bg': '#F3F6FA',
      '--paper-bg-dark': '#E4EAF2',
      '--paper-lines': '#CBD6E4',
      '--charcoal': '#182436',
      '--pencil-gray': '#4D5E75',
      '--soft-beige': '#CFD9E6',
      '--pencil-border': '#24364F',
    },
    darkVars: {
      '--paper-bg': '#0F151F',
      '--paper-bg-dark': '#17202E',
      '--paper-lines': '#263347',
      '--charcoal': '#E9EFF7',
      '--pencil-gray': '#9EB0C7',
      '--soft-beige': '#263448',
      '--pencil-border': '#6A83A3',
    },
  },
];

function applyTheme(palette: PaletteTheme, dark: boolean) {
  const root = document.documentElement;
  const vars = dark ? palette.darkVars : palette.lightVars;
  Object.entries(vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
  root.classList.toggle('dark', dark);
  root.setAttribute('data-theme', dark ? 'dark' : 'light');
}

export default function PaletteSwitcher() {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>('parchment');
  const [isDark, setIsDark] = useState<boolean>(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Restore saved palette + mode on load
  useEffect(() => {
    try {
      const savedPalette = localStorage.getItem(PALETTE_KEY);
      const savedMode = localStorage.getItem(MODE_KEY);
      const found = PALETTES.find((p) => p.id === savedPalette) || PALETTES[0];
      const dark = savedMode === 'dark';
      setActiveId(found.id);
      setIsDark(dark);
      applyTheme(found, dark);
    } catch {
      applyTheme(PALETTES[0], false);
    }
  }, []);

  // Close popover on outside click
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
    applyTheme(palette, isDark);
    try {
      localStorage.setItem(PALETTE_KEY, palette.id);
    } catch {
      // Ignore storage errors
    }
    setOpen(false);
  };

  const toggleDarkMode = () => {
    const nextDark = !isDark;
    const active = PALETTES.find((p) => p.id === activeId) || PALETTES[0];
    setIsDark(nextDark);
    applyTheme(active, nextDark);
    try {
      localStorage.setItem(MODE_KEY, nextDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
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
            width: '232px',
            maxWidth: 'calc(100vw - 2rem)',
            padding: '0.75rem',
            backgroundColor: 'var(--paper-bg)',
            boxShadow: '0 16px 36px rgba(0, 0, 0, 0.28)',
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
                  <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                    {p.swatches.map((hex, i) => (
                      <span
                        key={hex}
                        style={{
                          width: '14px',
                          height: '14px',
                          borderRadius: '50%',
                          backgroundColor: hex,
                          border: '1px solid rgba(128,128,128,0.35)',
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

      {/* Floating bottom-left pill row: 1-click Dark Mode + Palette picker */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
        <button
          type="button"
          className="theme-mode-btn"
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Light mode' : 'Dark mode'}
          onClick={toggleDarkMode}
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '999px',
            border: '1.5px solid var(--pencil-border)',
            backgroundColor: 'var(--paper-bg)',
            color: 'var(--charcoal)',
            boxShadow: '0 8px 22px rgba(0, 0, 0, 0.16)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'transform 0.2s ease, background-color 0.25s ease, color 0.25s ease',
          }}
        >
          {isDark ? <Sun size={16} strokeWidth={1.9} /> : <Moon size={16} strokeWidth={1.9} />}
        </button>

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
            height: '38px',
            padding: '0 0.85rem',
            borderRadius: '999px',
            border: '1.5px solid var(--pencil-border)',
            backgroundColor: 'var(--paper-bg)',
            color: 'var(--charcoal)',
            boxShadow: '0 8px 22px rgba(0, 0, 0, 0.16)',
            cursor: 'pointer',
            fontSize: '0.68rem',
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease, background-color 0.25s ease',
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
                  border: '1px solid rgba(128,128,128,0.35)',
                  marginLeft: i === 0 ? 0 : '-3px',
                }}
              />
            ))}
          </span>
        </button>
      </div>

      <style>{`
        .theme-mode-btn:hover,
        .palette-switcher-btn:hover {
          transform: translateY(-2px);
        }
        @media (max-width: 640px) {
          .palette-switcher-root {
            left: 0.85rem !important;
            bottom: 0.85rem !important;
          }
          .theme-mode-btn {
            width: 36px !important;
            height: 36px !important;
          }
          .palette-switcher-btn {
            height: 36px !important;
            padding: 0 0.68rem !important;
          }
          .palette-switcher-menu {
            width: 214px !important;
          }
        }
      `}</style>
    </div>
  );
}
