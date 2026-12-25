// Космонавты: модель из кода, чтобы цвет, шапка, очки, настроение и звёзды сочетались как угодно.
// Признаки те же, что на карточках (art.js): по ним ребёнок ищет предателя.
import * as THREE from 'three';
import { Kit, canvasTexture, label, toy, turn, free } from './kit.js';

const HAIR = ['#7c2d12', '#1c1917', '#f59e0b', '#a16207', '#be123c', '#44403c'];
const SKIN = ['#ffd9b3', '#f1c08d', '#c98a5b', '#8d5a3a'];
const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const LINE = '#0f172a';

const glass = new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false });
glass.userData.shared = true;

// Лицо рисуем на холсте: так настроение видно издалека.
function faceTexture(mood) {
  return canvasTexture(256, 256, c => {
    c.lineCap = 'round'; c.lineJoin = 'round';
    const line = (w, f) => { c.lineWidth = w; c.strokeStyle = LINE; c.beginPath(); f(); c.stroke(); };
    for (const x of [82, 174]) {
      if (mood === 'sleepy') { line(12, () => c.arc(x, 112, 20, 0.15 * Math.PI, 0.85 * Math.PI)); continue; }
      c.fillStyle = LINE; c.beginPath(); c.ellipse(x, 120, 19, 25, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 7, 110, 8, 0, 7); c.fill();
    }
    if (mood === 'angry') { line(14, () => { c.moveTo(50, 72); c.lineTo(108, 94); c.moveTo(206, 72); c.lineTo(148, 94); }); line(12, () => c.arc(128, 212, 26, 1.2 * Math.PI, 1.8 * Math.PI)); }
    if (mood === 'sad') {
      line(12, () => { c.moveTo(52, 88); c.lineTo(106, 72); c.moveTo(204, 88); c.lineTo(150, 72); });
      line(12, () => c.arc(128, 214, 28, 1.15 * Math.PI, 1.85 * Math.PI));
      c.fillStyle = '#38bdf8'; c.beginPath(); c.moveTo(66, 148); c.quadraticCurveTo(44, 186, 66, 192); c.quadraticCurveTo(88, 186, 66, 148); c.fill();
    }
    if (mood === 'happy') {
      c.fillStyle = '#7f1d1d'; c.beginPath(); c.arc(128, 168, 32, 0, Math.PI); c.closePath(); c.fill(); line(9, () => { c.arc(128, 168, 32, 0, Math.PI); c.closePath(); });
      c.fillStyle = 'rgba(244,114,182,.5)'; for (const x of [44, 212]) { c.beginPath(); c.arc(x, 160, 17, 0, 7); c.fill(); }
    }
    if (mood === 'sleepy') {
      c.fillStyle = '#7f1d1d'; c.beginPath(); c.ellipse(128, 184, 13, 16, 0, 0, 7); c.fill();
      c.fillStyle = '#1d4ed8'; c.font = '900 52px Nunito, sans-serif'; c.fillText('z', 206, 72); c.font = '900 36px Nunito, sans-serif'; c.fillText('z', 232, 40);
    }
  });
}

const starTexture = n => canvasTexture(256, 160, c => {
  const star = (x, y, r) => {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath(); c.fillStyle = '#fde047'; c.fill(); c.lineWidth = 7; c.strokeStyle = LINE; c.lineJoin = 'round'; c.stroke();
  };
  const row = (k, y, r) => { for (let i = 0; i < k; i++) star(128 + (i - (k - 1) / 2) * 80, y, r); };
  if (n > 3) { row(3, 44, 36); row(n - 3, 116, 36); } else row(n, 80, 38);
});

const HEADS = {
  hat: k => k.cyl(0.62, 0.62, 0.07, '#a16207', 0, 1.9, 0).cyl(0.33, 0.37, 0.42, '#a16207', 0, 1.94, 0).cyl(0.375, 0.385, 0.1, '#fde68a', 0, 1.98, 0),
  cap: k => k.geo(new THREE.SphereGeometry(0.53, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), '#0ea5e9', 0, 1.52, 0).box(0.62, 0.07, 0.5, '#0369a1', 0, 1.74, 0.56, { rx: -0.12 }).ball(0.06, '#ffffff', 0, 2.06, 0),
  crown: k => {
    k.cyl(0.4, 0.36, 0.2, '#facc15', 0, 1.9, 0);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; k.geo(new THREE.ConeGeometry(0.13, 0.28, 8), '#facc15', Math.sin(a) * 0.33, 2.2, Math.cos(a) * 0.33).ball(0.055, i % 2 ? '#3b82f6' : '#ef4444', Math.sin(a) * 0.34, 2.36, Math.cos(a) * 0.34); }
    return k;
  },
  bow: k => k.geo(new THREE.ConeGeometry(0.2, 0.42, 12), '#ec4899', -0.24, 2.08, 0.1, { rz: -Math.PI / 2 }).geo(new THREE.ConeGeometry(0.2, 0.42, 12), '#ec4899', 0.24, 2.08, 0.1, { rz: Math.PI / 2 }).ball(0.12, '#f9a8d4', 0, 2.08, 0.12)
};

