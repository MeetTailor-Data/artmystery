// Generative paint canvas utilities

const PALETTE = ['#C4A47C','#7A4D2B','#29463C','#E2CCBA','#9E5025','#D4822E'];

function rand(min: number, max: number) { return Math.random()*(max-min)+min; }
function randChoice<T>(arr: T[]): T { return arr[Math.floor(Math.random()*arr.length)]; }

/* ── Brush Trail ── */
interface Stroke {
  x: number; y: number;
  color: string; r: number; rx: number;
  angle: number; alpha: number;
  life: number; decay: number;
  vx: number; vy: number;
}

let brushCanvas: HTMLCanvasElement | null = null;
let bctx: CanvasRenderingContext2D | null = null;
let brushRaf = 0;
const strokes: Stroke[] = [];
let lastX = 0, lastY = 0;

function onMouseMove(e: MouseEvent) {
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  const speed = Math.sqrt(dx*dx + dy*dy);
  if (speed < 2) return;
  lastX = e.clientX; lastY = e.clientY;
  const n = Math.min(Math.floor(speed/5)+1, 5);
  for (let i = 0; i < n; i++) {
    strokes.push({
      x: e.clientX+rand(-6,6), y: e.clientY+rand(-6,6),
      color: randChoice(PALETTE),
      r: rand(5,20), rx: rand(0.25,1),
      angle: rand(0,Math.PI),
      alpha: rand(0.3,0.7),
      life: 1, decay: rand(0.014,0.03),
      vx: rand(-0.7,0.7), vy: rand(-0.5,0.5),
    });
  }
  if (strokes.length > 100) strokes.splice(0, strokes.length-100);
}

function drawBrush() {
  if (!bctx || !brushCanvas) return;
  const {width: W, height: H} = brushCanvas;
  bctx.clearRect(0,0,W,H);
  for (let i = strokes.length-1; i >= 0; i--) {
    const s = strokes[i];
    bctx.save();
    bctx.translate(s.x, s.y); bctx.rotate(s.angle);
    bctx.beginPath();
    bctx.ellipse(0,0,s.r,s.r*s.rx,0,0,Math.PI*2);
    bctx.fillStyle = s.color;
    bctx.globalAlpha = s.alpha*s.life;
    bctx.fill(); bctx.restore();
    s.life -= s.decay; s.x += s.vx; s.y += s.vy; s.angle += .015;
    if (s.life <= 0) strokes.splice(i,1);
  }
  brushRaf = requestAnimationFrame(drawBrush);
}

export function initBrushTrail(canvas: HTMLCanvasElement) {
  brushCanvas = canvas;
  bctx = canvas.getContext('2d');
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('mousemove', onMouseMove);
  drawBrush();
  return () => {
    cancelAnimationFrame(brushRaf);
    document.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('resize', resize);
  };
}

/* ── Blob Paint BG ── */
interface Blob {
  x: number; y: number;
  rx: number; ry: number;
  angle: number; color: string;
  alpha: number; vx: number; vy: number; va: number;
}

export function initPaintBg(
  canvas: HTMLCanvasElement,
  opts: { count?: number; opacity?: number; colors?: string[] } = {}
) {
  const ctx = canvas.getContext('2d')!;
  const count = opts.count ?? 7;
  const opacity = opts.opacity ?? 0.18;
  const colors = opts.colors ?? PALETTE;
  let W = 0, H = 0, raf = 0;

  function resize() {
    W = canvas.width = canvas.offsetWidth || window.innerWidth;
    H = canvas.height = canvas.offsetHeight || window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const blobs: Blob[] = Array.from({length: count}, () => ({
    x: rand(.1,.9), y: rand(.1,.9),
    rx: rand(.12,.42), ry: rand(.08,.30),
    angle: rand(0,Math.PI),
    color: randChoice(colors),
    alpha: rand(.4,.9),
    vx: rand(-1,1), vy: rand(-1,1), va: rand(-.25,.25),
  }));

  let t = 0;
  function draw() {
    ctx.clearRect(0,0,W,H);
    t += .00035;
    blobs.forEach((b,i) => {
      const x = (b.x + Math.sin(t*b.vx+i)*.16)*W;
      const y = (b.y + Math.cos(t*b.vy+i)*.12)*H;
      ctx.save();
      ctx.translate(x,y); ctx.rotate(b.angle+t*b.va);
      ctx.beginPath();
      ctx.ellipse(0,0,b.rx*W,b.ry*H,0,0,Math.PI*2);
      ctx.fillStyle = b.color;
      ctx.globalAlpha = b.alpha*opacity;
      ctx.fill(); ctx.restore();
    });
    raf = requestAnimationFrame(draw);
  }
  draw();
  return () => { cancelAnimationFrame(raf); window.removeEventListener('resize',resize); };
}

/* ── Loader paint drops ── */
export function initLoaderPaint(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const drops = Array.from({length:20}, () => ({
    x: rand(0,canvas.width), y: rand(0,canvas.height),
    r: rand(50,200), color: randChoice(PALETTE),
    alpha: rand(.06,.2), vx: rand(-.5,.5), vy: rand(-.4,.4),
  }));
  let raf = 0;
  function draw() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    drops.forEach(d => {
      ctx.beginPath(); ctx.arc(d.x,d.y,d.r,0,Math.PI*2);
      ctx.fillStyle = d.color; ctx.globalAlpha = d.alpha; ctx.fill();
      d.x += d.vx; d.y += d.vy;
      if (d.x < -d.r) d.x = canvas.width+d.r;
      if (d.x > canvas.width+d.r) d.x = -d.r;
    });
    raf = requestAnimationFrame(draw);
  }
  draw();
  return () => cancelAnimationFrame(raf);
}
