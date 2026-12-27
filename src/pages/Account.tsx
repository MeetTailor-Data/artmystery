import { useState, useEffect, useRef } from 'react';
import { collection, doc, getDoc, onSnapshot, query, setDoc, where } from 'firebase/firestore';
import { Package, MessageSquare, Heart, Settings, LogOut, Printer, CheckCircle, Clock, XCircle, Bell, Sparkles } from 'lucide-react';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/AuthContext';
import { type SavedOrder } from '@/lib/orderStore';
import { escapeHtml } from '@/lib/security';
import {
  areNotificationsEnabled,
  getNotificationPermission,
  isNotificationSupported,
  requestNotificationPermission,
  sendBrowserNotification,
  setNotificationsEnabled,
} from '@/lib/notifications';
import type { Artwork } from '@/hooks/useArtCatalog';

interface UserInquiry {
  id: string;
  subject: string;
  message: string;
  date: string;
  createdAt?: number;
  status: string;
}

interface AccountProps {
  artworks: Artwork[];
  wishlist: string[];
  onToggleWishlist: (id: string) => void;
  onBuyArtwork: (art: Artwork) => void;
  onRequireLogin: () => void;
  onGoGallery: () => void;
}

const STATUS_MAP: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  pending_verification: { label: 'Pending Verification', color: '#E67E22', bg: '#FEF3E2', icon: <Clock size={14} /> },
  confirmed: { label: 'Confirmed', color: '#27AE60', bg: '#E9F7EF', icon: <CheckCircle size={14} /> },
  payment_received: { label: 'Payment Received', color: '#27AE60', bg: '#E9F7EF', icon: <CheckCircle size={14} /> },
  in_progress: { label: 'In Progress', color: '#2980B9', bg: '#EBF5FB', icon: <Clock size={14} /> },
  dispatched: { label: 'Dispatched', color: '#8E44AD', bg: '#F4ECF7', icon: <CheckCircle size={14} /> },
  completed: { label: 'Completed', color: '#27AE60', bg: '#E9F7EF', icon: <CheckCircle size={14} /> },
  rejected: { label: 'Rejected', color: '#E74C3C', bg: '#FDEDEC', icon: <XCircle size={14} /> },
  cancelled: { label: 'Cancelled', color: '#E74C3C', bg: '#FDEDEC', icon: <XCircle size={14} /> },
};

