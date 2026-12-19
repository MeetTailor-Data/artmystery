import { useState, useEffect, useCallback } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/AuthContext';

const LOCAL_KEY = 'mudra_wishlist';

function readLocalWishlist(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function useWishlist() {
  const { user } = useAuth();
  const [wishlist, setWishlist] = useState<string[]>(() => readLocalWishlist());

  // Sync wishlist with Firestore when signed in
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getDoc(doc(db, 'users', user.uid))
      .then((snap) => {
        if (cancelled) return;
        const remote = snap.exists() && Array.isArray(snap.data()?.wishlist)
          ? (snap.data().wishlist as string[])
          : [];
        const merged = Array.from(new Set([...remote, ...readLocalWishlist()]));
        setWishlist(merged);
        localStorage.setItem(LOCAL_KEY, JSON.stringify(merged));
        if (merged.length !== remote.length) {
          setDoc(doc(db, 'users', user.uid), { wishlist: merged }, { merge: true }).catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  const toggleWishlist = useCallback(
    async (artworkId: string) => {
      setWishlist((prev) => {
        const next = prev.includes(artworkId)
          ? prev.filter((id) => id !== artworkId)
          : [...prev, artworkId];
        localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
        if (user) {
          setDoc(doc(db, 'users', user.uid), { wishlist: next }, { merge: true }).catch(() => {});
        }
        return next;
      });
    },
    [user]
  );

  const isLiked = useCallback((artworkId: string) => wishlist.includes(artworkId), [wishlist]);

  return { wishlist, toggleWishlist, isLiked };
}
