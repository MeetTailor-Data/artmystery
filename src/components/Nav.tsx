import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useAuth } from '@/lib/AuthContext';

interface Props { page: string; onNav: (p: string) => void; }

const links = [
  { id: 'home',        label: 'Home'        },
  { id: 'about',       label: 'About'       },
  { id: 'gallery',     label: 'Gallery'     },
  { id: 'commissions', label: 'Commissions' },
  { id: 'services',    label: 'Services'    },
  { id: 'contact',     label: 'Contact'     },
];

export default function Nav({ page, onNav }: Props) {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen]  = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const itemRefs   = useRef<HTMLLIElement[]>([]);

  function openAccountOrLogin() {
    setMenuOpen(false);
    window.scrollTo(0, 0);
    if (user) {
      onNav('account');
    } else {
      window.dispatchEvent(
        new CustomEvent('mudra-require-login', {
          detail: { returnTo: 'account', reason: 'Sign in or create an account to view your orders, wishlist & settings.' },
        })
      );
    }
  }

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    if (!overlayRef.current) return;
    overlayRef.current.classList.toggle('open', menuOpen);
    
    if (menuOpen) {
      gsap.fromTo(itemRefs.current,
        { y: 50, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.05, duration: 0.45, ease: 'power3.out', delay: 0.2 }
      );
    }
  }, [menuOpen]);

  function navigate(p: string) {
    setMenuOpen(false);
    window.scrollTo(0, 0);
    onNav(p);
  }

  return (
    <>
      <nav className={scrolled ? 'scrolled' : ''}>
        <button 
          className="nav-logo" 
          onClick={() => navigate('home')}
          style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, color: 'var(--charcoal)', cursor: 'pointer' }}
        >
          MT
        </button>

        <ul className="nav-links">
          {links.map(l => (
            <li key={l.id}>
              <button
                className={`nav-link ${page === l.id ? 'active' : ''}`}
                onClick={() => navigate(l.id)}
                style={{ background: 'none', border: 'none', fontFamily: 'inherit', padding: 0 }}
              >
                {l.label}
              </button>
            </li>
          ))}
          <li>
            {user ? (
              <button
                type="button"
                onClick={openAccountOrLogin}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  background: page === 'account' || page === 'track' ? 'var(--charcoal)' : 'none',
                  color: page === 'account' || page === 'track' ? 'var(--paper-bg)' : 'var(--charcoal)',
                  border: '1.2px solid var(--pencil-border)',
                  borderRadius: '999px',
                  padding: '0.24rem 0.8rem 0.24rem 0.35rem',
                  fontSize: '0.68rem',
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Account'}
                    referrerPolicy="no-referrer"
                    style={{ width: '22px', height: '22px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{
                    width: '22px', height: '22px', borderRadius: '50%',
                    backgroundColor: 'var(--pencil-border)', color: 'var(--paper-bg)',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.65rem', fontWeight: 700,
                  }}>
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </span>
                )}
                <span>My Account</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openAccountOrLogin}
                style={{
                  background: 'var(--charcoal)',
                  color: 'var(--paper-bg)',
                  border: '1.5px solid var(--charcoal)',
                  borderRadius: '999px',
                  padding: '0.32rem 0.95rem',
                  fontSize: '0.68rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                Sign In
              </button>
            )}
          </li>
        </ul>

        <button
          className={`hamburger ${menuOpen ? 'open' : ''}`}
          onClick={() => setMenuOpen(v => !v)}
          aria-label="Menu"
        >
          <span style={{ marginBottom: '4px' }} />
          <span style={{ marginBottom: '4px' }} />
          <span />
        </button>
      </nav>

      <div ref={overlayRef} className="mobile-overlay">
        <ul>
          {links.map((l, i) => (
            <li key={l.id} ref={el => { if (el) itemRefs.current[i] = el; }}>
              <button
                onClick={() => navigate(l.id)}
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  fontFamily: 'var(--font-serif)', 
                  color: 'inherit',
                  fontSize: 'inherit', 
                  letterSpacing: 'inherit',
                  cursor: 'pointer'
                }}
              >
                {l.label}
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={openAccountOrLogin}
              style={{
                background: 'none',
                border: '1.5px solid var(--charcoal)',
                borderRadius: '999px',
                padding: '0.45rem 1.4rem',
                fontFamily: 'var(--font-serif)',
                color: 'inherit',
                fontSize: '1.1rem',
                cursor: 'pointer',
                marginTop: '0.6rem',
              }}
            >
              {user ? 'My Account' : 'Sign In / Sign Up'}
            </button>
          </li>
        </ul>
      </div>
    </>
  );
}
