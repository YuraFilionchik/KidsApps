// Testy logiki Zamku Wiedzy: node --test tests/unit/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const ZW = require('../../zamek/js/engine.js');

function seeded(seed = 1) {
  let s = seed;
  const next = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 5; i++) next();
  return next;
}

test('alfabet polski: ł po l, ż po z, ś po s, ch jako c+h', () => {
  assert.deepEqual(ZW.plSort(['żaba', 'zegar', 'zamek', 'żyrafa', 'zebra', 'zeszyt']), ['zamek', 'zebra', 'zegar', 'zeszyt', 'żaba', 'żyrafa']);
  assert.deepEqual(ZW.plSort(['las', 'ananas', 'domek', 'aparat', 'kot', 'balon']), ['ananas', 'aparat', 'balon', 'domek', 'kot', 'las']);
  assert.deepEqual(ZW.plSort(['mak', 'mapa', 'mama', 'malina', 'mata']), ['mak', 'malina', 'mama', 'mapa', 'mata']);
  assert.deepEqual(ZW.plSort(['żaba', 'dom', 'cebula', 'drzewo', 'arbuz', 'chmura', 'zegar', 'but']),
    ['arbuz', 'but', 'cebula', 'chmura', 'dom', 'drzewo', 'zegar', 'żaba']);
  assert.deepEqual(ZW.plSort(['przygoda', 'praca', 'prezent', 'próba']), ['praca', 'prezent', 'próba', 'przygoda']);
  assert.deepEqual(ZW.plSort(['łyżka', 'lampa', 'lody', 'łódka']), ['lampa', 'lody', 'łódka', 'łyżka']);
  assert.deepEqual(ZW.plSort(['kotek', 'koszyk', 'komnata', 'korona']), ['komnata', 'korona', 'koszyk', 'kotek']);
});

test('zdania z oznaczeniami: rzeczowniki, czasowniki, grupy wyrazów, poprawki', () => {
  const t = ZW.parseMarked('Wesołe dzieci|n [bawiły się]|v na szkolnym boisku|n.');
  assert.deepEqual(t.filter(x => x.mark === 'n').map(x => x.t), ['dzieci', 'boisku']);
  assert.deepEqual(t.filter(x => x.mark === 'v').map(x => x.t), ['bawiły się']);
  assert.equal(ZW.tokensText(t), 'Wesołe dzieci bawiły się na szkolnym boisku.');
  const e = ZW.parseMarked('Kruł|x=Król pływał po może|x=morzu, a obok bżegu|x=brzegu stał lekaż|x=lekarz.');
  assert.equal(ZW.fixedText(e), 'Król pływał po morzu, a obok brzegu stał lekarz.');
  assert.equal(e.filter(x => x.mark === 'x').length, 4);
});

test('każde zadanie z każdej komnaty jest poprawne', () => {
  for (const room of ZW.data.ZW_ROOMS) {
    const pool = ZW.pool(room.id);
    assert.ok(pool.length >= 8, `${room.id}: za mało zadań (${pool.length})`);
    const ids = new Set();
    for (const raw of pool) {
      assert.ok(!ids.has(raw.id), `powtórzone id ${raw.id}`);
      ids.add(raw.id);
      for (let k = 0; k < 3; k++) {
        const q = ZW.prepare(raw, seeded(k + 3));
        assert.ok(q.q && q.explain, `${q.id}: brak polecenia lub wyjaśnienia`);
        if (q.type === 'choice') {
          assert.ok(q.opts.includes(q.ans), `${q.id}: odpowiedź poza wariantami`);
          assert.equal(new Set(q.opts).size, q.opts.length, `${q.id}: powtórzone warianty`);
          assert.ok(q.opts.length >= 2, q.id);
          assert.equal(ZW.check(q, q.ans).ok, true);
        } else if (q.type === 'order') {
          assert.notDeepEqual(q.shuffled, q.items, `${q.id}: od razu ułożone`);
          assert.equal(ZW.check(q, q.items).ok, true);
        } else if (q.type === 'tap') {
          const want = q.tokens.map((t, i) => t.mark === q.target ? i : -1).filter(i => i >= 0);
          assert.ok(want.length, q.id);
          assert.equal(ZW.check(q, want).ok, true);
          assert.equal(ZW.check(q, want.slice(1)).ok, want.length === 1 ? false : false);
        } else if (q.type === 'sort') {
          assert.equal(q.items.length, 6);
          const map = Object.fromEntries(q.items.map((it, i) => [i, it.b]));
          assert.equal(ZW.check(q, map).ok, true);
        } else if (q.type === 'type') {
          assert.equal(ZW.check(q, ` ${q.accept[0].toUpperCase()} `).ok, true);
        } else if (q.type === 'build') {
          for (const s of q.slots) assert.ok(s.opts.includes(s.ans), `${q.id}: ${s.ask}`);
          assert.equal(ZW.check(q, q.slots.map(s => s.ans)).ok, true);
        } else {
          assert.fail(`nieznany typ ${q.type}`);
        }
      }
    }
  }
});

