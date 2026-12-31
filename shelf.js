// The hero: a row of books whose titles are questions followers ask. Books near the pointer rise.
import * as THREE from './lib/three.module.min.js';
import { createStage } from './lib/stage.js';

const W = 512, H = 768, INK = '#17110f', WHITE = '#f5f6f3', BLUE = '#1f3fd6', GREEN = '#0e5a3c', PINK = '#ffb3cb', YELLOW = '#ffd02e', SKY = '#a9d3f2', RED = '#c3200f';

// Small drawing helpers. Every picture sits in the lower part of the cover, under the title.
const disc = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const ring = (c, x, y, r, w, color, a = 0, b = 7) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
const box = (c, x, y, w, h, fill, r = 0) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const path = (c, points, w, color) => { c.strokeStyle = color; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.beginPath(); points.forEach((p) => c.lineTo(...p)); c.stroke(); };

// [title, background, text and main shape, second shape, picture]
const COVERS = [
  ['What do you eat on training days?', YELLOW, INK, WHITE, (c, a, b) => { disc(c, 256, 540, 180, b); disc(c, 215, 510, 62, '#f28a1c'); disc(c, 320, 580, 50, '#f28a1c'); }],
  ['How do I start running?', BLUE, WHITE, PINK, (c, a, b) => { for (let i = 0; i < 6; i++) ring(c, 512, 768, 110 + i * 62, 26, i % 2 ? a : b); }],
  ['Can I freeze it?', SKY, INK, WHITE, (c, a, b) => { for (let i = 0; i < 9; i++) box(c, 62 + (i % 3) * 134, 345 + (i / 3 | 0) * 130, 116, 112, b, 22); }],
  ['How heavy should I start?', INK, WHITE, YELLOW, (c, a, b) => { ring(c, 256, 420, 82, 38, b); disc(c, 256, 580, 142, b); }],
  ['What if I’m not flexible?', PINK, RED, RED, (c, a) => { for (let i = 0; i < 5; i++) ring(c, 256, 768, 90 + i * 72, 34, a, Math.PI, 0); }],
  ['Can I do this at home?', GREEN, WHITE, PINK, (c, a, b) => { c.fillStyle = b; c.beginPath(); c.moveTo(56, 540); c.lineTo(256, 340); c.lineTo(456, 540); c.lineTo(456, 768); c.lineTo(56, 768); c.fill(); box(c, 196, 580, 120, 188, GREEN); }],
  ['How long do you rest?', WHITE, INK, RED, (c, a, b) => { disc(c, 256, 540, 184, b); path(c, [[256, 420], [256, 540], [340, 590]], 26, WHITE); }],
  ['Can I swap the butter?', RED, WHITE, YELLOW, (c, a, b) => { box(c, 60, 480, 392, 150, b, 14); box(c, 350, 480, 102, 150, '#fff0a8', 14); box(c, 30, 650, 452, 24, a, 12); }],
  ['What mat is that?', SKY, BLUE, BLUE, (c, a) => { const p = []; for (let i = 0; i < 160; i++) { const r = 14 + i * 1.05; p.push([256 + Math.cos(i / 8) * r, 545 + Math.sin(i / 8) * r]); } path(c, p, 24, a); }],
  ['What time do you train?', YELLOW, RED, RED, (c, a) => { disc(c, 256, 600, 170, a); for (let i = 0; i < 6; i++) box(c, 0, 590 + i * 32, 512, 6 + i * 4, YELLOW); }],
  ['How do you get it that crispy?', GREEN, YELLOW, YELLOW, (c, a) => { box(c, 226, 340, 60, 150, a, 30); disc(c, 256, 600, 142, a); disc(c, 256, 600, 112, GREEN); disc(c, 256, 600, 58, a); }],
  ['What do you do on rest days?', BLUE, PINK, PINK, (c, a) => { disc(c, 256, 550, 176, a); disc(c, 336, 498, 158, BLUE); }],
  ['Is it meant to shake?', PINK, INK, BLUE, (c, a, b) => { for (let j = 0; j < 4; j++) path(c, Array.from({ length: 9 }, (_, i) => [i * 64, 400 + j * 92 + (i % 2) * 56]), 24, b); }],
  ['How do you prep for the week?', WHITE, GREEN, GREEN, (c, a) => { [4, 3, 5, 2, 4].forEach((n, i) => box(c, 52 + i * 84, 730 - n * 72, 68, n * 72, a, 10)); }],
  ['Where do I put my wrists?', RED, PINK, PINK, (c, a) => { for (const x of [146, 366]) { box(c, x - 34, 560, 68, 208, a); disc(c, x, 540, 72, a); for (let i = -2; i < 3; i++) path(c, [[x, 540], [x + i * 38, 420 + Math.abs(i) * 16]], 26, a); } }],
  ['What’s in your lunchbox?', INK, SKY, SKY, (c, a) => { box(c, 56, 380, 190, 320, a, 26); box(c, 266, 380, 190, 150, RED, 26); box(c, 266, 550, 190, 150, YELLOW, 26); }],
];

