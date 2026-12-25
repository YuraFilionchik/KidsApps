// Задания в комнатах как настоящие предметы: сундуки, вещи на подставках, мебель, плитки с цифрами,
// слова на ящиках. Правильно или нет — решает app.js, здесь только вид и список «к чему можно подойти».
import * as THREE from 'three';
import { Kit, glow, canvasTexture, label, toy, free } from './kit.js';

const PNG = id => `../wordrun/img/words/${id}.png`;

const sparkMap = () => canvasTexture(128, 128, c => {
  const g = c.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#fff3b0'); g.addColorStop(0.55, 'rgba(255,196,64,.85)'); g.addColorStop(1, 'rgba(255,176,32,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  c.fillStyle = '#f59e0b';
  c.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 9 : 30; c[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  c.fill();
});
let spark = null;

// Мебель для «где искать»: размеры для столкновений и точки, куда можно заглянуть.
// p — где висит огонёк, s — куда встать, чтобы его взять.
const W = '#c2762f', WL = '#e09a4a', WD = '#8a4b16';
const FURN = {
  bed: { w: 3.2, d: 1.7,
    build: k => k.box(0.2, 1.7, 1.7, W, -1.6, 0, 0, { r: 0.09 }).box(0.2, 1.05, 1.7, W, 1.6, 0, 0, { r: 0.09 }).box(3.1, 0.16, 1.6, WL, 0, 0.68, 0, { r: 0.05 }).box(3.0, 0.26, 1.5, '#ffffff', 0, 0.8, 0, { r: 0.1 }).box(2.0, 0.3, 1.58, '#3b82f6', 0.5, 0.82, 0, { r: 0.12 }).box(0.7, 0.24, 1.1, '#fef9c3', -1.05, 1.02, 0, { r: 0.11 }),
    on: { p: [0.75, 1.5, 0], s: [0.75, 1.4] }, under: { p: [-0.55, 0.36, 0.5], s: [-0.55, 1.4] }, 'next to': { p: [2.45, 0.42, 0.3], s: [2.45, 1.0] }, behind: { p: [-0.7, 0.75, -1.45], s: [-0.7, -1.65] } },
  table: { w: 2.8, d: 1.5,
    build: k => { for (const x of [-1.2, 1.2]) for (const z of [-0.55, 0.55]) k.cyl(0.1, 0.08, 1.1, W, x, 0, z); return k.box(2.9, 0.18, 1.6, WL, 0, 1.08, 0, { r: 0.07 }); },
    on: { p: [0.65, 1.62, 0], s: [0.65, 1.3] }, under: { p: [-0.5, 0.42, 0.2], s: [-0.5, 1.3] }, 'next to': { p: [2.2, 0.42, 0.3], s: [2.2, 1.0] }, behind: { p: [-0.7, 0.8, -1.35], s: [-0.7, -1.55] } },
  chair: { w: 1.9, d: 1.5,
    build: k => { for (const x of [-0.75, 0.75]) for (const z of [-0.55, 0.55]) k.cyl(0.1, 0.08, 0.95, W, x, 0, z); return k.box(1.8, 0.2, 1.5, '#ef4444', 0, 0.92, 0, { r: 0.09 }).box(0.2, 1.5, 1.4, WL, -0.85, 0.95, 0, { r: 0.09 }); },
    on: { p: [0.35, 1.5, 0], s: [0.55, 1.3] }, under: { p: [-0.25, 0.4, 0.25], s: [-0.55, 1.3] }, 'next to': { p: [1.85, 0.42, 0.3], s: [1.95, 0.9] }, behind: { p: [0.25, 0.75, -1.35], s: [0.25, -1.55] } },
  box: { w: 2.4, d: 1.7,
    build: k => k.box(2.4, 0.12, 1.7, W, 0, 0, 0, { r: 0.04 }).box(0.12, 1.2, 1.7, WL, -1.14, 0, 0, { r: 0.04 }).box(0.12, 1.2, 1.7, WL, 1.14, 0, 0, { r: 0.04 }).box(2.4, 1.2, 0.12, WL, 0, 0, 0.79, { r: 0.04 }).box(2.4, 1.2, 0.12, WD, 0, 0, -0.79, { r: 0.04 })
      .box(1.15, 0.12, 1.7, W, 0.6, 1.18, 0, { r: 0.04 }).box(0.24, 0.02, 1.72, '#fde68a', 0.6, 1.3, 0, { r: 0.005 }).box(1.15, 0.1, 0.7, W, -0.58, 1.12, 1.12, { rx: 0.7, r: 0.03 }),
    on: { p: [0.62, 1.72, 0], s: [0.7, 1.5] }, in: { p: [-0.58, 0.95, 0.05], s: [-0.6, 1.5] }, 'next to': { p: [2.0, 0.42, 0.3], s: [2.05, 1.0] }, behind: { p: [-0.7, 0.75, -1.45], s: [-0.7, -1.65] } },
  wardrobe: { w: 2.4, d: 1.3,
    build: k => k.box(2.3, 2.1, 0.12, WD, 0, 0.1, -0.55, { r: 0.04 }).box(0.14, 2.2, 1.2, W, -1.12, 0, 0, { r: 0.05 }).box(0.14, 2.2, 1.2, W, 1.12, 0, 0, { r: 0.05 }).box(2.45, 0.16, 1.3, WL, 0, 2.16, 0, { r: 0.06 }).box(2.3, 0.14, 1.2, W, 0, 0.05, 0, { r: 0.05 })
      .box(1.1, 1.95, 0.1, WL, -1.62, 0.18, 0.86, { ry: -0.95, r: 0.04 }).box(1.1, 1.95, 0.1, WL, 0.57, 0.18, 0.58, { r: 0.04 }).ball(0.07, '#fde047', 0.16, 1.1, 0.66).cyl(0.03, 0.03, 1.1, '#e2e8f0', -0.55, 1.35, 0, { rz: Math.PI / 2 }),
    on: { p: [0.6, 2.7, 0], s: [0.65, 1.3] }, in: { p: [-0.5, 0.9, 0.2], s: [-0.45, 1.35] }, 'next to': { p: [2.05, 0.42, 0.3], s: [2.1, 1.0] }, behind: { p: [0.2, 1.0, -1.25], s: [0.2, -1.45] } }
};
const FZ = -0.4;   // мебель стоит чуть дальше середины комнаты

export class RoomTask {
  constructor(scene, roomId, tk) {
    this.tk = tk; this.roomId = roomId;
    this.root = new THREE.Group();
    this.spots = []; this.solids = []; this.anims = []; this.bag = [];
    scene.add(this.root);
    const at = (u, v) => SDMap.local(roomId, u, v);
    this.at = at;
    this[tk.type]();
  }

  // s — куда встать (от центра комнаты), y — высота, на которую целится палец.
  spot(value, verb, u, v, y, mesh, stand = [u, v]) {
    const p = this.at(u, v), s = this.at(...stand);
    const o = { value, verb, x: p.x, y, z: p.z, sx: s.x, sz: s.z, mesh, on: true };
    this.spots.push(o);
    return o;
  }
  solid(u, v, w, d) { const p = this.at(u, v); this.solids.push({ x0: p.x - w / 2, x1: p.x + w / 2, z0: p.z - d / 2, z1: p.z + d / 2 }); }
  place(o, u, v, y = 0) { const p = this.at(u, v); o.position.set(p.x, y, p.z); this.root.add(o); return o; }
  anim(dur, f, end) { this.anims.push({ t: 0, dur, f, end }); }

  box() {
    this.tk.opts.forEach((id, i) => {
      const [u, v] = SDMap.SLOTS.box[i], c = SDE.color(id).hex, dark = `#${new THREE.Color(c).multiplyScalar(0.7).getHexString()}`;
      const g = new THREE.Group();
      g.add(new Kit().box(1.35, 0.72, 0.95, c, 0, 0, 0, { r: 0.09 }).box(0.16, 0.74, 0.98, dark, -0.45, 0, 0, { r: 0.03 }).box(0.16, 0.74, 0.98, dark, 0.45, 0, 0, { r: 0.03 }).mesh());
      const lid = new THREE.Group();
      lid.position.set(0, 0.7, -0.46);
      lid.add(new Kit().box(1.42, 0.26, 1.02, c, 0, 0, 0.46, { r: 0.12 }).box(0.17, 0.28, 1.05, dark, -0.45, 0, 0.46, { r: 0.05 }).box(0.17, 0.28, 1.05, dark, 0.45, 0, 0.46, { r: 0.05 }).box(0.24, 0.26, 0.1, '#fde047', 0, -0.1, 0.98, { r: 0.04 }).mesh());
      g.add(lid);
      this.place(g, u, v);
      this.solid(u, v, 1.35, 0.95);
      this.spot(id, 'Open', u, v, 0.6, g, [u, v + 1.05]).lid = lid;
    });
  }

  find() {
    this.tk.opts.forEach((id, i) => {
      const [u, v] = SDMap.SLOTS.find[i];
      this.place(new Kit().cyl(0.48, 0.58, 0.42, '#f1f5f9', 0, 0, 0).cyl(0.5, 0.5, 0.06, '#38bdf8', 0, 0.4, 0).mesh(), u, v);
      const t = this.place(toy(PNG(id), 1.3, { tilt: 0.6 }), u, v, 0.62);
      this.solid(u, v, 0.8, 0.8);
      this.spot(id, 'Take', u, v, 1.1, t, [u, v + 0.95]).float = 0.62;
    });
  }

  count() {
    const [n, it] = this.tk.ans.split(' ');
    const other = this.tk.opts.map(o => o.split(' ')[1]).find(x => x !== it);
    const pool = SDE.shuffle([...Array(Math.max(5, +n)).fill(it), ...Array(3).fill(other)]);
    pool.forEach((id, i) => {
      const [u, v] = SDMap.SLOTS.count[i];
      const t = this.place(toy(PNG(id), 1.1, { tilt: 0.6 }), u, v, 0.25);
      const s = this.spot(id, 'Take', u, v, 0.7, t, [u, v]);
      s.float = 0.25; s.item = id;
    });
    const pad = new THREE.Group();
    pad.add(new Kit().cyl(0.95, 1.05, 0.12, '#e2e8f0', 0, 0, 0, { seg: 36 }).cyl(0.72, 0.72, 0.05, '#22c55e', 0, 0.11, 0, { seg: 36 }).mesh(), new Kit().torus(0.84, 0.05, '#4ade80', 0, 0.15, 0, { rx: Math.PI / 2 }).mesh(glow, false));
    this.place(pad, 0, 0.3);
    this.pad = this.spot(null, 'Give', 0, 0.3, 0.3, pad);
    this.pad.give = true;
  }

  prep() {
    const f = FURN[this.tk.furniture];
    this.place(f.build(new Kit()).mesh(), 0, FZ);
    this.solid(0, FZ, f.w, f.d);
    spark ||= sparkMap();
    this.tk.opts.forEach((o, i) => {
      const { p, s } = f[o], g = new THREE.Group();
      // второй, бледный огонёк виден сквозь мебель: иначе «за шкафом» не найти
      for (const [through, opacity] of [[true, 0.4], [false, 1]]) {
        const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, transparent: true, opacity, depthTest: !through, depthWrite: false, toneMapped: false }));
        m.userData.shared = true;
        m.scale.setScalar(0.92);
        m.renderOrder = 3;
        g.add(m);
      }
      this.place(g, p[0], FZ + p[2], p[1]);
      const q = this.spot(o, 'Look', p[0], FZ + p[2], p[1], g, [s[0], FZ + s[1]]);
      q.pulse = i;
    });
  }

  code() {
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].forEach((n, i) => {
      const [u, v] = SDMap.SLOTS.code[i];
      const top = new THREE.MeshStandardMaterial({ roughness: 0.5, color: 0xffffff, map: canvasTexture(128, 128, c => {
        c.fillStyle = '#26305e'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#e0f2fe'; c.beginPath(); c.roundRect(8, 8, 112, 112, 24); c.fill();
        c.fillStyle = '#17203a'; c.font = '900 92px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 64, 70);
      }) });
      const side = new THREE.MeshStandardMaterial({ color: 0x26305e, roughness: 0.6 });
      const g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 1.45), [side, side, top, side, side, side]);
      b.position.y = 0.08; b.receiveShadow = true;
      g.add(b);
      this.place(g, u, v);
      this.spot(String(n), 'Press', u, v, 0.15, g).tile = top;
    });
  }

  order() {
    this.tk.opts.forEach((w, i) => {
      const [u, v] = SDMap.SLOTS.order[i], g = new THREE.Group();
      g.add(new Kit().box(0.85, 0.45, 0.6, '#fbbf24', 0, 0, 0, { r: 0.1 }).box(0.9, 0.1, 0.64, '#d97706', 0, 0.17, 0, { r: 0.03 }).mesh());
      const s = label(w, { h: 0.6, stroke: '#26305e' });
      s.position.y = 0.95; s.renderOrder = 3;
      g.add(s);
      this.place(g, u, v);
      this.spot(i, 'Take', u, v, 0.8, g);
    });
  }

  // ---------- События ----------

  // Герой взял предмет или слово: оно улетает к нему, место пустеет.
  take(s, hero) {
    s.on = false;
    const from = s.mesh.position.clone();
    this.anim(0.32, k => { s.mesh.position.set(from.x + (hero.x - from.x) * k, from.y + Math.sin(k * Math.PI) * 1.4 + k * 1.2, from.z + (hero.z - from.z) * k); s.mesh.scale.setScalar(1 - k * 0.75); }, () => { s.mesh.visible = false; });
    if (s.item) this.bag.push(s.item);
    s.home = from;
  }

  reset() {
    if (this.done) return;
    this.bag = [];
    this.anims = [];
    this.spots.forEach(s => {
      if (s.home) { s.mesh.position.copy(s.home); s.home = null; }
      s.mesh.visible = true; s.mesh.scale.setScalar(1); s.on = true;
      if (s.tile) s.tile.color.set(0xffffff);
      if (s.lid) s.lid.rotation.x = 0;
    });
  }

  press(s) {
    s.tile.color.set(0x86efac);
    this.anim(0.25, k => { s.mesh.position.y = -Math.sin(k * Math.PI) * 0.09; });
  }

  wrong(value) {
    const s = this.spots.find(q => q.value === value);
    if (s?.lid) {
      // из чужого сундука выпрыгивает резиновая уточка
      const duck = new Kit().ball(0.24, '#facc15', 0, 0, 0).ball(0.17, '#facc15', 0.1, 0.3, 0).geo(new THREE.ConeGeometry(0.07, 0.16, 8), '#f97316', 0.3, 0.28, 0, { rz: -1.57 }).ball(0.03, '#111827', 0.2, 0.36, 0.12).mesh();
      s.mesh.add(duck);
      this.anim(1.1, k => { s.lid.rotation.x = -Math.sin(Math.min(1, k * 2.2) * Math.PI / 2) * 1.7 * (k > 0.8 ? (1 - k) * 5 : 1); duck.position.set(0, 0.4 + Math.sin(k * Math.PI) * 1.3, 0); duck.rotation.y = k * 9; }, () => { free(duck); s.lid.rotation.x = 0; });
      return;
    }
    if (s && s.pulse !== undefined) { this.anim(0.5, k => s.mesh.scale.setScalar(1 - Math.sin(k * Math.PI) * 0.9)); return; }
    if (s && s.float !== undefined && !s.item) { const x = s.mesh.position.x; this.anim(0.5, k => { s.mesh.position.x = x + Math.sin(k * 20) * 0.14 * (1 - k); }, () => { s.mesh.position.x = x; }); return; }
    this.reset();
  }

  // Верно: из нужного места вылетает карточка-улика. Возвращает точку для конфетти.
  solve(value) {
    const s = this.spots.find(q => q.value === value) || this.pad || { x: this.at(0, 0).x, y: 0.4, z: this.at(0, 0).z };
    this.done = true;
    this.spots.forEach(q => { q.on = false; });
    if (s.lid) this.anim(0.4, k => { s.lid.rotation.x = -1.9 * k; });
    if (s.pulse !== undefined) s.mesh.visible = false;
    const card = toy('img/icons/clue.png', 1.3, { tilt: 0.5 });
    this.root.add(card);
    this.anim(1.4, k => { card.position.set(s.x, s.y + Math.min(1, k * 1.6) * 1.5, s.z); card.rotation.y = k * 12; card.scale.setScalar(Math.min(1, k * 4)); });
    return s;
  }

  update(t, dt) {
    this.anims = this.anims.filter(a => { a.t += dt; const k = Math.min(1, a.t / a.dur); a.f(k); if (k === 1) a.end?.(); return k < 1; });
    for (const s of this.spots) {
      if (!s.on || s.home) continue;
      if (s.float !== undefined) { s.mesh.position.y = s.float + Math.sin(t * 2.2 + s.x * 2) * 0.09; s.mesh.rotation.y = Math.sin(t * 1.1 + s.z + s.x) * 0.35; }
      if (s.pulse !== undefined && !this.anims.length) s.mesh.scale.setScalar(1 + Math.sin(t * 3.2 + s.pulse * 1.6) * 0.12);
    }
  }

  dispose() { free(this.root); }
}
