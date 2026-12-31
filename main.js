// Fill these two in before going live. Until then the DM buttons go nowhere and the form says it is not connected.
const INSTAGRAM_HANDLE = '';
const FORM_KEY = '';   // the access key from web3forms.com (made to be public, safe to keep here)

const $$ = (s) => [...document.querySelectorAll(s)];
const $ = (s) => document.querySelector(s);

if (INSTAGRAM_HANDLE) for (const a of $$('.dm')) a.href = `https://ig.me/m/${INSTAGRAM_HANDLE}`;
const form = $('form');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = form.querySelector('button'), result = $('.result');
  if (!FORM_KEY) { result.textContent = "This form isn't connected yet, so nothing was sent."; return; }
  button.disabled = true;
  result.textContent = 'Sending';
  try {
    const body = new FormData(form);
    body.append('access_key', FORM_KEY);
    body.append('subject', 'New creator from the Shelfmade site');
    const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(res.status);
    form.reset();
    result.textContent = "Got it. We'll reply by email.";
  } catch {
    result.textContent = "That didn't send. Your details are still here, so please try again.";
  }
  button.disabled = false;
});

// The book is a set of rendered frames, and scrolling moves through them.
const FRAMES = 96;
const canvas = $('#book'), ctx = canvas.getContext('2d'), stage = $('.stage'), lines = $$('.line');
// When each caption is on screen, from 0 (top) to 1 (end of the animation).
const TIMES = [[-1, 0.34], [0.4, 0.74], [0.8, 2]];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const frames = [];
let current = 0, tickId = 0, shown = '';

const ramp = (p, a, b) => { const t = Math.min(Math.max((p - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function load(i) {
  return new Promise((done) => {
    const im = new Image();
    im.onload = () => { frames[i] = im; shown = ''; if (still.matches || !tickId) draw(current); done(); };
    im.onerror = done;
    im.src = `img/book/${String(i).padStart(3, '0')}.webp`;
  });
}
// Every 8th frame first so scrolling works early, then the gaps. Phones get every other frame.
async function loadAll() {
  await load(0);
  if (still.matches) return;
  const step = innerWidth <= 760 ? 2 : 1, order = [];
  for (const gap of [8, 4, 2, 1]) if (gap >= step) for (let i = 0; i < FRAMES; i += gap) if (!order.includes(i)) order.push(i);
  if (!order.includes(FRAMES - 1)) order.push(FRAMES - 1);
  const queue = order.filter((i) => !frames[i]);
  await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await load(queue.shift()); }));
}
function nearest(i) {
  for (let d = 0; d < FRAMES; d++) { if (frames[i - d]) return i - d; if (frames[i + d]) return i + d; }
  return -1;
}

function draw(p) {
  const ratio = Math.min(devicePixelRatio || 1, 2), W = canvas.clientWidth, H = canvas.clientHeight, phone = W <= 760;
  const i = nearest(Math.round(p * (FRAMES - 1))), key = [i, p, W, H, ratio].join();
  if (i < 0 || key === shown) return;
  shown = key;
  if (canvas.width !== Math.round(W * ratio) || canvas.height !== Math.round(H * ratio)) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
  const im = frames[i], open = ramp(p, 0.2, 0.38) * (1 - ramp(p, 0.78, 0.94));
  // Closed, the book can be large and sit to the right. Open, the whole spread has to fit.
  const closedH = phone ? H * 0.72 : Math.min(H * 1.24, W * 0.86), openH = phone ? W * 0.99 / (1440 / 1080 * 0.68) : Math.min(H, W * 0.62);
  const h = still.matches ? H * 1.1 : mix(closedH, openH, open), w = h * im.width / im.height;
  const x = still.matches ? W / 2 : W * (phone ? 0.5 : mix(0.7, 0.67, open)), y = still.matches ? H * 0.52 : H * (phone ? 0.37 : mix(0.5, 0.47, open));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
}
function captions(p) {
  lines.forEach((line, i) => {
    const [a, b] = TIMES[i], o = ramp(p, a, a + 0.04) * (1 - ramp(p, b - 0.04, b));
    line.style.opacity = o;
    line.style.visibility = o < 0.01 ? 'hidden' : 'visible';
  });
}

const target = () => Math.min(Math.max(-stage.getBoundingClientRect().top / (stage.offsetHeight - innerHeight), 0), 1);
function tick() {
  const goal = target();
  current += (goal - current) * 0.12;
  if (Math.abs(goal - current) < 0.0004) current = goal;
  draw(current); captions(current);
  tickId = current === goal ? 0 : requestAnimationFrame(tick);
}
const wake = () => { if (!still.matches && !tickId) tickId = requestAnimationFrame(tick); };
function setup() {
  cancelAnimationFrame(tickId); tickId = 0; shown = '';
  document.documentElement.classList.toggle('motion', !still.matches);
  if (still.matches) { current = 0; for (const l of lines) l.removeAttribute('style'); }
  else { current = target(); captions(current); }
  draw(current);
  loadAll();
}
addEventListener('scroll', wake, { passive: true });
addEventListener('resize', () => draw(current));
still.addEventListener('change', setup);
setup();
