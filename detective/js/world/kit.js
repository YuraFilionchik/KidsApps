// Инструменты для 3D: сборка моделей из простых форм в одну сетку, текстуры, надписи
// и «игрушки» — объёмные фигурки, вырезанные по контуру из обычных PNG.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const clay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3();

// Копит формы разных цветов и склеивает в одну сетку: вся комната — один вызов отрисовки.
// y у box/cyl/cone — низ фигуры, у ball/torus/geo — центр.
export class Kit {
  constructor() { this.parts = []; }

  geo(geometry, color, x = 0, y = 0, z = 0, o = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const s = o.s || 1;
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)), S.set(s * (o.sx || 1), s * (o.sy || 1), s * (o.sz || 1)));
    g.applyMatrix4(M);
    const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.parts.push(g);
    return this;
  }
  box(w, h, d, color, x, y, z, o = {}) { return this.geo(new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > 1.2 && Math.min(w, h, d) > 0.3 ? 2 : 1, o.r ?? Math.min(w, h, d) * 0.22), color, x, y + h / 2, z, o); }
  cyl(r0, r1, h, color, x, y, z, o = {}) { return this.geo(new THREE.CylinderGeometry(r0, r1, h, o.seg || (Math.max(r0, r1) < 0.15 ? 10 : 20)), color, x, y + h / 2, z, o); }
  ball(r, color, x, y, z, o = {}) { return this.geo(new THREE.SphereGeometry(r, ...(r < 0.15 ? [10, 7] : r < 0.32 ? [14, 10] : [18, 14])), color, x, y, z, o); }
  torus(r, t, color, x, y, z, o = {}) { return this.geo(new THREE.TorusGeometry(r, t, t < 0.06 ? 6 : 9, 24), color, x, y, z, o); }
  capsule(r, len, color, x, y, z, o = {}) { return this.geo(new THREE.CapsuleGeometry(r, len, 4, 10), color, x, y, z, o); }

  mesh(material = clay, shadow = true) {
    const m = new THREE.Mesh(mergeGeometries(this.parts), material);
    m.castShadow = shadow; m.receiveShadow = shadow;
    this.parts = [];
    return m;
  }
}

// ---------- Картинки ----------

const loader = new THREE.TextureLoader();
const cache = new Map();

// Одна картинка грузится один раз, а повтор и сдвиг у каждой копии свои.
export function texture(path, { rx = 1, ry = 1, ox = 0, oy = 0 } = {}) {
  if (!cache.has(path)) {
    cache.set(path, new Promise((ok, fail) => loader.load(path, t => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;   // зеркально: стык не виден, даже если края не совпадают
      t.anisotropy = 4;
      ok(t);
    }, undefined, fail)));
  }
  return cache.get(path).then(base => {
    const t = base.clone();
    t.repeat.set(rx, ry); t.offset.set(ox, oy);
    t.needsUpdate = true;
    return t;
  });
}

// Материал сначала цветной, картинка подставится, когда загрузится (и если она есть).
export function pictured(path, color, o = {}, Material = THREE.MeshStandardMaterial) {
  const m = new Material({ color, ...(Material === THREE.MeshStandardMaterial ? { roughness: 0.8 } : {}), ...(o.mat || {}) });
  texture(path, o).then(t => { m.map = t; m.color.set(o.tint || 0xffffff); m.needsUpdate = true; }).catch(() => {});
  return m;
}

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const FONT = 'Nunito, "Trebuchet MS", sans-serif';

