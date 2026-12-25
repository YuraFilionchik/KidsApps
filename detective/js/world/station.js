// Станция: полы, стены, двери, мебель по углам, стол собраний, ангар с кораблём, космос снаружи.
// План и столкновения — в map.js, здесь только внешний вид.
import * as THREE from 'three';
import { Kit, clay, glow, pictured, texture, label, toy, canvasTexture, ease, free } from './kit.js';

const Z = SDMap.zones;
const FLOOR = { hall: 0xb9cbe0, kitchen: 0xfdf0c4, bedroom: 0xc4b0e8, bathroom: 0xc9f1f1, garden: 0xcdeb8b, library: 0xf0b04c, gym: 0xfb9d92, hangar: 0x4a5d78, cabin: 0x334155 };
const WALLC = { hall: 0xdfeaf5, kitchen: 0xfdf08a, bedroom: 0x7654a8, bathroom: 0xa8ecf5, garden: 0xdcf7ae, library: 0xb06a30, gym: 0xff8a68, hangar: 0x64748b, cabin: 0x64748b };

const plane = (w, d, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; };

export class Station {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.fades = {};      // id зоны → { mats, k }: стены, которые заслоняют героя в этой зоне
    this.doors = [];
    this.beacons = {};
    this.spin = [];
    this.space();
    this.floors();
    this.walls();
    this.doorways();
    this.furnish();
    this.table();
    this.hangar();
  }

  space() {
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(230, 130), pictured('img/3d/sky.jpg', 0x11163a, { mat: { toneMapped: false, fog: false } }, THREE.MeshBasicMaterial));
    sky.rotation.x = -Math.PI / 2; sky.position.set(0, -42, 4);
    this.root.add(sky);
    for (const [n, x, z, s] of [[1, -23, 13, 11], [2, 24, -13, 12]]) {
      const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false });
      texture(`img/3d/planet-${n}.png`).then(t => { m.map = t; m.opacity = 1; m.needsUpdate = true; }).catch(() => {});
      const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s * (n === 1 ? 0.75 : 1)), m);
      p.rotation.x = -Math.PI / 2; p.position.set(x, -9, z);
      this.root.add(p);
    }
    const k = new Kit();
    const rocks = new THREE.Group();
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, r = 20 + (i * 7) % 16;
      k.geo(new THREE.IcosahedronGeometry(0.5 + (i % 4) * 0.3, 0), i % 2 ? '#6b7a99' : '#8b7aa8', Math.cos(a) * r * 1.3, -4 - (i % 5) * 1.6, Math.sin(a) * r * 0.85, { rx: i, ry: i * 2 });
    }
    rocks.add(k.mesh(clay, false));
    this.root.add(rocks);
    this.rocks = rocks;
  }

  floors() {
    const slab = new Kit(), edge = new Kit();
    for (const id in Z) {
      const r = Z[id], w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
      const mat = id === 'cabin' ? new THREE.MeshStandardMaterial({ color: FLOOR.cabin, roughness: 0.8 }) : pictured(`img/3d/floor-${id}.jpg`, FLOOR[id], { rx: id === 'hall' ? 4 : 1.5, ry: 1.5 });
      const f = plane(w, d, mat);
      f.position.set(cx, 0, cz);
      this.root.add(f);
      if (id === 'cabin') this.cabinFloor = mat;
      slab.box(w + 0.7, 1.1, d + 0.7, '#33406b', cx, -1.16, cz, { r: 0.3 });
      edge.box(w + 0.76, 0.12, d + 0.76, '#5eead4', cx, -0.62, cz, { r: 0.05 });
    }
    this.root.add(slab.mesh(clay, false), edge.mesh(glow, false));
  }

  walls() {
    const plain = new Kit(), strips = new Kit();
    const cap = { hall: '#f1f5f9' };
    for (const b of SDMap.walls) {
      const w = b.x1 - b.x0, d = b.z1 - b.z0, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2;
      if (!b.back) { plain.box(w, b.h, d, '#e8eef8', x, 0, z, { r: 0.08 }); continue; }
      const fade = b.fade ? (this.fades[b.fade] ||= { mats: [], k: 1 }) : null;
      const o = fade ? { transparent: true } : {};
      const face = b.back === 'cabin' ? new THREE.MeshStandardMaterial({ color: WALLC.cabin, roughness: 0.8 })
        : b.back === 'hangar' ? new THREE.MeshStandardMaterial({ color: WALLC.hangar, roughness: 0.7 })
        : pictured(`img/3d/wall-${b.back}.jpg`, WALLC[b.back], { rx: w / 3.2, ry: b.h / 3.2, mat: o });
      if (b.back === 'cabin') this.cabinWall = face;
      const side = new THREE.MeshStandardMaterial({ color: cap[b.back] || 0xe8eef8, roughness: 0.7, ...o });
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, b.h, d), [side, side, side, side, face, side]);
      m.position.set(x, b.h / 2, z);
      m.castShadow = !fade; m.receiveShadow = true;
      this.root.add(m);
      if (fade) fade.mats.push(face, side); else strips.box(w - 0.3, 0.07, 0.06, '#7dd3fc', x, b.h - 0.22, b.z1 + 0.02, { r: 0.02 });
    }
    this.root.add(plain.mesh(), strips.mesh(glow, false));

    const poster = (name, x, y, z, h, fade) => {
      const f = fade ? (this.fades[fade] ||= { mats: [], k: 1 }) : null;
      const g = new THREE.Group(), w = h * 2 / 3;
      const frame = new THREE.MeshStandardMaterial({ color: 0x24305c, roughness: 0.6, transparent: !!f });
      const pic = pictured(`img/3d/poster-${name}.jpg`, 0x3b4a80, { mat: { transparent: !!f } });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.07), frame));
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pic); p.position.z = 0.04; g.add(p);
      g.position.set(x, y, z + SDMap.WALL / 2 + 0.04);
      this.root.add(g);
      if (f) f.mats.push(frame, pic);
    };
    for (const id of ['kitchen', 'bedroom', 'bathroom']) { poster(`${id}-1`, Z[id].cx - 0.72, 1.62, Z[id].z0, 1.7); poster(`${id}-2`, Z[id].cx + 0.72, 1.62, Z[id].z0, 1.7); }
    for (const id of ['garden', 'library', 'gym']) { poster(`${id}-1`, Z[id].cx - 1.95, 1.5, Z[id].z0, 1.3, 'hall'); poster(`${id}-2`, Z[id].cx + 1.95, 1.5, Z[id].z0, 1.3, 'hall'); }
    poster('hall-1', -6.4, 1.45, -SDMap.HZ, 1.45, 'kitchen');
    poster('hall-2', 6.4, 1.45, -SDMap.HZ, 1.45, 'bathroom');
  }

  doorways() {
    const posts = new Kit(), lights = new Kit();
    for (const id in Z) {
      const d = Z[id].door;
      if (!d) continue;
      const room = SDE.room(id), color = room ? room.bg[1] : id === 'cabin' ? '#38bdf8' : '#fbbf24';
      const g = new THREE.Group();
      g.position.set(d.x, 0, d.z);
      if (d.nx) g.rotation.y = Math.PI / 2;
      const half = SDMap.DOOR / 2, panels = [];
      for (const s of [-1, 1]) {
        const px = d.nx ? d.x : d.x + s * (half + 0.02), pz = d.nx ? d.z + s * (half + 0.02) : d.z;
        posts.cyl(0.17, 0.2, 1.75, color, px, 0, pz).ball(0.2, '#ffffff', px, 1.8, pz);
        const k = new Kit().box(half - 0.08, 1.25, 0.12, '#cfe6ff', 0, 0.06, 0, { r: 0.06 }).box(half - 0.5, 0.14, 0.15, color, 0, 0.72, 0, { r: 0.04 });
        const p = k.mesh();
        p.position.x = s * half / 2;
        g.add(p); panels.push([p, s]);
      }
      lights.box(d.nx ? 0.16 : SDMap.DOOR - 0.4, 0.03, d.nx ? SDMap.DOOR - 0.4 : 0.16, color, d.x, 0.005, d.z, { r: 0.01 });
      this.root.add(g);
      const sign = label(id === 'cabin' ? 'my cabin' : id === 'hangar' ? 'rocket' : id, { h: 0.62, icon: room ? room.e : id === 'cabin' ? '🛋️' : '🚀', stroke: color });
      // у нижних комнат табличка лежит за порогом, иначе она закрывает героя в коридоре
      if (d.nz > 0) sign.position.set(d.x, 0.5, d.z + 1.15); else sign.position.set(d.x, 2.45, d.z + (d.nz ? 0.35 : 0));
      sign.renderOrder = 4;
      this.root.add(sign);
      this.doors.push({ d, panels, half, k: 0, sign, id });
    }
    this.root.add(posts.mesh(), lights.mesh(glow, false));
  }

  furnish() {
    const k = new Kit(), g = new Kit();
    // каждая комната — отдельная сетка: то, что за кадром, не рисуется
    const flush = () => { if (k.parts.length) this.root.add(k.mesh()); };
    const at = (id, side) => ({ x: Z[id].cx + side * 3.05, z: Z[id].z0 + 1.0 });
    let p = at('kitchen', -1);
    k.box(2.6, 0.95, 1.2, '#ffffff', p.x, 0, p.z).box(2.7, 0.1, 1.3, '#f59e0b', p.x, 0.95, p.z, { r: 0.04 }).box(1.0, 0.5, 0.06, '#334155', p.x - 0.65, 0.22, p.z + 0.61, { r: 0.03 })
      .cyl(0.2, 0.2, 0.03, '#1f2937', p.x - 0.95, 1.05, p.z + 0.2).cyl(0.2, 0.2, 0.03, '#1f2937', p.x - 0.4, 1.05, p.z + 0.2).cyl(0.2, 0.2, 0.03, '#1f2937', p.x - 0.95, 1.05, p.z - 0.3)
      .cyl(0.26, 0.22, 0.3, '#ef4444', p.x - 0.4, 1.06, p.z - 0.28).cyl(0.28, 0.28, 0.05, '#fca5a5', p.x - 0.4, 1.36, p.z - 0.28).ball(0.05, '#1f2937', p.x - 0.4, 1.44, p.z - 0.28)
      .cyl(0.3, 0.2, 0.18, '#38bdf8', p.x + 0.7, 1.05, p.z).ball(0.12, '#ef4444', p.x + 0.62, 1.27, p.z + 0.05).ball(0.12, '#facc15', p.x + 0.8, 1.27, p.z - 0.05).ball(0.12, '#22c55e', p.x + 0.72, 1.32, p.z + 0.12);
    p = at('kitchen', 1);
    k.box(1.25, 2.0, 1.2, '#7dd3fc', p.x + 0.65, 0, p.z, { r: 0.18 }).box(0.07, 0.5, 0.1, '#ffffff', p.x + 0.2, 1.25, p.z + 0.64, { r: 0.03 }).box(1.2, 0.04, 0.04, '#0369a1', p.x + 0.65, 0.95, p.z + 0.6, { r: 0.01 })
      .box(1.3, 0.95, 1.2, '#ffffff', p.x - 0.65, 0, p.z).box(1.36, 0.1, 1.3, '#f59e0b', p.x - 0.65, 0.95, p.z, { r: 0.04 })
      .cyl(0.34, 0.34, 0.24, '#fbcfe8', p.x - 0.65, 1.05, p.z).cyl(0.35, 0.35, 0.08, '#ec4899', p.x - 0.65, 1.25, p.z).ball(0.08, '#ef4444', p.x - 0.65, 1.4, p.z);
    flush();
    p = at('bedroom', -1);
    for (const x of [-1.25, 1.25]) for (const z of [-0.58, 0.58]) k.cyl(0.08, 0.08, 1.95, '#fbbf24', p.x + x, 0, p.z + z);
    for (const [y, c] of [[0.35, '#60a5fa'], [1.3, '#f472b6']]) k.box(2.6, 0.16, 1.3, '#ffffff', p.x, y, p.z, { r: 0.06 }).box(1.8, 0.2, 1.24, c, p.x + 0.35, y + 0.12, p.z, { r: 0.08 }).box(0.55, 0.18, 0.9, '#f8fafc', p.x - 0.9, y + 0.14, p.z, { r: 0.08 });
    for (let i = 0; i < 4; i++) k.box(0.5, 0.06, 0.08, '#fde68a', p.x + 0.8, 0.3 + i * 0.32, p.z + 0.72, { r: 0.02 });
    p = at('bedroom', 1);
    k.box(2.3, 0.85, 1.0, '#a78bfa', p.x, 0, p.z).box(1.0, 0.28, 0.06, '#ddd6fe', p.x - 0.55, 0.45, p.z + 0.5, { r: 0.03 }).box(1.0, 0.28, 0.06, '#ddd6fe', p.x + 0.55, 0.45, p.z + 0.5, { r: 0.03 })
      .cyl(0.12, 0.2, 0.2, '#ffffff', p.x + 0.7, 0.85, p.z).box(0.34, 0.34, 0.34, '#ef4444', p.x - 0.8, 0.85, p.z, { ry: 0.3 }).box(0.34, 0.34, 0.34, '#22c55e', p.x - 0.4, 0.85, p.z + 0.1).box(0.34, 0.34, 0.34, '#facc15', p.x - 0.6, 1.19, p.z, { ry: 0.6 });
    g.ball(0.28, '#fef3c7', p.x + 0.7, 1.25, p.z);
    flush();
    p = at('bathroom', -1);
    k.box(2.5, 0.8, 1.3, '#ffffff', p.x, 0, p.z, { r: 0.35 }).box(2.1, 0.1, 0.95, '#67e8f9', p.x, 0.74, p.z, { r: 0.04 });
    for (let i = 0; i < 13; i++) k.ball(0.17 + (i % 3) * 0.05, '#ffffff', p.x - 0.95 + (i * 0.37) % 1.7, 0.88 + (i % 2) * 0.1, p.z - 0.32 + (i * 0.23) % 0.68);
    k.ball(0.2, '#facc15', p.x + 0.85, 1.0, p.z + 0.1).ball(0.13, '#facc15', p.x + 0.95, 1.22, p.z + 0.14).geo(new THREE.ConeGeometry(0.06, 0.14, 8), '#f97316', p.x + 1.08, 1.2, p.z + 0.2, { rz: -1.57 });
    p = at('bathroom', 1);
    k.box(1.5, 0.85, 1.0, '#38bdf8', p.x - 0.4, 0, p.z).cyl(0.45, 0.3, 0.16, '#ffffff', p.x - 0.4, 0.85, p.z).cyl(0.04, 0.04, 0.3, '#94a3b8', p.x - 0.4, 0.95, p.z - 0.35)
      .cyl(0.62, 0.62, 0.08, '#fbbf24', p.x - 0.4, 1.7, p.z - 0.62, { rx: Math.PI / 2 }).cyl(0.52, 0.52, 0.1, '#e0f2fe', p.x - 0.4, 1.7, p.z - 0.6, { rx: Math.PI / 2 })
      .cyl(0.36, 0.3, 0.75, '#fda4af', p.x + 0.9, 0, p.z).ball(0.3, '#ffffff', p.x + 0.9, 0.8, p.z);
    flush();
    p = at('garden', -1);
    k.cyl(0.9, 0.75, 0.5, '#b45309', p.x, 0, p.z).cyl(0.8, 0.8, 0.06, '#5b3413', p.x, 0.48, p.z).cyl(0.13, 0.2, 1.0, '#92400e', p.x, 0.5, p.z)
      .ball(0.72, '#22c55e', p.x, 1.85, p.z).ball(0.5, '#4ade80', p.x - 0.5, 1.6, p.z + 0.2).ball(0.5, '#16a34a', p.x + 0.5, 1.62, p.z + 0.1).ball(0.42, '#4ade80', p.x + 0.1, 2.35, p.z);
    for (const [x, y, z] of [[-0.45, 1.75, 0.62], [0.35, 1.55, 0.62], [0.1, 2.15, 0.6], [0.7, 1.95, 0.42]]) k.ball(0.11, '#ef4444', p.x + x, y, p.z + z);
    p = at('garden', 1);
    k.box(2.5, 0.5, 1.2, '#d97706', p.x, 0, p.z).box(2.3, 0.06, 1.0, '#5b3413', p.x, 0.48, p.z, { r: 0.02 });
    for (let i = 0; i < 10; i++) {
      const x = p.x - 0.95 + (i % 5) * 0.48, z = p.z + (i < 5 ? -0.24 : 0.24), h = 0.4 + (i * 3 % 4) * 0.09, c = ['#ef4444', '#f472b6', '#facc15', '#a78bfa', '#ffffff'][i * 3 % 5];
      k.cyl(0.03, 0.03, h, '#16a34a', x, 0.52, z).ball(0.09, '#fbbf24', x, 0.55 + h, z + 0.05);
      for (let q = 0; q < 5; q++) k.ball(0.075, c, x + Math.cos(q * 1.257) * 0.12, 0.55 + h + Math.sin(q * 1.257) * 0.12, z);
    }
    flush();
    {
      p = at('library', -1);
      const books = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7', '#f97316', '#14b8a6'];
      k.box(2.6, 2.05, 0.35, '#92400e', p.x, 0, p.z - 0.45, { r: 0.05 }).box(0.12, 2.05, 0.8, '#b45309', p.x - 1.25, 0, p.z - 0.2, { r: 0.04 }).box(0.12, 2.05, 0.8, '#b45309', p.x + 1.25, 0, p.z - 0.2, { r: 0.04 });
      for (let s = 0; s < 4; s++) {
        k.box(2.5, 0.09, 0.8, '#b45309', p.x, s * 0.66, p.z - 0.2, { r: 0.03 });
        if (s < 3) for (let i = 0; i < 11; i++) if ((i + s * 4) % 9 !== 7) k.box(0.16, 0.38 + ((i * 7 + s) % 4) * 0.05, 0.42, books[(i * 3 + s * 2) % 7], p.x - 1.05 + i * 0.21, s * 0.66 + 0.09, p.z - 0.1, { r: 0.02 });
      }
      p = at('library', 1);
      k.box(1.3, 0.5, 1.1, '#15803d', p.x + 0.5, 0.12, p.z).box(1.3, 0.95, 0.32, '#16a34a', p.x + 0.5, 0.4, p.z - 0.45).box(0.28, 0.45, 1.1, '#16a34a', p.x - 0.12, 0.4, p.z).box(0.28, 0.45, 1.1, '#16a34a', p.x + 1.12, 0.4, p.z).box(0.6, 0.4, 0.16, '#facc15', p.x + 0.5, 0.62, p.z - 0.18, { rx: -0.3, r: 0.07 })
        .cyl(0.26, 0.32, 0.5, '#b45309', p.x - 0.85, 0, p.z).ball(0.36, '#38bdf8', p.x - 0.85, 1.0, p.z).ball(0.2, '#4ade80', p.x - 0.75, 1.1, p.z + 0.2).ball(0.18, '#4ade80', p.x - 1.02, 0.9, p.z + 0.18).torus(0.42, 0.03, '#fbbf24', p.x - 0.85, 1.0, p.z, { ry: 0.5 });
    }
    flush();
    p = at('gym', -1);
    k.cyl(0.5, 0.6, 0.2, '#334155', p.x, 0, p.z - 0.2).cyl(0.09, 0.09, 1.9, '#94a3b8', p.x, 0.1, p.z - 0.2).box(1.6, 1.05, 0.1, '#ffffff', p.x, 1.6, p.z - 0.05).box(0.6, 0.42, 0.05, '#ef4444', p.x, 1.82, p.z + 0.01, { r: 0.02 }).box(0.48, 0.3, 0.06, '#ffffff', p.x, 1.88, p.z + 0.02, { r: 0.02 }).torus(0.32, 0.04, '#f97316', p.x, 1.75, p.z + 0.4, { rx: Math.PI / 2 })
      .ball(0.28, '#f97316', p.x - 0.9, 0.28, p.z + 0.3).ball(0.28, '#3b82f6', p.x + 0.95, 0.28, p.z + 0.2);
    p = at('gym', 1);
    k.box(1.3, 0.4, 0.9, '#8b5cf6', p.x - 0.55, 0, p.z).box(1.15, 0.38, 0.8, '#facc15', p.x - 0.55, 0.4, p.z).box(1.0, 0.36, 0.7, '#ef4444', p.x - 0.55, 0.78, p.z)
      .cyl(0.05, 0.05, 1.1, '#cbd5e1', p.x + 0.8, -0.25, p.z, { rz: Math.PI / 2 });
    for (const x of [0.4, 1.2]) k.cyl(0.32, 0.32, 0.16, '#1f2937', p.x + x, 0.22, p.z, { rz: Math.PI / 2 });
    flush();
    // коридор: растения у верхней стены, скамейки у нижней
    for (const x of [-SDMap.RW / 2, SDMap.RW / 2]) {
      k.box(1.5, 0.5, 0.8, '#ffffff', x, 0, -3.75);
      for (let i = 0; i < 7; i++) k.ball(0.25, i % 2 ? '#22c55e' : '#4ade80', x - 0.55 + i * 0.18, 0.62 + (i % 3) * 0.13, -3.75 + (i % 2) * 0.16);
      k.box(1.5, 0.16, 0.7, '#38bdf8', x, 0.4, 3.75, { r: 0.07 }).box(0.16, 0.42, 0.6, '#64748b', x - 0.55, 0, 3.75).box(0.16, 0.42, 0.6, '#64748b', x + 0.55, 0, 3.75);
    }
    this.root.add(k.mesh(), g.mesh(glow, false));
  }

  // Стол собраний с красной кнопкой: сюда приходят обвинять.
  table() {
    const k = new Kit().cyl(0.55, 0.8, 0.8, '#64748b', 0, 0, 0).cyl(1.25, 1.15, 0.16, '#f8fafc', 0, 0.78, 0, { seg: 36 }).cyl(0.42, 0.48, 0.12, '#facc15', 0, 0.94, 0);
    const g = new Kit().torus(1.22, 0.045, '#38bdf8', 0, 0.88, 0, { rx: Math.PI / 2 });
    this.root.add(k.mesh(), g.mesh(glow, false));
    this.button = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, emissive: 0xef4444, emissiveIntensity: 0.25 }));
    this.button.position.y = 1.04; this.button.castShadow = true;
    this.root.add(this.button);
    this.buttonHot = false;
  }

  // Корабль собирается из шести деталей — по одной за главу. Чего нет, то голограмма.
  hangar() {
    const r = Z.hangar;
    this.ship = new THREE.Group();
    this.ship.position.set(r.cx + 0.4, 0.35, -0.6);
    const holo = new THREE.MeshBasicMaterial({ color: 0x5cc8ff, transparent: true, opacity: 0.26, depthWrite: false });
    const kits = [
      new Kit().cyl(0.62, 0.95, 0.6, '#475569', 0, 0, 0).cyl(0.5, 0.7, 0.2, '#f97316', 0, -0.15, 0).box(0.16, 1.1, 1.0, '#ef4444', 1.05, 0.05, 0, { rz: -0.25 }).box(0.16, 1.1, 1.0, '#ef4444', -1.05, 0.05, 0, { rz: 0.25 }),
      new Kit().cyl(0.98, 0.9, 1.1, '#f8fafc', 0, 0.6, 0, { seg: 28 }).box(0.8, 0.5, 0.12, '#1e3a8a', 0, 0.9, 0.93, { r: 0.05 }).ball(0.05, '#fde047', -0.2, 1.2, 1.0).ball(0.05, '#fde047', 0.1, 1.05, 1.0).ball(0.05, '#fde047', 0.25, 1.28, 1.0),
      new Kit().geo(new THREE.ConeGeometry(0.78, 1.1, 28), '#ef4444', 0, 3.35, 0).cyl(0.03, 0.03, 0.5, '#94a3b8', 0, 3.8, 0).ball(0.1, '#38bdf8', 0, 4.35, 0),
      new Kit().capsule(0.24, 0.8, '#22c55e', 1.08, 1.35, 0.25).capsule(0.24, 0.8, '#22c55e', -1.08, 1.35, 0.25),
      new Kit().cyl(0.8, 0.98, 1.1, '#f8fafc', 0, 1.72, 0, { seg: 28 }).torus(0.36, 0.09, '#fbbf24', 0, 2.25, 0.86, { rx: -0.16 }).ball(0.33, '#0ea5e9', 0, 2.25, 0.78, { sz: 0.4 }),
      new Kit().cyl(1.0, 1.0, 0.1, '#ef4444', 0, 1.66, 0, { seg: 28 }).ball(0.13, '#facc15', 0.5, 1.72, 0.86).ball(0.13, '#facc15', -0.5, 1.72, 0.86).ball(0.13, '#facc15', 0, 1.72, 1.0)
    ];
    this.shipParts = kits.map(k => { const m = k.mesh(); this.ship.add(m); return m; });
    this.holo = holo;
    this.root.add(this.ship);
    // окно во всю стену и пульт капитана
    const view = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 2.2), pictured('img/3d/sky.jpg', 0x11163a, { rx: 1, ry: 0.53, oy: 0.2, mat: { toneMapped: false } }, THREE.MeshBasicMaterial));
    view.position.set(r.cx, 1.75, r.z0 + 0.27);
    const frame = new Kit(), wx = r.cx, wz = r.z0 + 0.26;
    for (const y of [0.6, 2.86]) frame.box(7.8, 0.2, 0.22, '#cbd5e1', wx, y - 0.1, wz, { r: 0.06 });
    for (const x of [-3.8, -1.27, 1.27, 3.8]) frame.box(0.2, 2.3, 0.2, '#cbd5e1', wx + x, 0.62, wz, { r: 0.06 });
    const dx = r.cx + 2.55;
    frame.box(1.9, 0.62, 0.5, '#26305e', dx, 0, 2.15).box(1.96, 0.1, 0.62, '#38bdf8', dx, 0.6, 2.15, { r: 0.04 });
    ['#ef4444', '#facc15', '#22c55e'].forEach((c, i) => frame.cyl(0.09, 0.09, 0.07, c, dx - 0.5 + i * 0.26, 0.69, 2.2));
    this.root.add(view, frame.mesh());
    const base = new Kit().cyl(1.5, 1.7, 0.35, '#94a3b8', r.cx + 0.4, 0, -0.6, { seg: 36 }), ring = new Kit().torus(1.5, 0.05, '#fbbf24', r.cx + 0.4, 0.36, -0.6, { rx: Math.PI / 2 });
    this.pads = D_CH.map((c, i) => {
      const x = r.cx - 3.5 + i * 1.4, z = 3.2;
      base.cyl(0.45, 0.52, 0.25, '#94a3b8', x, 0, z);
      const t = toy(`img/parts/${c.part}.png`, 0.72);
      t.position.set(x, 0.32, z);
      this.root.add(t);
      return t;
    });
    this.root.add(base.mesh(), ring.mesh(glow, false));
  }
  setParts(got) {
    this.shipParts.forEach((m, i) => { m.material = got[i] ? clay : this.holo; m.castShadow = !!got[i]; });
    this.got = got;
    this.full = got.every(Boolean);
  }

  setTheme(id) {
    const theme = SDE.data.SD_THEMES.find(x => x.id === id), path = `img/cabin/wall-${id}.png`;
    if (this.theme === id) return;
    this.theme = id;
    this.cabinWall.color.set(theme.wall); this.cabinFloor.color.set(theme.floor);
    this.cabinWall.map = this.cabinFloor.map = null;
    this.cabinWall.needsUpdate = this.cabinFloor.needsUpdate = true;
    // на картинке стена занимает верхние 56 %, пол — остальное
    texture(path, { ry: 0.55, oy: 0.445 }).then(t => { if (this.theme === id) { this.cabinWall.map = t; this.cabinWall.color.set(0xffffff); this.cabinWall.needsUpdate = true; } }).catch(() => {});
    texture(path, { ry: 0.42, oy: 0.005 }).then(t => { if (this.theme === id) { this.cabinFloor.map = t; this.cabinFloor.color.set(0xffffff); this.cabinFloor.needsUpdate = true; } }).catch(() => {});
  }

  // Столб света над комнатой, где ждёт улика.
  setBeacons(ids) {
    for (const id in this.beacons) if (!ids.includes(id)) { free(this.beacons[id]); delete this.beacons[id]; }
    this.beamMap ||= canvasTexture(8, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    for (const id of ids) {
      if (this.beacons[id]) continue;
      const g = new THREE.Group();
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.1, 5, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc247, map: this.beamMap, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      beam.position.y = 2.5;
      const icon = toy('img/icons/clue.png', 1.7, { tilt: 0.4 });
      icon.position.y = 2.6;
      g.add(beam, icon);
      g.position.set(Z[id].cx, 0, Z[id].cz + 0.3);
      g.userData.icon = icon;
      this.root.add(g);
      this.beacons[id] = g;
    }
  }

  update(t, dt, hero, zone, others) {
    for (const id in this.fades) {
      const f = this.fades[id];
      const k = ease(f.k, zone === id ? 0.1 : 1, 9, dt);
      if (Math.abs(k - f.k) < 0.0005) continue;
      f.k = k;
      f.mats.forEach(m => { m.opacity = k; m.depthWrite = k > 0.9; });
    }
    for (const d of this.doors) {
      const near = [hero, ...others].some(p => Math.hypot(p.x - d.d.x, p.z - d.d.z) < 2.3);
      d.k = ease(d.k, near ? 1 : 0, 10, dt);
      d.panels.forEach(([p, s]) => { p.position.x = s * d.half * (0.5 + d.k * 0.92); p.scale.x = 1 - d.k * 0.72; });
      d.sign.visible = zone !== d.id && !this.quiet;
    }
    for (const id in this.beacons) {
      const b = this.beacons[id];
      b.visible = zone !== id;
      b.userData.icon.rotation.y = Math.sin(t * 1.8) * 0.6;
      b.userData.icon.position.y = 2.6 + Math.sin(t * 2.4) * 0.2;
    }
    this.pads.forEach((p, i) => { p.visible = !!this.got?.[i] && !this.solo; p.rotation.y = Math.sin(t * 0.8 + i) * 0.5; });   // solo: крупный план героя, детали его не заслоняют
    this.rocks.rotation.y = Math.sin(t * 0.03) * 0.15;
    this.button.scale.setScalar(this.buttonHot ? 1.05 + Math.sin(t * 6) * 0.12 : 1);
    this.button.material.emissiveIntensity = this.buttonHot ? 0.8 + Math.sin(t * 6) * 0.4 : 0.2;
    this.ship.position.y = 0.35 + (this.full ? Math.sin(t * 1.5) * 0.12 + 0.12 : 0);
  }
}

const D_CH = SDE.data.SD_CHAPTERS;
