// Тесты логики Space Detective: node --test tests/unit/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../../detective/js/engine.js');
const D = S.data;

function seeded(seed = 1) {
  let s = seed;
  const next = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 5; i++) next();
  return next;
}

// Все дела всех глав + бесконечный режим, по несколько вариантов.
const cases = [];
for (let done = 0; done < S.FULL + 5; done++) for (let k = 1; k <= 12; k++) cases.push(S.makeCase(done, seeded(done * 100 + k)));

const inDict = text => S.words(text).filter(w => !D.SD_DICT[w]);

test('улики указывают ровно на одного, и ни одна не лишняя', () => {
  for (const c of cases) {
    const rest = S.left(c.suspects, c.clues);
    assert.deepEqual(rest, [c.suspects[c.culprit]]);
    c.clues.forEach((_, i) => assert.ok(S.left(c.suspects, c.clues.filter((x, j) => j !== i)).length > 1, 'лишняя улика'));
    assert.equal(c.clues.length, c.info.clues);
    assert.equal(c.suspects.length, c.info.suspects);
    assert.equal(new Set(c.rooms).size, c.clues.length);
    assert.equal(new Set(c.suspects.map(s => s.name)).size, c.suspects.length);
  }
});

test('в первой главе только утверждения, «или» — только в последней', () => {
  for (const c of cases) {
    if (c.info.ch === 0) assert.ok(c.clues.every(x => !x.neg && !x.or));
    if (c.info.ch < 5) assert.ok(c.clues.every(x => !x.or));
  }
  assert.ok(cases.some(c => c.clues.some(x => x.or)));
  assert.ok(cases.some(c => c.clues.some(x => x.neg)));
});

test('каждый новый признак главы действительно встречается в её уликах', () => {
  D.SD_CHAPTERS.forEach((ch, i) => {
    const kinds = new Set(cases.filter(c => c.info.ch === i).flatMap(c => c.clues.map(x => x.k === 'g' ? 'gender' : x.k)));
    ch.fresh.forEach(k => assert.ok(kinds.has(k), `${i}: ${k}`));
  });
});

test('тексты улик', () => {
  const en = c => S.clueText(c).en, ru = c => S.clueText(c).ru, pl = c => S.clueText(c).pl;
  assert.equal(en({ k: 'color', v: ['orange'] }), 'The impostor has an orange suit.');
  assert.equal(pl({ k: 'color', v: ['blue'], neg: true }), 'Oszust nie ma niebieskiego skafandra.');
  assert.equal(pl({ k: 'color', v: ['red'], neg: true }), 'Oszust nie ma czerwonego skafandra.');
  assert.equal(en({ k: 'item', v: ['apple'], neg: true }), "The impostor doesn't have an apple.");
  assert.equal(ru({ k: 'item', v: ['book'], neg: true }), 'У предателя нет книги.');
  assert.equal(en({ k: 'head', v: ['hat', 'crown'], or: true }), 'The impostor has a hat or a crown.');
  assert.equal(en({ k: 'room', v: ['kitchen'], neg: true }), 'The impostor is not in the kitchen.');
  assert.equal(en({ k: 'stars', v: [1] }), 'The impostor has one star.');
  assert.equal(en({ k: 'stars', more: 2 }), 'The impostor has more than two stars.');
  assert.equal(S.clueText({ k: 'mood', v: ['sleepy'] }, { name: 'Mia', g: 'girl' }).pl, 'Mia jest śpiąca.');
  assert.equal(S.clueText({ k: 'mood', v: ['angry'] }, { name: 'Mia', g: 'girl' }).ru, 'Mia злая.');
});

test('у каждого слова в игре есть перевод', () => {
  const texts = new Set();
  for (const c of cases) {
    c.clues.forEach(x => texts.add(S.clueText(x).en));
    c.tasks.forEach(t => texts.add(t.text.en));
  }
  D.SD_CRIMES.forEach(c => { texts.add(c.en); texts.add(c.sorry.en); });
  D.SD_ROOMS.forEach(r => texts.add(S.goText(r.id).en));
  texts.add(S.TABLE_TEXT.en);
  texts.add('Open. Take. Look. Talk. Press. Jump. Give.');
  D.SD_TAUNTS.forEach(x => texts.add(x.en));
  for (const c of cases) c.suspects.forEach(s => S.sayLines(s, D.SD_CHAPTERS[c.info.ch].kinds).slice(1).forEach(l => {
    texts.add(l.en);
    for (const k of ['en', 'ru', 'pl']) assert.ok(l[k] && !/undefined|null/.test(l[k]), l[k]);
  }));
  D.SD_SHOP.forEach(t => D.SD_WISHES.forEach((_, i) => texts.add(S.wishText({ id: t.id, t: i }).en)));
  D.SD_WORDBOOK.forEach(g => g.words.forEach(w => texts.add(w)));
  const missing = new Set([...texts].flatMap(inDict));
  assert.deepEqual([...missing], []);
  for (const [w, t] of Object.entries(D.SD_DICT)) assert.ok(t.ru && t.pl, w);
});

