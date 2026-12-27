import { auth, db } from './firebase';
import { doc, setDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { safeImageUrl } from './security';

export type OrderStatus =
  | 'pending_verification'
  | 'confirmed'
  | 'payment_received'
  | 'in_progress'
  | 'dispatched'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export interface SavedOrder {
  id: string;
  orderId: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  amount: number;
  description: string;
  utrReference: string;
  upiId: string;
  refImage?: string;
  status: OrderStatus;
  adminNote?: string;
  date: string;
  createdAt: number;
  updatedAt?: number;
}

const LOCAL_STORAGE_KEY = 'mudra_saved_orders';

function normalizeOrder(o: Partial<SavedOrder>): SavedOrder | null {
  const key = (o.orderId || o.id || '').trim();
  if (!key) return null;
  return {
    ...(o as SavedOrder),
    id: (o.id || key).trim(),
    orderId: (o.orderId || key).trim(),
    customerEmail: (o.customerEmail || '').trim().toLowerCase(),
    customerName: (o.customerName || '').trim(),
    customerPhone: (o.customerPhone || '').trim(),
    utrReference: (o.utrReference || '').trim(),
    status: (o.status || 'pending_verification') as OrderStatus,
    adminNote: o.adminNote || '',
    createdAt: o.createdAt || Date.now(),
  };
}

export function getLocalOrders(): SavedOrder[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeOrder).filter((o): o is SavedOrder => o !== null);
  } catch (err) {
    console.warn('Failed to read orders from localStorage:', err);
    return [];
  }
}

export function saveLocalOrder(order: SavedOrder) {
  try {
    const normalized = normalizeOrder(order);
    if (!normalized) return;
    const orders = getLocalOrders();
    const existingIndex = orders.findIndex(
      (o) => o.orderId === normalized.orderId || o.id === normalized.id
    );
    if (existingIndex >= 0) {
      orders[existingIndex] = { ...orders[existingIndex], ...normalized };
    } else {
      orders.unshift(normalized);
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(orders.slice(0, 100)));
  } catch (err) {
    console.warn('Failed to persist order to localStorage:', err);
  }
}

export function updateLocalOrderStatus(orderKey: string, updates: Partial<SavedOrder>) {
  if (!orderKey) return;
  try {
    const orders = getLocalOrders();
    const idx = orders.findIndex((o) => o.orderId === orderKey || o.id === orderKey);
    if (idx >= 0) {
      orders[idx] = { ...orders[idx], ...updates, updatedAt: Date.now() };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(orders));
    }
  } catch (err) {
    console.warn('Failed to update local order status:', err);
  }
}

export function deleteLocalOrder(orderKey: string) {
  if (!orderKey) return;
  try {
    const orders = getLocalOrders().filter(
      (o) => o.orderId !== orderKey && o.id !== orderKey
    );
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(orders));
  } catch (err) {
    console.warn('Failed to delete local order:', err);
  }
}

/**
 * Saves order to Firestore (primary source of truth) and caches locally.
 * Returns `syncedToCloud` accurately so callers never pretend a failed DB write succeeded.
 */
