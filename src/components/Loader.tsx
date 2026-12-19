import { useEffect, useState } from 'react';
import { gsap } from 'gsap';

interface Props { onDone: () => void; }

export default function Loader({ onDone }: Props) {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const duration = 900; // Total duration in ms
    const intervalTime = 15;
    const steps = duration / intervalTime;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      const progress = Math.min((currentStep / steps) * 100, 100);
      setPct(Math.floor(progress));

      if (currentStep >= steps) {
        clearInterval(timer);
        gsap.to('#loader', {
          opacity: 0,
          duration: 0.3,
          ease: 'power1.out',
          onComplete: onDone,
        });
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [onDone]);

  return (
    <div id="loader" style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      position: 'fixed',
      inset: 0,
      backgroundColor: 'var(--paper-bg)',
      zIndex: 9999,
    }}>
      <div className="loader-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'relative', width: '140px', height: '140px', marginBottom: '2rem' }}>
          <div className="sketch-border" style={{
            position: 'absolute',
            inset: 0,
            borderWidth: '2.5px',
            borderRadius: '50%',
            animation: 'spin-loader 6s linear infinite',
          }} />
          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: '2.2rem', fontWeight: 600 }}>MT</span>
          </div>
        </div>
        <span className="loader-name" style={{
          fontFamily: "var(--font-serif)",
          fontSize: '3rem',
          fontWeight: 400,
          color: 'var(--charcoal)',
          letterSpacing: '0.12em',
          marginBottom: '0.8rem',
          textAlign: 'center'
        }}>Mudra Tailor</span>
        <span className="loader-pct" style={{
          fontSize: '1.1rem',
          letterSpacing: '0.3em',
          color: 'var(--pencil-gray)',
          fontWeight: 500
        }}>{pct}%</span>
      </div>

      <style>{`
        @keyframes spin-loader {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
