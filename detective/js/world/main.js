// 3D-мир Space Detective: сцена, камера, управление, команда, погоня, каюта.
// Правила и тексты — в app.js и engine.js: сюда приходят команды, обратно уходят события (hooks).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Kit, toy, label, ease, free } from './kit.js';
import { astronaut } from './people.js';
import { Station } from './station.js';
import { RoomTask } from './tasks.js';

const M = SDMap;
const SPEED = 6.4, REACH = 1.25, PITCH = 0.94;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Места на собрании, слева направо вокруг стола.
const SEATS = {
  7: [[-3.3, 1.3], [-2.6, -0.9], [-1.5, -2.2], [0, -2.7], [1.5, -2.2], [2.6, -0.9], [3.3, 1.3]],
  8: [[-1.75, 2.2], [-3.45, 0.6], [-2.45, -1.3], [-1.0, -2.6], [1.0, -2.6], [2.45, -1.3], [3.45, 0.6], [1.75, 2.2]],
};

class World {
  constructor(host, hooks) {
    this.host = host; this.hooks = hooks;
    this.mode = 'menu'; this.t = 0; this.last = performance.now();
    this.pos = { x: 0, z: 3 }; this.path = []; this.zone = 'hall';
    this.crew = []; this.tasks = {}; this.gems = []; this.items = {};
    this.keys = new Set(); this.stick = null; this.near = null; this.shift = 0; this.shiftTo = 0;
    this.cam = { x: 0, y: 1, z: 0, pitch: 0.4, yaw: 0, w: 8 };

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.append(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1230);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8fa3d8, 1.15));
    const sun = this.sun = new THREE.DirectionalLight(0xfff4e0, 2.1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
    this.scene.add(sun, sun.target);
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.5, 260);

    this.jumpCut = true;
    this.station = new Station(this.scene);
    this.extras();
    this.resize();
    addEventListener('resize', () => this.resize());
    this.controls();
    this.slow = 0;
    this.renderer.setAnimationLoop(() => this.frame());
  }

  // Кольцо под целью, стрелка-компас, конфетти.
  extras() {
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 40), new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.visible = false; this.ring.renderOrder = 1;
    const sh = new THREE.Shape([[0, 0.5], [0.34, -0.1], [0.12, -0.1], [0.12, -0.42], [-0.12, -0.42], [-0.12, -0.1], [-0.34, -0.1]].map(p => new THREE.Vector2(...p)));
    this.arrow = new THREE.Group();
    const a = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    a.rotation.x = Math.PI / 2; a.position.set(0, 0.06, 1.35);
    this.arrow.add(a);
    this.arrow.visible = false;
    this.goalMark = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.32, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    this.goalMark.rotation.x = -Math.PI / 2; this.goalMark.position.y = 0.04;
    const n = 90;
    this.conf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 0.05), new THREE.MeshBasicMaterial({ toneMapped: false }), n);
    this.conf.frustumCulled = false;
    this.bits = Array.from({ length: n }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: Math.random() * 6 }));
    const c = new THREE.Color();
    this.bits.forEach((_, i) => this.conf.setColorAt(i, c.set(['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f472b6', '#ffffff'][i % 6])));
    this.dummy = new THREE.Object3D();
    this.scene.add(this.ring, this.arrow, this.goalMark, this.conf);
  }

  confetti(x, y, z, n = 45) {
    let k = 0;
    for (const b of this.bits) {
      if (b.life > 0 || k >= n) continue;
      k++;
      b.life = 1.2 + Math.random() * 0.6; b.p.set(x, y, z);
      b.v.set((Math.random() - 0.5) * 7, 4 + Math.random() * 5, (Math.random() - 0.5) * 7);
    }
  }

  // ---------- Герой ----------

  setHero(me, pet) {
    const heading = this.hero?.heading || 0;
    this.hero?.dispose();
    this.hero = astronaut({ ...me, name: 'me', g: 'boy', mood: 'happy' });
    this.hero.heading = heading; this.hero.root.rotation.y = heading;
    this.scene.add(this.hero.root);
    this.hero.root.position.set(this.pos.x, 0, this.pos.z);
    if (pet !== this.petId) {
      if (this.pet) { free(this.pet.root); this.pet = null; }
      this.petId = pet;
      if (pet) {
        const root = toy(`img/cabin/${pet}.png`, pet === 'cat' ? 0.95 : 1.15);
        root.position.set(this.pos.x - 1, 0, this.pos.z);
        this.scene.add(root);
        this.pet = { root };
      }
    }
  }

  put(x, z, heading = 0) {
    this.pos = { x, z }; this.path = []; this.pending = null;
    if (this.hero) { this.hero.root.position.set(x, 0, z); this.hero.heading = heading; this.hero.root.rotation.y = heading; }
    if (this.pet) this.pet.root.position.set(x - 1, 0, z + 0.3);
    this.zone = M.zoneAt(x, z);
  }

  solids() { const out = []; for (const id in this.tasks) if (!this.tasks[id].done) out.push(...this.tasks[id].solids); return out; }

  goTo(x, z, then = null) {
    this.path = M.route(this.pos, { x, z }, this.solids());
    this.pending = then; this.stuck = 0;
    this.goalMark.position.set(x, 0.05, z); this.goalMark.material.opacity = 0.9;
  }
  goToRoom(id) { const p = M.local(id, 0, 3.0); this.goTo(p.x, p.z); }

  // ---------- Дело ----------

  loadCase(cs, active) {
    this.clearCase();
    this.cs = cs;
    cs.suspects.forEach((s, i) => {
      const a = astronaut({ ...s, stars: s.stars || 0 }, { tag: true });
      const c = { a, i, s, path: [], wait: Math.random() * 3, p: { x: 0, z: 0 } };
      const spot = this.homeSpot(c);
      c.p = spot; a.root.position.set(spot.x, 0, spot.z);
      this.scene.add(a.root);
      this.crew.push(c);
    });
    cs.tasks.forEach((tk, i) => { if (!cs.found.includes(i)) this.tasks[cs.rooms[i]] = Object.assign(new RoomTask(this.scene, cs.rooms[i], tk), { i }); });
    const taken = cs.gems || [];
    M.crystals.forEach((c, i) => { if (!taken.includes(i)) this.addGem(c.x, c.z, i); });
    this.setCrossed(cs.crossed);
    this.setActive(active);
  }

  clearCase() {
    this.crew.forEach(c => c.a.dispose()); this.crew = [];
    for (const id in this.tasks) this.tasks[id].dispose();
    this.tasks = {};
    this.gems.forEach(g => free(g.mesh)); this.gems = [];
    this.station.setBeacons([]);
    this.station.buttonHot = false;
    this.cs = null; this.runner = null; this.near = null; this.target = null;
    this.ring.visible = false;
  }

  // Что ещё не сделано: над этими комнатами горит свет; если всё — мигает кнопка на столе.
  setActive({ rooms, target, button }) {
    this.station.setBeacons(rooms);
    this.station.buttonHot = !!button;
    this.target = target;
    this.allowButton = !!button || !!this.cs?.found.length;
  }

  homeSpot(c) {
    if (c.s.room) {
      const mates = this.cs.suspects.filter(s => s.room === c.s.room), k = mates.indexOf(c.s);
      return c.goal = M.local(c.s.room, ...M.CREW[k % M.CREW.length]);
    }
    return this.freeSpot(c, M.HALL_SPOTS.map(([x, z]) => ({ x, z }))) || c.p;
  }

  // Случайное место, куда больше никто не идёт: двое в одной точке — не разобрать, кто где.
  freeSpot(c, list) {
    const free = list.filter(p => !this.crew.some(o => o !== c && o.goal && dist(o.goal, p) < 1.2));
    return free.length ? (c.goal = SDE.pick(free)) : null;
  }

  setCrossed(list) {
    this.crew.forEach(c => {
      const on = list.includes(c.i);
      if (on && !c.cross) {
        c.cross = label('✕', { h: 1.1, bg: 'rgba(220,38,38,.92)', fg: '#ffffff' });
        c.cross.position.y = 1.35; c.cross.renderOrder = 6;
        c.cross.material.depthTest = false;
        c.a.root.add(c.cross);
      } else if (!on && c.cross) { free(c.cross); c.cross = null; }
    });
  }

  taskResult(id, ok, value) {
    const t = this.tasks[id];
    if (!t) return;
    if (!ok) { t.wrong(value); return; }
    const p = t.solve(value);
    this.confetti(p.x, p.y + 0.6, p.z);
    this.hero.jump();
    setTimeout(() => { if (this.tasks[id] === t) { t.dispose(); delete this.tasks[id]; } }, 2600);
  }
  resetTask() { this.tasks[this.zone]?.reset(); }

  addGem(x, z, i) {
    const g = new Kit().geo(new THREE.OctahedronGeometry(0.26, 0), '#22d3ee', 0, 0, 0, { sy: 1.45 }).mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, emissive: 0x0891b2, emissiveIntensity: 0.5, flatShading: true }));
    g.position.set(x, 0.6, z);
    this.scene.add(g);
    this.gems.push({ mesh: g, x, z, i, born: this.t });
  }

  // ---------- Собрание и погоня ----------

  // Все встают вокруг стола, впереди — место для героя.
  gather(list) {
    this.put(0, 4.0, Math.PI);
    const show = this.crew.filter(c => list.includes(c.i)), n = show.length;
    this.crew.forEach(c => { c.a.root.visible = list.includes(c.i); });
    show.forEach((c, k) => {
      const a = -Math.PI / 2 + (k - (n - 1) / 2) * (n > 6 ? Math.PI * 2 / 8.6 : Math.PI / 3.6);
      const s = SEATS[n]?.[k];   // большая команда стоит шахматно: имя переднего не закрывает лицо заднего
      c.p = s ? { x: s[0], z: s[1] } : { x: Math.cos(a) * 3.1, z: Math.sin(a) * 2.7 };
      c.path = []; c.a.heading = 0; c.a.root.rotation.y = 0;
    });
  }
  intro() { this.gather(this.crew.map(c => c.i)); this.mode = 'intro'; }
  meeting(list) { this.gather(list); this.mode = 'meeting'; }

  // Игра продолжается. После собрания команда разбегается по своим местам.
  explore() {
    if (this.pet) this.pet.root.visible = true;
    const met = this.mode === 'meeting' || this.mode === 'intro';
    this.mode = 'play'; this.pending = null; this.near = undefined; this.over = false;
    if (!met) return;
    this.crew.forEach(c => {
      c.a.root.visible = true;
      c.path = M.route(c.p, this.homeSpot(c)); c.hurry = true; c.wait = 2 + Math.random() * 5;
    });
  }

  chase(i) {
    this.explore();
    const c = this.crew[i];
    c.a.root.visible = true;
    this.runner = c; c.time = 0; c.think = 0; c.drop = 0; c.dash = 0; c.slips = 0; c.hurry = false;
    c.p = { x: this.pos.x > 0 ? -4.2 : 4.2, z: 0.5 }; c.path = [];
    this.confetti(c.p.x, 1, c.p.z, 20);
    this.put(this.pos.x, Math.min(3.6, this.pos.z), Math.PI);
    this.target = null;
  }

  // Комнаты — тупики, и в них предателя легко зажать. Поэтому два раза он выскальзывает рывком,
  // а на третий попадается. Со временем он ещё и устаёт: догонит каждый.
  flee(c, dt) {
    c.time += dt; c.think -= dt; c.drop += dt; c.dash = Math.max(0, c.dash - dt);
    if (!c.path.length || (c.think <= 0 && !c.dash)) { c.think = 1.4; this.escape(c); }
    if (c.drop > 1.8) { c.drop = 0; this.addGem(c.p.x, c.p.z, -1); }
    return c.dash ? 11 : Math.max(2.8, 5.6 - c.time * 0.07);
  }
  escape(c) {
    let best = -1e9;
    for (const id of Object.keys(M.zones)) {
      const goals = id === 'hall' ? [{ x: -12.5, z: 1 }, { x: 12.5, z: 1 }] : [M.local(id, 2.8, 3.3), M.local(id, -2.8, 3.3)];
      for (const g of goals) {
        if (dist(g, c.p) < 4) continue;
        const way = M.route(c.p, g, this.solids());
        // не бежать навстречу: смотрим, насколько близко путь проходит к герою. При рывке это неважно
        let p = c.p, close = 5, walked = 0;
        if (!c.dash) for (const q of way) { const d = dist(p, q); for (let k = 0; k <= 1 && walked < 9; k += 0.25) close = Math.min(close, Math.hypot(p.x + (q.x - p.x) * k - this.pos.x, p.z + (q.z - p.z) * k - this.pos.z)); walked += d; p = q; }
        const score = close * 3 + Math.min(dist(g, this.pos), 16) + Math.random() * 3 + (id === 'hall' ? 1 : 0);
        if (score > best) { best = score; c.path = way; }
      }
    }
  }
  tag(c) {
    this.confetti(c.p.x, 1.5, c.p.z, c.slips < 2 ? 25 : 80);
    this.hero.jump();
    if (c.slips < 2) {
      for (const d of [-0.9, 0.9]) { const q = M.move(c.p, d, 0.6); this.addGem(q.x, q.z, -1); }
      c.slips++; c.dash = 1.5; c.think = 1.5; c.a.jump();
      this.escape(c);
      this.hooks.slip(c.i, c.slips);
      return;
    }
    this.runner = null; this.over = true; c.path = []; c.wait = 99; c.a.face(this.pos.x, this.pos.z);
    this.hooks.caught(c.i);
  }

  // ---------- Каюта ----------

  setCabin(items, theme) {
    this.station.setTheme(theme);
    const z = M.zones.cabin;
    for (const id in this.items) if (!items[id]?.on) { free(this.items[id].root); delete this.items[id]; }
    for (const id in items) {
      if (!items[id].on || this.items[id]) { if (this.items[id]) this.placeItem(id, items[id]); continue; }
      const t = SDE.thing(id), w = t.w / 100 * 8.8, furn = SDE.furniture(id), root = new THREE.Group();
      const path = `img/${furn ? 'furniture' : 'cabin'}/${SDArt.slug(id)}.png`;
      if (t.place === 'rug') {
        const m = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
        new THREE.TextureLoader().load(path, x => { x.colorSpace = THREE.SRGBColorSpace; m.map = x; m.opacity = 1; m.needsUpdate = true; });
        const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.62), m);
        p.rotation.x = -Math.PI / 2; p.position.y = 0.02; p.receiveShadow = true;
        root.add(p);
      } else root.add(toy(path, w, { fit: 'w', thick: t.place === 'wall' ? 0.5 : 1.3 }));
      if (id === 'lamp') { const l = new THREE.PointLight(0xffd27a, 5, 6); l.position.set(0, 2.2, 0.4); root.add(l); }
      root.userData.id = id;
      this.scene.add(root);
      this.items[id] = { root, place: t.place, w };
      this.placeItem(id, items[id]);
    }
    this.cabinZ = z;
  }

  // Координаты каюты хранятся в процентах, как в плоской версии: сохранения общие.
  placeItem(id, p) {
    const z = M.zones.cabin, it = this.items[id], x = z.cx + (p.x - 50) / 100 * 8.8;
    if (it.place === 'wall') { const h = it.root.children[0].userData.size?.h || it.w; it.root.position.set(x, 3.0 - (p.y - 10) / 38 * 1.7 - h / 2, z.z0 + 0.32); it.p = p; return; }
    it.root.position.set(x, 0, it.place === 'rug' ? z.cz - 0.8 + (p.y - 70) / 22 * 3.6 : z.cz - 3.4 + (p.y - 56) / 32 * 6.9);
  }
  fromWorld(id, pt) {
    const z = M.zones.cabin, it = this.items[id], x = (pt.x - z.cx) / 8.8 * 100 + 50;
    if (it.place === 'wall') { const h = it.root.children[0].userData.size?.h || it.w; return SDE.clampPos(id, x, (3.0 - h / 2 - pt.y + h / 2) / 1.7 * 38 + 10 - h / 2 / 1.7 * 38); }
    return SDE.clampPos(id, x, it.place === 'rug' ? (pt.z - z.cz + 0.8) / 3.6 * 22 + 70 : (pt.z - z.cz + 3.4) / 6.9 * 32 + 56);
  }

  setGuest(w) {
    if (this.guest) { this.guest.dispose(); this.guest = null; }
    if (!w) return;
    this.guest = astronaut({ name: w.who, g: SDE.data.SD_NAMES.girl.includes(w.who) ? 'girl' : 'boy', color: w.color, mood: 'happy' }, { tag: true });
    const p = M.local('cabin', 3.2, 3.0);
    this.guest.root.position.set(p.x, 0, p.z);
    this.guest.heading = this.guest.root.rotation.y = -0.35;
    this.scene.add(this.guest.root);
  }

  // ---------- Экраны ----------

  menu(parts, happy = true) {
    this.clearCase();
    this.station.setParts(parts);
    const z = M.zones.hangar;
    this.put(z.cx - 1.55, 1.75, 0.18);
    if (this.pet) this.pet.root.position.set(z.cx + 0.35, 0, 2.5);
    if (!this.captain) { this.captain = toy('img/captain/happy.png', 1.9); this.scene.add(this.captain); }
    this.captain.position.set(z.cx + 2.55, 0.25, 1.75);
    this.captain.rotation.y = -0.2;
    this.captain.visible = happy;
    if (this.pet) this.pet.root.visible = true;
    this.mode = 'menu';
  }
  view(mode) {
    this.mode = mode; this.path = []; this.near = null;
    if (this.pet) this.pet.root.visible = mode !== 'cabin';   // в каюте кот или робот стоит там, где его поставили
    if (mode === 'cabin') { const p = M.local('cabin', -0.6, 3.2); this.put(p.x, p.z, 0.2); }
  }
  setShift(px) { this.shiftTo = px; }

  // ---------- Управление ----------

  controls() {
    const el = this.renderer.domElement;
    el.style.touchAction = 'none';
    const knob = document.getElementById('stick');
    const pt = e => ({ x: e.clientX, y: e.clientY });
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture?.(e.pointerId);
      if (this.mode === 'cabin') { this.grab(e); return; }
      if (this.stick) return;
      this.stick = { id: e.pointerId, a: pt(e), b: pt(e), moved: false, at: performance.now() };
    });
    el.addEventListener('pointermove', e => {
      if (this.drag && this.drag.pid === e.pointerId) { this.dragTo(e); return; }
      const s = this.stick;
      if (!s || s.id !== e.pointerId) return;
      s.b = pt(e);
      const d = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
      if (d > 12 && this.mode === 'play') {
        s.moved = true;
        // если палец ушёл далеко, основание джойстика подтягивается за ним
        if (d > 64) { const k = (d - 64) / d; s.a.x += (s.b.x - s.a.x) * k; s.a.y += (s.b.y - s.a.y) * k; }
        knob.hidden = false;
        knob.style.transform = `translate(${s.a.x}px, ${s.a.y}px)`;
        knob.firstElementChild.style.transform = `translate(${s.b.x - s.a.x}px, ${s.b.y - s.a.y}px)`;
      }
    });
    const up = e => {
      if (this.drag && this.drag.pid === e.pointerId) { const d = this.drag; this.drag = null; if (d.moved) this.hooks.cabinMove(d.id, d.p); else this.hooks.cabinPick(d.id); return; }
      const s = this.stick;
      if (!s || s.id !== e.pointerId) return;
      this.stick = null; knob.hidden = true;
      if (!s.moved && e.type === 'pointerup') this.tap(s.b);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    const dir = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
    addEventListener('keydown', e => {
      if (this.mode !== 'play' || document.querySelector('.modal')) return;
      if (dir[e.code]) { this.keys.add(dir[e.code]); e.preventDefault(); }
      if (e.repeat) return;
      if (e.code === 'Space') { this.hop(); e.preventDefault(); }
      if (e.code === 'KeyE' || (e.code === 'Enter' && document.activeElement === document.body)) { this.act(); e.preventDefault(); }
    });
    addEventListener('keyup', e => { if (dir[e.code]) this.keys.delete(dir[e.code]); });
    addEventListener('blur', () => { this.keys.clear(); this.stick = null; knob.hidden = true; });
  }

  screen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.camera); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, ok: v.z < 1 }; }
  ray(p) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(p.x / this.w * 2 - 1, 1 - p.y / this.h * 2), this.camera); return r; }
  floorAt(p) { return this.ray(p).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); }

  // Короткое касание: предмет рядом с пальцем — подойти и сделать, пол — просто идти.
  tap(p) {
    if (this.mode === 'meeting') {
      const c = this.closest(p, this.crew.filter(q => q.a.root.visible), q => [q.p.x, 1.1, q.p.z], 80);
      if (c) this.hooks.suspect(c.i);
      return;
    }
    if (this.mode !== 'play') return;
    const goal = this.runner ? null : this.closest(p, this.targets(true), q => [q.x, q.y, q.z], 46);
    if (goal) { if (dist(this.pos, { x: goal.sx, z: goal.sz }) < 0.5) this.use(goal); else this.goTo(goal.sx, goal.sz, goal); return; }
    const f = this.floorAt(p);
    if (f && M.zoneAt(f.x, f.z)) { const q = M.move({ x: f.x, z: f.z }, 0, 0, this.solids(), M.HERO_R + 0.05); this.goTo(q.x, q.z); }
  }
  closest(p, list, at, max) {
    let best = null, d0 = max;
    for (const q of list) { const s = this.screen(...at(q)); const d = Math.hypot(s.x - p.x, s.y - p.y); if (s.ok && d < d0) { d0 = d; best = q; } }
    return best;
  }

  grab(e) {
    const p = { x: e.clientX, y: e.clientY };
    const roots = Object.values(this.items).map(i => i.root), hits = this.ray(p).intersectObjects(roots, true);
    // ковёр лежит под всем, поэтому его берём последним
    const ids = hits.map(h => { let o = h.object; while (o && !o.userData.id) o = o.parent; return o?.userData.id; }).filter(Boolean);
    const id = ids.find(x => this.items[x].place !== 'rug') || ids[0];
    if (!id) return;
    const root = this.items[id].root.position, on = this.dragPoint(id, p);
    if (on) this.drag = { id, pid: e.pointerId, dx: root.x - on.x, dy: root.y - on.y, dz: root.z - on.z, x: p.x, y: p.y, moved: false };
  }
  dragPoint(id, p) {
    const wall = this.items[id].place === 'wall';
    return this.ray(p).ray.intersectPlane(wall ? new THREE.Plane(new THREE.Vector3(0, 0, 1), -(M.zones.cabin.z0 + 0.32)) : new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
  }
  dragTo(e) {
    const d = this.drag, on = this.dragPoint(d.id, { x: e.clientX, y: e.clientY });
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
    d.moved = true;
    if (!on) return;
    d.p = this.fromWorld(d.id, { x: on.x + d.dx, y: on.y + d.dy, z: on.z + d.dz });
    this.placeItem(d.id, d.p);
  }

  // ---------- Действия ----------

  // Всё, с чем сейчас можно что-то сделать.
  targets(all = false) {
    if (this.runner || this.over) return [];
    const out = [];
    const t = this.tasks[this.zone];
    if (t && !t.done) out.push(...t.spots.filter(s => s.on));
    if (this.allowButton && (all || this.zone === 'hall')) {
      const a = Math.atan2(this.pos.x, this.pos.z), r = 1.85;
      out.push({ button: true, verb: 'Press', x: 0, y: 1.1, z: 0, sx: Math.sin(a) * r, sz: Math.cos(a) * r, reach: 0.75 });
    }
    for (const c of this.crew) {
      const d = Math.max(0.01, dist(c.p, this.pos)), k = Math.min(1, 1.1 / d);
      out.push({ crew: c.i, verb: 'Talk', x: c.p.x, y: 1.2, z: c.p.z, sx: c.p.x + (this.pos.x - c.p.x) * k, sz: c.p.z + (this.pos.z - c.p.z) * k, far: 0.35 });
    }
    return out;
  }

  hop() { if (this.mode === 'play' && !this.hero.y) { this.hero.jump(); this.hooks.jump(); } }
  act() {
    if (this.mode !== 'play') return;
    if (this.near) this.use(this.near); else this.hop();
  }

  use(s) {
    this.path = []; this.pending = null;
    this.hero.face(s.x, s.z);
    if (s.button) { this.hooks.button(); return; }
    if (s.crew !== undefined) {
      const c = this.crew[s.crew];
      c.path = []; c.wait = 6; c.a.face(this.pos.x, this.pos.z); c.a.wave = 1.2;
      this.hooks.talk(s.crew);
      return;
    }
    const t = this.tasks[this.zone];
    if (!t) return;
    if (s.item) { t.take(s, this.pos); this.hooks.bag(t.bag); return; }
    if (s.give) { this.hooks.give(t.bag); return; }
    if (s.tile) t.press(s);
    if (t.tk.type === 'order') t.take(s, this.pos);
    this.hooks.use(s.value);
  }

  // ---------- Кадр ----------

  resize() {
    this.w = innerWidth; this.h = innerHeight;
    this.renderer.setSize(this.w, this.h);
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
  }

  frame() {
    const now = performance.now(), raw = (now - this.last) / 1000;
    this.last = now;
    if (this.mode === 'idle') return;
    const dt = Math.min(0.05, raw);
    // слабое устройство: один раз снижаем чёткость и тени, чтобы игра шла ровно
    if (raw < 0.5) this.slow = ease(this.slow, raw > 0.034 ? 1 : 0, 0.4, raw);
    if (this.slow > 0.75 && !this.eco) { this.eco = true; this.renderer.setPixelRatio(Math.min(this.ratio, 1.25)); this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  update(dt) {
    const t = this.t += dt;
    if (this.hero) this.moveHero(dt);
    this.moveCrew(dt);
    if (this.guest) this.guest.animate(dt, 0);
    for (const id in this.tasks) this.tasks[id].update(t, dt);
    this.gems = this.gems.filter(g => {
      g.mesh.visible = this.mode === 'play';
      g.mesh.rotation.set(-0.5, 0, 0.35 + Math.sin(t * 1.6 + g.x) * 0.25); g.mesh.position.y = 0.6 + Math.sin(t * 2.5 + g.x) * 0.1;
      if (this.mode !== 'play' || t - g.born < 0.4 || dist(g, this.pos) > 0.85) return true;
      this.confetti(g.x, 0.8, g.z, 5); this.hooks.crystal(g.i); free(g.mesh);
      return false;
    });
    this.station.solo = this.mode === 'hero';
    this.station.quiet = this.mode === 'meeting' || this.mode === 'intro';
    this.station.update(t, dt, this.pos, this.mode === 'menu' || this.mode === 'hero' ? 'hangar' : this.mode === 'cabin' ? 'cabin' : this.zone, this.crew.map(c => c.p));
    this.marks(t, dt);
    this.bits.forEach((b, i) => {
      if (b.life > 0) { b.life -= dt; b.v.y -= 13 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 0.05) { b.p.y = 0.05; b.v.multiplyScalar(0.4); } }
      this.dummy.position.copy(b.p); this.dummy.rotation.set(b.r + b.life * 6, b.r, b.life * 4);
      this.dummy.scale.setScalar(b.life > 0 ? Math.min(1, b.life * 2) : 0);
      this.dummy.updateMatrix(); this.conf.setMatrixAt(i, this.dummy.matrix);
    });
    this.conf.instanceMatrix.needsUpdate = true;
    this.moveCamera(dt);
  }

  moveHero(dt) {
    const p0 = this.pos;
    let vx = 0, vz = 0;
    if (this.mode === 'play') {
      const k = this.keys, s = this.stick;
      vx = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0); vz = (k.has('d') ? 1 : 0) - (k.has('u') ? 1 : 0);
      if (s?.moved) { vx = (s.b.x - s.a.x) / 58; vz = (s.b.y - s.a.y) / 58; }
      const len = Math.hypot(vx, vz);
      if (len > 0.12) { if (len > 1) { vx /= len; vz /= len; } this.path = []; this.pending = null; this.hooks.moved(); } else { vx = vz = 0; }
      if (this.path.length) {
        const q = this.path[0], d = dist(q, p0);
        if (d < 0.14) { this.path.shift(); if (!this.path.length) this.arrive(); } else { const m = Math.min(1, d / 0.35 + 0.25); vx = (q.x - p0.x) / d * m; vz = (q.z - p0.z) / d * m; }
      }
    }
    if (vx || vz) {
      const n = M.move(p0, vx * SPEED * dt, vz * SPEED * dt, this.solids());
      if (this.path.length) { this.stuck = dist(n, p0) < 0.01 ? (this.stuck || 0) + dt : 0; if (this.stuck > 0.5) { this.path = []; this.arrive(); } }
      this.pos = n;
      this.hero.heading = Math.atan2(vx, vz);
    }
    const speed = dist(this.pos, p0) / Math.max(dt, 0.001);
    this.hero.root.position.set(this.pos.x, 0, this.pos.z);
    this.hero.animate(dt, speed);
    if (this.mode === 'hero') this.hero.heading = Math.sin(this.t * 0.9) * 0.6;
    const z = M.zoneAt(this.pos.x, this.pos.z);
    // комната считается своей, когда герой полностью вошёл в дверь
    if (z && z !== this.zone && this.mode === 'play') {
      const d = M.zones[z === 'hall' ? this.zone : z].door;
      if (Math.abs((this.pos.x - d.x) * d.nx + (this.pos.z - d.z) * d.nz) > 0.45) { this.tasks[this.zone]?.reset(); this.zone = z; this.hooks.zone(z); }
    }
    if (this.pet) {
      const q = this.pet.root.position, d = dist(q, this.pos);
      if (d > 1.5 && this.mode !== 'menu') { const m = Math.min(1, dt * (d > 6 ? 9 : 3.4)); q.x += (this.pos.x - q.x) * m * (1 - 1.3 / d); q.z += (this.pos.z - q.z) * m * (1 - 1.3 / d); }
      q.y = d > 1.7 ? Math.abs(Math.sin(this.t * 11)) * 0.18 : 0;
    }
  }
  arrive() {
    const s = this.pending;
    this.pending = null;
    if (!s || this.mode !== 'play') return;
    // за это время человек мог уйти, а предмет — исчезнуть
    if (s.crew !== undefined) { if (dist(this.crew[s.crew]?.p || { x: 99, z: 99 }, this.pos) < 2.6) this.use(s); return; }
    if (s.on !== false) this.use(s);
  }

  moveCrew(dt) {
    for (const c of this.crew) {
      let speed = 0;
      const run = c === this.runner;
      if (this.mode === 'play') {
        if (run) speed = this.flee(c, dt);
        else if (!c.path.length) {
          c.wait -= dt;
          if (c.wait <= 0) {
            c.wait = 4 + Math.random() * 7;
            const to = this.freeSpot(c, c.s.room ? M.CREW.map(q => M.local(c.s.room, ...q)) : M.HALL_SPOTS.map(([x, z]) => ({ x, z })));
            if (to) c.path = M.route(c.p, to);
          }
        } else speed = c.hurry ? 4.6 : 1.9;
        if (!c.path.length) c.hurry = false;
        if (speed && c.path.length) {
          const q = c.path[0], d = dist(q, c.p), s = Math.min(d, speed * dt);
          if (d < 0.1) c.path.shift(); else { c.a.heading = Math.atan2(q.x - c.p.x, q.z - c.p.z); c.p = M.move(c.p, (q.x - c.p.x) / d * s, (q.z - c.p.z) / d * s, []); }
        } else speed = 0;
        if (!speed && !run && dist(c.p, this.pos) < 2.6) c.a.face(this.pos.x, this.pos.z);
        else if (!speed && !run) c.a.heading = 0;
        if (run && !c.dash && dist(c.p, this.pos) < 1.15) this.tag(c);
      }
      c.a.root.position.set(c.p.x, 0, c.p.z);
      c.a.animate(dt, speed);
    }
  }

  marks(t, dt) {
    let near = null;
    if (this.mode === 'play') {
      let d0 = 9;
      for (const s of this.targets()) {
        const d = dist({ x: s.sx, z: s.sz }, this.pos) + (s.far || 0);
        if (d < (s.reach || REACH) && d < d0) { d0 = d; near = s; }
      }
    }
    const same = near && this.near && (near === this.near || (near.button && this.near.button) || (near.crew !== undefined && near.crew === this.near.crew));
    if (!same && (near || this.near !== null)) this.hooks.near(near ? near.verb : null);
    this.near = near;
    this.ring.visible = !!near;
    if (near) { this.ring.position.set(near.x, near.give || near.tile ? 0.2 : 0.05, near.z); this.ring.scale.setScalar((near.button ? 2.1 : near.crew !== undefined ? 0.95 : near.lid ? 1.45 : 1) * (1 + Math.sin(t * 6) * 0.05)); }

    // стрелка ведёт к двери нужной комнаты или к столу
    let to = null;
    if (this.mode === 'play' && this.runner) to = this.runner.p;
    else if (this.mode === 'play' && this.target && this.zone !== this.target && !(this.tasks[this.zone] && !this.tasks[this.zone].done)) {
      const goal = this.target === 'table' ? { x: 0, z: 0 } : M.local(this.target, 0, 0);
      const way = M.route(this.pos, goal, this.target === 'table' ? [] : this.solids());
      to = this.target === 'table' && this.zone === 'hall' ? goal : way.find(q => dist(q, this.pos) > 1.2) || goal;
      if (this.target === 'table' && dist(this.pos, goal) < 2.6) to = null;
    }
    this.arrow.visible = !!to;
    if (to) { this.arrow.position.set(this.pos.x, 0, this.pos.z); this.arrow.rotation.y = Math.atan2(to.x - this.pos.x, to.z - this.pos.z); this.arrow.children[0].position.z = 1.35 + Math.sin(t * 5) * 0.1; }
    this.goalMark.material.opacity = this.path.length && this.mode === 'play' ? 0.8 : ease(this.goalMark.material.opacity, 0, 8, dt);
  }

  moveCamera(dt) {
    const tall = this.h > this.w, z = M.zones, c = this.cam, q = this.pos, t = this.t;
    let g;
    if (this.mode === 'menu') g = { x: z.hangar.cx + 0.45, y: 1.75, z: 1.0, pitch: 0.2, yaw: calm ? 0 : Math.sin(t * 0.25) * 0.12, w: tall ? 7.2 : 15, h: 5.6 };
    else if (this.mode === 'hero') g = { x: q.x, y: 1.25, z: q.z, pitch: 0.16, yaw: 0, w: 3.4, h: 3.2 };
    else if (this.mode === 'intro') g = { x: 0, y: 0.8, z: 0, pitch: 0.62, yaw: calm ? 0 : Math.sin(t * 0.35) * 0.35, w: 9.4, h: 8 };
    else if (this.mode === 'meeting') g = { x: 0, y: 1, z: 0, pitch: 0.72, yaw: 0, w: 9, h: 8.4 };
    else if (this.mode === 'cabin') g = { x: z.cabin.cx, y: 1.15, z: 0, pitch: 0.58, yaw: 0, w: 10, h: 7.6 };
    else {
      const r = z[this.zone], room = this.zone !== 'hall';
      g = { x: room ? q.x * 0.4 + r.cx * 0.6 : q.x, y: 0.7, z: room ? q.z * 0.45 + (r.cz + 0.1) * 0.55 : q.z * 0.8, pitch: PITCH, yaw: 0, w: tall ? 9.7 : 17, h: 11.5 };
    }
    const cut = this.jumpCut; this.jumpCut = false;
    const rate = cut || (calm && this.mode !== 'play') ? 1e6 : this.mode === 'play' ? 5 : 3.2;
    for (const k of ['x', 'y', 'z', 'pitch', 'yaw', 'w']) c[k] = ease(c[k], g[k], rate, dt);
    c.h = ease(c.h || g.h, g.h, rate, dt);
    const cam = this.camera, tanV = Math.tan(cam.fov * Math.PI / 360), free = 1 - Math.abs(this.shift) * 2 / this.h * 0.9;
    const d = Math.max(c.w / (2 * tanV * cam.aspect), c.h / (2 * tanV * Math.max(0.45, free)));
    cam.position.set(c.x + Math.sin(c.yaw) * Math.cos(c.pitch) * d, c.y + Math.sin(c.pitch) * d, c.z + Math.cos(c.yaw) * Math.cos(c.pitch) * d);
    cam.lookAt(c.x, c.y, c.z);
    this.shift = ease(this.shift, this.shiftTo, cut ? 1e6 : 6, dt);
    if (Math.abs(this.shift) > 0.5) cam.setViewOffset(this.w, this.h, 0, this.shift, this.w, this.h); else if (cam.view) cam.clearViewOffset();
    this.sun.target.position.set(c.x, 0, c.z);
    this.sun.position.set(c.x + 7, 19, c.z + 9);
  }
}

// Готовимся: шрифт нужен до того, как рисуются таблички.
Promise.race([document.fonts?.load('900 40px Nunito') || 0, new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => {
  window.SDWorld = { create: (host, hooks) => new World(host, hooks) };
  window.dispatchEvent(new Event('sdworld'));
});
