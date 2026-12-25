// Тесты плана станции Space Detective: node --test tests/unit/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../detective/js/map.js');
const S = require('../../detective/js/engine.js');

const roomIds = S.data.SD_ROOMS.map(r => r.id);

// Идём по маршруту шагами игры, со столкновениями, как настоящий герой.
function walk(a, b, extra = []) {
  let p = { ...a };
  const path = M.route(a, b, extra);
  let steps = 0;
  while (path.length && steps < 4000) {
    const q = path[0], d = Math.hypot(q.x - p.x, q.z - p.z), s = Math.min(0.11, d);
    if (d < 0.12) { path.shift(); continue; }
    p = M.move(p, (q.x - p.x) / d * s, (q.z - p.z) / d * s, extra);
    steps++;
  }
  return { p, steps, left: path.length };
}

test('каждая комната дел есть на плане', () => {
  roomIds.forEach(id => assert.ok(M.zones[id], id));
  roomIds.forEach(id => assert.equal(M.zoneAt(M.zones[id].cx, M.zones[id].cz), id));
  assert.equal(M.zoneAt(0, 2), 'hall');
  assert.equal(M.zoneAt(100, 0), null);
});

test('места заданий, команды и кристаллов свободны', () => {
  for (const id of roomIds) {
    for (const [type, list] of Object.entries(M.SLOTS)) for (const [u, v] of list) {
      const p = M.local(id, u, v);
      assert.ok(M.isFree(p.x, p.z), `${id} ${type} ${u},${v}`);
    }
    M.CREW.forEach(([u, v]) => { const p = M.local(id, u, v); assert.ok(M.isFree(p.x, p.z), `${id} crew ${u},${v}`); });
  }
  M.HALL_SPOTS.forEach(([x, z]) => assert.ok(M.isFree(x, z), `hall ${x},${z}`));
  M.crystals.forEach(c => assert.ok(M.isFree(c.x, c.z), `crystal ${c.x},${c.z}`));
});

test('мест хватает на любое задание', () => {
  for (let done = 0; done < S.FULL + 5; done++) for (let k = 0; k < 30; k++) {
    for (const t of S.makeCase(done).tasks) if (M.SLOTS[t.type] && t.type !== 'count') assert.ok((t.opts || Array(10)).length <= M.SLOTS[t.type].length, `${t.type} ${t.opts}`);
  }
});

test('из любой комнаты можно дойти до любой другой', () => {
  const pts = [...roomIds, 'cabin'].map(id => M.local(id, 0, 1)).concat([{ x: 0, z: 3 }, { x: -9, z: 0 }, M.local('hangar', -2.6, 2.6)]);
  for (const a of pts) for (const b of pts) {
    const r = walk(a, b);
    assert.equal(r.left, 0, `${JSON.stringify(a)} → ${JSON.stringify(b)}`);
    assert.ok(Math.hypot(r.p.x - b.x, r.p.z - b.z) < 0.2);
  }
});

test('мебель в середине комнаты обходится, а не упирается', () => {
  const c = M.zones.gym;
  const box = [{ x0: c.cx - 1.6, x1: c.cx + 1.6, z0: c.cz - 0.9, z1: c.cz + 0.9 }];
  const r = walk({ x: c.cx, z: c.cz + 2.5 }, { x: c.cx, z: c.cz - 1.6 }, box);
  assert.equal(r.left, 0);
  assert.ok(r.p.z < c.cz - 1.3);
});

test('сквозь стены пройти нельзя', () => {
  let p = { x: 3, z: 0 };
  for (let i = 0; i < 400; i++) p = M.move(p, 0, -0.3);
  assert.equal(M.zoneAt(p.x, p.z), 'hall');
  for (let i = 0; i < 400; i++) p = M.move(p, 0.3, -0.3);
  assert.notEqual(M.zoneAt(p.x, p.z), null);
});
