import { useState, useRef, useEffect, lazy, Suspense } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import Nav      from '@/components/Nav';
import Footer   from '@/components/Footer';
import Home          from '@/pages/Home';
import Gallery       from '@/pages/Gallery';
import Services      from '@/pages/Services';
import Customization from '@/pages/Customization';
import About         from '@/pages/About';
import Contact       from '@/pages/Contact';
import { initBrushTrail } from '@/lib/paint';
import Chatbot  from '@/components/Chatbot';
import { useArtCatalog } from '@/hooks/useArtCatalog';
import { AuthProvider } from '@/lib/AuthContext';
import { useWishlist } from '@/hooks/useWishlist';

// Code-split admin/account/checkout pages for faster initial load
const Admin   = lazy(() => import('@/pages/Admin'));
const Payment = lazy(() => import('@/pages/Payment'));
const Account = lazy(() => import('@/pages/Account'));
const Login   = lazy(() => import('@/pages/Login'));

gsap.registerPlugin(ScrollTrigger);

type Page = 'home' | 'gallery' | 'services' | 'commissions' | 'about' | 'contact' | 'admin' | 'payment' | 'track' | 'account' | 'login';

interface PaymentContext {
  amount: number;
  description: string;
  refImage?: string;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

function AppContent() {
  const catalog = useArtCatalog();
  const wishlist = useWishlist();
  const [page, setPage]   = useState<Page>('home');
  const [contactPreset, setContactPreset] = useState<{ subject: string; message: string } | null>(null);
  const [paymentContext, setPaymentContext] = useState<PaymentContext | null>(null);
  const [loginReturnTo, setLoginReturnTo] = useState<Page>('account');
  const [loginReason, setLoginReason] = useState<string | undefined>(undefined);
  const brushCanvasRef = useRef<HTMLCanvasElement>(null);

  const openLogin = (returnTo: Page, reason?: string) => {
    setLoginReturnTo(returnTo);
    setLoginReason(reason);
    setPage('login');
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (brushCanvasRef.current) {
      return initBrushTrail(brushCanvasRef.current);
    }
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash === '#admin' || hash === '#/admin') {
        setPage('admin');
      }
    };
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);

    // Listen for navigation events from Payment / Auth gates
    const handleMudraNav = (e: Event) => {
      const dest = (e as CustomEvent).detail as Page;
      if (dest === 'login') {
        openLogin('account');
        return;
      }
      setPage(dest);
      window.scrollTo(0, 0);
    };
    const handleMudraLogin = (e: Event) => {
      const detail = (e as CustomEvent<{ returnTo?: Page; reason?: string }>).detail || {};
      openLogin(detail.returnTo || page, detail.reason);
    };
    window.addEventListener('mudra-navigate', handleMudraNav);
    window.addEventListener('mudra-require-login', handleMudraLogin);

    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('mudra-navigate', handleMudraNav);
      window.removeEventListener('mudra-require-login', handleMudraLogin);
    };
  }, []);

  function navigate(next: string) {
    if (next === page) return;

    if (next === 'admin') {
      window.history.replaceState(null, '', '/#admin');
    } else if (window.location.hash === '#admin' || window.location.hash === '#/admin' || window.location.pathname.includes('//')) {
      window.history.replaceState(null, '', '/');
    }

    setPage(next as Page);
    window.scrollTo(0, 0);
  }

  return (
    <>
          {/* Dynamic cursor brush trail backdrop */}
          <canvas 
            ref={brushCanvasRef} 
            style={{
              position: 'fixed',
              inset: 0,
              width: '100vw',
              height: '100vh',
              zIndex: 9999,
              pointerEvents: 'none',
            }}
          />

          <Nav page={page} onNav={navigate} />
          
          <main style={{ position: 'relative', zIndex: 2, minHeight: '100vh', paddingTop: '72px' }}>
            <Suspense fallback={
              <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: 'var(--pencil-gray)' }}>
                Loading…
              </div>
            }>
            {page === 'home'        && <Home          onNav={navigate} artworks={catalog.artworks} />}
            {page === 'gallery'     && <Gallery       onInquire={(sub, msg) => {
              setContactPreset({ subject: sub, message: msg });
              navigate('contact');
            }} artworks={catalog.artworks} wishlist={wishlist.wishlist} onToggleWishlist={wishlist.toggleWishlist} onBuyArtwork={(artwork) => {
              setPaymentContext({
                amount: artwork.price!,
                description: `Gallery Purchase — "${artwork.title}" (${artwork.medium})`,
              });
              setPage('payment');
              window.scrollTo(0, 0);
            }} />}
            {page === 'services'    && <Services      onNav={navigate} />}
            {page === 'commissions' && <Customization onSuccess={(amount, refImage) => {
              setPaymentContext({
                amount,
                description: 'Commission Advance (50%) — Your custom artwork order',
                refImage,
              });
              setPage('payment');
              window.scrollTo(0, 0);
            }} />}
            {page === 'about'       && <About         />}
            {page === 'contact'     && <Contact       preset={contactPreset} clearPreset={() => setContactPreset(null)} />}
            {page === 'admin'       && <Admin         artworks={catalog.artworks} addArtwork={catalog.addArtwork} updateArtwork={catalog.updateArtwork} deleteArtwork={catalog.deleteArtwork} onLogout={() => navigate('home')} />}
            {page === 'payment'     && paymentContext && <Payment amount={paymentContext.amount} description={paymentContext.description} refImage={paymentContext.refImage} onDone={() => navigate('home')} />}
            {page === 'login'       && <Login         reason={loginReason} onSuccess={() => { setPage(loginReturnTo); window.scrollTo(0, 0); }} onCancel={() => navigate('home')} />}
            {(page === 'track' || page === 'account') && (
              <Account
                artworks={catalog.artworks}
                wishlist={wishlist.wishlist}
                onToggleWishlist={wishlist.toggleWishlist}
                onBuyArtwork={(artwork) => {
                  setPaymentContext({
                    amount: artwork.price!,
                    description: `Gallery Purchase — "${artwork.title}" (${artwork.medium})`,
                  });
                  setPage('payment');
                  window.scrollTo(0, 0);
                }}
                onRequireLogin={() => openLogin('account', 'Sign in to access your orders, wishlist & profile settings.')}
                onGoGallery={() => navigate('gallery')}
              />
            )}
            </Suspense>
          </main>

          <Footer onNav={navigate} />

          <Chatbot />
    </>
  );
}