export default function Account({
  artworks,
  wishlist,
  onToggleWishlist,
  onBuyArtwork,
  onRequireLogin,
  onGoGallery,
}: AccountProps) {
  const { user, loading: authLoading, updateDisplayName, resetPassword, signOutUser } = useAuth();
  const [tab, setTab] = useState<'orders' | 'inquiries' | 'wishlist' | 'settings'>('orders');
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [inquiries, setInquiries] = useState<UserInquiry[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Settings & notification state
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');
  const [notifPerm, setNotifPerm] = useState(() => getNotificationPermission());
  const [notifOn, setNotifOn] = useState(() => areNotificationsEnabled());
  const prevStatusesRef = useRef<Map<string, string>>(new Map());
  const initialOrdersLoadedRef = useRef(false);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName || '');
    setLoadingData(true);

    // Real-time orders listener so status updates appear instantly & trigger browser notifications
    const ordersQuery = query(collection(db, 'orders'), where('userId', '==', user.uid));
    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data() as SavedOrder;
            return { ...data, id: d.id, orderId: data.orderId || d.id };
          })
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        // Notify user if an existing order changed status while listening live
        if (initialOrdersLoadedRef.current) {
          list.forEach((o) => {
            const key = o.orderId || o.id;
            const prevStatus = prevStatusesRef.current.get(key);
            if (prevStatus && prevStatus !== o.status) {
              if (o.status === 'confirmed' || o.status === 'payment_received') {
                sendBrowserNotification('Payment Accepted!', `Order ${key} is confirmed. Mudra will begin your artwork soon.`);
              } else if (o.status === 'rejected') {
                sendBrowserNotification('Payment Needs Attention', `Order ${key} could not be verified. Check My Account for details.`);
              } else if (o.status === 'in_progress') {
                sendBrowserNotification('Artwork In Progress', `Mudra has started creating your piece for order ${key}.`);
              } else if (o.status === 'dispatched') {
                sendBrowserNotification('Order Dispatched!', `Your artwork for order ${key} is on its way.`);
              } else if (o.status === 'completed') {
                sendBrowserNotification('Order Completed', `Thank you for collecting with Mudra Tailor (${key}).`);
              }
            }
          });
        }

        const nextMap = new Map<string, string>();
        list.forEach((o) => nextMap.set(o.orderId || o.id, o.status));
        prevStatusesRef.current = nextMap;
        initialOrdersLoadedRef.current = true;

        setOrders(list);
        setLoadingData(false);
      },
      () => setLoadingData(false)
    );

    // Real-time inquiries listener
    const inqQuery = query(collection(db, 'inquiries'), where('userId', '==', user.uid));
    const unsubInqs = onSnapshot(inqQuery, (snap) => {
      const list = snap.docs
        .map((d) => ({ ...d.data(), id: d.id } as UserInquiry))
        .sort((a, b) => {
          const ta = a.createdAt || Date.parse(a.date) || 0;
          const tb = b.createdAt || Date.parse(b.date) || 0;
          return tb - ta;
        });
      setInquiries(list);
    });

    // Load saved phone number
    getDoc(doc(db, 'users', user.uid))
      .then((snap) => {
        if (snap.exists() && snap.data()?.phone) {
          setPhone(snap.data().phone as string);
        }
      })
      .catch(() => {});

    return () => {
      unsubOrders();
      unsubInqs();
    };
  }, [user]);

  const likedArtworks = artworks.filter((a) => wishlist.includes(a.id));

  // Personalized recommendations based on categories the user liked
  const likedCategories = Array.from(new Set(likedArtworks.map((a) => a.category)));
  const recommendedArtworks = artworks
    .filter((a) => !wishlist.includes(a.id) && (likedCategories.length === 0 ? a.featured : likedCategories.includes(a.category)))
    .slice(0, 4);

  const handleToggleNotifications = async () => {
    if (notifPerm !== 'granted') {
      const granted = await requestNotificationPermission();
      setNotifPerm(getNotificationPermission());
      setNotifOn(granted);
      return;
    }
    const next = !notifOn;
    setNotificationsEnabled(next);
    setNotifOn(next);
    if (next) {
      sendBrowserNotification('Notifications Active', 'You will receive live order and art updates.');
    }
  };

  const printReceipt = (order: SavedOrder) => {
    const win = window.open('', '_blank');
    if (!win) return;
    win.opener = null;
    win.document.write(`
      <!DOCTYPE html><html><head><title>Receipt — ${escapeHtml(order.orderId)}</title>
      <style>
        body{font-family:Georgia,serif;max-width:600px;margin:40px auto;color:#1a1a1a;padding:0 20px}
        .header{text-align:center;border-bottom:2px solid #1a1a1a;padding-bottom:20px;margin-bottom:30px}
        table{width:100%;border-collapse:collapse;margin:20px 0}
        td{padding:10px 0;border-bottom:1px solid #eee;font-size:.9rem}
        td:first-child{color:#666;width:40%}td:last-child{font-weight:600}
        .amt td{font-size:1.2rem;border-bottom:2px solid #1a1a1a;border-top:2px solid #1a1a1a}
      </style></head><body>
      <div class="header">
        <h1>Mudra Tailor</h1>
        <p>Payment Receipt · ${escapeHtml(order.orderId)}</p>
      </div>
      <table>
        <tr><td>Customer</td><td>${escapeHtml(order.customerName)}</td></tr>
        <tr><td>Email</td><td>${escapeHtml(order.customerEmail)}</td></tr>
        <tr><td>Phone</td><td>${escapeHtml(order.customerPhone)}</td></tr>
        <tr><td>Date</td><td>${escapeHtml(order.date)}</td></tr>
        <tr><td>For</td><td>${escapeHtml(order.description)}</td></tr>
        <tr><td>UTR Ref</td><td style="font-family:monospace">${escapeHtml(order.utrReference)}</td></tr>
        <tr class="amt"><td>Amount Paid</td><td>₹${escapeHtml(Number(order.amount || 0).toLocaleString('en-IN'))}</td></tr>
      </table></body></html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingSettings(true);
    setSettingsMsg('');
    try {
      if (displayName.trim() && displayName.trim() !== user.displayName) {
        await updateDisplayName(displayName.trim());
      }
      await setDoc(
        doc(db, 'users', user.uid),
        { displayName: displayName.trim(), email: user.email, phone: phone.trim(), updatedAt: Date.now() },
        { merge: true }
      );
      setSettingsMsg('Profile settings saved.');
    } catch {
      setSettingsMsg('Could not save settings right now.');
    } finally {
      setSavingSettings(false);
    }
  };

  if (authLoading) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pencil-gray)' }}>
        Loading your account…
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ maxWidth: '520px', margin: '5rem auto', padding: '0 1.5rem' }}>
        <div className="sketch-border-lg sketch-shadow" style={{ padding: '3rem 2rem', backgroundColor: 'var(--paper-bg)', textAlign: 'center' }}>
          <span className="eyebrow" style={{ display: 'block', marginBottom: '0.5rem' }}>My Account</span>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.2rem', fontWeight: 300, color: 'var(--charcoal)', marginBottom: '0.8rem' }}>
            Sign in to Your Studio Account
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--pencil-gray)', lineHeight: 1.65, marginBottom: '1.8rem' }}>
            View your past purchases, track commissions &amp; messages, manage your saved wishlist, and update your profile settings.
          </p>
          <button
            type="button"
            onClick={onRequireLogin}
            className="btn-border"
            style={{ backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)', padding: '0.75rem 2rem' }}
          >
            <span>Sign In / Create Account</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1080px', margin: '0 auto', padding: '3rem 2rem 5rem' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1.5rem',
        paddingBottom: '1.8rem',
        borderBottom: '2px solid var(--pencil-border)',
        marginBottom: '2rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Profile'}
              referrerPolicy="no-referrer"
              style={{ width: '62px', height: '62px', borderRadius: '50%', border: '2px solid var(--pencil-border)', objectFit: 'cover' }}
            />
          ) : (
            <div style={{
              width: '62px', height: '62px', borderRadius: '50%',
              backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-serif)', fontSize: '1.6rem', fontWeight: 600,
            }}>
              {(user.displayName || user.email || 'U')[0].toUpperCase()}
            </div>
          )}
          <div>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '0.2rem' }}>My Account</span>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 300, color: 'var(--charcoal)', lineHeight: 1.1 }}>
              {user.displayName || 'Collector'}
            </h1>
            <span style={{ fontSize: '0.82rem', color: 'var(--pencil-gray)' }}>{user.email}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => signOutUser()}
          className="btn-border"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', borderStyle: 'dashed', padding: '0.55rem 1.3rem', fontSize: '0.76rem' }}
        >
          <LogOut size={15} /> <span>Sign Out</span>
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
        {[
          { id: 'orders', label: `Orders (${orders.length})`, icon: <Package size={15} /> },
          { id: 'inquiries', label: `Inquiries (${inquiries.length})`, icon: <MessageSquare size={15} /> },
          { id: 'wishlist', label: `Wishlist (${likedArtworks.length})`, icon: <Heart size={15} /> },
          { id: 'settings', label: 'Settings', icon: <Settings size={15} /> },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`filter-btn ${tab === t.id ? 'active' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1.2rem', borderRadius: '999px' }}
          >
            {t.icon} <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        loadingData ? (
          <div className="sketch-border" style={{ padding: '3rem', textAlign: 'center', color: 'var(--pencil-gray)' }}>Loading orders…</div>
        ) : orders.length === 0 ? (
          <div className="sketch-border" style={{ padding: '3.5rem 2rem', textAlign: 'center', color: 'var(--pencil-gray)' }}>
            <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', marginBottom: '0.5rem', color: 'var(--charcoal)' }}>No purchases yet</p>
            <p style={{ fontSize: '0.86rem', marginBottom: '1.4rem' }}>Explore the gallery to find an original piece or commission a custom artwork.</p>
            <button type="button" onClick={onGoGallery} className="btn-border"><span>Explore Gallery</span></button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            {orders.map((order) => {
              const info = STATUS_MAP[order.status] || STATUS_MAP.pending_verification;
              return (
                <div key={order.id || order.orderId} className="sketch-border" style={{ padding: '1.6rem', backgroundColor: 'var(--paper-bg)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <span style={{ fontSize: '0.66rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--pencil-gray)', display: 'block' }}>Order ID</span>
                      <strong style={{ fontFamily: 'monospace', fontSize: '1.15rem', color: 'var(--charcoal)' }}>{order.orderId}</strong>
                      <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--pencil-gray)' }}>{order.date}</span>
                    </div>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.9rem', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 700, color: info.color, backgroundColor: info.bg }}>
                      {info.icon} {info.label}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--charcoal)', marginBottom: '0.5rem' }}>{order.description}</p>
                  <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'var(--charcoal)', display: 'block', marginBottom: '0.8rem' }}>
                    ₹{Number(order.amount || 0).toLocaleString('en-IN')}
                  </strong>
                  {order.status === 'rejected' && order.adminNote && (
                    <p style={{ fontSize: '0.8rem', color: '#C0392B', borderLeft: '3px solid #E74C3C', paddingLeft: '0.8rem', marginBottom: '0.8rem' }}>
                      Note from Mudra: {order.adminNote}
                    </p>
                  )}
                  {['confirmed', 'payment_received', 'in_progress', 'dispatched', 'completed'].includes(order.status) && (
                    <button type="button" onClick={() => printReceipt(order)} className="btn-border" style={{ fontSize: '0.76rem', padding: '0.45rem 1.1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Printer size={14} /> <span>Print Receipt</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}

      {/* INQUIRIES TAB */}
      {tab === 'inquiries' && (
        inquiries.length === 0 ? (
          <div className="sketch-border" style={{ padding: '3.5rem 2rem', textAlign: 'center', color: 'var(--pencil-gray)' }}>
            <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', marginBottom: '0.5rem', color: 'var(--charcoal)' }}>No inquiries or messages yet</p>
            <p style={{ fontSize: '0.86rem' }}>Any commission requests or contact messages you send will appear here.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            {inquiries.map((inq) => (
              <div key={inq.id} className="sketch-border" style={{ padding: '1.5rem', backgroundColor: 'var(--paper-bg)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.7rem' }}>
                  <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'var(--charcoal)' }}>{inq.subject}</strong>
                  <span style={{ fontSize: '0.74rem', color: 'var(--pencil-gray)' }}>{inq.date} · {inq.status === 'resolved' ? 'Resolved' : 'Received'}</span>
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--charcoal)', lineHeight: 1.6, whiteSpace: 'pre-line', backgroundColor: 'var(--paper-bg-dark)', padding: '0.9rem', borderLeft: '3px solid var(--pencil-border)' }}>
                  {inq.message}
                </p>
              </div>
            ))}
          </div>
        )
      )}

      {/* WISHLIST TAB */}
      {tab === 'wishlist' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2.2rem' }}>
          {likedArtworks.length === 0 ? (
            <div className="sketch-border" style={{ padding: '3.5rem 2rem', textAlign: 'center', color: 'var(--pencil-gray)' }}>
              <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', marginBottom: '0.5rem', color: 'var(--charcoal)' }}>Your wishlist is empty</p>
              <p style={{ fontSize: '0.86rem', marginBottom: '1.4rem' }}>Tap the heart icon on any artwork in the Gallery to save what you love.</p>
              <button type="button" onClick={onGoGallery} className="btn-border"><span>Browse Gallery</span></button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1.5rem' }}>
              {likedArtworks.map((art) => (
                <div key={art.id} className="sketch-border" style={{ padding: '1rem', backgroundColor: 'var(--paper-bg)', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                  <div style={{ aspectRatio: '4 / 3', borderRadius: '8px', overflow: 'hidden', backgroundColor: 'var(--paper-bg-dark)' }}>
                    {art.image ? (
                      <img src={art.image.replace(/^(\/images\/art-\d+)\.png$/i, '$1.webp')} alt={art.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: 'var(--pencil-gray)' }}>{art.title}</div>
                    )}
                  </div>
                  <div>
                    <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: 'var(--charcoal)', display: 'block' }}>{art.title}</strong>
                    <span style={{ fontSize: '0.74rem', color: 'var(--pencil-gray)' }}>{art.medium}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                    {art.price && (
                      <button type="button" onClick={() => onBuyArtwork(art)} className="btn-border" style={{ flex: 1, padding: '0.4rem 0.6rem', fontSize: '0.7rem', backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)' }}>
                        <span>Buy ₹{art.price.toLocaleString('en-IN')}</span>
                      </button>
                    )}
                    <button type="button" onClick={() => onToggleWishlist(art.id)} className="btn-border" style={{ padding: '0.4rem 0.7rem', fontSize: '0.7rem', borderStyle: 'dashed' }}>
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Personalized Recommendations */}
          {recommendedArtworks.length > 0 && (
            <div>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--charcoal)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={18} /> <span>{likedCategories.length > 0 ? 'Picked for You (Based on What You Like)' : 'Featured Recommendations'}</span>
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '1.2rem' }}>
                {recommendedArtworks.map((art) => (
                  <div key={art.id} className="sketch-border-sm" style={{ padding: '0.85rem', backgroundColor: 'var(--paper-bg-dark)', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    <div style={{ aspectRatio: '4 / 3', borderRadius: '6px', overflow: 'hidden', backgroundColor: 'var(--paper-bg)' }}>
                      {art.image ? (
                        <img src={art.image.replace(/^(\/images\/art-\d+)\.png$/i, '$1.webp')} alt={art.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', color: 'var(--pencil-gray)' }}>{art.title}</div>
                      )}
                    </div>
                    <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--charcoal)' }}>{art.title}</strong>
                    <div style={{ display: 'flex', gap: '0.45rem', marginTop: 'auto' }}>
                      {art.price && (
                        <button type="button" onClick={() => onBuyArtwork(art)} className="btn-border" style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.68rem', backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)' }}>
                          <span>Buy ₹{art.price.toLocaleString('en-IN')}</span>
                        </button>
                      )}
                      <button type="button" onClick={() => onToggleWishlist(art.id)} className="btn-border" style={{ padding: '0.35rem 0.65rem', fontSize: '0.68rem' }}>
                        <span>Like</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SETTINGS TAB */}
      {tab === 'settings' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          <div className="sketch-border" style={{ padding: '2rem', backgroundColor: 'var(--paper-bg)' }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--charcoal)', marginBottom: '1.2rem' }}>
              Profile Settings
            </h2>
            <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div className="form-field">
                <label htmlFor="acc-name">Display Name</label>
                <input id="acc-name" type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
              </div>
              <div className="form-field">
                <label htmlFor="acc-email">Email (verified)</label>
                <input id="acc-email" type="email" value={user.email || ''} readOnly style={{ opacity: 0.75, cursor: 'not-allowed' }} />
              </div>
              <div className="form-field">
                <label htmlFor="acc-phone">Saved Phone / WhatsApp</label>
                <input id="acc-phone" type="tel" placeholder="+91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              {settingsMsg && (
                <p style={{ fontSize: '0.8rem', color: '#1E8449' }}>{settingsMsg}</p>
              )}
              <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                <button type="submit" disabled={savingSettings} className="btn-border" style={{ backgroundColor: 'var(--charcoal)', color: 'var(--paper-bg)' }}>
                  <span>{savingSettings ? 'Saving…' : 'Save Changes'}</span>
                </button>
                {user.email && (
                  <button
                    type="button"
                    onClick={() => {
                      resetPassword(user.email!)
                        .then(() => setSettingsMsg('Password reset link sent to your email.'))
                        .catch(() => setSettingsMsg('Could not send reset email.'));
                    }}
                    className="btn-border"
                    style={{ borderStyle: 'dashed' }}
                  >
                    <span>Reset Password</span>
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Notification Preferences Card */}
          <div className="sketch-border" style={{ padding: '2rem', backgroundColor: 'var(--paper-bg)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--charcoal)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Bell size={18} /> <span>Notifications</span>
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--pencil-gray)', lineHeight: 1.6 }}>
              Get instant alerts when your order is placed, payment is accepted, artwork progresses, or when we have picks tailored to your wishlist.
            </p>
            <span style={{ fontSize: '0.74rem', fontWeight: 600, color: notifOn ? '#1E8449' : 'var(--pencil-gray)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Status: {!isNotificationSupported() ? 'Not Supported' : notifPerm === 'denied' ? 'Blocked in Browser Settings' : notifOn ? 'Active' : 'Off'}
            </span>
            {isNotificationSupported() && notifPerm !== 'denied' && (
              <button
                type="button"
                onClick={handleToggleNotifications}
                className="btn-border"
                style={{ alignSelf: 'flex-start', backgroundColor: notifOn ? 'transparent' : 'var(--charcoal)', color: notifOn ? 'var(--charcoal)' : 'var(--paper-bg)', marginTop: '0.3rem' }}
              >
                <span>{notifPerm !== 'granted' ? 'Enable Notifications' : notifOn ? 'Turn Off Alerts' : 'Turn On Alerts'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