test('задания: ответ среди вариантов, варианты без повторов', () => {
  const types = new Set();
  for (const c of cases) {
    for (const t of c.tasks) {
      types.add(t.type);
      for (const l of ['en', 'ru', 'pl']) assert.ok(t.text[l] && !/undefined|null/.test(t.text[l]), t.text[l]);
      if (t.type === 'code') { assert.match(t.ans, /^\d{3}$/); continue; }
      if (t.type === 'order') {
        assert.deepEqual([...t.opts].sort(), t.ans.split(' ').sort());
        assert.notEqual(t.opts.join(' '), t.ans);
        continue;
      }
      assert.ok(t.opts.includes(t.ans));
      assert.equal(new Set(t.opts).size, t.opts.length);
      t.opts.forEach(o => assert.ok(!/undefined/.test(S.wrongLabel(t, o))));
    }
  }
  assert.deepEqual([...types].sort(), ['box', 'code', 'count', 'find', 'order', 'prep']);
});

test('перевод заданий с предлогами', () => {
  const bed = S.furniture('bed');
  assert.ok(bed);
  const seen = {};
  for (let k = 1; k < 400; k++) { const t = S.makeTask('prep', null, seeded(k)); seen[t.text.en] = t.text; }
  assert.equal(seen['Look under the bed.'].ru, 'Поищи под кроватью.');
  assert.equal(seen['Look next to the table.'].ru, 'Поищи рядом со столом.');
  assert.equal(seen['Look in the wardrobe.'].pl, 'Poszukaj w szafie.');
});

test('обвинение: ошибка вычёркивает и объясняет, верное раскрывает дело', () => {
  const c = S.makeCase(7, seeded(3));
  const wrong = c.suspects.findIndex((_, i) => i !== c.culprit);
  assert.equal(S.accuse(c, wrong).why, null, 'без улик объяснить нечем');
  c.found = c.clues.map((_, i) => i);
  const r = S.accuse(c, wrong);
  assert.ok(r.why.fact.en.startsWith(c.suspects[wrong].name));
  assert.ok(!S.matches(c.suspects[wrong], r.why.clue));
  assert.deepEqual(c.crossed, [wrong]);
  assert.equal(S.accuse(c, c.culprit).ok, true);
  assert.deepEqual(S.caseStars(c), [true, false, true]);
});

test('награда, детали корабля и звание', () => {
  const st = S.defaultState();
  for (let i = 0; i < 5; i++) {
    const c = S.makeCase(st.done, seeded(i + 1));
    S.accuse(c, c.culprit);
    const r = S.finishCase(st, c);
    assert.equal(r.stars, 3);
    assert.equal(!!r.part, i === 4);
  }
  assert.equal(st.stars, 15);
  assert.equal(st.coins, 5 * 40 + 30);
  assert.equal(S.rank(st).en, 'Detective');
  assert.equal(S.parts(st).filter(p => p.got).length, 1);
});

test('каюта: покупка, границы стены и пола, просьба гостя', () => {
  const st = S.defaultState();
  assert.equal(S.buyThing(st, 'lamp'), 'poor');
  st.coins = 100;
  assert.equal(S.buyThing(st, 'lamp'), 'bought');
  assert.equal(st.coins, 75);
  assert.equal(S.buyThing(st, 'lamp'), 'owned');
  assert.ok(S.clampPos('clock', 50, 90).y <= 48, 'часы только на стене');
  assert.ok(S.clampPos('bed', -20, 0).y >= 56, 'кровать только на полу');
  const w = S.newWish(st, seeded(2));
  assert.notEqual(w.id, 'lamp');
  assert.equal(S.grantWish(st), false);
  st.items[w.id] = { on: true, x: 50, y: 70 };
  assert.equal(S.grantWish(st, seeded(4)), true);
  assert.equal(st.coins, 75 + S.WISH_COINS);
});

test('слова с ошибками выпадают чаще, верные ответы их лечат', () => {
  const st = S.defaultState();
  S.recordWords(st, ['purple'], false); S.recordWords(st, ['purple'], false);
  let n = 0;
  for (let k = 1; k <= 200; k++) if (S.makeTask('box', null, seeded(k), st.weak).ans === 'purple') n++;
  assert.ok(n > 50, `${n}`);
  S.recordWords(st, ['purple'], true); S.recordWords(st, ['purple'], true);
  assert.deepEqual(st.weak, {});
});

