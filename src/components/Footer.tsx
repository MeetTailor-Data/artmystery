interface Props { onNav: (p: string) => void; }

export default function Footer({ onNav }: Props) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer-container" style={{
      padding: '4rem 4rem 2rem',
      display: 'grid',
      gridTemplateColumns: '1.2fr 1fr 1fr',
      gap: '3rem',
      backgroundColor: 'var(--paper-bg-dark)',
      borderTop: '2px solid var(--pencil-border)',
      position: 'relative',
      zIndex: 2,
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <span style={{
          fontFamily: "var(--font-serif)",
          fontSize: '1.6rem',
          fontWeight: 700,
          color: 'var(--charcoal)',
          display: 'block'
        }}>
          Mudra Tailor
        </span>
        <span style={{
          fontSize: '0.75rem',
          letterSpacing: '0.12em',
          color: 'var(--pencil-gray)',
          textTransform: 'uppercase',
          fontWeight: 500
        }}>
          Artist & Painter · Surat, Gujarat
        </span>
        <p style={{
          fontSize: '0.8rem',
          color: 'var(--pencil-gray)',
          marginTop: '0.8rem',
          lineHeight: '1.5',
          maxWidth: '280px'
        }}>
          A digital sketchbook capturing the intersections of light, shadow, and warm paper textures.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
        <span style={{
          fontSize: '0.75rem',
          letterSpacing: '0.15em',
          color: 'var(--charcoal)',
          textTransform: 'uppercase',
          fontWeight: 700
        }}>
          Quick Links
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.5rem' }}>
          {[
            { id: 'home',        label: 'Home'        },
            { id: 'gallery',     label: 'Gallery'     },
            { id: 'services',    label: 'Services'    },
            { id: 'commissions', label: 'Commissions' },
            { id: 'about',       label: 'About'       },
            { id: 'contact',     label: 'Contact'     },
            { id: 'track',       label: 'Cart'        },
          ].map(p => (
            <button key={p.id} onClick={() => onNav(p.id)} style={{
              background: 'none',
              border: 'none',
              color: 'var(--pencil-gray)',
              fontSize: '0.78rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              transition: 'color 0.2s',
              fontFamily: 'inherit',
              padding: 0,
              cursor: 'pointer'
            }}
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--charcoal)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--pencil-gray)')}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', alignItems: 'flex-start' }}>
        <span style={{
          fontSize: '0.75rem',
          letterSpacing: '0.15em',
          color: 'var(--charcoal)',
          textTransform: 'uppercase',
          fontWeight: 700
        }}>
          Connect
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'flex-start' }}>
          <a href="https://instagram.com/mudratailor.art" target="_blank" rel="noopener noreferrer" style={{
            fontSize: '0.78rem',
            color: 'var(--pencil-gray)',
            textTransform: 'uppercase',
            textDecoration: 'none',
            transition: 'color 0.2s'
          }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--charcoal)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--pencil-gray)')}>Instagram</a>
          
          <a href="https://wa.me/919999999999" target="_blank" rel="noopener noreferrer" style={{
            fontSize: '0.78rem',
            color: 'var(--pencil-gray)',
            textTransform: 'uppercase',
            textDecoration: 'none',
            transition: 'color 0.2s'
          }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--charcoal)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--pencil-gray)')}>WhatsApp</a>
          
          <a href="mailto:artmystery31@gmail.com" style={{
            fontSize: '0.78rem',
            color: 'var(--pencil-gray)',
            textTransform: 'uppercase',
            textDecoration: 'none',
            transition: 'color 0.2s'
          }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--charcoal)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--pencil-gray)')}>Email</a>
        </div>
      </div>

      <div style={{
        gridColumn: '1/-1',
        textAlign: 'center',
        fontSize: '0.7rem',
        color: 'var(--pencil-gray)',
        marginTop: '2rem',
        paddingTop: '1.5rem',
        borderTop: '1px solid var(--soft-beige)'
      }}>
        © {currentYear} ArtMystery · Mudra Tailor. All rights reserved. Handcrafted digital notebook.
      </div>

      <style>{`
        @media (max-width: 768px) {
          .footer-container {
            grid-template-columns: 1fr !important;
            padding: 3rem 1.5rem 1.5rem !important;
            gap: 2rem !important;
          }
        }
      `}</style>
    </footer>
  );
}
