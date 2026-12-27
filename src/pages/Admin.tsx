import { useState, useEffect } from 'react';
import type { Artwork } from '@/hooks/useArtCatalog';
import { auth, db } from '@/lib/firebase';
import { getLocalOrders, updateLocalOrderStatus, deleteLocalOrder } from '@/lib/orderStore';
import { escapeHtml, csvCell, safeImageUrl } from '@/lib/security';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  collection,
  onSnapshot,
  setDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from 'firebase/firestore';
import { Copy, Check, Clock, CheckCircle, XCircle, Printer, X, FileSpreadsheet, Trash2, ExternalLink, Download, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';

interface Order {
  id: string;
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  amount: number;
  description: string;
  utrReference: string;
  refImage?: string;
  status: 'pending_verification' | 'confirmed' | 'rejected';
  adminNote: string;
  date: string;
  createdAt?: number;
}

interface AdminProps {
  artworks: Artwork[];
  addArtwork: (art: Omit<Artwork, 'id'>) => void;
  updateArtwork: (id: string, updated: Partial<Artwork>) => void;
  deleteArtwork: (id: string) => void;
  onLogout: () => void;
}

interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  refImage?: string;
  date: string;
  createdAt?: number;
  status: string;
}

export default function Admin({ artworks, addArtwork, updateArtwork, deleteArtwork, onLogout }: AdminProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<'orders' | 'inquiries' | 'catalog'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | 'pending_verification' | 'confirmed' | 'rejected'>('all');
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [syncError, setSyncError] = useState<string>('');

  // Catalog Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('paintings');
  const [medium, setMedium] = useState('');
  const [desc, setDesc] = useState('');
  const [featured, setFeatured] = useState(false);
  const [imagePath, setImagePath] = useState('');
  const [price, setPrice] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Confirmation & Zoom Modal
  const [confirmDeleteInqId, setConfirmDeleteInqId] = useState<string | null>(null);
  const [confirmDeleteArtId, setConfirmDeleteArtId] = useState<string | null>(null);
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);

  // Firebase Auth state listener (fail closed if VITE_ADMIN_EMAIL is not configured)
  useEffect(() => {
    const allowedAdminEmail = (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim().toLowerCase();
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u && (!allowedAdminEmail || u.email?.toLowerCase() !== allowedAdminEmail)) {
        await signOut(auth);
        setUser(null);
        setAuthError(
          allowedAdminEmail
            ? 'This account is not authorized to access the admin dashboard.'
            : 'Admin email is not configured (set VITE_ADMIN_EMAIL in environment variables).'
        );
      } else {
        setUser(u);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Load orders & inquiries from Firestore (real-time) when logged in
  useEffect(() => {
    if (!user) return;
    setSyncError('');
    // Load orders
    const unsubOrders = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        const firestoreOrders = snap.docs.map((d) => {
          const data = d.data() as Partial<Order>;
          const key = data.orderId || d.id;
          return { ...data, id: d.id, orderId: key } as Order;
        });
        const localOrders = (getLocalOrders() as unknown) as Order[];
        const map = new Map<string, Order>();
        localOrders.forEach((o) => {
          const key = o.orderId || o.id;
          if (key) map.set(key, { ...o, id: o.id || key, orderId: key });
        });
        // Firestore is the source of truth — always overwrite stale local copies
        firestoreOrders.forEach((o) => {
          const key = o.orderId || o.id;
          if (key) map.set(key, o);
        });
        const list = Array.from(map.values());
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setOrders(list);
      },
      (err) => {
        console.error('Firestore orders sync error:', err);
        setSyncError(`Database read failed (${err.code || err.message}). Check Firestore Security Rules in Firebase Console.`);
        const localOrders = (getLocalOrders() as unknown) as Order[];
        localOrders.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setOrders(localOrders);
      }
    );
    // Load inquiries — try ordered query, fall back to manual sort if index missing
    let unsubInquiries: (() => void) | undefined;
    const q = query(collection(db, 'inquiries'), orderBy('date', 'desc'));
    unsubInquiries = onSnapshot(q, (snap) => {
      setInquiries(snap.docs.map((d) => ({ ...d.data(), id: d.id } as Inquiry)));
    }, () => {
      // Index not ready — fall back to unordered and sort client-side
      if (unsubInquiries) unsubInquiries();
      unsubInquiries = onSnapshot(collection(db, 'inquiries'), (snap) => {
        const list = snap.docs.map((d) => ({ ...d.data(), id: d.id } as Inquiry));
        list.sort((a, b) => {
          const ta = a.createdAt || Date.parse(a.date) || 0;
          const tb = b.createdAt || Date.parse(b.date) || 0;
          return tb - ta;
        });
        setInquiries(list);
      }, (err) => {
        console.error('Firestore inquiries sync error:', err);
        setSyncError(`Inquiries read failed (${err.code || err.message}). Check Firestore Security Rules.`);
      });
    });
    return () => { unsubOrders(); if (unsubInquiries) unsubInquiries(); };
  }, [user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSigningIn(true);
    setAuthError('');
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const allowedAdminEmail = (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim().toLowerCase();
      if (!allowedAdminEmail || cred.user.email?.toLowerCase() !== allowedAdminEmail) {
        await signOut(auth);
        setAuthError(
          allowedAdminEmail
            ? 'This account is not authorized to access the admin dashboard.'
            : 'Admin email is not configured (set VITE_ADMIN_EMAIL in environment variables).'
        );
      }
    } catch {
      setAuthError('Incorrect email or password. Please try again.');
    }
    setSigningIn(false);
  };

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const allowedAdminEmail = (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim().toLowerCase();
      if (!allowedAdminEmail || cred.user.email?.toLowerCase() !== allowedAdminEmail) {
        await signOut(auth);
        setAuthError(
          allowedAdminEmail
            ? 'This Google account is not authorized to access the admin dashboard.'
            : 'Admin email is not configured (set VITE_ADMIN_EMAIL in environment variables).'
        );
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError('Enable Google Sign-In in Firebase Console → Authentication → Sign-in method.');
      } else {
        setAuthError('Google sign-in failed. Please try again.');
      }
    }
    setSigningIn(false);
  };

  const handleLogout = async () => {
    await signOut(auth);
    onLogout();
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !medium) return;

    const trimmedImage = imagePath.trim();
    if (trimmedImage && !safeImageUrl(trimmedImage)) {
      alert('Invalid image path. Use a relative path like /images/art-6.png or a valid http(s) image URL.');
      return;
    }

    const parsedPrice = price ? Number(price) : undefined;
    if (parsedPrice !== undefined && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      alert('Please enter a valid non-negative price.');
      return;
    }

    if (editingId !== null) {
      updateArtwork(editingId, { title, category, medium, desc, featured, image: trimmedImage || undefined, price: parsedPrice });
      setEditingId(null);
    } else {
      addArtwork({ title, category, medium, desc, featured, image: trimmedImage || undefined, price: parsedPrice });
    }

    setTitle(''); setMedium(''); setDesc(''); setFeatured(false); setImagePath(''); setPrice('');
  };

  const handleEditClick = (art: Artwork) => {
    setEditingId(art.id);
    setTitle(art.title);
    setCategory(art.category);
    setMedium(art.medium);
    setDesc(art.desc || '');
    setFeatured(art.featured);
    setImagePath(art.image || '');
    setPrice(art.price ? String(art.price) : '');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitle(''); setMedium(''); setDesc(''); setFeatured(false); setImagePath(''); setPrice('');
  };

  const resolveInquiry = async (id: string) => {
    try {
      setSyncError('');
      await setDoc(doc(db, 'inquiries', id), { status: 'resolved' }, { merge: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSyncError(`Failed to resolve inquiry in database: ${msg}`);
      alert(`Could not save inquiry status to database:\n${msg}\n\nCheck your Firestore Security Rules.`);
    }
  };

  const deleteInquiry = async (id: string) => {
    try {
      setSyncError('');
      await deleteDoc(doc(db, 'inquiries', id));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSyncError(`Failed to delete inquiry from database: ${msg}`);
      alert(`Could not delete inquiry from database:\n${msg}`);
    }
  };

  const acceptOrder = async (order: Order) => {
    const docKey = (order.id || order.orderId || '').trim();
    if (!docKey) {
      alert('Order ID is missing. Cannot update database.');
      return;
    }
    try {
      setSyncError('');
      const updates = {
        ...order,
        id: docKey,
        orderId: order.orderId || docKey,
        status: 'confirmed' as const,
        updatedAt: Date.now(),
      };
      // Write with merge:true so even orders missing in Firestore get persisted cleanly
      await setDoc(doc(db, 'orders', docKey), updates, { merge: true });
      updateLocalOrderStatus(docKey, { status: 'confirmed' });
      setOrders((prev) =>
        prev.map((o) =>
          (o.orderId || o.id) === (order.orderId || docKey) || o.id === docKey
            ? { ...o, status: 'confirmed' }
            : o
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Firestore acceptOrder failed:', err);
      setSyncError(`Failed to confirm order ${docKey} in database: ${msg}. Changes will NOT persist until Firestore Security Rules allow admin writes.`);
      alert(`NOT SAVED to database!\n\nError: ${msg}\n\nYour Firestore rules are blocking admin writes, which is why the status resets on refresh.`);
    }
  };

  const rejectOrder = async (order: Order, note: string) => {
    const docKey = (order.id || order.orderId || '').trim();
    if (!docKey) {
      alert('Order ID is missing. Cannot update database.');
      return;
    }
    try {
      setSyncError('');
      const updates = {
        ...order,
        id: docKey,
        orderId: order.orderId || docKey,
        status: 'rejected' as const,
        adminNote: note,
        updatedAt: Date.now(),
      };
      await setDoc(doc(db, 'orders', docKey), updates, { merge: true });
      updateLocalOrderStatus(docKey, { status: 'rejected', adminNote: note });
      setOrders((prev) =>
        prev.map((o) =>
          (o.orderId || o.id) === (order.orderId || docKey) || o.id === docKey
            ? { ...o, status: 'rejected', adminNote: note }
            : o
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Firestore rejectOrder failed:', err);
      setSyncError(`Failed to reject order ${docKey} in database: ${msg}.`);
      alert(`NOT SAVED to database!\n\nError: ${msg}\n\nYour Firestore rules are blocking admin writes.`);
    }
  };

  const exportOrdersToCSV = () => {
    if (orders.length === 0) {
      alert('No orders to export.');
      return;
    }
    const headers = ['Order ID', 'Date', 'Customer Name', 'Email', 'Phone', 'Amount (INR)', 'Description', 'UTR Reference', 'Status', 'Admin Note'];
    const rows = orders.map(o => [
      csvCell(o.orderId),
      csvCell(o.date),
      csvCell(o.customerName),
      csvCell(o.customerEmail),
      csvCell(o.customerPhone),
      csvCell(Number.isFinite(o.amount) ? o.amount : 0),
      csvCell(o.description),
      csvCell(o.utrReference),
      csvCell(o.status),
      csvCell(o.adminNote),
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `mudra_orders_record_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const cleanupOldOrders = async () => {
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const oldOrders = orders.filter(o => {
      const createdTime = o.createdAt || (o.date ? new Date(o.date).getTime() : 0);
      return createdTime > 0 && (now - createdTime > thirtyDaysMs);
    });

    if (oldOrders.length === 0) {
      alert('No orders older than 30 days were found in the database.');
      return;
    }

    const exportFirst = window.confirm(`Found ${oldOrders.length} order(s) older than 30 days.\n\nWould you like to export an Excel (CSV) backup of all orders first before cleaning up?`);
    if (exportFirst) {
      exportOrdersToCSV();
    }

    const confirmDelete = window.confirm(`Are you sure you want to permanently delete these ${oldOrders.length} old order(s) (>30 days old) from the active database?`);
    if (confirmDelete) {
      const deletedKeys = new Set<string>();
      for (const ord of oldOrders) {
        const docKey = (ord.id || ord.orderId || '').trim();
        if (!docKey) continue;
        try {
          await deleteDoc(doc(db, 'orders', docKey));
          deleteLocalOrder(docKey);
          deletedKeys.add(docKey);
        } catch (err) {
          console.error('Firestore delete failed:', err);
          setSyncError(`Could not delete order ${docKey} from database.`);
        }
      }
      setOrders((prev) =>
        prev.filter((o) => !deletedKeys.has(o.id || '') && !deletedKeys.has(o.orderId || ''))
      );
      alert(`Successfully cleaned up ${deletedKeys.size} order(s) older than 30 days.`);
    }
  };

  const printReceipt = (order: Order) => {
    const win = window.open('', '_blank');
    if (!win) return;
    win.opener = null;
    win.document.write(`
      <!DOCTYPE html><html><head><title>Receipt — ${escapeHtml(order.orderId)}</title>
      <style>
        body{font-family:Georgia,serif;max-width:600px;margin:40px auto;color:#1a1a1a;padding:0 20px}
        .header{text-align:center;border-bottom:2px solid #1a1a1a;padding-bottom:20px;margin-bottom:30px}
        h1{font-size:2rem;font-weight:300;margin:0}.sub{color:#666;font-size:.85rem}
        table{width:100%;border-collapse:collapse;margin:20px 0}
        td{padding:10px 0;border-bottom:1px solid #eee;font-size:.9rem}
        td:first-child{color:#666;width:40%}td:last-child{font-weight:600}
        .amt td{font-size:1.2rem;border-bottom:2px solid #1a1a1a;border-top:2px solid #1a1a1a}
        .footer{text-align:center;margin-top:40px;color:#999;font-size:.8rem;border-top:1px solid #eee;padding-top:20px}
      </style></head><body>
      <div class="header">
        <h1>Mudra Tailor</h1><p class="sub">Fine Art Studio · Surat, Gujarat</p>
        <p style="font-size:.85rem;text-transform:uppercase;letter-spacing:.1em;color:#666">Payment Receipt</p>
        <div style="font-family:monospace;font-size:1.5rem;font-weight:700">${escapeHtml(order.orderId)}</div>
      </div>
      <table>
        <tr><td>Customer</td><td>${escapeHtml(order.customerName)}</td></tr>
        <tr><td>Email</td><td>${escapeHtml(order.customerEmail)}</td></tr>
        <tr><td>Phone</td><td>${escapeHtml(order.customerPhone)}</td></tr>
        <tr><td>Date</td><td>${escapeHtml(order.date)}</td></tr>
        <tr><td>For</td><td>${escapeHtml(order.description)}</td></tr>
        <tr><td>UTR Reference</td><td style="font-family:monospace">${escapeHtml(order.utrReference)}</td></tr>
        <tr class="amt"><td>Amount Paid</td><td>&#8377;${escapeHtml(Number(order.amount || 0).toLocaleString('en-IN'))}</td></tr>
        <tr><td>Status</td><td style="color:#27AE60;font-weight:700">✓ Payment Confirmed</td></tr>
      </table>
      <div class="footer"><p>Thank you for your order! Mudra will be in touch soon.</p></div>
      </body></html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  // Show spinner while checking auth state
  if (authLoading) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'var(--pencil-gray)' }}>
          Loading…
        </span>
      </div>
    );
  }

  // Login screen
  if (!user) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div className="sketch-border-lg sketch-shadow" style={{
          backgroundColor: 'var(--paper-bg)',
          padding: '3rem 2rem',
          maxWidth: '420px',
          width: '100%',
          textAlign: 'center'
        }}>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', marginBottom: '0.5rem', color: 'var(--charcoal)' }}>
            Studio Gate
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--pencil-gray)', marginBottom: '2rem' }}>
            Sign in to manage your catalog &amp; inquiries.
          </p>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            <div className="form-field">
              <label htmlFor="admin-email">Email</label>
              <input
                type="email"
                id="admin-email"
                placeholder="example@gmail.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="admin-password">Password</label>
              <input
                type="password"
                id="admin-password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                style={{ letterSpacing: '0.15em' }}
              />
            </div>

            {authError && (
              <span style={{ fontSize: '0.8rem', color: '#D9534F', fontWeight: 600 }}>
                {authError}
              </span>
            )}

            <button type="submit" className="btn-border" style={{ marginTop: '0.8rem' }} disabled={signingIn}>
              <span>{signingIn ? 'Signing in…' : 'Enter Dashboard'}</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', margin: '0.2rem 0' }}>
              <span style={{ flex: 1, height: '1px', backgroundColor: 'var(--soft-beige)' }} />
              <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--pencil-gray)' }}>or</span>
              <span style={{ flex: 1, height: '1px', backgroundColor: 'var(--soft-beige)' }} />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn}
              className="btn-border"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.6rem',
                backgroundColor: '#fff',
                color: 'var(--charcoal)',
                borderStyle: 'solid',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span>Sign in with Google</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 2rem 4rem' }}>
      {/* Header Row */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '2px solid var(--pencil-border)',
        paddingBottom: '1.5rem',
        marginBottom: '2.5rem'
      }}>
        <div>
          <span className="eyebrow" style={{ display: 'block' }}>Mudra Tailor Studio Control</span>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', fontWeight: 300, color: 'var(--charcoal)' }}>
            Admin Dashboard
          </h1>
          <span style={{ fontSize: '0.75rem', color: 'var(--pencil-gray)' }}>Session Active (Authorized Studio Manager)</span>
        </div>
        <button onClick={handleLogout} className="btn-border" style={{ borderStyle: 'dashed', padding: '0.6rem 1.4rem' }}>
          <span>Sign Out</span>
        </button>
      </div>

      {/* Real-time Database Sync Error Banner */}
      {syncError && (
        <div
          style={{
            marginBottom: '1.5rem',
            padding: '1rem 1.25rem',
            backgroundColor: '#FDEDEC',
            border: '2px solid #E74C3C',
            borderRadius: '8px',
            color: '#922B21',
            fontSize: '0.85rem',
            lineHeight: 1.5,
          }}
        >
          <strong>Database Sync Warning:</strong> {syncError}
        </div>
      )}

      {/* Tab Selectors */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <button
          className={`filter-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
          style={{ padding: '0.6rem 1.8rem', borderRadius: '30px', position: 'relative' }}
        >
          Orders ({orders.length})
          {orders.filter(o => o.status === 'pending_verification').length > 0 && (
            <span style={{
              position: 'absolute', top: '-6px', right: '-6px',
              width: '18px', height: '18px', borderRadius: '50%',
              backgroundColor: '#E67E22', color: '#fff',
              fontSize: '0.65rem', fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              {orders.filter(o => o.status === 'pending_verification').length}
            </span>
          )}
        </button>
        <button
          className={`filter-btn ${activeTab === 'inquiries' ? 'active' : ''}`}
          onClick={() => setActiveTab('inquiries')}
          style={{ padding: '0.6rem 1.8rem', borderRadius: '30px' }}
        >
          Inbox Inquiries ({inquiries.length})
        </button>
        <button
          className={`filter-btn ${activeTab === 'catalog' ? 'active' : ''}`}
          onClick={() => setActiveTab('catalog')}
          style={{ padding: '0.6rem 1.8rem', borderRadius: '30px' }}
        >
          Catalog Manager ({artworks.length})
        </button>
      </div>

      {/* TAB 0: ORDERS */}
      {activeTab === 'orders' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Action Toolbar & Revenue Summary Bar */}
          <div className="sketch-border" style={{
            padding: '1.2rem 1.5rem',
            backgroundColor: 'var(--paper-bg-dark)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--pencil-gray)', display: 'block' }}>Confirmed Revenue</span>
                <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', color: '#27AE60' }}>
                  ₹{orders.filter(o => o.status === 'confirmed').reduce((sum, o) => sum + o.amount, 0).toLocaleString('en-IN')}
                </strong>
              </div>
              <div style={{ borderLeft: '1px solid var(--pencil-border)', paddingLeft: '1.5rem' }}>
                <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--pencil-gray)', display: 'block' }}>Total Orders</span>
                <strong style={{ fontSize: '1.1rem', color: 'var(--charcoal)' }}>{orders.length}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={exportOrdersToCSV}
                className="btn-border"
                style={{ fontSize: '0.78rem', padding: '0.5rem 1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <FileSpreadsheet size={15} /> <span>Export Excel (CSV)</span>
              </button>
              <button
                type="button"
                onClick={cleanupOldOrders}
                className="btn-border"
                style={{ fontSize: '0.78rem', padding: '0.5rem 1rem', borderStyle: 'dashed', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <Trash2 size={15} /> <span>Clean Orders (&gt;30 Days)</span>
              </button>
            </div>
          </div>
          {/* Search & Status Filter Bar */}
          <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: `All (${orders.length})` },
                { id: 'pending_verification', label: `Pending (${orders.filter(o => o.status === 'pending_verification').length})` },
                { id: 'confirmed', label: `Confirmed (${orders.filter(o => o.status === 'confirmed').length})` },
                { id: 'rejected', label: `Rejected (${orders.filter(o => o.status === 'rejected').length})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOrderStatusFilter(f.id as typeof orderStatusFilter)}
                  className={`filter-btn ${orderStatusFilter === f.id ? 'active' : ''}`}
                  style={{ padding: '0.38rem 1rem', fontSize: '0.72rem', borderRadius: '999px' }}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Search Order ID, name, email, or UTR…"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              style={{
                minWidth: '240px',
                padding: '0.45rem 0.9rem',
                fontSize: '0.8rem',
                border: '1.5px solid var(--pencil-border)',
                borderRadius: '999px',
                backgroundColor: 'var(--paper-bg)',
                color: 'var(--charcoal)',
                outline: 'none',
              }}
            />
          </div>

          {(() => {
            const q = orderSearch.trim().toLowerCase();
            const visibleOrders = orders.filter((o) => {
              if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
              if (!q) return true;
              return (
                (o.orderId || '').toLowerCase().includes(q) ||
                (o.customerName || '').toLowerCase().includes(q) ||
                (o.customerEmail || '').toLowerCase().includes(q) ||
                (o.utrReference || '').toLowerCase().includes(q)
              );
            });
            if (visibleOrders.length === 0) {
              return (
                <div className="sketch-border" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--pencil-gray)' }}>
                  {orders.length === 0
                    ? 'No orders yet. They appear when customers complete the payment form.'
                    : 'No orders match your current search or filter.'}
                </div>
              );
            }
            return visibleOrders.map((order) => {
              const isPending = order.status === 'pending_verification';
              const isConfirmed = order.status === 'confirmed';
              const statusColor = isPending ? '#E67E22' : isConfirmed ? '#27AE60' : '#E74C3C';
              const statusBg = isPending ? '#FEF3E2' : isConfirmed ? '#E9F7EF' : '#FDEDEC';
              const statusIcon = isPending ? <Clock size={14} /> : isConfirmed ? <CheckCircle size={14} /> : <XCircle size={14} />;
              const statusText = isPending ? 'Pending Verification' : isConfirmed ? 'Confirmed' : 'Rejected';

              return (
                <OrderCard
                  key={order.id || order.orderId}
                  order={order}
                  statusColor={statusColor}
                  statusBg={statusBg}
                  statusIcon={statusIcon}
                  statusText={statusText}
                  isPending={isPending}
                  isConfirmed={isConfirmed}
                  onAccept={() => acceptOrder(order)}
                  onReject={(note) => rejectOrder(order, note)}
                  onPrint={() => printReceipt(order)}
                  onZoomImage={(url) => setZoomImageUrl(url)}
                />
              );
            });
          })()}
        </div>
      )}

      {/* TAB 1: INBOX INQUIRIES */}
      {activeTab === 'inquiries' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {inquiries.length === 0 ? (
            <div className="sketch-border" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--pencil-gray)' }}>
              No inquiries yet. They'll appear here when visitors fill the contact or commission form.
            </div>
          ) : (
            inquiries.map((inq) => (
              <div
                key={inq.id}
                className="sketch-border"
                style={{
                  backgroundColor: inq.status === 'resolved' ? 'var(--paper-bg-dark)' : 'var(--paper-bg)',
                  padding: '2rem',
                  opacity: inq.status === 'resolved' ? 0.75 : 1,
                  borderWidth: inq.status === 'resolved' ? '1.5px' : '2px',
                  display: 'grid',
                  gridTemplateColumns: '1fr 280px',
                  gap: '2rem',
                  alignItems: 'start'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.6rem' }}>
                    <span style={{
                      fontSize: '0.68rem',
                      letterSpacing: '0.1em',
                      backgroundColor: 'var(--pencil-border)',
                      color: 'var(--paper-bg)',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '4px',
                      textTransform: 'uppercase',
                      fontWeight: 700
                    }}>
                      {inq.subject}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--pencil-gray)' }}>
                      Received: {inq.date}
                    </span>
                  </div>

                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', color: 'var(--charcoal)', marginBottom: '1rem' }}>
                    From: {inq.name}
                  </h3>

                  <p style={{
                    fontSize: '0.9rem',
                    lineHeight: '1.65',
                    color: 'var(--charcoal)',
                    whiteSpace: 'pre-line',
                    backgroundColor: 'var(--paper-bg-dark)',
                    padding: '1.2rem',
                    borderLeft: '3px solid var(--pencil-border)'
                  }}>
                    {inq.message}
                  </p>

                  {safeImageUrl(inq.refImage) && (
                    <div style={{ marginTop: '1.2rem' }}>
                      <strong style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--pencil-gray)', marginBottom: '0.5rem' }}>
                        Uploaded Reference Image:
                      </strong>
                      <div className="sketch-border" style={{ display: 'inline-block', padding: '0.4rem', backgroundColor: 'var(--paper-bg-dark)' }}>
                        <button
                          type="button"
                          onClick={() => setZoomImageUrl(safeImageUrl(inq.refImage) || null)}
                          style={{ background: 'none', border: 'none', padding: 0, cursor: 'zoom-in', display: 'block' }}
                        >
                          <img
                            src={safeImageUrl(inq.refImage)}
                            alt="Reference preview"
                            style={{ maxWidth: '280px', maxHeight: '200px', display: 'block', borderRadius: '4px' }}
                          />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="sketch-border-sm" style={{
                  padding: '1.2rem',
                  backgroundColor: 'var(--paper-bg-dark)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  fontSize: '0.82rem'
                }}>
                  <strong style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--pencil-gray)' }}>
                    Client Details
                  </strong>
                  <div>
                    <span style={{ display: 'block', color: 'var(--pencil-gray)' }}>Email</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <a href={`mailto:${inq.email}`} style={{ color: 'var(--charcoal)', fontWeight: 600, textDecoration: 'underline' }}>{inq.email}</a>
                      <button
                        type="button"
                        onClick={(e) => {
                          const btn = e.currentTarget;
                          navigator.clipboard.writeText(inq.email)
                            .then(() => {
                              btn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:3px;"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Copied!</span>`;
                              setTimeout(() => {
                                btn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:3px;"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy</span>`;
                              }, 2000);
                            })
                            .catch(() => {
                              alert(`Email: ${inq.email}`);
                            });
                        }}
                        style={{
                          background: 'none',
                          border: '1px solid var(--pencil-border)',
                          borderRadius: '4px',
                          padding: '0.15rem 0.5rem',
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                          color: 'var(--charcoal)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.2rem'
                        }}
                      >
                        <Copy size={12} /> Copy
                      </button>
                    </div>
                  </div>
                  <div>
                    <span style={{ display: 'block', color: 'var(--pencil-gray)' }}>Phone/WhatsApp</span>
                    {inq.phone ? (
                      <a href={`https://wa.me/${inq.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" style={{ color: 'var(--charcoal)', fontWeight: 600, textDecoration: 'underline' }}>{inq.phone}</a>
                    ) : (
                      <span style={{ color: 'var(--pencil-gray)' }}>Not Provided</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    {confirmDeleteInqId === inq.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => { deleteInquiry(inq.id); setConfirmDeleteInqId(null); }}
                          className="btn-border"
                          style={{ padding: '0.4rem 1rem', fontSize: '0.62rem', backgroundColor: '#D9534F', color: '#fff', border: '1.5px solid #D9534F', flex: 1 }}
                        >
                          <span>Confirm</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteInqId(null)}
                          className="btn-border"
                          style={{ padding: '0.4rem 1rem', fontSize: '0.62rem', flex: 1 }}
                        >
                          <span>Cancel</span>
                        </button>
                      </>
                    ) : (
                      <>
                        {inq.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={() => resolveInquiry(inq.id)}
                            className="btn-border"
                            style={{ padding: '0.4rem 1rem', fontSize: '0.62rem', flex: 1 }}
                          >
                            <span>Resolve</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteInqId(inq.id)}
                          className="btn-border"
                          style={{ padding: '0.4rem 1rem', fontSize: '0.62rem', borderStyle: 'dashed', flex: 1 }}
                        >
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: CATALOG MANAGER */}
      {activeTab === 'catalog' && (
        <div style={{ display: 'grid', gridTemplateColumns: '400px 1fr', gap: '4rem', alignItems: 'start' }}>
          {/* Add / Edit Form */}
          <div className="sketch-border" style={{ padding: '2rem', backgroundColor: 'var(--paper-bg)' }}>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--charcoal)' }}>
              {editingId !== null ? 'Edit Catalog Entry' : 'Add New Artwork'}
            </h3>

            <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div className="form-field">
                <label htmlFor="art-title">Title</label>
                <input type="text" id="art-title" value={title} onChange={e => setTitle(e.target.value)} required />
              </div>

              <div className="form-field">
                <label htmlFor="art-category">Category</label>
                <select id="art-category" value={category} onChange={e => setCategory(e.target.value)}>
                  <option value="paintings">Paintings</option>
                  <option value="portraits">Portraits</option>
                  <option value="sketches">Pencil Sketches</option>
                  <option value="custom">Custom Paintings</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="art-medium">Medium &amp; Info (e.g. Oil on Canvas · 90x120cm)</label>
                <input
                  type="text"
                  id="art-medium"
                  placeholder="Charcoal on Card · 50×60cm"
                  value={medium}
                  onChange={e => setMedium(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="art-desc">Description</label>
                <textarea
                  id="art-desc"
                  placeholder="Detailing shadow cast, sienna highlights, or client specifications..."
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                  style={{ minHeight: '80px' }}
                />
              </div>

              <div className="form-field">
                <label htmlFor="art-image">Image Path (relative to public folder)</label>
                <input
                  type="text"
                  id="art-image"
                  placeholder="/images/art-6.png"
                  value={imagePath}
                  onChange={e => setImagePath(e.target.value)}
                />
                <span style={{ fontSize: '0.68rem', color: 'var(--pencil-gray)', display: 'block', marginTop: '0.2rem' }}>
                  Drop your image inside <strong>public/images/</strong> first, then reference it as <code>/images/filename.jpg</code>.
                </span>
              </div>

              <div className="form-field">
                <label htmlFor="art-price">Selling Price (₹) — leave blank if not for sale</label>
                <input
                  type="number"
                  id="art-price"
                  placeholder="e.g. 25000"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  min="0"
                />
                <span style={{ fontSize: '0.68rem', color: 'var(--pencil-gray)', display: 'block', marginTop: '0.2rem' }}>
                  If set, a <strong>Buy Now</strong> button will appear on the Gallery for this artwork.
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', margin: '0.5rem 0' }}>
                <input
                  type="checkbox"
                  id="art-featured"
                  checked={featured}
                  onChange={e => setFeatured(e.target.checked)}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <label htmlFor="art-featured" style={{ margin: 0, cursor: 'pointer' }}>Feature on Home Page</label>
              </div>

              <div style={{ display: 'flex', gap: '0.8rem', marginTop: '0.5rem' }}>
                <button type="submit" className="btn-border" style={{ flex: 1 }}>
                  <span>{editingId !== null ? 'Save Changes' : 'Publish Artwork'}</span>
                </button>
                {editingId !== null && (
                  <button type="button" onClick={handleCancelEdit} className="btn-border" style={{ borderStyle: 'dashed' }}>
                    <span>Cancel</span>
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Current Artworks Catalog Table */}
          <div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--charcoal)' }}>
              Published Portfolio items ({artworks.length})
            </h3>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              maxHeight: '75vh',
              overflowY: 'auto',
              paddingRight: '0.5rem'
            }}>
              {artworks.map((art) => (
                <div
                  key={art.id}
                  className="sketch-border-sm"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '70px 1fr 150px',
                    gap: '1.5rem',
                    padding: '1rem',
                    alignItems: 'center',
                    backgroundColor: 'var(--paper-bg)'
                  }}
                >
                  <div style={{
                    width: '70px', height: '70px',
                    backgroundColor: 'var(--paper-bg-dark)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    overflow: 'hidden',
                  }} className="sketch-border-sm">
                    {art.image ? (
                      <img src={art.image} alt={art.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ fontSize: '0.62rem', color: 'var(--pencil-gray)', textAlign: 'center' }}>No Img</span>
                    )}
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                      <strong style={{ fontSize: '1.1rem', color: 'var(--charcoal)' }}>{art.title}</strong>
                      {art.featured && (
                        <span style={{
                          fontSize: '0.55rem', backgroundColor: '#7A4D2B', color: '#fff',
                          padding: '0.1rem 0.4rem', borderRadius: '3px',
                          textTransform: 'uppercase', fontWeight: 700
                        }}>
                          Featured
                        </span>
                      )}
                    </div>
                    <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--pencil-gray)' }}>
                      Category: {art.category} · {art.medium}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => handleEditClick(art)}
                      className="btn-border"
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.62rem' }}
                    >
                      <span>Edit</span>
                    </button>
                    {confirmDeleteArtId === art.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => { deleteArtwork(art.id); setConfirmDeleteArtId(null); }}
                          className="btn-border"
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.62rem', backgroundColor: '#D9534F', color: '#fff', border: '1.5px solid #D9534F' }}
                        >
                          <span>Confirm</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteArtId(null)}
                          className="btn-border"
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.62rem' }}
                        >
                          <span>Cancel</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteArtId(art.id)}
                        className="btn-border"
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.62rem', borderStyle: 'dashed' }}
                      >
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Zoom Image Modal */}
      {zoomImageUrl && (
        <ImageZoomModal url={zoomImageUrl} onClose={() => setZoomImageUrl(null)} />
      )}
    </div>
  );
}

// ─── HD IMAGE ZOOM MODAL COMPONENT ─────────────────────────────────────────
function ImageZoomModal({ url, onClose }: { url: string; onClose: () => void }) {
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);

  const safeUrl = safeImageUrl(url);

  const openHDInNewTab = () => {
    if (!safeUrl) return;
    const win = window.open('', '_blank');
    if (!win) return;
    win.opener = null;
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Mudra Tailor — Reference Image HD</title>
          <style>
            body { margin: 0; background: #0c0c0e; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; font-family: system-ui, sans-serif; padding: 20px; box-sizing: border-box; }
            .toolbar { position: fixed; top: 15px; background: rgba(30,30,30,0.85); padding: 8px 18px; border-radius: 30px; font-size: 13px; color: #ddd; border: 1px solid rgba(255,255,255,0.1); z-index: 10; backdrop-filter: blur(8px); }
            img { max-width: 100%; height: auto; border-radius: 6px; box-shadow: 0 12px 40px rgba(0,0,0,0.8); display: block; margin-top: 50px; }
          </style>
        </head>
        <body>
          <div class="toolbar">Mudra Tailor Studio — Full Resolution Reference Image</div>
          <img src="${escapeHtml(safeUrl)}" alt="Full Resolution Reference Image" />
        </body>
      </html>
    `);
    win.document.close();
  };

  const downloadImage = () => {
    if (!safeUrl) return;
    const link = document.createElement('a');
    link.href = safeUrl;
    link.download = `mudra_reference_image_${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        backgroundColor: 'rgba(15, 15, 15, 0.92)',
        backdropFilter: 'blur(10px)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        zIndex: 99999, padding: '1.5rem'
      }}
    >
      {/* Top Controls Toolbar */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          display: 'flex', alignItems: 'center', gap: '0.8rem',
          backgroundColor: 'rgba(30, 30, 30, 0.92)', border: '1px solid rgba(255,255,255,0.18)',
          padding: '0.6rem 1.4rem', borderRadius: '30px', marginBottom: '1.2rem',
          color: '#fff', fontSize: '0.8rem', flexWrap: 'wrap', justifyContent: 'center',
          boxShadow: '0 8px 24px rgba(0,0,0,0.5)'
        }}
      >
        <button
          type="button"
          onClick={() => setScale(s => Math.min(s + 0.25, 3.5))}
          style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <ZoomIn size={15} /> <span>Zoom In</span>
        </button>
        <button
          type="button"
          onClick={() => setScale(s => Math.max(s - 0.25, 0.5))}
          style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <ZoomOut size={15} /> <span>Zoom Out</span>
        </button>
        <button
          type="button"
          onClick={() => setRotation(r => (r + 90) % 360)}
          style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <RotateCw size={15} /> <span>Rotate</span>
        </button>

        <span style={{ opacity: 0.3 }}>|</span>

        <button
          type="button"
          onClick={openHDInNewTab}
          style={{ background: 'none', border: 'none', color: '#64B5F6', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <ExternalLink size={15} /> <span>Open HD in New Tab</span>
        </button>
        <button
          type="button"
          onClick={downloadImage}
          style={{ background: 'none', border: 'none', color: '#81C784', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <Download size={15} /> <span>Download HD</span>
        </button>

        <span style={{ opacity: 0.3 }}>|</span>

        <button
          type="button"
          onClick={onClose}
          style={{ background: 'none', border: 'none', color: '#FF8A80', cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <X size={17} /> <span>Close</span>
        </button>
      </div>

      {/* Image Container */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '90vw', maxHeight: '80vh', overflow: 'auto',
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}
      >
        <img
          src={safeUrl}
          alt="Reference Preview HD"
          style={{
            maxWidth: '100%', maxHeight: '80vh',
            transform: `scale(${scale}) rotate(${rotation}deg)`,
            transition: 'transform 0.2s ease-out',
            objectFit: 'contain', display: 'block',
            borderRadius: '6px', boxShadow: '0 12px 40px rgba(0,0,0,0.8)',
            imageRendering: 'crisp-edges'
          }}
        />
      </div>
    </div>
  );
}

// ─── ORDER CARD COMPONENT ───────────────────────────────────────────────────
interface OrderCardProps {
  order: { id: string; orderId: string; customerName: string; customerEmail: string; customerPhone: string; amount: number; description: string; utrReference: string; status: string; adminNote: string; date: string; refImage?: string; };
  statusColor: string; statusBg: string; statusIcon: React.ReactNode; statusText: string;
  isPending: boolean; isConfirmed: boolean;
  onAccept: () => void;
  onReject: (note: string) => void;
  onPrint: () => void;
  onZoomImage: (url: string) => void;
}

function OrderCard({ order, statusColor, statusBg, statusIcon, statusText, isPending, isConfirmed, onAccept, onReject, onPrint, onZoomImage }: OrderCardProps) {
  const [rejectNote, setRejectNote] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  // refImage is saved directly on the order document by Payment.tsx
  const refImage = safeImageUrl(order.refImage);

  return (
    <div className="sketch-border" style={{ padding: '1.8rem', backgroundColor: 'var(--paper-bg)' }}>
      {/* Top row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--pencil-gray)', display: 'block' }}>Order ID</span>
          <span style={{ fontFamily: 'monospace', fontSize: '1.3rem', fontWeight: 700, color: 'var(--charcoal)' }}>{order.orderId}</span>
          <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--pencil-gray)', marginTop: '0.2rem' }}>{order.date}</span>
        </div>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
          backgroundColor: statusBg, color: statusColor,
          padding: '0.4rem 1rem', borderRadius: '30px', fontSize: '0.78rem', fontWeight: 700
        }}>
          {statusIcon} {statusText}
        </div>
      </div>

      {/* Details grid */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: '1rem', padding: '1rem', backgroundColor: 'var(--paper-bg-dark)',
        marginBottom: '1.2rem', fontSize: '0.82rem'
      }}>
        <div>
          <span style={{ display: 'block', color: 'var(--pencil-gray)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Customer</span>
          <strong>{order.customerName}</strong>
        </div>
        <div>
          <span style={{ display: 'block', color: 'var(--pencil-gray)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Amount Paid</span>
          <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: 'var(--charcoal)' }}>₹{order.amount.toLocaleString('en-IN')}</strong>
        </div>
        <div>
          <span style={{ display: 'block', color: 'var(--pencil-gray)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Email</span>
          <a href={`mailto:${order.customerEmail}`} style={{ color: 'var(--charcoal)', textDecoration: 'underline' }}>{order.customerEmail}</a>
        </div>
        <div>
          <span style={{ display: 'block', color: 'var(--pencil-gray)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>WhatsApp</span>
          {order.customerPhone ? (
            <a href={`https://wa.me/${order.customerPhone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" style={{ color: 'var(--charcoal)', textDecoration: 'underline' }}>{order.customerPhone}</a>
          ) : (
            <span style={{ color: 'var(--pencil-gray)' }}>Not Provided</span>
          )}
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <span style={{ display: 'block', color: 'var(--pencil-gray)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>For</span>
          <strong>{order.description}</strong>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <span style={{ display: 'block', color: 'var(--pencil-gray)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>UTR / Transaction Reference</span>
          <span style={{ fontFamily: 'monospace', fontSize: '0.95rem', color: '#E67E22', fontWeight: 700 }}>{order.utrReference}</span>
          <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--pencil-gray)', marginTop: '0.2rem' }}>
            Search this UTR in your UPI app to verify the payment.
          </span>
        </div>
      </div>

      {/* Uploaded Reference Image if available */}
      {refImage && (
        <div style={{ marginTop: '1.2rem', marginBottom: '1.2rem' }}>
          <strong style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--pencil-gray)', marginBottom: '0.5rem' }}>
            Uploaded Reference Image:
          </strong>
          <div className="sketch-border" style={{ display: 'inline-block', padding: '0.4rem', backgroundColor: 'var(--paper-bg-dark)' }}>
            <button
              type="button"
              onClick={() => onZoomImage(refImage)}
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'zoom-in', display: 'block' }}
            >
              <img
                src={refImage}
                alt="Reference preview"
                style={{ maxWidth: '280px', maxHeight: '200px', display: 'block', borderRadius: '4px' }}
              />
            </button>
          </div>
        </div>
      )}

      {/* Admin note if rejected */}
      {order.status === 'rejected' && order.adminNote && (
        <p style={{ fontSize: '0.82rem', color: '#E74C3C', borderLeft: '3px solid #E74C3C', paddingLeft: '0.8rem', marginBottom: '1rem' }}>
          <strong>Rejection note:</strong> {order.adminNote}
        </p>
      )}

      {/* Action Buttons */}
      {isPending && !showRejectForm && (
        <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onAccept}
            className="btn-border"
            style={{ padding: '0.5rem 1.5rem', fontSize: '0.8rem', backgroundColor: '#27AE60', color: '#fff', border: '2px solid #27AE60', flex: 1, minWidth: '140px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
          >
            <Check size={15} /> <span>Accept Payment</span>
          </button>
          <button
            type="button"
            onClick={() => setShowRejectForm(true)}
            className="btn-border"
            style={{ padding: '0.5rem 1.5rem', fontSize: '0.8rem', borderStyle: 'dashed', flex: 1, minWidth: '140px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
          >
            <X size={15} /> <span>Reject Payment</span>
          </button>
        </div>
      )}

      {/* Reject form */}
      {isPending && showRejectForm && (
        <div className="sketch-border-sm" style={{ padding: '1rem', backgroundColor: 'var(--paper-bg-dark)' }}>
          <div className="form-field" style={{ marginBottom: '0.8rem' }}>
            <label style={{ fontSize: '0.78rem' }}>Reason for rejection (customer will see this)</label>
            <input
              type="text"
              placeholder="e.g. Payment not received. Please check the amount and UPI ID."
              value={rejectNote}
              onChange={e => setRejectNote(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', gap: '0.8rem' }}>
            <button
              type="button"
              onClick={() => { if (rejectNote.trim()) { onReject(rejectNote); setShowRejectForm(false); } }}
              className="btn-border"
              style={{ fontSize: '0.78rem', backgroundColor: '#E74C3C', color: '#fff', border: '2px solid #E74C3C', flex: 1 }}
            >
              <span>Confirm Rejection</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRejectForm(false)}
              className="btn-border"
              style={{ fontSize: '0.78rem', borderStyle: 'dashed' }}
            >
              <span>Cancel</span>
            </button>
          </div>
        </div>
      )}

      {isConfirmed && (
        <button type="button" onClick={onPrint} className="btn-border" style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <Printer size={15} /> <span>Print / Download Receipt</span>
        </button>
      )}
    </div>
  );
}
