import { useRef, useEffect } from 'react';
import type { Artwork } from '@/hooks/useArtCatalog';

interface Hero3DShowcaseProps {
  artworks: Artwork[];
  onExplore: () => void;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  alpha: number;
}

interface Bird {
  x: number;
  y: number;
  size: number;
  speed: number;
  flapSpeed: number;
  phase: number;
  amp: number;
}

interface SmokePuff {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
}

export default function Hero3DShowcase({ onExplore }: Hero3DShowcaseProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = false;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    // Animated scene entities (normalized x in [0..1.4] or pixel-scaled on draw)
    const clouds: Cloud[] = [
      { x: 0.14, y: 0.16, scale: 0.9, speed: 0.009, alpha: 0.72 },
      { x: 0.62, y: 0.11, scale: 1.15, speed: 0.006, alpha: 0.62 },
      { x: 0.88, y: 0.25, scale: 0.72, speed: 0.011, alpha: 0.55 },
      { x: 0.36, y: 0.29, scale: 0.6, speed: 0.0075, alpha: 0.45 },
    ];

    const birds: Bird[] = [
      { x: 0.18, y: 0.22, size: 11, speed: 0.032, flapSpeed: 6.2, phase: 0.0, amp: 5 },
      { x: 0.23, y: 0.20, size: 8, speed: 0.036, flapSpeed: 7.0, phase: 1.3, amp: 4 },
      { x: 0.14, y: 0.25, size: 9, speed: 0.029, flapSpeed: 5.8, phase: 2.6, amp: 6 },
      { x: 0.58, y: 0.31, size: 7, speed: 0.024, flapSpeed: 6.8, phase: 0.8, amp: 3.5 },
      { x: 0.63, y: 0.29, size: 10, speed: 0.027, flapSpeed: 5.6, phase: 3.4, amp: 5 },
      { x: 0.82, y: 0.17, size: 6.5, speed: 0.022, flapSpeed: 7.4, phase: 4.5, amp: 3 },
      { x: 0.42, y: 0.14, size: 6, speed: 0.02, flapSpeed: 7.1, phase: 5.2, amp: 2.5 },
    ];

    const smoke: SmokePuff[] = [];
    let smokeTimer = 0;

    const motes: DustMote[] = Array.from({ length: 16 }, (_, i) => ({
      x: ((i * 37) % 100) / 100,
      y: 0.28 + ((i * 53) % 60) / 100,
      r: 1.2 + (i % 3) * 0.65,
      speed: 0.008 + (i % 4) * 0.003,
      phase: i * 1.1,
    }));

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      rTop: number,
      rBottom = rTop
    ) => {
      const rt = Math.min(rTop, w / 2, h / 2);
      const rb = Math.min(rBottom, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rt, y);
      ctx.lineTo(x + w - rt, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rt);
      ctx.lineTo(x + w, y + h - rb);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rb, y + h);
      ctx.lineTo(x + rb, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rb);
      ctx.lineTo(x, y + rt);
      ctx.quadraticCurveTo(x, y, x + rt, y);
      ctx.closePath();
    };

    const resize = (): boolean => {
      const nextW = Math.max(1, wrapper.clientWidth || wrapper.getBoundingClientRect().width || 320);
      const nextH = Math.max(1, wrapper.clientHeight || wrapper.getBoundingClientRect().height || 360);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextCanvasW = Math.round(nextW * nextDpr);
      const nextCanvasH = Math.round(nextH * nextDpr);

      const changed =
        nextW !== width ||
        nextH !== height ||
        canvas.width !== nextCanvasW ||
        canvas.height !== nextCanvasH;

      width = nextW;
      height = nextH;
      dpr = nextDpr;

      if (changed) {
        canvas.width = nextCanvasW;
        canvas.height = nextCanvasH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return changed;
    };

    const drawCloud = (cx: number, cy: number, s: number, alpha: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.fillStyle = `rgba(255, 249, 236, ${alpha})`;
      ctx.beginPath();
      ctx.arc(-26, 4, 15, 0, Math.PI * 2);
      ctx.arc(-8, -6, 20, 0, Math.PI * 2);
      ctx.arc(16, -2, 16, 0, Math.PI * 2);
      ctx.arc(32, 6, 12, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-28, 4, 62, 14);
      ctx.restore();
    };

    const drawPineTree = (
      x: number,
      y: number,
      scale: number,
      colorDark: string,
      colorLight: string,
      sway: number
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Trunk
      ctx.fillStyle = '#4A3528';
      ctx.fillRect(-2.5, -10, 5, 12);

      ctx.rotate(sway);

      // Three layered geometric triangles with sunlit right side
      const tiers = [
        { y: -12, w: 18, h: 24 },
        { y: -26, w: 14, h: 22 },
        { y: -39, w: 10, h: 18 },
      ];
      for (const t of tiers) {
        // Left shaded facet
        ctx.fillStyle = colorDark;
        ctx.beginPath();
        ctx.moveTo(0, t.y - t.h);
        ctx.lineTo(-t.w, t.y);
        ctx.lineTo(0, t.y + 1);
        ctx.closePath();
        ctx.fill();

        // Right sunlit facet
        ctx.fillStyle = colorLight;
        ctx.beginPath();
        ctx.moveTo(0, t.y - t.h);
        ctx.lineTo(t.w, t.y);
        ctx.lineTo(0, t.y + 1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    const drawHouse = (hx: number, hy: number, scale: number, t: number) => {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.scale(scale, scale);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(28, 36, 26, 0.28)';
      ctx.beginPath();
      ctx.ellipse(2, 4, 48, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Chimney (behind roof peak)
      ctx.fillStyle = '#7D4232';
      ctx.fillRect(14, -62, 11, 24);
      ctx.fillStyle = '#5E2F23';
      ctx.fillRect(12, -65, 15, 5);

      // Front wall (warm cream plaster)
      ctx.fillStyle = '#F3E8D4';
      ctx.beginPath();
      ctx.moveTo(-34, 2);
      ctx.lineTo(-34, -32);
      ctx.lineTo(2, -32);
      ctx.lineTo(2, 2);
      ctx.closePath();
      ctx.fill();

      // Side shaded wall (gable side facing sun slightly)
      ctx.fillStyle = '#E0D1B8';
      ctx.beginPath();
      ctx.moveTo(2, 2);
      ctx.lineTo(2, -32);
      ctx.lineTo(18, -48);
      ctx.lineTo(34, -32);
      ctx.lineTo(34, 2);
      ctx.closePath();
      ctx.fill();

      // Roof left slope (terracotta)
      ctx.fillStyle = '#A84E37';
      ctx.beginPath();
      ctx.moveTo(-40, -30);
      ctx.lineTo(-18, -50);
      ctx.lineTo(18, -50);
      ctx.lineTo(-2, -30);
      ctx.closePath();
      ctx.fill();

      // Roof right gable overhang
      ctx.fillStyle = '#7F3727';
      ctx.beginPath();
      ctx.moveTo(18, -50);
      ctx.lineTo(39, -30);
      ctx.lineTo(34, -30);
      ctx.lineTo(18, -45);
      ctx.lineTo(2, -30);
      ctx.lineTo(-2, -30);
      ctx.closePath();
      ctx.fill();

      // Wooden door
      ctx.fillStyle = '#5D3928';
      drawRoundedRect(-22, -17, 13, 19, 6, 0);
      ctx.fill();
      ctx.fillStyle = '#E8BE6E';
      ctx.beginPath();
      ctx.arc(-12.5, -7.5, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Warm glowing windows with subtle flicker
      const glow = 0.88 + Math.sin(t * 2.4) * 0.08 + Math.sin(t * 5.7) * 0.04;
      const drawWindow = (wx: number, wy: number, ww: number, wh: number) => {
        ctx.save();
        ctx.fillStyle = `rgba(255, 214, 122, ${glow * 0.25})`;
        ctx.beginPath();
        ctx.arc(wx + ww / 2, wy + wh / 2, ww * 1.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4B3326';
        ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
        ctx.fillStyle = `rgba(255, 224, 138, ${glow})`;
        ctx.fillRect(wx, wy, ww, wh);
        // Window mullions
        ctx.strokeStyle = '#6E4734';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(wx + ww / 2, wy);
        ctx.lineTo(wx + ww / 2, wy + wh);
        ctx.moveTo(wx, wy + wh / 2);
        ctx.lineTo(wx + ww, wy + wh / 2);
        ctx.stroke();
        ctx.restore();
      };

      drawWindow(11, -24, 13, 13);
      drawWindow(14, -40, 7, 7);

      // Stone base strip
      ctx.fillStyle = '#9C9182';
      ctx.fillRect(-35, -1, 70, 4);

      ctx.restore();
    };

    const drawBird = (x: number, y: number, size: number, wingAngle: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = '#2B2420';
      ctx.lineWidth = Math.max(1.3, size * 0.16);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const flap = Math.sin(wingAngle) * size * 0.58;
      ctx.beginPath();
      ctx.moveTo(-size, -flap * 0.6);
      ctx.quadraticCurveTo(-size * 0.45, -size * 0.55 - flap * 0.4, 0, 0);
      ctx.quadraticCurveTo(size * 0.45, -size * 0.55 - flap * 0.4, size, -flap * 0.6);
      ctx.stroke();
      ctx.restore();
    };

    const renderFrame = (dt: number) => {
      if (!prefersReduced) elapsed += dt;
      const t = elapsed;
      const unit = Math.min(width / 460, height / 340);

      // Smoothly ease parallax pointer
      const p = pointerRef.current;
      p.cx += (p.tx - p.cx) * Math.min(1, dt * 6);
      p.cy += (p.ty - p.cy) * Math.min(1, dt * 6);

      ctx.clearRect(0, 0, width, height);

      // 1. SKY GRADIENT (warm golden dusk)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.66);
      skyGrad.addColorStop(0, '#E9D6B8');
      skyGrad.addColorStop(0.45, '#F3C78C');
      skyGrad.addColorStop(0.85, '#E89B67');
      skyGrad.addColorStop(1, '#D88055');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. SUN (with rotating geometric rays & warm halo)
      const sunX = width * 0.54 + p.cx * -10;
      const sunY = height * 0.36 + p.cy * -7;
      const sunR = Math.min(width, height) * 0.115;
      const pulse = 1 + Math.sin(t * 1.6) * 0.035;

      // Outer atmospheric glow
      const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 3.4);
      halo.addColorStop(0, 'rgba(255, 244, 200, 0.72)');
      halo.addColorStop(0.35, 'rgba(250, 198, 118, 0.32)');
      halo.addColorStop(1, 'rgba(250, 198, 118, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Rotating geometric sun rays
      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.rotate(t * 0.12);
      const rayCount = 12;
      for (let i = 0; i < rayCount; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / rayCount);
        ctx.fillStyle = 'rgba(255, 240, 190, 0.18)';
        ctx.beginPath();
        ctx.moveTo(-sunR * 0.16, -sunR * 1.12);
        ctx.lineTo(0, -sunR * (1.72 + (i % 2) * 0.25) * pulse);
        ctx.lineTo(sunR * 0.16, -sunR * 1.12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Crisp sun disc
      const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
      sunGrad.addColorStop(0, '#FFF8E1');
      sunGrad.addColorStop(1, '#F6BE65');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 3. DRIFTING CLOUDS
      for (const c of clouds) {
        if (!prefersReduced) {
          c.x += c.speed * dt;
          if (c.x > 1.22) c.x = -0.22;
        }
        drawCloud(c.x * width + p.cx * -12, c.y * height + p.cy * -5, c.scale * unit, c.alpha);
      }

      // 4. DISTANT MOUNTAINS (soft geometric peaks)
      const farShiftX = p.cx * -8;
      const farShiftY = p.cy * -4;
      ctx.save();
      ctx.translate(farShiftX, farShiftY);
      ctx.fillStyle = '#9D837C';
      ctx.beginPath();
      ctx.moveTo(-40, height * 0.65);
      ctx.lineTo(width * 0.14, height * 0.37);
      ctx.lineTo(width * 0.34, height * 0.54);
      ctx.lineTo(width * 0.52, height * 0.41);
      ctx.lineTo(width * 0.72, height * 0.51);
      ctx.lineTo(width * 0.90, height * 0.34);
      ctx.lineTo(width + 40, height * 0.56);
      ctx.lineTo(width + 40, height * 0.75);
      ctx.lineTo(-40, height * 0.75);
      ctx.closePath();
      ctx.fill();

      // Sunlit geometric facet highlights on far peaks
      ctx.fillStyle = 'rgba(247, 212, 168, 0.36)';
      ctx.beginPath();
      ctx.moveTo(width * 0.14, height * 0.37);
      ctx.lineTo(width * 0.34, height * 0.54);
      ctx.lineTo(width * 0.19, height * 0.56);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(width * 0.90, height * 0.34);
      ctx.lineTo(width * 0.72, height * 0.51);
      ctx.lineTo(width * 0.87, height * 0.53);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 5. MID MOUNTAINS (richer slate-sienna & snow caps)
      const midShiftX = p.cx * -15;
      const midShiftY = p.cy * -7;
      ctx.save();
      ctx.translate(midShiftX, midShiftY);
      ctx.fillStyle = '#5F5A58';
      ctx.beginPath();
      ctx.moveTo(-40, height * 0.7);
      ctx.lineTo(width * 0.08, height * 0.5);
      ctx.lineTo(width * 0.28, height * 0.39);
      ctx.lineTo(width * 0.48, height * 0.57);
      ctx.lineTo(width * 0.74, height * 0.38);
      ctx.lineTo(width * 0.98, height * 0.56);
      ctx.lineTo(width + 40, height * 0.52);
      ctx.lineTo(width + 40, height * 0.8);
      ctx.lineTo(-40, height * 0.8);
      ctx.closePath();
      ctx.fill();

      // Warm lit ridge facets
      ctx.fillStyle = '#7E6E62';
      ctx.beginPath();
      ctx.moveTo(width * 0.28, height * 0.39);
      ctx.lineTo(width * 0.48, height * 0.57);
      ctx.lineTo(width * 0.32, height * 0.62);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#79675B';
      ctx.beginPath();
      ctx.moveTo(width * 0.74, height * 0.38);
      ctx.lineTo(width * 0.56, height * 0.58);
      ctx.lineTo(width * 0.73, height * 0.6);
      ctx.closePath();
      ctx.fill();

      // Stylized geometric snow/light caps
      ctx.fillStyle = 'rgba(255, 245, 224, 0.82)';
      ctx.beginPath();
      ctx.moveTo(width * 0.28, height * 0.39);
      ctx.lineTo(width * 0.22, height * 0.455);
      ctx.lineTo(width * 0.27, height * 0.44);
      ctx.lineTo(width * 0.31, height * 0.465);
      ctx.lineTo(width * 0.345, height * 0.45);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(width * 0.74, height * 0.38);
      ctx.lineTo(width * 0.68, height * 0.445);
      ctx.lineTo(width * 0.725, height * 0.432);
      ctx.lineTo(width * 0.76, height * 0.455);
      ctx.lineTo(width * 0.80, height * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 6. FLYING BIRDS (in front of far peaks, behind foreground)
      for (const b of birds) {
        if (!prefersReduced) {
          b.x += b.speed * dt;
          if (b.x > 1.15) b.x = -0.15;
        }
        const bx = b.x * width + p.cx * -18;
        const by = b.y * height + Math.sin(t * 1.8 + b.phase) * b.amp + p.cy * -9;
        drawBird(bx, by, b.size * unit, t * b.flapSpeed + b.phase);
      }

      // 7. BACKGROUND ROLLING HILL (valley floor)
      const hillShiftX = p.cx * -20;
      const hillShiftY = p.cy * -8;
      ctx.save();
      ctx.translate(hillShiftX, hillShiftY);
      const backHillGrad = ctx.createLinearGradient(0, height * 0.56, 0, height * 0.82);
      backHillGrad.addColorStop(0, '#6A7B56');
      backHillGrad.addColorStop(1, '#4C5E42');
      ctx.fillStyle = backHillGrad;
      ctx.beginPath();
      ctx.moveTo(-40, height * 0.64);
      ctx.quadraticCurveTo(width * 0.25, height * 0.55, width * 0.54, height * 0.61);
      ctx.quadraticCurveTo(width * 0.82, height * 0.66, width + 40, height * 0.58);
      ctx.lineTo(width + 40, height + 30);
      ctx.lineTo(-40, height + 30);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 8. FOREGROUND VALLEY & WINDING RIVER
      const fgShiftX = p.cx * -24;
      const fgShiftY = p.cy * -10;
      ctx.save();
      ctx.translate(fgShiftX, fgShiftY);

      // Right hillside
      const fgHillGrad = ctx.createLinearGradient(0, height * 0.62, 0, height);
      fgHillGrad.addColorStop(0, '#556B45');
      fgHillGrad.addColorStop(1, '#31422C');
      ctx.fillStyle = fgHillGrad;
      ctx.beginPath();
      ctx.moveTo(-40, height * 0.69);
      ctx.quadraticCurveTo(width * 0.34, height * 0.62, width * 0.62, height * 0.72);
      ctx.quadraticCurveTo(width * 0.84, height * 0.78, width + 40, height * 0.68);
      ctx.lineTo(width + 40, height + 40);
      ctx.lineTo(-40, height + 40);
      ctx.closePath();
      ctx.fill();

      // Winding River S-curve path
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(width * 0.50, height * 0.605);
      ctx.bezierCurveTo(
        width * 0.62,
        height * 0.66,
        width * 0.44,
        height * 0.73,
        width * 0.78,
        height * 0.84
      );
      ctx.bezierCurveTo(
        width * 0.90,
        height * 0.88,
        width * 0.76,
        height * 0.96,
        width * 0.66,
        height + 25
      );
      ctx.lineTo(width * 0.16, height + 25);
      ctx.bezierCurveTo(
        width * 0.38,
        height * 0.92,
        width * 0.58,
        height * 0.87,
        width * 0.44,
        height * 0.79
      );
      ctx.bezierCurveTo(
        width * 0.30,
        height * 0.72,
        width * 0.50,
        height * 0.66,
        width * 0.45,
        height * 0.605
      );
      ctx.closePath();

      const riverGrad = ctx.createLinearGradient(0, height * 0.61, 0, height);
      riverGrad.addColorStop(0, '#D9A773');
      riverGrad.addColorStop(0.18, '#6B9092');
      riverGrad.addColorStop(0.55, '#3E6B75');
      riverGrad.addColorStop(1, '#26444D');
      ctx.fillStyle = riverGrad;
      ctx.fill();

      // Clip inside river for animated flowing shimmer & golden reflections
      ctx.clip();

      // Sun reflection strip
      for (let i = 0; i < 12; i++) {
        const prog = ((i / 12 + t * 0.12) % 1);
        const ry = height * (0.62 + prog * 0.39);
        const centerOffset = Math.sin(prog * Math.PI * 2.1 + 0.3) * width * 0.08;
        const rx = width * (0.48 + prog * 0.02) + centerOffset;
        const rw = (14 + prog * 48) * (0.8 + 0.2 * Math.sin(t * 2.5 + i));
        const alpha = (1 - Math.abs(prog - 0.38) * 1.3) * 0.45;
        if (alpha > 0.02) {
          ctx.fillStyle = `rgba(255, 232, 175, ${alpha.toFixed(3)})`;
          drawRoundedRect(rx - rw / 2, ry, rw, 2.5 + prog * 2.5, 4);
          ctx.fill();
        }
      }

      // Cool flowing current lines
      ctx.strokeStyle = 'rgba(220, 240, 242, 0.26)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const prog = ((i / 8 + t * 0.18) % 1);
        const ry = height * (0.64 + prog * 0.36);
        const shift = Math.sin(t * 1.4 + i * 1.7) * 10;
        const rx = width * 0.36 + prog * width * 0.18 + shift;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.quadraticCurveTo(rx + 18, ry + 3, rx + 36 + prog * 20, ry + 1);
        ctx.stroke();
      }
      ctx.restore();

      // Riverbank subtle highlight edge
      ctx.strokeStyle = 'rgba(244, 224, 186, 0.38)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(width * 0.45, height * 0.605);
      ctx.bezierCurveTo(
        width * 0.50,
        height * 0.66,
        width * 0.30,
        height * 0.72,
        width * 0.44,
        height * 0.79
      );
      ctx.stroke();

      // 9. DISTANT & MID PINE TREES
      const swayBase = (o: number) => Math.sin(t * 1.5 + o) * 0.035;
      drawPineTree(width * 0.79, height * 0.71, 0.72 * unit, '#2C3E2B', '#3E553A', swayBase(0.2));
      drawPineTree(width * 0.86, height * 0.74, 0.90 * unit, '#253525', '#364D34', swayBase(1.1));
      drawPineTree(width * 0.93, height * 0.71, 0.65 * unit, '#2C3E2B', '#3E553A', swayBase(2.0));

      drawPineTree(width * 0.10, height * 0.72, 0.78 * unit, '#273826', '#3A5036', swayBase(0.7));
      drawPineTree(width * 0.38, height * 0.73, 0.60 * unit, '#2F422D', '#435C3E', swayBase(2.5));

      // 10. COZY HOUSE & CHIMNEY SMOKE
      const houseX = width * 0.24;
      const houseY = height * 0.765;
      const houseScale = Math.min(width, height) / 365;

      // Stepping path from house toward river
      ctx.fillStyle = 'rgba(218, 200, 170, 0.55)';
      ctx.beginPath();
      ctx.ellipse(houseX + 34 * houseScale, houseY + 18 * houseScale, 9 * houseScale, 3.2 * houseScale, 0.35, 0, Math.PI * 2);
      ctx.ellipse(houseX + 54 * houseScale, houseY + 26 * houseScale, 11 * houseScale, 3.6 * houseScale, 0.28, 0, Math.PI * 2);
      ctx.fill();

      // Emit gentle chimney smoke puffs
      if (!prefersReduced) {
        smokeTimer += dt;
        if (smokeTimer > 0.48) {
          smokeTimer = 0;
          smoke.push({
            x: houseX + 20 * houseScale,
            y: houseY - 68 * houseScale,
            r: 4 * houseScale,
            vx: (10 + Math.random() * 8) * houseScale,
            vy: (-22 - Math.random() * 10) * houseScale,
            life: 0,
            maxLife: 3.4,
          });
        }
      }

      for (let i = smoke.length - 1; i >= 0; i--) {
        const s = smoke[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          smoke.splice(i, 1);
          continue;
        }
        const ratio = s.life / s.maxLife;
        s.x += (s.vx + Math.sin(t * 2 + i) * 5) * dt;
        s.y += s.vy * dt;
        const radius = s.r + ratio * 15 * houseScale;
        ctx.fillStyle = `rgba(255, 248, 236, ${(1 - ratio) * 0.48})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      drawHouse(houseX, houseY, houseScale, t);

      // Foreground framing pine trees for depth
      drawPineTree(width * 0.04, height * 0.88, 1.08 * unit, '#1E2B1E', '#2F432C', swayBase(1.7));
      drawPineTree(width * 0.95, height * 0.91, 1.18 * unit, '#1B271B', '#2C3F2A', swayBase(0.4));

      // Little geometric bushes near house
      ctx.fillStyle = '#3B5236';
      ctx.beginPath();
      ctx.arc(houseX - 42 * houseScale, houseY + 2 * houseScale, 9 * houseScale, 0, Math.PI * 2);
      ctx.arc(houseX - 31 * houseScale, houseY + 4 * houseScale, 7 * houseScale, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // 11. FLOATING GOLDEN DUST MOTES
      for (const m of motes) {
        if (!prefersReduced) {
          m.x += m.speed * dt;
          if (m.x > 1.04) m.x = -0.04;
        }
        const mx = m.x * width;
        const my = m.y * height + Math.sin(t * 1.4 + m.phase) * 7;
        const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.2 + m.phase));
        ctx.fillStyle = `rgba(255, 242, 198, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 12. SUBTLE WARM VIGNETTE (organic museum canvas feel)
      const vig = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        Math.min(width, height) * 0.34,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(32, 22, 15, 0.24)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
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
      if (resize()) {
        renderFrame(0);
      }
    });
    ro.observe(wrapper);

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = wrapperRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    pointerRef.current.tx = (px - 0.5) * 2;
    pointerRef.current.ty = (py - 0.5) * 2;
  };

  const handleMouseLeave = () => {
    pointerRef.current.tx = 0;
    pointerRef.current.ty = 0;
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '720px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.25rem',
        userSelect: 'none',
      }}
    >
      {/* FRAMED LIVING NATURE CANVAS */}
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '720px',
          aspectRatio: '16 / 10.5',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Warm ambient spotlight behind canvas */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '4% -2%',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(196, 164, 124, 0.34) 0%, transparent 72%)',
            filter: 'blur(24px)',
            pointerEvents: 'none',
          }}
        />

        {/* Soft floor shadow */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            bottom: '-2%',
            width: '84%',
            height: '12%',
            borderRadius: '50%',
            background: 'radial-gradient(ellipse at center, rgba(42, 42, 42, 0.22), transparent 72%)',
            filter: 'blur(12px)',
            pointerEvents: 'none',
          }}
        />

        {/* Organic framed canvas */}
        <div
          className="nature-canvas-float"
          role="button"
          tabIndex={0}
          aria-label="Animated nature canvas — click to view gallery"
          onClick={onExplore}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onExplore();
            }
          }}
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            padding: '13px',
            borderRadius: '20px',
            background: 'linear-gradient(145deg, #fffdf9, #f1e8da)',
            border: '1.5px solid var(--charcoal)',
            boxShadow:
              '0 28px 60px rgba(42, 42, 42, 0.22), inset 0 1px 0 rgba(255,255,255,0.9)',
            cursor: 'pointer',
            transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease',
          }}
        >
          <div
            ref={wrapperRef}
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              minHeight: '320px',
              borderRadius: '12px',
              overflow: 'hidden',
              backgroundColor: '#E9D6B8',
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

            {/* Minimal caption overlay matching the gallery aesthetic */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                padding: '2.2rem 1rem 0.85rem',
                background: 'linear-gradient(to top, rgba(20, 16, 13, 0.62), transparent)',
                color: '#fffdf9',
                pointerEvents: 'none',
                textAlign: 'left',
              }}
            >
              <span
                style={{
                  display: 'block',
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.22rem',
                  fontWeight: 500,
                  lineHeight: 1.1,
                }}
              >
                Golden Valley
              </span>
              <span
                style={{
                  fontSize: '0.58rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  opacity: 0.88,
                }}
              >
                Living Canvas · Interactive Nature Study
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* VIEW GALLERY BUTTON */}
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
        <button
          type="button"
          onClick={onExplore}
          className="filter-btn active"
          style={{ padding: '0.52rem 1.5rem', fontSize: '0.74rem', borderRadius: '999px' }}
        >
          View Gallery →
        </button>

        <span
          style={{
            fontSize: '0.64rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--pencil-gray)',
          }}
        >
          Move cursor to shift light &amp; depth · Click to explore
        </span>
      </div>

      <style>{`
        .nature-canvas-float {
          animation: natureCanvasFloat 6s ease-in-out infinite;
        }
        .nature-canvas-float:hover {
          transform: translateY(-4px) scale(1.008);
          box-shadow: 0 34px 70px rgba(42, 42, 42, 0.26), inset 0 1px 0 rgba(255,255,255,0.95);
        }
        @keyframes natureCanvasFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-7px); }
        }
      `}</style>
    </div>
  );
}