test('ortografia: luka daje właściwy wyraz, reguły istnieją', () => {
  for (const o of ZW.data.ZW_ORTHO) {
    assert.equal(o.gap.replace('_', o.ans), o.word, o.word);
    assert.ok(ZW.data.ZW_RULES[o.rule], o.word);
    assert.notEqual(o.gap.replace('_', o.alt), o.word, o.word);
  }
});

test('rozwijanie zdań: złożone zdanie ma sens i kropkę', () => {
  const b = ZW.data.ZW_BUILD[0];
  assert.equal(ZW.buildSentence(b, b.slots.map(s => s.ans)), 'Wesoły pies biegnie do parku, bo zobaczył kota.');
  for (const x of ZW.data.ZW_BUILD) {
    const s = ZW.buildSentence(x, x.slots.map(s => s.ans));
    assert.ok(!s.includes('{'), s);
    assert.match(s, /^[A-ZŁŻŚĆŹ].*\.$/, s);
  }
});

test('dyktando: brak polskiej litery to „prawie”, a nie dobrze', () => {
  const q = ZW.pool('dyktando').find(x => x.say === 'żaba');
  assert.equal(ZW.check(q, 'żaba').ok, true);
  const r = ZW.check(q, 'zaba');
  assert.equal(r.ok, false);
  assert.equal(r.near, true);
});

test('sortowanie zwierząt i czasów: po 2 w każdej grupie, błąd wskazany', () => {
  const q = ZW.prepare(ZW.pool('zwierzeta').find(x => x.type === 'sort'), seeded(4));
  for (const g of ZW.GROUPS) assert.equal(q.items.filter(i => i.b === g).length, 2);
  const map = Object.fromEntries(q.items.map((it, i) => [i, it.b]));
  map[0] = ZW.GROUPS.find(g => g !== q.items[0].b);
  assert.deepEqual(ZW.check(q, map).wrong, [0]);
});

test('sesje: 10 zadań bez powtórek, czytanie z jednej historii, sprawdzian z każdej komnaty', () => {
  const st = ZW.defaultState();
  const s = ZW.roomSession('orto', st, 10, seeded(2));
  assert.equal(s.qs.length, 10);
  assert.equal(new Set(s.qs.map(q => q.id)).size, 10);
  const r = ZW.roomSession('czytanie', st, 10, seeded(2));
  assert.ok(r.qs.every(q => q.story === r.story));
  const r2 = ZW.roomSession('czytanie', st, 10, seeded(2));
  assert.notEqual(r.story, r2.story, 'kolejna historia');
  const ex = ZW.examSession(seeded(5));
  for (const room of ZW.data.ZW_ROOMS) assert.ok(ex.qs.some(q => q.room === room.id), room.id);
  assert.ok(ex.qs.filter(q => q.room === 'czytanie').every(q => q.story === ex.story));
});

test('ocena 1–6 i gwiazdki', () => {
  assert.equal(ZW.grade(100), 6);
  assert.equal(ZW.grade(90), 5);
  assert.equal(ZW.grade(75), 4);
  assert.equal(ZW.grade(60), 3);
  assert.equal(ZW.grade(40), 2);
  assert.equal(ZW.grade(10), 1);
  assert.equal(ZW.stars(95), 3);
  assert.equal(ZW.stars(75), 2);
  assert.equal(ZW.stars(45), 1);
  assert.equal(ZW.stars(20), 0);
});

test('postęp: gwiazdki tylko rosną, klucze, ranga, słabe zadania', () => {
  const st = ZW.defaultState();
  const r = ZW.finishRoom(st, 'orto', 9, 10);
  assert.equal(r.stars, 3);
  assert.equal(r.firstKey, true);
  ZW.finishRoom(st, 'orto', 3, 10);
  assert.equal(st.stars.orto, 3);
  assert.equal(ZW.keys(st), 1);
  assert.equal(ZW.rank(st).name, 'Paź');
  ['czesci', 'zamek'].forEach(id => ZW.finishRoom(st, id, 10, 10));
  assert.equal(ZW.rank(st).name, 'Giermek');
  const q = { id: 'x' };
  ZW.recordAnswer(st, q, false); ZW.recordAnswer(st, q, false);
  assert.equal(st.weak.x, 2);
  ZW.recordAnswer(st, q, true); ZW.recordAnswer(st, q, true);
  assert.equal(st.weak.x, undefined);
});

test('zepsuty zapis nie psuje gry', () => {
  const st = ZW.normalizeState({ coins: 5, stars: null, exam: 3 });
  assert.equal(st.coins, 5);
  assert.deepEqual(st.stars, {});
  assert.equal(st.exam.best, 0);
  assert.equal(ZW.normalizeState('śmieci').coins, 0);
});