// s: { name, g, color, head, glasses, item, mood, stars }
export function astronaut(s, { tag = false } = {}) {
  const h = hash(s.name || 'me'), hair = HAIR[h % HAIR.length], skin = SKIN[(h >> 3) % SKIN.length];
  const suit = SDE.color(s.color).hex, dark = `#${new THREE.Color(suit).multiplyScalar(0.62).getHexString()}`, girl = s.g === 'girl';
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);

  const k = new Kit();
  k.box(0.76, 0.76, 0.56, suit, 0, 0.44, 0, { r: 0.24 }).box(0.5, 0.56, 0.26, dark, 0, 0.56, -0.38, { r: 0.1 });
  if (!s.stars) k.box(0.4, 0.2, 0.08, '#e2e8f0', 0, 0.68, 0.26, { r: 0.04 }).ball(0.045, '#ef4444', -0.1, 0.78, 0.31).ball(0.045, '#22c55e', 0.1, 0.78, 0.31);
  k.torus(0.32, 0.07, '#f8fafc', 0, 1.18, 0, { rx: Math.PI / 2 });
  body.add(k.mesh());

  // голова и волосы. Голова чуть запрокинута: камера смотрит сверху, а лицо должно быть видно
  const head = new THREE.Group(), up = o => { o.position.y -= 1.45; head.add(o); return o; };
  head.position.y = 1.45; head.rotation.x = -0.42;
  body.add(head);
  k.ball(0.36, skin, 0, 1.52, 0);
  k.geo(new THREE.SphereGeometry(0.4, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, 0, 1.55, -0.03, { rx: -0.35 });
  k.geo(new THREE.SphereGeometry(0.385, 18, 14, Math.PI, Math.PI), hair, 0, 1.52, -0.02);
  if (girl) k.ball(0.17, hair, -0.34, 1.36, -0.08, { sy: 1.5 }).ball(0.17, hair, 0.34, 1.36, -0.08, { sy: 1.5 });
  if (s.glasses) for (const x of [-1, 1]) k.torus(0.105, 0.026, '#111827', x * 0.135, 1.53, 0.355, { ry: x * 0.3 });
  if (s.glasses) k.box(0.08, 0.03, 0.03, '#111827', 0, 1.52, 0.38);
  if (s.head) HEADS[s.head](k);
  up(k.mesh());

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.366, 20, 14, Math.PI / 2 - 0.85, 1.7, Math.PI / 2 - 0.72, 1.5),
    new THREE.MeshBasicMaterial({ map: faceTexture(s.mood || 'happy'), transparent: true, depthWrite: false }));
  face.position.set(0, 1.52, 0);
  up(face);
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), glass);
  bubble.position.y = 1.52; bubble.renderOrder = 2;
  up(bubble);
  if (s.stars) {
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.475), new THREE.MeshBasicMaterial({ map: starTexture(s.stars), transparent: true }));
    badge.position.set(-0.03, 0.78, 0.36);
    badge.rotation.x = -0.35;
    body.add(badge);
  }

  const limb = (x, y, make) => { const p = new THREE.Group(); p.position.set(x, y, 0); const kk = new Kit(); make(kk); p.add(kk.mesh()); body.add(p); return p; };
  const arm = x => limb(x * 0.45, 1.06, q => q.capsule(0.12, 0.3, suit, x * 0.04, -0.2, 0).ball(0.13, '#f8fafc', x * 0.05, -0.45, 0.02));
  const leg = x => limb(x * 0.19, 0.5, q => q.capsule(0.145, 0.16, suit, 0, -0.18, 0).box(0.3, 0.17, 0.4, dark, 0, -0.5, 0.05, { r: 0.08 }));
  const armL = arm(-1), armR = arm(1), legL = leg(-1), legR = leg(1);

  if (s.item) {
    const t = toy(`../wordrun/img/words/${s.item}.png`, 0.68, { tilt: 0.45 });
    t.position.set(0.66, 0.42, 0.42);   // сбоку: звёзды на груди должны считаться
    body.add(t);
  }
  if (tag) {
    const n = label(s.name, { h: 0.46 });
    n.position.y = 2.78; n.renderOrder = 5;
    root.add(n);
    root.userData.tag = n;
  }

  const A = { root, body, s, phase: Math.random() * 6, speed: 0, y: 0, vy: 0, wave: 0, heading: 0 };
  // Бег, прыжок и дыхание. speed — м/с по полу.
  A.animate = (dt, speed) => {
    A.speed += (speed - A.speed) * Math.min(1, dt * 12);
    const run = Math.min(1, A.speed / 5);
    A.phase += dt * (2.2 + A.speed * 2.1);
    const sw = Math.sin(A.phase) * run;
    if (A.y > 0 || A.vy > 0) { A.vy -= 17 * dt; A.y = Math.max(0, A.y + A.vy * dt); if (!A.y) A.vy = 0; }
    legL.rotation.x = sw * 0.95; legR.rotation.x = -sw * 0.95;
    armL.rotation.x = A.y > 0 ? -2.6 : -sw * 0.9;
    armR.rotation.x = A.y > 0 ? -2.6 : s.item ? -0.75 : sw * 0.9;
    armL.rotation.z = -0.14; armR.rotation.z = 0.14;
    if (A.wave > 0) { A.wave -= dt; armL.rotation.x = 0; armL.rotation.z = -2.5 + Math.sin(A.wave * 14) * 0.35; }
    body.position.y = A.y + Math.abs(Math.cos(A.phase)) * 0.09 * run + Math.sin(A.phase * 0.9) * 0.012 * (1 - run);
    body.rotation.x = run * 0.1;
    root.rotation.y = turn(root.rotation.y, A.heading, 12, dt);
  };
  A.jump = () => { if (!A.y) A.vy = 6.4; };
  A.face = (x, z) => { A.heading = Math.atan2(x - root.position.x, z - root.position.z); };
  A.dispose = () => free(root);
  return A;
}
