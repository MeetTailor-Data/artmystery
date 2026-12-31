import { useEffect, useRef } from 'react';

export type ServiceCanvasVariant =
  | 'portrait'
  | 'canvas'
  | 'sketch'
  | 'wall'
  | 'digital'
  | 'briefing'
  | 'discussion'
  | 'tonal'
  | 'approval'
  | 'execution'
  | 'delivery'
  | 'contact';

interface ServiceCanvasArtProps {
  variant: ServiceCanvasVariant;
  label: string;
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export default function ServiceCanvasArt({ variant, label }: ServiceCanvasArtProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const resize = (): boolean => {
      const nextW = Math.max(1, wrapper.clientWidth || wrapper.getBoundingClientRect().width || 280);
      const nextH = Math.max(1, wrapper.clientHeight || wrapper.getBoundingClientRect().height || 180);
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

    const drawPortrait = (w: number, h: number, t: number) => {
      // Warm archival paper bg
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#F5ECE0');
      bg.addColorStop(1, '#E6D8C3');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.48;
      const r = Math.min(w, h) * 0.36;

      // Soft charcoal halo behind portrait
      const halo = ctx.createRadialGradient(cx, cy - r * 0.1, r * 0.2, cx, cy, r * 1.45);
      halo.addColorStop(0, 'rgba(62, 52, 46, 0.14)');
      halo.addColorStop(1, 'rgba(62, 52, 46, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Oval portrait frame
      ctx.strokeStyle = 'rgba(42, 42, 42, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.92, r * 1.08, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Animated subtle cross-hatching lines inside oval
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.89, r * 1.05, 0, 0, Math.PI * 2);
      ctx.clip();

      ctx.strokeStyle = 'rgba(58, 48, 42, 0.11)';
      ctx.lineWidth = 1;
      for (let i = -8; i <= 8; i++) {
        const shift = Math.sin(t * 0.9 + i) * 2;
        ctx.beginPath();
        ctx.moveTo(cx + i * r * 0.16 + shift, cy - r * 1.2);
        ctx.lineTo(cx + i * r * 0.16 - r * 0.45 + shift, cy + r * 1.2);
        ctx.stroke();
      }

      // Stylized classical portrait silhouette (shoulders + head)
      ctx.fillStyle = '#38302B';
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 1.05, r * 0.78, r * 0.54, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      // Collar highlight
      ctx.fillStyle = '#EFE5D5';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.16, cy + r * 0.52);
      ctx.lineTo(cx, cy + r * 0.78);
      ctx.lineTo(cx + r * 0.16, cy + r * 0.52);
      ctx.closePath();
      ctx.fill();

      // Head & neck
      ctx.fillStyle = '#D9B99B';
      ctx.fillRect(cx - r * 0.12, cy + r * 0.25, r * 0.24, r * 0.34);

      ctx.fillStyle = '#E8CCB0';
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.1, r * 0.34, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hair / shadow plane
      ctx.fillStyle = '#2F2722';
      ctx.beginPath();
      ctx.arc(cx - r * 0.04, cy - r * 0.22, r * 0.35, Math.PI * 0.92, Math.PI * 2.08);
      ctx.quadraticCurveTo(cx + r * 0.12, cy - r * 0.28, cx - r * 0.33, cy - r * 0.08);
      ctx.closePath();
      ctx.fill();

      // Shaded right half of face for tonal study look
      ctx.fillStyle = 'rgba(72, 54, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.12, cy - r * 0.08, r * 0.22, r * 0.38, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();
      ctx.restore();

      // Animated drawing stroke arc orbiting the oval
      const drawAngle = (t * 1.1) % (Math.PI * 2);
      ctx.strokeStyle = '#9E4E37';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.92, r * 1.08, 0, drawAngle - 0.9, drawAngle);
      ctx.stroke();

      // Little pencil tip gliding along the arc
      const px = cx + Math.cos(drawAngle) * r * 0.92;
      const py = cy + Math.sin(drawAngle) * r * 1.08;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-Math.PI * 0.25 + Math.sin(t * 2) * 0.08);
      ctx.fillStyle = '#2A2A2A';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(5, -14);
      ctx.lineTo(-5, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#C48A47';
      ctx.fillRect(-5, -28, 10, 14);
      ctx.restore();
    };