test('сохранение: дело переживает JSON, битые данные не ломают игру', () => {
  const st = S.defaultState();
  st.cur = S.makeCase(26, seeded(9));
  assert.deepEqual(S.normalizeState(JSON.parse(JSON.stringify(st))).cur, st.cur);
  const bad = S.normalizeState({ coins: 'x', items: null, themes: 1, cur: { a: 1 }, settings: 0 });
  assert.equal(bad.coins, 0);
  assert.equal(bad.cur, null);
  assert.deepEqual(bad.themes, ['grey']);
  assert.equal(S.normalizeState([1]).done, 0);
});

test('картинки из Word Run на месте', () => {
  const dir = path.join(__dirname, '../../wordrun/img/words');
  [...D.SD_ITEMS.map(i => i.id), ...D.SD_CRIMES.map(c => c.img)].forEach(n => assert.ok(fs.existsSync(path.join(dir, `${n}.png`)), n));
});

test('IMAGES.md перечисляет ровно те картинки, которые ищет игра', () => {
  const md = fs.readFileSync(path.join(__dirname, '../../detective/IMAGES.md'), 'utf8');
  const listed = [];
  let dir = '';
  for (const line of md.split('\n')) {
    const h = line.match(/^## .*`detective\/img\/(\w+\/)?</);
    if (h) dir = h[1] || '';
    const f = line.match(/^\| `([^`]+\.(?:png|jpg))`/);
    if (f) listed.push(`${dir}${f[1]}`);
  }
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const furn = D.SD_FURNITURE.map(f => f.id);
  const rooms = D.SD_ROOMS.map(r => r.id);
  const icons = ['take', 'look', 'open', 'talk', 'jump', 'press', 'tablet', 'map', 'siren', 'crystal', 'clue', 'catch', 'cabin', 'hero', 'words'];
  const need = ['cover.jpg', ...['happy', 'worried', 'think', 'point', 'cheer', 'wow'].map(m => `captain/${m}.png`), ...icons.map(i => `icons/${i}.png`),
    ...[...rooms, 'hall', 'hangar'].map(r => `3d/floor-${r}.jpg`), ...[...rooms, 'hall'].flatMap(r => [`3d/wall-${r}.jpg`, `3d/poster-${r}-1.jpg`, `3d/poster-${r}-2.jpg`]),
    '3d/sky.jpg', '3d/planet-1.png', '3d/planet-2.png',
    ...D.SD_ROOMS.map(r => `rooms/${r.id}.png`), ...furn.map(f => `furniture/${f}.png`),
    ...D.SD_SHOP.filter(t => !furn.includes(t.id)).map(t => `cabin/${slug(t.id)}.png`), ...D.SD_THEMES.map(t => `cabin/wall-${t.id}.png`), ...D.SD_CHAPTERS.map(c => `parts/${c.part}.png`)];
  assert.deepEqual(listed.sort(), need.sort());
  assert.ok(md.includes(`**${need.length} картин`), `всего ${need.length}`);
  const lost = need.filter(f => !fs.existsSync(path.join(__dirname, '../../detective/img', f)));
  assert.deepEqual(lost, []);
});

test('дело собирается всегда, даже когда улик не хватает', () => {
  for (let k = 0; k < 400; k++) {
    const c = S.makeCase(1);
    assert.equal(S.left(c.suspects, c.clues).length, 1);
    assert.equal(c.tasks.length, c.info.clues);
  }
});

test('рюкзак: ответ совпадает с заданием, смесь — никогда', () => {
  assert.equal(S.bagValue(['apple', 'apple', 'apple']), '3 apple');
  assert.equal(S.bagLabel(['apple', 'apple', 'egg']), 'two apples and one egg');
  for (const c of cases) for (const t of c.tasks.filter(x => x.type === 'count')) {
    const [n, it] = t.ans.split(' ');
    assert.equal(S.bagValue(Array(+n).fill(it)), t.ans);
    assert.notEqual(S.bagValue([...Array(+n - 1).fill(it), it === 'egg' ? 'bag' : 'egg']), t.ans);
  }
});

test('подозреваемые говорят о себе правду теми же словами, что и улики', () => {
  const s = { name: 'Mia', g: 'girl', color: 'orange', head: 'bow', glasses: false, item: 'apple', room: 'gym', mood: 'sad', stars: 2 };
  assert.deepEqual(S.sayLines(s, D.SD_CHAPTERS[5].kinds).map(l => l.en), ['Hi! I am Mia.', 'I have an orange suit.', 'I have a bow.', 'I have an apple.',
    "I don't have glasses.", 'I am in the gym.', 'I am sad.', 'I have two stars.', 'I am a girl.']);
  assert.equal(S.sayLines(s, ['mood'])[1].pl, 'Jestem smutna.');
});
