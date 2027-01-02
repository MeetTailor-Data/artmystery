import { useEffect, useRef } from 'react';

export default function StatsGridCanvas() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    const pointer = { tx: 0, ty: 0, cx: 0, cy: 0 };

    const dust = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 29) % 100) / 100,
      y: ((i * 61) % 100) / 100,
      r: 1 + (i % 3) * 0.8,
      speed: 0.008 + (i % 5) * 0.003,
      phase: i * 0.9,
    }));

    const resize = (): boolean => {
      const nextW = Math.max(1, wrapper.clientWidth || window.innerWidth);
      const nextH = Math.max(1, wrapper.clientHeight || 180);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = Math.round(nextW * nextDpr);
      const nh = Math.round(nextH * nextDpr);
      const changed = nextW !== width || nextH !== height || canvas.width !== nw || canvas.height !== nh;
      width = nextW;
      height = nextH;
      dpr = nextDpr;
      if (changed) {
        canvas.width = nw;
        canvas.height = nh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return changed;
    };

    const renderFrame = (dt: number) => {
      elapsed += dt;
      const t = elapsed;
      pointer.cx += (pointer.tx - pointer.cx) * Math.min(1, dt * 6);
      pointer.cy += (pointer.ty - pointer.cy) * Math.min(1, dt * 6);

      ctx.clearRect(0, 0, width, height);

      const ox = pointer.cx * -12;
      const oy = pointer.cy * -8;
      const step = 42;

      // Subtle parallax drafting grid
      ctx.strokeStyle = 'rgba(58, 58, 58, 0.06)';
      ctx.lineWidth = 1;
      for (let x = (ox % step) - step; x < width + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = (oy % step) - step; y < height + step; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Floating graphite & ochre dust motes
      for (const p of dust) {
        const px = ((p.x + t * p.speed * 0.35) % 1) * width;
        const py = p.y * height + Math.sin(t * 0.9 + p.phase) * 9;
        ctx.fillStyle = p.phase % 2 > 1 ? 'rgba(42, 42, 42, 0.16)' : 'rgba(180, 128, 66, 0.22)';
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      renderFrame(dt);
      rafId = requestAnimationFrame(tick);
    };

    const onMouseMove = (e: MouseEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    resize();
    renderFrame(0.016);

    const ro = new ResizeObserver(() => {
      if (resize()) renderFrame(0);
    });
    ro.observe(wrapper);

    window.addEventListener('mousemove', onMouseMove);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'block',
          width: '100%',
          height: '100%',
        }}
      />
    </div>
  );
}
