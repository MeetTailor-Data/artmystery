# Mudra Tailor — Contemporary Fine Art Portfolio & Studio Store

A warm, sketchbook-inspired portfolio and commission storefront for **Mudra Tailor** (Surat, Gujarat), built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **GSAP**, and **Firebase**.

## Features

- **Interactive 3D Painting Puzzle (Home Hero):** A playable 3×3 scrambled painting puzzle made of beveled 3D tiles with hover depth explosion, cursor tilt, move counter, hold-to-hint preview, painting switcher, and win state.
- **Panoramic Card Arc Carousel & Grid Gallery:** Circular/elliptical auto-spinning artwork carousel (10 cards per round, scroll-to-spin physics that locks page scrolling, round switcher pills) plus a classic grid view, category filters, lightbox details modal, and wishlist hearts.
- **About Page:** GSAP `ScrollTrigger` masked **line-by-line reveal** animation for the biography, heading, skills, and exhibition history.
- **Bespoke Commissions & Contact:** Step-by-step commission planner (medium, size, frame, reference image upload, 50% advance calculation) and general contact form—both requiring authentication and saved directly to Firestore.
- **UPI Checkout Flow:** Guided checkout with customer detail auto-fill (name, verified email, and saved phone number), QR/UPI ID payment instructions, UTR validation, and cryptographically generated Order IDs.
- **Modern Authentication & My Account Hub (`Login` / `Account`):**
  - Sign in / Create Account with **Email + Password**, **Forgot Password**, and **Google Sign-In**.
  - Persistent sessions (`browserLocalPersistence`) across reloads and tabs.
  - Personal account dashboard with **real-time Orders**, **Inquiries & Messages**, **Wishlist**, **Profile Settings**, printable receipts, and Sign Out.
- **Admin Dashboard (`/#admin`):**
  - Restricted to the configured admin email (`VITE_ADMIN_EMAIL`) and enforced server-side via [firestore.rules](firestore.rules).
  - Real-time **Orders** (search, status filters, accept/reject with database sync warnings, CSV export with formula-injection protection, cleanup >30 days, printable receipts), **Inbox Inquiries**, and **Catalog Manager** (add/edit/delete artworks).
- **Performance & Caching:**
  - Route-level code splitting with `React.lazy` + `Suspense`.
  - Firestore `persistentLocalCache` (IndexedDB, multi-tab) for fast repeat loads.
  - Lightweight cache-first Service Worker (`public/sw.js`) for artwork images in production builds.
- **Studio Chatbot (`AEON`):** Built-in studio assistant answering questions about artworks, mediums, commissions, exhibitions, and contact info without exposing any API keys in client code.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Radix UI, Lucide Icons
- **Animations:** GSAP (`ScrollTrigger`) + CSS 3D transforms
- **Backend / Auth / DB:** Firebase Authentication (Google + Email/Password), Cloud Firestore
- **Security:** `firestore.rules` (owner-scoped orders/inquiries/users, admin-only mutations), HTML escaping for receipt printing, CSV formula-injection neutralization, image URL validation (`src/lib/security.ts`)

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your Firebase project values and admin email:
   ```bash
   cp .env.example .env
   ```

3. **Firebase setup:**
   - Enable **Google** and **Email/Password** under **Firebase Console → Authentication → Sign-in method**.
   - Publish [`firestore.rules`](firestore.rules) under **Firebase Console → Firestore → Rules** (make sure the email inside `isAdmin()` matches your `VITE_ADMIN_EMAIL`).

4. **Run locally:**
   ```bash
   npm run dev
   ```

5. **Build for production:**
   ```bash
   npm run build
   ```

## Admin Access

Open the admin dashboard at `/#admin` (e.g. `http://localhost:5173/#admin`) and sign in with the email configured in `VITE_ADMIN_EMAIL`.

## Project Structure

```text
public/
  images/          # Artwork, QR code, and studio images
  sw.js            # Cache-first image Service Worker (production)
src/
  components/      # ArcCarousel, Hero3DShowcase, Nav, Footer, Chatbot, CommissionPlanner, etc.
  hooks/           # useArtCatalog, useWishlist, use-toast
  lib/             # AuthContext, firebase, orderStore, security, paint, utils
  pages/           # Home, Gallery, About, Services, Customization, Contact, Payment, Login, Account, Admin
firestore.rules    # Cloud Firestore security rules
```

## Pre-Launch Checklist

- Replace placeholder UPI ID (`mudra@upi`) and QR code image (`/images/upi-qr.png`) in `src/pages/Payment.tsx`.
- Replace placeholder WhatsApp number (`+91 99999 99999`) in `src/components/Footer.tsx`, `src/pages/Contact.tsx`, and `src/components/Chatbot.tsx`.
- Ensure `VITE_ADMIN_EMAIL` matches the `isAdmin()` email in `firestore.rules`.