// Табличка с текстом, всегда повёрнутая к камере. Ширина — под текст, высота в метрах — h.
export function label(text, { h = 0.5, bg = '#ffffff', fg = '#17203a', stroke = null, icon = '' } = {}) {
  const px = 64, pad = 26, probe = document.createElement('canvas').getContext('2d');
  probe.font = `900 ${px}px ${FONT}`;
  const str = icon ? `${icon} ${text}` : text;
  const w = Math.ceil(probe.measureText(str).width) + pad * 2, H = px + pad * 1.2;
  const map = canvasTexture(w, H, c => {
    c.fillStyle = bg;
    c.beginPath(); c.roundRect(4, 4, w - 8, H - 8, 30); c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 8; c.stroke(); }
    c.font = `900 ${px}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg;
    c.fillText(str, w / 2, H / 2 + 4);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false, toneMapped: false }));
  s.scale.set(h * w / H, h, 1);
  return s;
}

export function free(root) {
  root.traverse(o => {
    if (o.userData.shared) return;
    o.geometry?.dispose();
    for (const m of [].concat(o.material || [])) if (m !== clay && m !== glow && !m.userData.shared) { if (m.map?.isCanvasTexture) m.map.dispose(); m.dispose(); }   // лица, цифры и таблички нарисованы под этот предмет
  });
  root.removeFromParent();
}

// ---------- Игрушки из PNG ----------

// Контур самого большого пятна на картинке: обходим границу по клеткам.
function outline(img, size = 96) {
  const k = size / Math.max(img.width, img.height), w = Math.round(img.width * k) + 2, h = Math.round(img.height * k) + 2;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 1, 1, w - 2, h - 2);
  const d = x.getImageData(0, 0, w, h).data;
  const on = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 110;
  // рёбра между «есть» и «нет», направленные так, что фигура слева; собираем их в кольца
  const next = new Map(), key = (i, j) => j * (w + 1) + i;
  const edge = (a, b, i, j) => { const k0 = key(a, b); if (!next.has(k0)) next.set(k0, []); next.get(k0).push([i, j]); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (on(i, j)) {
    if (!on(i, j - 1)) edge(i + 1, j, i, j);
    if (!on(i - 1, j)) edge(i, j, i, j + 1);
    if (!on(i, j + 1)) edge(i, j + 1, i + 1, j + 1);
    if (!on(i + 1, j)) edge(i + 1, j + 1, i + 1, j);
  }
  let best = [], area = 0;
  for (const [k0, list] of next) while (list.length) {
    const ring = [[k0 % (w + 1), Math.floor(k0 / (w + 1))]];
    let p = list.pop();
    while (p && key(p[0], p[1]) !== k0) { ring.push(p); p = next.get(key(p[0], p[1]))?.pop(); }
    let a = 0;
    ring.forEach(([x0, y0], i) => { const [x1, y1] = ring[(i + 1) % ring.length]; a += x0 * y1 - x1 * y0; });
    if (Math.abs(a) > area) { area = Math.abs(a); best = ring; }
  }
  // сглаживаем ступеньки и убираем лишние точки
  const n = best.length;
  const soft = best.map((_, i) => { let sx = 0, sy = 0; for (let q = -2; q <= 2; q++) { const r = best[(i + q + n) % n]; sx += r[0]; sy += r[1]; } return [(sx / 5 - 1) / (w - 2), 1 - (sy / 5 - 1) / (h - 2)]; });
  // цвет торца — средний цвет картинки, чуть темнее
  let cr = 0, cg = 0, cb = 0, m = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { cr += d[i]; cg += d[i + 1]; cb += d[i + 2]; m++; }
  return { ring: simplify(soft, 0.006), side: new THREE.Color().setRGB(cr / m / 255 * 0.8, cg / m / 255 * 0.8, cb / m / 255 * 0.8, THREE.SRGBColorSpace) };
}

function simplify(pts, eps) {
  if (pts.length < 8) return pts;
  const walk = (a, b) => {
    let far = -1, max = eps;
    const [x0, y0] = pts[a], [x1, y1] = pts[b], len = Math.hypot(x1 - x0, y1 - y0) || 1e-6;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((x1 - x0) * (y0 - pts[i][1]) - (x0 - pts[i][0]) * (y1 - y0)) / len; if (d > max) { max = d; far = i; } }
    return far < 0 ? [pts[a]] : [...walk(a, far), ...walk(far, b)];
  };
  const mid = pts.length >> 1;
  return [...walk(0, mid), ...walk(mid, pts.length - 1)];
}

const toys = new Map();
const loadImage = path => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = path; });

function toyParts(path) {
  if (!toys.has(path)) {
    toys.set(path, loadImage(path).then(img => {
      const { ring, side: color } = outline(img);
      const shape = new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x, y)));
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.008, bevelSegments: 2 });
      geometry.translate(-0.5, 0, -0.05);
      const map = new THREE.Texture(img);
      map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
      const face = new THREE.MeshStandardMaterial({ map, roughness: 0.6, alphaTest: 0.4 });
      const side = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
      face.userData.shared = side.userData.shared = true;
      return { geometry, materials: [face, side], aspect: img.width / img.height };
    }));
  }
  return toys.get(path);
}

// Фигурка из картинки: стоит на y = 0. fit — «h» (задана высота) или «w» (задана ширина).
// tilt — наклон назад: камера смотрит сверху, и стоячую картинку ей видно плохо.
// Пока картинка не загрузилась, группа пустая.
export function toy(path, size, { fit = 'h', thick = 1, tilt = 0 } = {}) {
  const g = new THREE.Group();
  toyParts(path).then(p => {
    const w = fit === 'w' ? size : size * p.aspect, h = fit === 'w' ? size / p.aspect : size;
    const m = new THREE.Mesh(p.geometry, p.materials);
    m.scale.set(w, h, Math.min(1.6, Math.max(w, h)) * thick);
    m.castShadow = true;
    m.userData.shared = true;
    g.add(m);
    m.rotation.x = -tilt;
    g.userData.size = { w, h };
  }).catch(() => {});
  return g;
}

export const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
export function turn(a, b, rate, dt) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * (1 - Math.exp(-rate * dt));
}