    const drawCanvasPainting = (w: number, h: number, t: number) => {
      // Warm dusk sky
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
      sky.addColorStop(0, '#E9C48A');
      sky.addColorStop(0.55, '#E39A62');
      sky.addColorStop(1, '#C56E4B');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Sun
      const sunX = w * 0.52;
      const sunY = h * 0.42 + Math.sin(t * 0.8) * 3;
      const sunR = Math.min(w, h) * 0.16;
      const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 2.5);
      glow.addColorStop(0, 'rgba(255, 244, 198, 0.85)');
      glow.addColorStop(1, 'rgba(255, 200, 120, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFF3CC';
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();

      // Animated oil brushstroke bands drifting across the sky
      for (let i = 0; i < 6; i++) {
        const bx = ((i * 0.22 + t * 0.03) % 1.3 - 0.15) * w;
        const by = h * (0.14 + i * 0.075);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 240, 205, 0.26)' : 'rgba(170, 82, 54, 0.18)';
        drawRoundRect(ctx, bx, by, w * 0.26, 7 + (i % 3) * 3, 5);
        ctx.fill();
      }

      // Layered rolling hills
      ctx.fillStyle = '#4B5B44';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.62);
      ctx.quadraticCurveTo(w * 0.28, h * 0.48, w * 0.56, h * 0.6);
      ctx.quadraticCurveTo(w * 0.84, h * 0.7, w, h * 0.56);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#2B3A2A';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.quadraticCurveTo(w * 0.4, h * 0.64, w, h * 0.76);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Reflective lake pool
      ctx.fillStyle = '#3C5E67';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.84, w * 0.34, h * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shimmering gold oil dabs in water
      for (let i = 0; i < 6; i++) {
        const rx = w * 0.34 + i * w * 0.06 + Math.sin(t * 2 + i) * 4;
        const ry = h * (0.81 + (i % 3) * 0.028);
        ctx.fillStyle = 'rgba(255, 224, 150, 0.52)';
        drawRoundRect(ctx, rx, ry, w * 0.08, 3, 2);
        ctx.fill();
      }

      // Small floating artist palette badge bottom-right
      const px = w * 0.84;
      const py = h * 0.82 + Math.sin(t * 1.4) * 3;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#F5EBD9';
      ctx.strokeStyle = '#3A2E26';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const dots = [
        { x: -12, y: -4, c: '#C55A3E' },
        { x: -3, y: -9, c: '#E8B356' },
        { x: 8, y: -6, c: '#4B6B54' },
        { x: 14, y: 2, c: '#3C5E67' },
      ];
      for (const d of dots) {
        ctx.fillStyle = d.c;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawPencilSketch = (w: number, h: number, t: number) => {
      // Textured sketchbook paper
      ctx.fillStyle = '#F7F3EA';
      ctx.fillRect(0, 0, w, h);

      // Faint notebook grid lines
      ctx.strokeStyle = 'rgba(90, 82, 72, 0.1)';
      ctx.lineWidth = 1;
      for (let x = 20; x < w; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 20; y < h; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const cx = w * 0.45;
      const cy = h * 0.56;
      const r = Math.min(w, h) * 0.25;

      // Cast shadow shifting subtly with animated light
      const lightShift = Math.sin(t * 0.9) * 14;
      ctx.fillStyle = 'rgba(42, 42, 42, 0.18)';
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.7 + lightShift, cy + r * 0.92, r * 1.15, r * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();

      // Geometric study cube behind sphere
      const bx = cx + r * 0.7;
      const by = cy - r * 0.45;
      const bs = r * 0.85;
      ctx.fillStyle = '#DED8CC';
      ctx.fillRect(bx, by, bs, bs * 1.1);
      ctx.fillStyle = '#CBC4B6';
      ctx.beginPath();
      ctx.moveTo(bx + bs, by);
      ctx.lineTo(bx + bs + bs * 0.35, by + bs * 0.22);
      ctx.lineTo(bx + bs + bs * 0.35, by + bs * 1.32);
      ctx.lineTo(bx + bs, by + bs * 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#363636';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(bx, by, bs, bs * 1.1);

      // Tonal shaded sphere
      const sph = ctx.createRadialGradient(
        cx - r * 0.35 - lightShift * 0.3,
        cy - r * 0.35,
        r * 0.12,
        cx,
        cy,
        r
      );
      sph.addColorStop(0, '#FFFFFF');
      sph.addColorStop(0.55, '#B8B2A8');
      sph.addColorStop(1, '#3D3B38');
      ctx.fillStyle = sph;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2F2F2F';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Animated graphite cross-hatching sweep
      const sweep = (t * 0.9) % 1;
      ctx.strokeStyle = 'rgba(42, 42, 42, 0.34)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 9; i++) {
        const len = Math.max(0, Math.min(1, sweep * 1.6 - i * 0.08));
        if (len <= 0) continue;
        const sx = cx - r * 0.5 + i * 8;
        const sy = cy + r * 0.3;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 18 * len, sy - 18 * len);
        ctx.stroke();
      }
    };

    const drawWallArt = (w: number, h: number, t: number) => {
      // Warm interior plaster wall
      const wall = ctx.createLinearGradient(0, 0, 0, h * 0.8);
      wall.addColorStop(0, '#EFE6D8');
      wall.addColorStop(1, '#DFD2BD');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);

      // Ambient drifting window sunlight beam
      const beamX = w * (0.28 + Math.sin(t * 0.6) * 0.08);
      ctx.save();
      ctx.fillStyle = 'rgba(255, 248, 224, 0.28)';
      ctx.beginPath();
      ctx.moveTo(beamX, 0);
      ctx.lineTo(beamX + w * 0.26, 0);
      ctx.lineTo(beamX + w * 0.42, h);
      ctx.lineTo(beamX + w * 0.08, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Large framed geometric mural on wall
      const mx = w * 0.14;
      const my = h * 0.12;
      const mw = w * 0.72;
      const mh = h * 0.56;

      ctx.fillStyle = '#FBF7F0';
      ctx.strokeStyle = '#38302A';
      ctx.lineWidth = 2;
      drawRoundRect(ctx, mx, my, mw, mh, 4);
      ctx.fill();
      ctx.stroke();

      // Mural abstract shapes (animated softly)
      ctx.save();
      drawRoundRect(ctx, mx + 5, my + 5, mw - 10, mh - 10, 2);
      ctx.clip();

      // Terracotta arch
      ctx.fillStyle = '#B85A42';
      ctx.beginPath();
      ctx.arc(mx + mw * 0.34, my + mh * 0.82, mh * 0.55, Math.PI, Math.PI * 2);
      ctx.lineTo(mx + mw * 0.34 + mh * 0.55, my + mh);
      ctx.lineTo(mx + mw * 0.34 - mh * 0.55, my + mh);
      ctx.closePath();
      ctx.fill();

      // Ochre floating sun circle
      ctx.fillStyle = '#E6B25E';
      ctx.beginPath();
      ctx.arc(mx + mw * 0.68, my + mh * (0.34 + Math.sin(t * 1.1) * 0.04), mh * 0.22, 0, Math.PI * 2);
      ctx.fill();

      // Sage arch right
      ctx.fillStyle = '#5F7458';
      ctx.beginPath();
      ctx.arc(mx + mw * 0.74, my + mh * 0.92, mh * 0.42, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();

      // Flowing wave line
      ctx.strokeStyle = '#2A2A2A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(mx, my + mh * 0.58);
      ctx.bezierCurveTo(
        mx + mw * 0.3,
        my + mh * (0.4 + Math.sin(t * 1.2) * 0.06),
        mx + mw * 0.65,
        my + mh * (0.76 - Math.sin(t * 1.2) * 0.06),
        mx + mw,
        my + mh * 0.52
      );
      ctx.stroke();
      ctx.restore();

      // Floor + minimalist bench silhouette for interior scale
      ctx.fillStyle = '#BFA88B';
      ctx.fillRect(0, h * 0.8, w, h * 0.2);

      ctx.fillStyle = '#4A3A2E';
      drawRoundRect(ctx, w * 0.22, h * 0.76, w * 0.56, h * 0.09, 4);
      ctx.fill();
      ctx.fillRect(w * 0.27, h * 0.84, 5, h * 0.09);
      ctx.fillRect(w * 0.71, h * 0.84, 5, h * 0.09);
    };

    const drawDigitalPainting = (w: number, h: number, t: number) => {
      // Dark studio gradient
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#1E242B');
      bg.addColorStop(1, '#2D3540');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Tablet screen frame
      const sx = w * 0.12;
      const sy = h * 0.12;
      const sw = w * 0.76;
      const sh = h * 0.76;
      ctx.fillStyle = '#14191F';
      ctx.strokeStyle = 'rgba(255, 245, 224, 0.28)';
      ctx.lineWidth = 2;
      drawRoundRect(ctx, sx, sy, sw, sh, 10);
      ctx.fill();
      ctx.stroke();

      // Glowing animated digital brush ribbons
      ctx.save();
      drawRoundRect(ctx, sx + 6, sy + 6, sw - 12, sh - 12, 6);
      ctx.clip();

      const colors = ['#E89B5E', '#57B8B0', '#D96B6B', '#F4D47C'];
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = colors[i];
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 10 - i * 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let x = 0; x <= sw; x += 10) {
          const prog = x / sw;
          const y =
            sy +
            sh * (0.28 + i * 0.14) +
            Math.sin(prog * 5 + t * (1.2 + i * 0.25) + i) * 14;
          if (x === 0) ctx.moveTo(sx + x, y);
          else ctx.lineTo(sx + x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Glowing stylus cursor orbiting
      const cx = sx + sw * (0.5 + Math.cos(t * 1.3) * 0.28);
      const cy = sy + sh * (0.5 + Math.sin(t * 1.8) * 0.2);
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 24);
      glow.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
      glow.addColorStop(1, 'rgba(255, 250, 220, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tiny layer dots on side of tablet
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = colors[i];
        ctx.beginPath();
        ctx.arc(sx + sw + 11, sy + 20 + i * 14, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawBriefing = (w: number, h: number, t: number) => {
      // Dark warm studio pinboard
      ctx.fillStyle = '#2B2520';
      ctx.fillRect(0, 0, w, h);

      // Subtle pinboard grid
      ctx.strokeStyle = 'rgba(226, 204, 186, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 16; x < w; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      // Pinned reference card left
      ctx.save();
      ctx.translate(w * 0.3, h * 0.5);
      ctx.rotate(-0.08 + Math.sin(t * 0.9) * 0.02);
      ctx.fillStyle = '#F5EBDC';
      drawRoundRect(ctx, -38, -46, 76, 92, 4);
      ctx.fill();
      ctx.fillStyle = '#C48A5A';
      ctx.fillRect(-30, -34, 60, 42);
      ctx.fillStyle = '#4A3F36';
      ctx.fillRect(-30, 18, 42, 4);
      ctx.fillRect(-30, 28, 30, 4);
      // Pushpin
      ctx.fillStyle = '#B84A39';
      ctx.beginPath();
      ctx.arc(0, -40, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Animated dimension blueprint card right
      ctx.save();
      ctx.translate(w * 0.68, h * 0.5);
      ctx.rotate(0.05 + Math.cos(t * 0.8) * 0.02);
      ctx.fillStyle = '#EFE6D5';
      drawRoundRect(ctx, -40, -34, 80, 68, 4);
      ctx.fill();
      ctx.strokeStyle = '#6E5A48';
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(-28, -22, 56, 44);
      ctx.setLineDash([]);
      ctx.fillStyle = '#B84A39';
      ctx.beginPath();
      ctx.arc(0, -28, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Animated pulsing connection arc between cards
      ctx.strokeStyle = `rgba(235, 198, 128, ${0.45 + Math.sin(t * 2) * 0.25})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(w * 0.34, h * 0.42);
      ctx.quadraticCurveTo(w * 0.5, h * 0.22, w * 0.66, h * 0.42);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    const drawDiscussion = (w: number, h: number, t: number) => {
      ctx.fillStyle = '#25211E';
      ctx.fillRect(0, 0, w, h);

      // Subtle rule-of-thirds composition lines
      ctx.strokeStyle = 'rgba(226, 204, 186, 0.18)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo((w * i) / 3, 14);
        ctx.lineTo((w * i) / 3, h - 14);
        ctx.moveTo(14, (h * i) / 3);
        ctx.lineTo(w - 14, (h * i) / 3);
        ctx.stroke();
      }

      // Harmonious orbiting color swatches
      const swatches = ['#D9A461', '#A8523A', '#5E785D', '#4A6E7A', '#EFE4D2'];
      const cx = w * 0.5;
      const cy = h * 0.5;
      for (let i = 0; i < swatches.length; i++) {
        const angle = (i * Math.PI * 2) / swatches.length + t * 0.45;
        const rad = Math.min(w, h) * 0.27;
        const x = cx + Math.cos(angle) * rad * 1.15;
        const y = cy + Math.sin(angle) * rad * 0.85;
        const sr = 18 + Math.sin(t * 2 + i) * 2.5;
        ctx.fillStyle = swatches[i];
        ctx.beginPath();
        ctx.arc(x, y, sr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 250, 240, 0.4)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Center alignment pulse ring
      const pulse = 10 + ((t * 18) % 28);
      ctx.strokeStyle = `rgba(235, 198, 128, ${Math.max(0, 1 - pulse / 38) * 0.6})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
      ctx.stroke();
    };

    const drawTonal = (w: number, h: number, t: number) => {
      // Monochrome charcoal tonal landscape
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
      sky.addColorStop(0, '#DCD8D0');
      sky.addColorStop(1, '#9E9A92');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Moon / light source
      ctx.fillStyle = '#F7F5F0';
      ctx.beginPath();
      ctx.arc(w * 0.68, h * 0.28, Math.min(w, h) * 0.13, 0, Math.PI * 2);
      ctx.fill();

      // 3 distinct grayscale mountain value bands
      ctx.fillStyle = '#6E6B66';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.68);
      ctx.lineTo(w * 0.28, h * 0.36);
      ctx.lineTo(w * 0.56, h * 0.62);
      ctx.lineTo(w * 0.84, h * 0.42);
      ctx.lineTo(w, h * 0.58);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#3B3936';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.78);
      ctx.lineTo(w * 0.42, h * 0.56);
      ctx.lineTo(w * 0.78, h * 0.76);
      ctx.lineTo(w, h * 0.66);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1E1D1B';
      ctx.fillRect(0, h * 0.84, w, h * 0.16);

      // Sliding light-value inspection bar across canvas
      const barX = ((t * 0.22) % 1.2 - 0.1) * w;
      const barGrad = ctx.createLinearGradient(barX - 30, 0, barX + 30, 0);
      barGrad.addColorStop(0, 'rgba(255,255,255,0)');
      barGrad.addColorStop(0.5, 'rgba(255,255,255,0.22)');
      barGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = barGrad;
      ctx.fillRect(barX - 30, 0, 60, h);
    };

    const drawApproval = (w: number, h: number, t: number) => {
      ctx.fillStyle = '#2B241E';
      ctx.fillRect(0, 0, w, h);

      // Warm framed approval sheet
      const cx = w * 0.5;
      const cy = h * 0.48;
      ctx.fillStyle = '#F5EBDC';
      drawRoundRect(ctx, cx - 54, cy - 42, 108, 84, 6);
      ctx.fill();

      // Radiating approval pulse ring
      const pulse = 24 + Math.sin(t * 2.2) * 5;
      ctx.strokeStyle = 'rgba(196, 164, 124, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, pulse + 10, 0, Math.PI * 2);
      ctx.stroke();

      // Golden wax seal circle
      ctx.fillStyle = '#C48B44';
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();

      // Animated checkmark stroke
      const prog = Math.min(1, ((t * 0.7) % 1.5));
      ctx.strokeStyle = '#FFFDF9';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy + 1);
      if (prog < 0.4) {
        const f = prog / 0.4;
        ctx.lineTo(cx - 9 + 7 * f, cy + 1 + 7 * f);
      } else {
        const f = Math.min(1, (prog - 0.4) / 0.6);
        ctx.lineTo(cx - 2, cy + 8);
        ctx.lineTo(cx - 2 + 13 * f, cy + 8 - 14 * f);
      }
      ctx.stroke();

      // Ready color palette dots underneath
      const dots = ['#C55A3E', '#E8B356', '#5F7458', '#3C5E67'];
      for (let i = 0; i < dots.length; i++) {
        ctx.fillStyle = dots[i];
        ctx.beginPath();
        ctx.arc(cx - 27 + i * 18, h * 0.84, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawExecution = (w: number, h: number, t: number) => {
      // Smooth looping painting build: shadow -> midtone -> highlight
      const phase = (t * 0.28) % 1;

      // Base underpainting
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, phase > 0.25 ? '#E6B274' : '#574336');
      bg.addColorStop(1, '#2D2622');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Midtone mountain silhouettes fade in
      ctx.globalAlpha = Math.min(1, Math.max(0.2, (phase - 0.1) * 2.2));
      ctx.fillStyle = '#53624D';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.lineTo(w * 0.35, h * 0.42);
      ctx.lineTo(w * 0.7, h * 0.64);
      ctx.lineTo(w, h * 0.48);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Golden sun highlight layer
      ctx.globalAlpha = Math.min(1, Math.max(0.15, (phase - 0.35) * 2.5));
      ctx.fillStyle = '#FFE4A0';
      ctx.beginPath();
      ctx.arc(w * 0.56, h * 0.36, Math.min(w, h) * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Animated sweeping paintbrush indicator
      const bx = w * (0.15 + Math.sin(t * 2.4) * 0.35 + 0.35);
      const by = h * (0.28 + phase * 0.42);
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-0.45);
      ctx.fillStyle = '#F2C17A';
      drawRoundRect(ctx, -4, -36, 8, 26, 3);
      ctx.fill();
      ctx.fillStyle = '#C55A3E';
      ctx.beginPath();
      ctx.moveTo(-5, -10);
      ctx.lineTo(5, -10);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawDelivery = (w: number, h: number, t: number) => {
      ctx.fillStyle = '#241F1B';
      ctx.fillRect(0, 0, w, h);

      // Soft curved delivery arc in background
      ctx.strokeStyle = 'rgba(226, 198, 148, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(w * 0.1, h * 0.72);
      ctx.quadraticCurveTo(w * 0.5, h * 0.08, w * 0.9, h * 0.72);
      ctx.stroke();
      ctx.setLineDash([]);

      // Moving golden route dot along arc
      const p = (t * 0.35) % 1;
      const ax = (1 - p) * (1 - p) * (w * 0.1) + 2 * (1 - p) * p * (w * 0.5) + p * p * (w * 0.9);
      const ay = (1 - p) * (1 - p) * (h * 0.72) + 2 * (1 - p) * p * (h * 0.08) + p * p * (h * 0.72);
      ctx.fillStyle = '#F5C97B';
      ctx.beginPath();
      ctx.arc(ax, ay, 5, 0, Math.PI * 2);
      ctx.fill();

      // Archival wooden crate centered with gentle bob
      const cx = w * 0.5;
      const cy = h * 0.56 + Math.sin(t * 1.6) * 3.5;
      ctx.fillStyle = '#C49B6B';
      ctx.strokeStyle = '#6E4E2E';
      ctx.lineWidth = 2;
      drawRoundRect(ctx, cx - 44, cy - 30, 88, 60, 4);
      ctx.fill();
      ctx.stroke();

      // Cross wood bracing
      ctx.strokeStyle = '#8C663E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 40, cy - 26);
      ctx.lineTo(cx + 40, cy + 26);
      ctx.moveTo(cx + 40, cy - 26);
      ctx.lineTo(cx - 40, cy + 26);
      ctx.stroke();

      // Wax/archival shipping label badge
      ctx.fillStyle = '#F7EFE2';
      drawRoundRect(ctx, cx - 16, cy - 10, 32, 20, 3);
      ctx.fill();
      ctx.fillStyle = '#B84A39';
      ctx.fillRect(cx - 10, cy - 3, 20, 2.5);
      ctx.fillRect(cx - 10, cy + 2, 14, 2.5);
    };

    const drawContact = (w: number, h: number, t: number) => {
      // Warm sunlit parchment studio desk
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#F6EDE0');
      bg.addColorStop(0.55, '#ECDFCB');
      bg.addColorStop(1, '#DFCEB4');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Soft warm corner sun halo
      const halo = ctx.createRadialGradient(w * 0.82, h * 0.18, 8, w * 0.82, h * 0.18, Math.max(w, h) * 0.55);
      halo.addColorStop(0, 'rgba(255, 232, 178, 0.55)');
      halo.addColorStop(1, 'rgba(255, 232, 178, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      // Subtle dashed correspondence flight path across sky
      ctx.strokeStyle = 'rgba(138, 92, 60, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(w * 0.12, h * 0.3);
      ctx.quadraticCurveTo(w * 0.46, h * 0.04, w * 0.86, h * 0.28);
      ctx.stroke();
      ctx.setLineDash([]);

      // Tiny studio location pin on the right destination
      const pinX = w * 0.86;
      const pinY = h * 0.28;
      const pinPulse = 6 + ((t * 14) % 16);
      ctx.strokeStyle = `rgba(168, 78, 55, ${Math.max(0, 1 - pinPulse / 22) * 0.55})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pinX, pinY, pinPulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#A84E37';
      ctx.beginPath();
      ctx.arc(pinX, pinY, 5, 0, Math.PI * 2);
      ctx.fill();

      // Gliding origami paper plane along the dashed arc
      const p = (t * 0.24) % 1;
      const p0x = w * 0.12, p0y = h * 0.3;
      const p1x = w * 0.46, p1y = h * 0.04;
      const p2x = w * 0.86, p2y = h * 0.28;
      const px = (1 - p) * (1 - p) * p0x + 2 * (1 - p) * p * p1x + p * p * p2x;
      const py = (1 - p) * (1 - p) * p0y + 2 * (1 - p) * p * p1y + p * p * p2y;
      const dx = 2 * (1 - p) * (p1x - p0x) + 2 * p * (p2x - p1x);
      const dy = 2 * (1 - p) * (p1y - p0y) + 2 * p * (p2y - p1y);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = '#3B3028';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-9, -6);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-9, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Centered floating cream envelope with gentle breathing bob
      const ex = w * 0.5;
      const ey = h * 0.6 + Math.sin(t * 1.4) * 4;
      const ew = Math.min(w * 0.58, 190);
      const eh = ew * 0.62;
      const lift = (Math.sin(t * 1.6) * 0.5 + 0.5) * eh * 0.3;

      // Soft ground shadow under envelope
      ctx.fillStyle = 'rgba(58, 42, 30, 0.16)';
      ctx.beginPath();
      ctx.ellipse(ex, ey + eh * 0.62, ew * 0.46, eh * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Envelope back
      ctx.fillStyle = '#EFE3CF';
      ctx.strokeStyle = '#3A2E26';
      ctx.lineWidth = 1.6;
      drawRoundRect(ctx, ex - ew / 2, ey - eh / 2, ew, eh, 6);
      ctx.fill();
      ctx.stroke();

      // Letter card gently peeking out of envelope
      const lx = ex - ew * 0.38;
      const ly = ey - eh * 0.42 - lift;
      const lw = ew * 0.76;
      const lh = eh * 0.74;
      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = 'rgba(58, 46, 38, 0.4)';
      ctx.lineWidth = 1.2;
      drawRoundRect(ctx, lx, ly, lw, lh, 4);
      ctx.fill();
      ctx.stroke();

      // Delicate handwritten lines on the peeking letter
      ctx.strokeStyle = 'rgba(92, 74, 58, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const lineY = ly + 16 + i * 11;
        ctx.beginPath();
        ctx.moveTo(lx + 14, lineY);
        ctx.lineTo(lx + lw - (i === 2 ? 36 : 16), lineY);
        ctx.stroke();
      }

      // Envelope front side flaps
      ctx.fillStyle = '#F7EFE2';
      ctx.strokeStyle = '#3A2E26';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ex - ew / 2, ey - eh / 2);
      ctx.lineTo(ex, ey + eh * 0.08);
      ctx.lineTo(ex - ew / 2, ey + eh / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(ex + ew / 2, ey - eh / 2);
      ctx.lineTo(ex, ey + eh * 0.08);
      ctx.lineTo(ex + ew / 2, ey + eh / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Envelope bottom flap
      ctx.fillStyle = '#EFE4D2';
      ctx.beginPath();
      ctx.moveTo(ex - ew / 2, ey + eh / 2);
      ctx.lineTo(ex, ey - eh * 0.02);
      ctx.lineTo(ex + ew / 2, ey + eh / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Terracotta wax seal on the flap
      ctx.fillStyle = '#A84E37';
      ctx.beginPath();
      ctx.arc(ex, ey + eh * 0.14, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E8BE82';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ex, ey + eh * 0.14, 7.5, 0, Math.PI * 2);
      ctx.stroke();

      // Floating subtle golden dust motes
      for (let i = 0; i < 8; i++) {
        const mx = w * (((i * 29) % 100) / 100) + Math.sin(t * 0.8 + i) * 8;
        const my = h * (0.2 + ((i * 19) % 60) / 100) + Math.cos(t * 1.1 + i) * 5;
        ctx.fillStyle = `rgba(196, 148, 78, ${(0.25 + 0.25 * Math.sin(t * 2 + i)).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(mx, my, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const renderFrame = (dt: number) => {
      elapsed += dt;
      ctx.clearRect(0, 0, width, height);

      switch (variant) {
        case 'portrait':
          drawPortrait(width, height, elapsed);
          break;
        case 'canvas':
          drawCanvasPainting(width, height, elapsed);
          break;
        case 'sketch':
          drawPencilSketch(width, height, elapsed);
          break;
        case 'wall':
          drawWallArt(width, height, elapsed);
          break;
        case 'digital':
          drawDigitalPainting(width, height, elapsed);
          break;
        case 'briefing':
          drawBriefing(width, height, elapsed);
          break;
        case 'discussion':
          drawDiscussion(width, height, elapsed);
          break;
        case 'tonal':
          drawTonal(width, height, elapsed);
          break;
        case 'approval':
          drawApproval(width, height, elapsed);
          break;
        case 'execution':
          drawExecution(width, height, elapsed);
          break;
        case 'delivery':
          drawDelivery(width, height, elapsed);
          break;
        case 'contact':
          drawContact(width, height, elapsed);
          break;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      renderFrame(dt);
      rafId = requestAnimationFrame(tick);
    };

    resize();
    renderFrame(0.016);

    const ro = new ResizeObserver(() => {
      if (resize()) renderFrame(0);
    });
    ro.observe(wrapper);

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [variant]);

  return (
    <div
      ref={wrapperRef}
      role="img"
      aria-label={label}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        overflow: 'hidden',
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