function cover([title, back, ink, second, picture]) {
  const el = document.createElement('canvas');
  el.width = W; el.height = H;
  const c = el.getContext('2d');
  c.fillStyle = back; c.fillRect(0, 0, W, H);
  picture(c, ink, second);
  c.fillStyle = ink;
  c.font = 'condensed 700 82px "Instrument Sans", sans-serif';
  let line = '', y = 98;
  for (const word of title.split(' ')) {
    if (line && c.measureText(`${line} ${word}`).width > W - 76) { c.fillText(line, 38, y); y += 76; line = word; } else line = line ? `${line} ${word}` : word;
  }
  c.fillText(line, 38, y);
  c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(20, 0, 5, H);   // hinge
  return el;
}
function pages() {
  const el = document.createElement('canvas');
  el.width = 64; el.height = 8;
  const c = el.getContext('2d');
  for (let x = 0; x < 64; x++) { c.fillStyle = x % 3 ? '#f3efe4' : '#cfc8b8'; c.fillRect(x, 0, 1, 8); }
  return el;
}

const COUNT = 30, books = [], v = new THREE.Vector3();
const pointer = { x: 0, y: 0, at: -1e9 };
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') Object.assign(pointer, { x: e.clientX, y: e.clientY + scrollY, at: performance.now() }); }, { passive: true });

await document.fonts.load('condensed 700 82px "Instrument Sans"').catch(() => {});

createStage(THREE, {
  canvas: document.querySelector('#shelf'), toneMapping: THREE.NoToneMapping,
  setup({ scene, renderer }) {
    scene.add(new THREE.AmbientLight('#fff', 1.7));
    const key = new THREE.DirectionalLight('#fff', 1.9);
    key.position.set(-3, 6, 7);
    scene.add(key);
    const texture = (el) => { const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
    const mat = (o) => new THREE.MeshLambertMaterial(o);
    const edge = mat({ map: texture(pages()) });
    const looks = COVERS.map((c) => { const cloth = mat({ color: c[1] }); return [edge, cloth, edge, cloth, mat({ map: texture(cover(c)) }), cloth]; });
    const shape = new THREE.BoxGeometry(1, 1.5, 0.15);
    for (let i = 0; i < COUNT; i++) {
      const group = new THREE.Group(), mesh = new THREE.Mesh(shape, looks[i % looks.length]);
      group.position.set(1.62 - i * 0.56, -1.6 + i * 0.06, 0.9 - i * 0.2);
      group.rotation.y = 0.32;
      group.add(mesh); scene.add(group);
      books.push({ mesh, y: 0, v: 0 });
    }
  },
  resize({ camera, portrait }) {
    camera.fov = portrait ? 31 : 19.5;
    camera.position.set(3.6, 2.15, 7.4);
    camera.lookAt(portrait ? 0.35 : -1.4, portrait ? -0.1 : 0.05, -0.6);
    camera.updateProjectionMatrix();
  },
  frame({ dt, time, reduced, camera, width, height }) {
    if (reduced) { for (const b of books) { b.y = b.v = 0; b.mesh.position.set(0, 0, 0); b.mesh.rotation.x = 0; } return; }
    const at = books.map((b) => { b.mesh.getWorldPosition(v).project(camera); return [(v.x + 1) / 2 * width, (1 - v.y) / 2 * height]; });
    // With no pointer (phones, or a mouse at rest) the wave walks along the row by itself.
    let { x, y } = pointer;
    if (performance.now() - pointer.at > 4000) {
      const u = (1 - Math.cos(time * 0.4)) / 2 * (width < 760 ? 5 : 13), i = Math.floor(u), k = u - i;
      x = at[i][0] + (at[i + 1][0] - at[i][0]) * k; y = at[i][1] + (at[i + 1][1] - at[i][1]) * k;
    }
    const reach = Math.max(width, height) * 0.085, h = Math.min(dt, 0.05) / 4;
    // On wide screens the front books rise less, so they stay clear of the headline.
    books.forEach((b, i) => {
      const lift = 0.62 * (width < height ? 1 : Math.min(1, (i + 1) / 7)) * Math.exp(-((at[i][0] - x) ** 2 + ((at[i][1] - y) * 0.55) ** 2) / reach ** 2);
      for (let s = 0; s < 4; s++) { b.v += ((lift - b.y) * 70 - b.v * 12.5) * h; b.y += b.v * h; }
      b.mesh.position.set(0, b.y, b.y * 0.35);
      b.mesh.rotation.x = -b.v * 0.012;
    });
  },
});
