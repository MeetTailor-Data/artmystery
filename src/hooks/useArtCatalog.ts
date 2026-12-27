import { useState, useEffect, useRef } from 'react';
import { db, auth } from '@/lib/firebase';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
} from 'firebase/firestore';

export interface Artwork {
  id: string;
  title: string;
  category: string;
  medium: string;
  desc?: string;
  featured: boolean;
  image?: string;
  price?: number;
  createdAt?: number;
}

const defaultCatalog: Omit<Artwork, 'id'>[] = [
  { title: 'Golden Dusk',              category: 'paintings', medium: 'Oil on Canvas · 90×120cm',        desc: 'An investigation into warm sunset gradients and long tree silhouettes.',    featured: true,  image: '/images/art-1.png', price: 18500 },
  { title: 'The Old Elder',            category: 'portraits', medium: 'Charcoal on Paper · 50×65cm',     desc: 'Detailing textures of age, wisdom, and shadow on handmade paper.',          featured: true,  image: '/images/art-2.png', price: 12000 },
  { title: 'Into the Canopy',          category: 'paintings', medium: 'Acrylic on Canvas · 70×90cm',     desc: 'Layered forest leaves interacting with warm golden rays.',                  featured: true,  image: '/images/art-3.png', price: 15500 },
  { title: 'The Ahmedabad Courtyard',  category: 'custom',    medium: 'Acrylic on Canvas · 80×100cm',    desc: 'Commissioned structural study of a heritage house.',                        featured: true,  image: '/images/art-4.png', price: 22000 },
  { title: 'Monsoon Memory',           category: 'paintings', medium: 'Acrylic · 60×60cm',               desc: 'Inspired by early rainfalls in the Gujarat countryside.',                   featured: false, image: '/images/art-5.png', price: 9500 },
  { title: 'Terra Firma',              category: 'paintings', medium: 'Oil on Canvas · 60×87cm',         desc: 'An exploration of solid earth tones and structural ground layering.',       featured: false, image: '/images/art-1.png', price: 14000 },
  { title: 'Ember Still',              category: 'paintings', medium: 'Oil on Canvas · 60×72cm',         desc: 'Focusing on hot coal shades reacting with shadow boundaries.',              featured: false, image: '/images/art-3.png', price: 11500 },
  { title: 'Warm Shore',               category: 'paintings', medium: 'Watercolour · 50×45cm',           desc: 'Quick landscape study of the Surat coastline under morning haze.',          featured: false, image: '/images/art-5.png', price: 8500 },
  { title: 'Quiet Gaze',               category: 'portraits', medium: 'Graphite on Card · 40×50cm',      desc: 'Soft tonal transitions highlighting emotional stillness.',                   featured: false, image: '/images/art-2.png', price: 7500 },
  { title: 'Sienna Smile',             category: 'portraits', medium: 'Oil on Board · 50×50cm',          desc: 'Combining warm monochromes with heavy palette knife details.',               featured: false, image: '/images/art-2.png', price: 13000 },
  { title: 'The Weaver',               category: 'portraits', medium: 'Charcoal on Paper · 60×80cm',     desc: 'Capturing hand details and weaving loom machinery shadows.',                 featured: false, image: '/images/art-2.png', price: 16500 },
  { title: 'Loom Worker Study',        category: 'portraits', medium: 'Pencil on Paper · 35×45cm',       desc: 'Quick study of textiles and light reflections.',                            featured: false, price: 6500 },
  { title: 'Morning Light Study',      category: 'sketches',  medium: 'Graphite on Paper · 30×42cm',     desc: 'Quick sketch observing the shadow cast by a window frame.',                 featured: false, price: 4500 },
  { title: 'Tangled Vines',            category: 'sketches',  medium: 'Pencil & Ink · 30×30cm',          desc: 'Organic sketch detailing wild branch structures.',                          featured: false, price: 3800 },
  { title: 'Charcoal Still Life',      category: 'sketches',  medium: 'Charcoal on Paper · 45×60cm',     desc: 'Study of pottery, texture, and direct sunlight.',                           featured: false, price: 5200 },
  { title: 'Surat Street Corner',      category: 'sketches',  medium: 'Graphite on Card · 28×38cm',      desc: 'Architectural sketch of a local street corner.',                            featured: false, price: 4800 },
  { title: 'Old Banyan Roots',         category: 'sketches',  medium: 'Ink & Pencil · 40×40cm',          desc: 'Study of overlapping textures and deep shade.',                             featured: false, price: 4200 },
  { title: 'Family Legacy',            category: 'custom',    medium: 'Oil on Canvas · 100×120cm',       desc: 'Commissioned ancestral portrait capturing three generations.',               featured: false, image: '/images/art-4.png', price: 28000 },
  { title: 'Bespoke Abstract Sienna',  category: 'custom',    medium: 'Mixed Media · 120×150cm',         desc: 'Custom wall installation focusing on earth tones.',                         featured: false, image: '/images/art-1.png', price: 35000 },
  { title: 'Heritage Archway',         category: 'custom',    medium: 'Acrylic on Canvas · 90×110cm',    desc: 'Private commission representing ancient architectural detail.',              featured: false, image: '/images/art-4.png', price: 24000 },
];

