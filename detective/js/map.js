// Space Detective: план станции для 3D — комнаты, стены, препятствия, поиск пути. Без DOM и Three.js.
// Координаты: x — вправо, z — к камере. Тесты: tests/unit/detective-map.test.js
'use strict';

const SDMap = (() => {
  const RW = 9.4, RD = 9, HZ = 4.5, HX = RW * 1.5, WALL = 0.36, DOOR = 2.8, HERO_R = 0.42;

  // Коридор посередине, три комнаты сверху, три снизу, каюта слева, ангар справа.
  // У каждой комнаты одна дверь — всегда в коридор.
  const zones = { hall: { id: 'hall', x0: -HX, x1: HX, z0: -HZ, z1: HZ } };
  const addRoom = (id, x0, x1, z0, z1, door) => { zones[id] = { id, x0, x1, z0, z1, door, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 }; };
  ['kitchen', 'bedroom', 'bathroom'].forEach((id, i) => addRoom(id, -HX + i * RW, -HX + (i + 1) * RW, -HZ - RD, -HZ, { x: (i - 1) * RW, z: -HZ, nx: 0, nz: -1 }));
  ['garden', 'library', 'gym'].forEach((id, i) => addRoom(id, -HX + i * RW, -HX + (i + 1) * RW, HZ, HZ + RD, { x: (i - 1) * RW, z: HZ, nx: 0, nz: 1 }));
  addRoom('cabin', -HX - RW, -HX, -HZ, HZ, { x: -HX, z: 0, nx: -1, nz: 0 });
  addRoom('hangar', HX, HX + RW, -HZ, HZ, { x: HX, z: 0, nx: 1, nz: 0 });

  // ---------- Стены ----------
  // back: комната, у которой это задняя стена (высокая, с обоями); fade — когда её надо сделать прозрачной.

  const walls = [];
  const H = WALL / 2;
  const hWall = (x0, x1, z, o) => walls.push({ x0, x1, z0: z - H, z1: z + H, ...o });
  const vWall = (x, z0, z1, o) => walls.push({ x0: x - H, x1: x + H, z0, z1, ...o });
  const D2 = DOOR / 2;
  for (const id of ['kitchen', 'bedroom', 'bathroom']) {
    const r = zones[id];
    hWall(r.x0, r.x1, r.z0, { h: 3, back: id });
    hWall(r.x0, r.door.x - D2, r.z1, { h: 2.4, back: 'hall', fade: id });
    hWall(r.door.x + D2, r.x1, r.z1, { h: 2.4, back: 'hall', fade: id });
  }
  for (const id of ['garden', 'library', 'gym']) {
    const r = zones[id];
    hWall(r.x0, r.door.x - D2, r.z0, { h: 2.4, back: id, fade: 'hall' });
    hWall(r.door.x + D2, r.x1, r.z0, { h: 2.4, back: id, fade: 'hall' });
    hWall(r.x0, r.x1, r.z1, { h: 0.55 });
  }
  for (const id of ['cabin', 'hangar']) {
    const r = zones[id];
    hWall(r.x0, r.x1, r.z0, { h: 3.4, back: id });
    hWall(r.x0, r.x1, r.z1, { h: 0.55 });
    const outer = id === 'cabin' ? r.x0 : r.x1;
    vWall(outer, r.z0, r.z1, { h: 1.5 });
  }
  for (let i = 0; i < 4; i++) {
    const x = -HX + i * RW;
    vWall(x, -HZ - RD, -HZ, { h: 1.5 });
    vWall(x, HZ, HZ + RD, { h: 1.5 });
  }
  for (const x of [-HX, HX]) { vWall(x, -HZ, -D2, { h: 1.5 }); vWall(x, D2, HZ, { h: 1.5 }); }

  // ---------- Мебель, которая стоит всегда ----------

  const solids = [];
  const solid = (zone, x, z, w, d) => solids.push({ zone, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  // в комнатах мебель только в задних углах: середина свободна для заданий
  for (const id of ['kitchen', 'bedroom', 'bathroom', 'garden', 'library', 'gym']) {
    const r = zones[id];
    solid(id, r.cx - 3.05, r.z0 + 1.0, 2.7, 1.5);
    solid(id, r.cx + 3.05, r.z0 + 1.0, 2.7, 1.5);
  }
  solid('hall', 0, 0, 2.5, 2.5);
  for (const x of [-RW / 2, RW / 2]) { solid('hall', x, -3.75, 1.5, 0.9); solid('hall', x, 3.75, 1.5, 0.9); }
  solid('hangar', zones.hangar.cx + 0.4, -0.6, 2.9, 2.9);
  solid('hangar', zones.hangar.cx + 2.55, 1.95, 2.0, 1.0);

  // ---------- Движение ----------

  const zoneAt = (x, z) => {
    if (z >= -HZ && z <= HZ && x >= -HX && x <= HX) return 'hall';
    for (const id in zones) { const r = zones[id]; if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return id; }
    return null;
  };

  // Сдвигает круг и выталкивает его из прямоугольников: вдоль стены он скользит.
  function move(p, dx, dz, extra = [], r = HERO_R) {
    let x = p.x + dx, z = p.z + dz;
    for (let k = 0; k < 3; k++) {
      let hit = false;
      for (const list of [walls, solids, extra]) for (const b of list) {
        const nx = Math.max(b.x0, Math.min(b.x1, x)), nz = Math.max(b.z0, Math.min(b.z1, z));
        const ex = x - nx, ez = z - nz, d2 = ex * ex + ez * ez;
        if (d2 >= r * r) continue;
        hit = true;
        if (d2 > 1e-9) { const d = Math.sqrt(d2); x = nx + ex / d * r; z = nz + ez / d * r; continue; }
        // центр внутри: выходим через ближайшую сторону
        const out = [x - b.x0, b.x1 - x, z - b.z0, b.z1 - z], m = out.indexOf(Math.min(...out));
        if (m === 0) x = b.x0 - r; else if (m === 1) x = b.x1 + r; else if (m === 2) z = b.z0 - r; else z = b.z1 + r;
      }
      if (!hit) break;
    }
    return { x, z };
  }

  const isFree = (x, z, extra = [], r = HERO_R) => zoneAt(x, z) !== null
    && ![...walls, ...solids, ...extra].some(b => Math.hypot(x - Math.max(b.x0, Math.min(b.x1, x)), z - Math.max(b.z0, Math.min(b.z1, z))) < r);

  // ---------- Путь ----------

  const grow = (b, m) => ({ x0: b.x0 - m, x1: b.x1 + m, z0: b.z0 - m, z1: b.z1 + m });

  // Пересекает ли отрезок внутренность прямоугольника.
  function crosses(a, b, q) {
    let t0 = 0, t1 = 1;
    for (const [p, d, lo, hi] of [[a.x, b.x - a.x, q.x0, q.x1], [a.z, b.z - a.z, q.z0, q.z1]]) {
      if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; }
      let u = (lo - p) / d, v = (hi - p) / d;
      if (u > v) [u, v] = [v, u];
      t0 = Math.max(t0, u); t1 = Math.min(t1, v);
      if (t0 >= t1) return false;
    }
    return true;
  }

  // Кратчайший путь внутри одной комнаты в обход мебели: по углам препятствий.
  function around(a, b, zone, extra) {
    const boxes = [...solids.filter(s => s.zone === zone), ...extra].map(s => grow(s, HERO_R + 0.04));
    const clear = (p, q) => !boxes.some(x => crosses(p, q, x));
    if (clear(a, b)) return [b];
    const r = zones[zone], m = HERO_R + H;
    const nodes = [a, b];
    for (const s of boxes) for (const [x, z] of [[s.x0, s.z0], [s.x1, s.z0], [s.x0, s.z1], [s.x1, s.z1]]) {
      if (x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m) nodes.push({ x, z });
    }
    const dist = nodes.map((_, i) => (i ? Infinity : 0)), prev = [], done = [];
    for (;;) {
      let i = -1;
      nodes.forEach((_, k) => { if (!done[k] && dist[k] < Infinity && (i < 0 || dist[k] < dist[i])) i = k; });
      if (i < 0) return [b];
      if (i === 1) break;
      done[i] = true;
      nodes.forEach((n, k) => {
        if (done[k]) return;
        const d = dist[i] + Math.hypot(n.x - nodes[i].x, n.z - nodes[i].z);
        if (d < dist[k] && clear(nodes[i], n)) { dist[k] = d; prev[k] = i; }
      });
    }
    const path = [];
    for (let i = 1; i; i = prev[i]) path.unshift(nodes[i]);
    return path;
  }

  const doorStep = (id, inside) => { const d = zones[id].door, k = inside ? 0.95 : -0.95; return { x: d.x + d.nx * k, z: d.z + d.nz * k }; };

  // Список точек от a до b: через двери, в обход мебели.
  function route(a, b, extra = []) {
    const from = zoneAt(a.x, a.z) || 'hall', to = zoneAt(b.x, b.z) || 'hall';
    const legs = [];
    if (from !== to && from !== 'hall') legs.push([from, doorStep(from, true)], ['door', doorStep(from, false)]);
    if (from !== to && to !== 'hall') legs.push(['hall', doorStep(to, false)], ['door', doorStep(to, true)]);
    legs.push([to, { x: b.x, z: b.z }]);
    const out = [];
    let p = a;
    for (const [zone, q] of legs) {
      out.push(...(zone === 'door' ? [q] : around(p, q, zone, extra)));
      p = q;
    }
    return out;
  }

  // ---------- Места ----------

  const local = (id, u, v) => ({ x: zones[id].cx + u, z: zones[id].cz + v });

  // Где стоят предметы задания (относительно центра комнаты).
  const row = (n, step) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step);
  const grid = (cols, rows) => rows.flatMap(v => cols.map(u => [u, v]));
  const SLOTS = {
    box: row(4, 2.1).map(u => [u, -0.4]),
    find: grid([-2.9, 0, 2.9], [-1.5, 1.1]),
    count: [[-3.1, -1.4], [-1.1, -1.7], [1.1, -1.7], [3.1, -1.4], [-3.2, 0.6], [3.2, 0.6], [-1.9, 1.9], [1.9, 1.9]],
    code: [...row(5, 1.65).map(u => [u, -1.1]), ...row(5, 1.65).map(u => [u, 0.7])],
    order: grid([-3.15, -1.05, 1.05, 3.15], [-1.7, 0, 1.7])
  };
  // Углы у входа — там стоит команда, чтобы не мешать заданию.
  const CREW = [[-3.7, 3.4], [3.7, 3.4], [-2.4, 3.6], [2.4, 3.6], [-3.9, 2.2], [3.9, 2.2]];
  const HALL_SPOTS = [[-11.5, 1.5], [11.5, 1.6], [-7, -1.6], [7, -1.8], [-6.5, 2.2], [6.6, 2.4], [-3, -2.4], [3.2, -2.5], [-12, -2], [12, -1.8]];

  const crystals = [[-12.6, 0], [-8, 0.4], [-3.4, 1.8], [3.4, 1.8], [8, 0.4], [12.6, 0], [0, 3.2], [0, -3.2]].map(([x, z]) => ({ x, z }))
    .concat(['kitchen', 'bedroom', 'bathroom', 'garden', 'library', 'gym'].map(id => local(id, 0, 3.1)));

  return { RW, RD, HX, HZ, WALL, DOOR, HERO_R, zones, walls, solids, zoneAt, move, isFree, route, local, SLOTS, CREW, HALL_SPOTS, crystals };
})();

if (typeof module !== 'undefined') module.exports = SDMap;