export async function submitOrder(
  order: Omit<SavedOrder, 'id'> & { id?: string }
): Promise<{ success: boolean; orderId: string; syncedToCloud: boolean; error?: string }> {
  if (!Number.isFinite(order.amount) || order.amount <= 0) {
    throw new Error('Invalid order amount.');
  }

  const cleanOrderId = order.orderId.trim().toUpperCase();
  const cleanRefImage = safeImageUrl(order.refImage);
  const sanitizedOrder: SavedOrder = {
    ...order,
    id: cleanOrderId,
    orderId: cleanOrderId,
    customerName: order.customerName.trim(),
    customerEmail: order.customerEmail.trim().toLowerCase(),
    customerPhone: order.customerPhone.trim(),
    utrReference: order.utrReference.trim(),
    status: 'pending_verification',
    adminNote: '',
    refImage: cleanRefImage && cleanRefImage.length < 900000 ? cleanRefImage : '',
    updatedAt: Date.now(),
  };

  // 1. Save to Firestore FIRST as primary source of truth
  let syncedToCloud = false;
  let errorMessage: string | undefined;

  try {
    await setDoc(doc(db, 'orders', sanitizedOrder.orderId), sanitizedOrder);
    syncedToCloud = true;
  } catch (firestoreErr) {
    console.warn('Firestore direct write failed, attempting stripped payload:', firestoreErr);
    try {
      await setDoc(doc(db, 'orders', sanitizedOrder.orderId), {
        ...sanitizedOrder,
        refImage: '',
      });
      syncedToCloud = true;
    } catch (fallbackErr) {
      const msg = fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
      console.error('Firestore write failed completely:', fallbackErr);
      errorMessage = msg;
    }
  }

  // 2. Keep a local cache copy on this device
  saveLocalOrder(sanitizedOrder);

  // 3. Send email notification to artist via Web3Forms (non-blocking)
  try {
    const form = new FormData();
    form.append('access_key', 'e69bb37d-2b7e-4b6c-8e01-1b913be21712');
    form.append('name', sanitizedOrder.customerName);
    form.append('email', sanitizedOrder.customerEmail);
    form.append(
      'subject',
      `🎨 New Order [${sanitizedOrder.orderId}] Received — ₹${sanitizedOrder.amount.toLocaleString('en-IN')}`
    );
    form.append(
      'message',
      `ORDER DETAILS:\n` +
        `Order ID: ${sanitizedOrder.orderId}\n` +
        `Amount: ₹${sanitizedOrder.amount.toLocaleString('en-IN')}\n` +
        `UTR / Reference: ${sanitizedOrder.utrReference}\n` +
        `Customer Name: ${sanitizedOrder.customerName}\n` +
        `Customer Email: ${sanitizedOrder.customerEmail}\n` +
        `Customer Phone: ${sanitizedOrder.customerPhone}\n` +
        `Description: ${sanitizedOrder.description}\n` +
        `Cloud DB Synced: ${syncedToCloud ? 'YES' : 'NO (Check Firestore Rules!)'}\n` +
        `Date: ${sanitizedOrder.date}`
    );
    fetch('https://api.web3forms.com/submit', { method: 'POST', body: form }).catch((e) =>
      console.warn('Web3Forms notification error:', e)
    );
  } catch (emailErr) {
    console.warn('Could not dispatch order notification email:', emailErr);
  }

  return {
    success: true,
    orderId: sanitizedOrder.orderId,
    syncedToCloud,
    error: errorMessage,
  };
}

/**
 * Searches order by Order ID and verifies email (checking Firestore first, with fallback to local storage).
 */
export async function trackOrder(orderId: string, email: string): Promise<SavedOrder | null> {
  const cleanOrderId = orderId.trim().toUpperCase();
  const cleanEmail = email.trim().toLowerCase();

  // 1. Try Firestore direct doc lookup
  try {
    const docSnap = await getDoc(doc(db, 'orders', cleanOrderId));
    if (docSnap.exists()) {
      const data = docSnap.data() as SavedOrder;
      if ((data.customerEmail || '').trim().toLowerCase() === cleanEmail) {
        return { ...data, id: docSnap.id, orderId: data.orderId || docSnap.id };
      }
    }

    // Fallback Firestore query lookup (scoped to current user to satisfy security rules)
    if (auth.currentUser) {
      const q = query(
        collection(db, 'orders'),
        where('userId', '==', auth.currentUser.uid),
        where('orderId', '==', cleanOrderId)
      );
      const qSnap = await getDocs(q);
      if (!qSnap.empty) {
        const match = qSnap.docs
          .map((d) => ({ ...d.data(), id: d.id } as SavedOrder))
          .find((o) => (o.customerEmail || '').trim().toLowerCase() === cleanEmail);
        if (match) return match;
      }
    }
  } catch (firestoreErr) {
    console.warn('Firestore fetch error during order tracking:', firestoreErr);
  }

  // 2. Fallback to LocalStorage (only same browser if Firestore was unreachable)
  const localList = getLocalOrders();
  const localMatch = localList.find(
    (o) =>
      o.orderId.toUpperCase() === cleanOrderId &&
      (o.customerEmail || '').trim().toLowerCase() === cleanEmail
  );

  return localMatch || null;
}

/**
 * Loads ONLY the orders belonging to the signed-in user (private, no Order ID leak).
 */
export async function getUserOrders(userId: string): Promise<SavedOrder[]> {
  if (!userId) return [];
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', userId));
    const snap = await getDocs(q);
    const list = snap.docs
      .map((d) => {
        const data = d.data() as SavedOrder;
        return { ...data, id: d.id, orderId: data.orderId || d.id };
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return list;
  } catch (err) {
    console.error('Failed to fetch user orders:', err);
    return getLocalOrders()
      .filter((o) => o.userId === userId)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }
}