const initialArtworks: Artwork[] = defaultCatalog.map((art, idx) => ({
  id: `default-${idx + 1}`,
  ...art,
  createdAt: 1000 + idx,
}));

const CATALOG_CACHE_KEY = 'mudra_catalog_cache_v1';

function readCachedCatalog(): Artwork[] {
  try {
    const raw = localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return initialArtworks;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as Artwork[]) : initialArtworks;
  } catch {
    return initialArtworks;
  }
}

export function useArtCatalog() {
  const [artworks, setArtworks] = useState<Artwork[]>(() => readCachedCatalog());
  // Track whether we've seeded + started the real-time listener
  const seededRef = useRef(false);

  useEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;

    let unsub: (() => void) | undefined;
    const artworksRef = collection(db, 'artworks');

    // Start real-time listener immediately (served from IndexedDB cache in 0ms on repeat visits)
    unsub = onSnapshot(
      artworksRef,
      async (snap) => {
        if (!snap.empty) {
          const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Artwork));
          items.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
          setArtworks(items);
          try {
            localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(items));
          } catch {
            // ignore storage quota errors
          }
        } else {
          // Only allow the configured admin to auto-seed an empty catalog
          const allowedAdminEmail = (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim().toLowerCase();
          if (!auth.currentUser || !allowedAdminEmail || auth.currentUser.email?.toLowerCase() !== allowedAdminEmail) {
            return;
          }
          try {
            const check = await getDocs(artworksRef);
            if (check.empty) {
              for (let i = 0; i < defaultCatalog.length; i++) {
                await addDoc(artworksRef, {
                  ...defaultCatalog[i],
                  createdAt: Date.now() + i,
                });
              }
            }
          } catch (err) {
            console.warn('Firestore seeding skipped:', err);
          }
        }
      },
      (err) => {
        console.warn('Firestore snapshot error (using local catalog):', err);
      }
    );

    return () => {
      if (unsub) unsub();
    };
  }, []);

  const addArtwork = async (art: Omit<Artwork, 'id'>) => {
    try {
      await addDoc(collection(db, 'artworks'), { ...art, createdAt: Date.now() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Firestore addDoc failed:', err);
      alert(`Could NOT save artwork to database!\n\nError: ${msg}\n\nChanges would disappear on refresh. Check your Firestore Security Rules.`);
    }
  };

  const updateArtwork = async (id: string, updated: Partial<Artwork>) => {
    try {
      await updateDoc(doc(db, 'artworks', id), updated as Record<string, unknown>);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Firestore updateDoc failed:', err);
      alert(`Could NOT update artwork in database!\n\nError: ${msg}\n\nChanges would disappear on refresh. Check your Firestore Security Rules.`);
    }
  };

  const deleteArtwork = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'artworks', id));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Firestore deleteDoc failed:', err);
      alert(`Could NOT delete artwork from database!\n\nError: ${msg}\n\nCheck your Firestore Security Rules.`);
    }
  };

  return { artworks, addArtwork, updateArtwork, deleteArtwork };
}
