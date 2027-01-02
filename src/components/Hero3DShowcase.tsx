import { useRef, useEffect } from 'react';
import type { Artwork } from '@/hooks/useArtCatalog';

interface Hero3DShowcaseProps {
  artworks?: Artwork[];
  onExplore?: () => void;
  isNight?: boolean;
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r},${g},${bl})`;
}

export default function Hero3DShowcase({ isNight = false }: Hero3DShowcaseProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nightTargetRef = useRef(isNight ? 1 : 0);

  useEffect(() => {
    nightTargetRef.current = isNight ? 1 : 0;
  }, [isNight]);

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
    let nightMix = nightTargetRef.current;
    const pointer = { tx: 0, ty: 0, cx: 0, cy: 0 };

    const stars = Array.from({ length: 65 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 52) / 100,
      r: 0.8 + (i % 3) * 0.65,
      phase: i * 1.7,
    }));

    const clouds: Cloud[] = [
      { x: 0.16, y: 0.16, scale: 1.0, speed: 0.008, alpha: 0.72 },
      { x: 0.56, y: 0.12, scale: 1.25, speed: 0.0055, alpha: 0.65 },
      { x: 0.84, y: 0.24, scale: 0.85, speed: 0.0095, alpha: 0.60 },
      { x: 0.36, y: 0.29, scale: 0.68, speed: 0.0068, alpha: 0.48 },
    ];

    const birds: Bird[] = [
      { x: 0.46, y: 0.22, size: 12, speed: 0.026, flapSpeed: 6.2, phase: 0.0, amp: 5 },
      { x: 0.50, y: 0.20, size: 9, speed: 0.029, flapSpeed: 7.0, phase: 1.3, amp: 4 },
      { x: 0.42, y: 0.25, size: 10, speed: 0.024, flapSpeed: 5.8, phase: 2.6, amp: 6 },
      { x: 0.70, y: 0.29, size: 8, speed: 0.021, flapSpeed: 6.8, phase: 0.8, amp: 3.5 },
      { x: 0.75, y: 0.27, size: 11, speed: 0.023, flapSpeed: 5.6, phase: 3.4, amp: 5 },
      { x: 0.88, y: 0.17, size: 7, speed: 0.019, flapSpeed: 7.4, phase: 4.5, amp: 3 },
      { x: 0.60, y: 0.15, size: 6.5, speed: 0.018, flapSpeed: 7.1, phase: 5.2, amp: 2.5 },
    ];

    const smoke: SmokePuff[] = [];
    let smokeTimer = 0;

    const motes = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 37) % 100) / 100,
      y: 0.24 + ((i * 53) % 68) / 100,
      r: 1.4 + (i % 3) * 0.75,
      speed: 0.006 + (i % 4) * 0.0025,
      phase: i * 1.1,
    }));

    const drawRoundRect = (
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
      const nextW = Math.max(1, wrapper.clientWidth || window.innerWidth);
      const nextH = Math.max(1, wrapper.clientHeight || window.innerHeight);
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

    const drawCloud = (cx: number, cy: number, s: number, alpha: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.fillStyle =
        nightMix > 0.5
          ? `rgba(180, 195, 225, ${alpha * (1 - nightMix * 0.65)})`
          : `rgba(255, 249, 236, ${alpha * (1 - nightMix * 0.55)})`;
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

      ctx.fillStyle = lerpColor('#4A3528', '#1A1822', nightMix);
      ctx.fillRect(-2.5, -10, 5, 12);

      ctx.rotate(sway);

      const tiers = [
        { y: -12, w: 18, h: 24 },
        { y: -26, w: 14, h: 22 },
        { y: -39, w: 10, h: 18 },
      ];
      for (const tier of tiers) {
        ctx.fillStyle = colorDark;
        ctx.beginPath();
        ctx.moveTo(0, tier.y - tier.h);
        ctx.lineTo(-tier.w, tier.y);
        ctx.lineTo(0, tier.y + 1);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = colorLight;
        ctx.beginPath();
        ctx.moveTo(0, tier.y - tier.h);
        ctx.lineTo(tier.w, tier.y);
        ctx.lineTo(0, tier.y + 1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    const drawHouse = (hx: number, hy: number, scale: number, t: number) => {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.scale(scale, scale);

      // Warm window ground spill at night
      if (nightMix > 0.1) {
        const spill = ctx.createRadialGradient(16, -4, 4, 16, 8, 72);
        spill.addColorStop(0, `rgba(255, 208, 110, ${nightMix * 0.34})`);
        spill.addColorStop(1, 'rgba(255, 208, 110, 0)');
        ctx.fillStyle = spill;
        ctx.beginPath();
        ctx.ellipse(16, 8, 72, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(18, 22, 20, 0.3)';
      ctx.beginPath();
      ctx.ellipse(2, 4, 48, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = lerpColor('#7D4232', '#3F272B', nightMix);
      ctx.fillRect(14, -62, 11, 24);
      ctx.fillStyle = lerpColor('#5E2F23', '#2B1A1E', nightMix);
      ctx.fillRect(12, -65, 15, 5);

      ctx.fillStyle = lerpColor('#F3E8D4', '#8A848E', nightMix);
      ctx.beginPath();
      ctx.moveTo(-34, 2);
      ctx.lineTo(-34, -32);
      ctx.lineTo(2, -32);
      ctx.lineTo(2, 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = lerpColor('#E0D1B8', '#6B6874', nightMix);
      ctx.beginPath();
      ctx.moveTo(2, 2);
      ctx.lineTo(2, -32);
      ctx.lineTo(18, -48);
      ctx.lineTo(34, -32);
      ctx.lineTo(34, 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = lerpColor('#A84E37', '#583034', nightMix);
      ctx.beginPath();
      ctx.moveTo(-40, -30);
      ctx.lineTo(-18, -50);
      ctx.lineTo(18, -50);
      ctx.lineTo(-2, -30);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = lerpColor('#7F3727', '#3E2126', nightMix);
      ctx.beginPath();
      ctx.moveTo(18, -50);
      ctx.lineTo(39, -30);
      ctx.lineTo(34, -30);
      ctx.lineTo(18, -45);
      ctx.lineTo(2, -30);
      ctx.lineTo(-2, -30);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = lerpColor('#5D3928', '#33201B', nightMix);
      drawRoundRect(-22, -17, 13, 19, 6, 0);
      ctx.fill();
      ctx.fillStyle = '#E8BE6E';
      ctx.beginPath();
      ctx.arc(-12.5, -7.5, 1.4, 0, Math.PI * 2);
      ctx.fill();

      const glow = 0.88 + Math.sin(t * 2.4) * 0.08 + Math.sin(t * 5.7) * 0.04;
      const drawWin = (wx: number, wy: number, ww: number, wh: number) => {
        ctx.save();
        ctx.fillStyle = `rgba(255, 214, 122, ${glow * (0.26 + nightMix * 0.42)})`;
        ctx.beginPath();
        ctx.arc(wx + ww / 2, wy + wh / 2, ww * (1.2 + nightMix * 0.9), 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#3B2820';
        ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
        ctx.fillStyle = `rgba(255, 224, 138, ${glow})`;
        ctx.fillRect(wx, wy, ww, wh);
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
      drawWin(11, -24, 13, 13);
      drawWin(14, -40, 7, 7);

      ctx.fillStyle = lerpColor('#9C9182', '#4D4A56', nightMix);
      ctx.fillRect(-35, -1, 70, 4);
      ctx.restore();
    };

    const drawBird = (x: number, y: number, size: number, wingAngle: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = lerpColor('#2B2420', '#D8DCE8', nightMix);
      ctx.globalAlpha = 1 - nightMix * 0.65;
      ctx.lineWidth = Math.max(1.4, size * 0.16);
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
      elapsed += dt;
      const t = elapsed;
      nightMix += (nightTargetRef.current - nightMix) * Math.min(1, dt * 3.5);
      const unit = Math.min(width / 980, height / 620);

      pointer.cx += (pointer.tx - pointer.cx) * Math.min(1, dt * 6);
      pointer.cy += (pointer.ty - pointer.cy) * Math.min(1, dt * 6);

      ctx.clearRect(0, 0, width, height);

      // 1. Sky
      const sky = ctx.createLinearGradient(0, 0, 0, height * 0.68);
      sky.addColorStop(0, lerpColor('#E9D6B8', '#0D1326', nightMix));
      sky.addColorStop(0.45, lerpColor('#F3C78C', '#1D2542', nightMix));
      sky.addColorStop(0.85, lerpColor('#E89B67', '#333156', nightMix));
      sky.addColorStop(1, lerpColor('#D88055', '#463858', nightMix));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Twinkling stars at night
      if (nightMix > 0.05) {
        for (const s of stars) {
          const twinkle = 0.45 + 0.55 * Math.sin(t * 2.2 + s.phase);
          ctx.fillStyle = `rgba(255, 248, 224, ${(nightMix * twinkle * 0.85).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Sun / Moon
      const sunX = width * 0.72 + pointer.cx * -12;
      const sunY = height * (0.36 - nightMix * 0.08) + pointer.cy * -8;
      const sunR = Math.min(width, height) * (0.115 - nightMix * 0.03);
      const pulse = 1 + Math.sin(t * 1.5) * 0.035;

      const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.35, sunX, sunY, sunR * 3.8);
      halo.addColorStop(0, nightMix > 0.5 ? 'rgba(220, 232, 255, 0.42)' : 'rgba(255, 244, 200, 0.78)');
      halo.addColorStop(0.35, nightMix > 0.5 ? 'rgba(155, 178, 230, 0.16)' : 'rgba(250, 198, 118, 0.32)');
      halo.addColorStop(1, 'rgba(250, 198, 118, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * 3.8, 0, Math.PI * 2);
      ctx.fill();

      if (nightMix < 0.95) {
        ctx.save();
        ctx.globalAlpha = 1 - nightMix;
        ctx.translate(sunX, sunY);
        ctx.rotate(t * 0.1);
        for (let i = 0; i < 12; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI * 2) / 12);
          ctx.fillStyle = 'rgba(255, 240, 190, 0.18)';
          ctx.beginPath();
          ctx.moveTo(-sunR * 0.16, -sunR * 1.12);
          ctx.lineTo(0, -sunR * (1.75 + (i % 2) * 0.25) * pulse);
          ctx.lineTo(sunR * 0.16, -sunR * 1.12);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      const disc = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
      disc.addColorStop(0, lerpColor('#FFF8E1', '#F4F7FF', nightMix));
      disc.addColorStop(1, lerpColor('#F6BE65', '#C8D6F0', nightMix));
      ctx.fillStyle = disc;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 3. Clouds
      for (const c of clouds) {
        c.x += c.speed * dt;
        if (c.x > 1.18) c.x = -0.18;
        drawCloud(c.x * width + pointer.cx * -14, c.y * height + pointer.cy * -5, c.scale * unit * 1.35, c.alpha);
      }

      // 4. Far mountains
      ctx.save();
      ctx.translate(pointer.cx * -9, pointer.cy * -4);
      ctx.fillStyle = lerpColor('#9D837C', '#2E2F4C', nightMix);
      ctx.beginPath();
      ctx.moveTo(-50, height * 0.66);
      ctx.lineTo(width * 0.12, height * 0.43);
      ctx.lineTo(width * 0.30, height * 0.56);
      ctx.lineTo(width * 0.48, height * 0.40);
      ctx.lineTo(width * 0.66, height * 0.53);
      ctx.lineTo(width * 0.84, height * 0.37);
      ctx.lineTo(width * 0.98, height * 0.52);
      ctx.lineTo(width + 50, height * 0.56);
      ctx.lineTo(width + 50, height * 0.8);
      ctx.lineTo(-50, height * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 5. Mid mountains
      ctx.save();
      ctx.translate(pointer.cx * -16, pointer.cy * -7);
      ctx.fillStyle = lerpColor('#5F5A58', '#1F2237', nightMix);
      ctx.beginPath();
      ctx.moveTo(-50, height * 0.72);
      ctx.lineTo(width * 0.10, height * 0.54);
      ctx.lineTo(width * 0.34, height * 0.44);
      ctx.lineTo(width * 0.52, height * 0.60);
      ctx.lineTo(width * 0.62, height * 0.42);
      ctx.lineTo(width * 0.76, height * 0.58);
      ctx.lineTo(width * 0.90, height * 0.41);
      ctx.lineTo(width + 50, height * 0.56);
      ctx.lineTo(width + 50, height * 0.85);
      ctx.lineTo(-50, height * 0.85);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = lerpColor('#7E6E62', '#2E324B', nightMix);
      ctx.beginPath();
      ctx.moveTo(width * 0.62, height * 0.42);
      ctx.lineTo(width * 0.76, height * 0.58);
      ctx.lineTo(width * 0.64, height * 0.63);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(width * 0.90, height * 0.41);
      ctx.lineTo(width * 0.79, height * 0.59);
      ctx.lineTo(width * 0.91, height * 0.62);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = nightMix > 0.5 ? 'rgba(205, 218, 245, 0.72)' : 'rgba(255, 245, 224, 0.86)';
      const peaks = [
        { x: width * 0.62, y: height * 0.42, s: 1.0 },
        { x: width * 0.90, y: height * 0.41, s: 1.05 },
        { x: width * 0.34, y: height * 0.44, s: 0.9 },
      ];
      for (const pk of peaks) {
        const dx = 46 * unit * pk.s;
        const dy = 40 * unit * pk.s;
        ctx.beginPath();
        ctx.moveTo(pk.x, pk.y);
        ctx.lineTo(pk.x - dx, pk.y + dy);
        ctx.lineTo(pk.x - dx * 0.35, pk.y + dy * 0.78);
        ctx.lineTo(pk.x + dx * 0.1, pk.y + dy * 1.06);
        ctx.lineTo(pk.x + dx * 0.55, pk.y + dy * 0.8);
        ctx.lineTo(pk.x + dx * 0.95, pk.y + dy * 0.96);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 6. Flying birds
      for (const b of birds) {
        b.x += b.speed * dt;
        if (b.x > 1.12) b.x = -0.12;
        const bx = b.x * width + pointer.cx * -20;
        const by = b.y * height + Math.sin(t * 1.8 + b.phase) * b.amp + pointer.cy * -9;
        drawBird(bx, by, b.size * unit * 1.15, t * b.flapSpeed + b.phase);
      }

      // 7. Rolling hills
      ctx.save();
      ctx.translate(pointer.cx * -22, pointer.cy * -9);
      const backHill = ctx.createLinearGradient(0, height * 0.58, 0, height * 0.84);
      backHill.addColorStop(0, lerpColor('#6A7B56', '#21302D', nightMix));
      backHill.addColorStop(1, lerpColor('#4C5E42', '#172322', nightMix));
      ctx.fillStyle = backHill;
      ctx.beginPath();
      ctx.moveTo(-50, height * 0.66);
      ctx.quadraticCurveTo(width * 0.25, height * 0.57, width * 0.58, height * 0.63);
      ctx.quadraticCurveTo(width * 0.84, height * 0.68, width + 50, height * 0.59);
      ctx.lineTo(width + 50, height + 30);
      ctx.lineTo(-50, height + 30);
      ctx.closePath();
      ctx.fill();

      const fgHill = ctx.createLinearGradient(0, height * 0.64, 0, height);
      fgHill.addColorStop(0, lerpColor('#556B45', '#192624', nightMix));
      fgHill.addColorStop(1, lerpColor('#31422C', '#0F1818', nightMix));
      ctx.fillStyle = fgHill;
      ctx.beginPath();
      ctx.moveTo(-50, height * 0.72);
      ctx.quadraticCurveTo(width * 0.34, height * 0.64, width * 0.66, height * 0.74);
      ctx.quadraticCurveTo(width * 0.86, height * 0.80, width + 50, height * 0.70);
      ctx.lineTo(width + 50, height + 40);
      ctx.lineTo(-50, height + 40);
      ctx.closePath();
      ctx.fill();

      // 8. Winding River
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(width * 0.72, height * 0.625);
      ctx.bezierCurveTo(width * 0.82, height * 0.68, width * 0.66, height * 0.75, width * 0.88, height * 0.86);
      ctx.bezierCurveTo(width * 0.96, height * 0.90, width * 0.88, height * 0.97, width * 0.80, height + 30);
      ctx.lineTo(width * 0.48, height + 30);
      ctx.bezierCurveTo(width * 0.62, height * 0.92, width * 0.74, height * 0.86, width * 0.64, height * 0.78);
      ctx.bezierCurveTo(width * 0.56, height * 0.71, width * 0.70, height * 0.67, width * 0.68, height * 0.625);
      ctx.closePath();

      const riverGrad = ctx.createLinearGradient(0, height * 0.62, 0, height);
      riverGrad.addColorStop(0, lerpColor('#D9A773', '#495D82', nightMix));
      riverGrad.addColorStop(0.22, lerpColor('#6B9092', '#263C5B', nightMix));
      riverGrad.addColorStop(0.58, lerpColor('#3E6B75', '#1B2D47', nightMix));
      riverGrad.addColorStop(1, lerpColor('#26444D', '#111E31', nightMix));
      ctx.fillStyle = riverGrad;
      ctx.fill();

      ctx.clip();
      for (let i = 0; i < 14; i++) {
        const prog = (i / 14 + t * 0.11) % 1;
        const ry = height * (0.64 + prog * 0.37);
        const rx = width * (0.71 + Math.sin(prog * Math.PI * 2.1 + 0.3) * 0.06);
        const rw = (22 + prog * 70) * (0.8 + 0.2 * Math.sin(t * 2.5 + i));
        const alpha = (1 - Math.abs(prog - 0.38) * 1.3) * 0.46;
        if (alpha > 0.02) {
          ctx.fillStyle =
            nightMix > 0.5
              ? `rgba(215, 230, 255, ${alpha.toFixed(3)})`
              : `rgba(255, 232, 175, ${alpha.toFixed(3)})`;
          drawRoundRect(rx - rw / 2, ry, rw, 3 + prog * 3, 4);
          ctx.fill();
        }
      }
      ctx.strokeStyle = 'rgba(220, 240, 242, 0.24)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 9; i++) {
        const prog = (i / 9 + t * 0.16) % 1;
        const ry = height * (0.66 + prog * 0.34);
        const rx = width * 0.63 + prog * width * 0.11 + Math.sin(t * 1.4 + i) * 12;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.quadraticCurveTo(rx + 24, ry + 3, rx + 52 + prog * 24, ry + 1);
        ctx.stroke();
      }
      ctx.restore();

      // 9. Pine trees
      const sway = (o: number) => Math.sin(t * 1.5 + o) * 0.035;
      drawPineTree(width * 0.87, height * 0.72, 0.92 * unit, lerpColor('#2C3E2B', '#141E22', nightMix), lerpColor('#3E553A', '#1F2E32', nightMix), sway(0.2));
      drawPineTree(width * 0.92, height * 0.76, 1.15 * unit, lerpColor('#253525', '#10181C', nightMix), lerpColor('#364D34', '#1A272B', nightMix), sway(1.1));
      drawPineTree(width * 0.96, height * 0.72, 0.82 * unit, lerpColor('#2C3E2B', '#141E22', nightMix), lerpColor('#3E553A', '#1F2E32', nightMix), sway(2.0));
      drawPineTree(width * 0.44, height * 0.74, 0.82 * unit, lerpColor('#273826', '#131D21', nightMix), lerpColor('#3A5036', '#1D2B2F', nightMix), sway(0.7));
      drawPineTree(width * 0.61, height * 0.74, 0.72 * unit, lerpColor('#2F422D', '#152024', nightMix), lerpColor('#435C3E', '#203034', nightMix), sway(2.5));

      // 10. House + chimney smoke
      const hx = width * 0.54;
      const hy = height * 0.775;
      const hs = Math.max(0.85, unit * 1.18);

      ctx.fillStyle = 'rgba(218, 200, 170, 0.45)';
      ctx.beginPath();
      ctx.ellipse(hx + 34 * hs, hy + 18 * hs, 10 * hs, 3.4 * hs, 0.35, 0, Math.PI * 2);
      ctx.ellipse(hx + 56 * hs, hy + 28 * hs, 12 * hs, 3.8 * hs, 0.28, 0, Math.PI * 2);
      ctx.fill();

      smokeTimer += dt;
      if (smokeTimer > 0.46) {
        smokeTimer = 0;
        smoke.push({
          x: hx + 20 * hs,
          y: hy - 68 * hs,
          r: 4 * hs,
          vx: (12 + Math.random() * 8) * hs,
          vy: (-24 - Math.random() * 10) * hs,
          life: 0,
          maxLife: 3.4,
        });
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
        ctx.fillStyle =
          nightMix > 0.5
            ? `rgba(185, 195, 220, ${(1 - ratio) * 0.28})`
            : `rgba(255, 248, 236, ${(1 - ratio) * 0.5})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r + ratio * 16 * hs, 0, Math.PI * 2);
        ctx.fill();
      }

      drawHouse(hx, hy, hs, t);

      drawPineTree(width * 0.96, height * 0.93, 1.38 * unit, lerpColor('#1B271B', '#0C1216', nightMix), lerpColor('#2C3F2A', '#162024', nightMix), sway(0.4));
      drawPineTree(width * 0.04, height * 0.93, 1.2 * unit, lerpColor('#1E2B1E', '#0D1418', nightMix), lerpColor('#2F432C', '#182328', nightMix), sway(1.7));

      ctx.restore();

      // 11. Floating golden dust motes (turn into glowing fireflies at night)
      for (const m of motes) {
        m.x += m.speed * dt;
        if (m.x > 1.04) m.x = -0.04;
        const mx = m.x * width;
        const my = m.y * height + Math.sin(t * 1.4 + m.phase) * 7;
        const glowAmt = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.4 + m.phase));
        if (nightMix > 0.2) {
          const fg = ctx.createRadialGradient(mx, my, 0, mx, my, m.r * 5);
          fg.addColorStop(0, `rgba(255, 236, 140, ${(glowAmt * nightMix * 0.75).toFixed(3)})`);
          fg.addColorStop(1, 'rgba(255, 236, 140, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(mx, my, m.r * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(255, 242, 180, ${(glowAmt * (0.7 + nightMix * 0.3)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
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
        zIndex: 0,
        pointerEvents: 'none',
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

      {/* Soft 44% veil on left side (adapts cleanly for Day & Night and strengthens slightly on mobile) */}
      <div
        className={isNight ? 'hero-veil hero-veil-night' : 'hero-veil hero-veil-day'}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          transition: 'background 0.6s ease',
        }}
      />

      {/* Subtle bottom fade into the marquee */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '90px',
          zIndex: 1,
          background: isNight
            ? 'linear-gradient(to top, rgba(13, 17, 29, 0.35), transparent)'
            : 'linear-gradient(to top, rgba(250, 246, 238, 0.24), transparent)',
          transition: 'background 0.6s ease',
        }}
      />

      <style>{`
        .hero-veil-day {
          background: linear-gradient(102deg, rgba(250, 246, 238, 0.62) 0%, rgba(250, 246, 238, 0.44) 34%, rgba(250, 246, 238, 0.18) 58%, rgba(250, 246, 238, 0.04) 84%, rgba(250, 246, 238, 0) 100%);
        }
        .hero-veil-night {
          background: linear-gradient(102deg, rgba(13, 17, 29, 0.72) 0%, rgba(13, 17, 29, 0.46) 38%, rgba(13, 17, 29, 0.16) 64%, rgba(13, 17, 29, 0) 100%);
        }
        @media (max-width: 768px) {
          .hero-veil-day {
            background: linear-gradient(180deg, rgba(250, 246, 238, 0.68) 0%, rgba(250, 246, 238, 0.56) 58%, rgba(250, 246, 238, 0.28) 100%);
          }
          .hero-veil-night {
            background: linear-gradient(180deg, rgba(13, 17, 29, 0.74) 0%, rgba(13, 17, 29, 0.58) 58%, rgba(13, 17, 29, 0.34) 100%);
          }
        }
      `}</style>
    </div>
  );
}
