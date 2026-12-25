// Space Detective: логика без DOM — подозреваемые, улики, задания в комнатах, награды, каюта.
// Тесты: tests/unit/detective.test.js
'use strict';

const SDE = (() => {
  const D = (typeof SD_COLORS !== 'undefined')
    ? { SD_COLORS, SD_HEADS, SD_ITEMS, SD_ROOMS, SD_MOODS, SD_NUMBERS, SD_NAMES, SD_FURNITURE, SD_CRIMES, SD_CHAPTERS,
        SD_CASES_PER_CHAPTER, SD_SHOP, SD_THEMES, SD_WISHES, SD_RANKS, SD_TAUNTS, SD_DICT, SD_WORDBOOK, SD_UI }
    : require('./data.js');

  const byId = (list, id) => list.find(x => x.id === id);
  const color = id => byId(D.SD_COLORS, id);
  const head = id => byId(D.SD_HEADS, id);
  const item = id => byId(D.SD_ITEMS, id);
  const room = id => byId(D.SD_ROOMS, id);
  const mood = id => byId(D.SD_MOODS, id);
  const furniture = id => byId(D.SD_FURNITURE, id);
  const thing = id => byId(D.SD_SHOP, id);

  // ---------- Случайность ----------

  function shuffle(arr, rng = Math.random) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];
  const sample = (arr, n, rng) => shuffle(arr, rng).slice(0, n);

  // Слова, в которых были ошибки, выпадают в заданиях чаще.
  function pickWeak(ids, weak = {}, rng = Math.random) {
    return pick(ids.flatMap(id => Array(1 + Math.min(3, weak[id] || 0) * 2).fill(id)), rng);
  }

  // ---------- Подозреваемые ----------
  // { name, g, color, head, glasses, item, room, mood, stars } — неучаствующие признаки равны null.

  const signature = s => [s.g, s.color, s.head, s.glasses, s.item, s.room, s.mood, s.stars].join('|');

  function makeSuspects(ch, n, rng) {
    const has = k => ch.kinds.includes(k);
    const colors = sample(D.SD_COLORS, 4, rng).map(c => c.id);
    // без отрицаний у каждого что-то есть на голове: «у него ничего нет» такой уликой не скажешь
    const heads = [...sample(D.SD_HEADS, 3, rng).map(h => h.id), ...(ch.neg ? [null] : [])];
    const items = sample(D.SD_ITEMS, 3, rng).map(i => i.id);
    const rooms = sample(D.SD_ROOMS, 3, rng).map(r => r.id);
    const moods = sample(D.SD_MOODS, 3, rng).map(m => m.id);
    const girls = shuffle(D.SD_NAMES.girl, rng), boys = shuffle(D.SD_NAMES.boy, rng);
    const out = [];
    const used = new Set();
    for (let i = 0; i < n; i++) {
      const g = i % 2 ? 'boy' : 'girl';
      let s;
      do {
        s = {
          name: g === 'girl' ? girls[i >> 1] : boys[i >> 1], g,
          color: pick(colors, rng),
          head: has('head') ? pick(heads, rng) : null,
          glasses: has('glasses') ? rng() < 0.5 : false,
          item: has('item') ? pick(items, rng) : null,
          room: has('room') ? pick(rooms, rng) : null,
          mood: has('mood') ? pick(moods, rng) : 'happy',
          stars: has('stars') ? 1 + Math.floor(rng() * 5) : null
        };
      } while (used.has(signature(s)));
      used.add(signature(s));
      out.push(s);
    }
    return shuffle(out, rng);
  }

  // ---------- Улики ----------
  // { k: признак, v: [значения], neg } или { k: 'stars', more: 2 }.

  function matches(s, c) {
    if (c.more !== undefined) return s.stars > c.more;
    const hit = c.v.includes(s[c.k]);
    return c.neg ? !hit : hit;
  }

  function candidates(ch, suspects, who) {
    const out = [];
    for (const k of ch.kinds) {
      const val = who[k === 'gender' ? 'g' : k];
      const key = k === 'gender' ? 'g' : k;
      const others = [...new Set(suspects.map(s => s[key]))].filter(v => v !== val && v !== null);
      if (k === 'glasses') { out.push(val ? { k, v: [true] } : { k, v: [true], neg: true }); continue; }
      if (val !== null) out.push({ k: key, v: [val] });
      if (k === 'gender') continue;
      if (k === 'stars') { for (let m = 1; m < val; m++) out.push({ k, more: m }); continue; }
      others.forEach(o => out.push({ k, v: [o], neg: true }));
      if (ch.or && val !== null) others.forEach(o => out.push({ k, v: [val, o], or: true }));
    }
    return out;
  }

  const left = (suspects, clues) => suspects.filter(s => clues.every(c => matches(s, c)));

  // Ровно n улик: вместе они указывают на одного, и без любой из них подозреваемых больше.
  function makeClues(ch, suspects, who, n, rng) {
    const all = candidates(ch, suspects, who).filter(c => suspects.some(s => !matches(s, c)));
    for (let attempt = 0; attempt < 12; attempt++) {
      const clues = [];
      for (let i = 0; i < n; i++) {
        const rest = left(suspects, clues);
        const last = i === n - 1;
        let ok = all.filter(c => {
          const k = left(rest, [c]).length;
          return k < rest.length && (last ? k === 1 : k >= n - i) && clues.filter(x => x.k === c.k).length < 2;
        });
        if (!ok.length) break;
        const wantOr = ch.or && rng() < ch.or, wantNeg = !wantOr && rng() < ch.neg;
        const typed = ok.filter(c => wantOr ? c.or : wantNeg ? c.neg : !c.neg && !c.or);
        if (typed.length) ok = typed;
        const fresh = ok.filter(c => ch.fresh.includes(c.k === 'g' ? 'gender' : c.k));
        clues.push(pick(fresh.length && rng() < 0.6 ? fresh : ok, rng));
      }
      const solved = clues.length === n && left(suspects, clues).length === 1;
      if (solved && clues.every((_, i) => left(suspects, clues.filter((x, j) => j !== i)).length > 1)) return clues;
    }
    return null;
  }

  // ---------- Тексты улик ----------

  const an = word => (/^[aeiou]/.test(word) ? 'an' : 'a');
  const numRuGen = { 1: 'одной', 2: 'двух', 3: 'трёх', 4: 'четырёх' };
  const numPlAcc = { 1: 'jedną gwiazdkę', 2: 'dwie gwiazdki', 3: 'trzy gwiazdki', 4: 'cztery gwiazdki', 5: 'pięć gwiazdek' };
  const numRu = { 1: 'одна звезда', 2: 'две звезды', 3: 'три звезды', 4: 'четыре звезды', 5: 'пять звёзд' };

  // subj: null — предатель, иначе подозреваемый (для объяснения «почему не он»).
  function clueText(c, subj = null) {
    const S = subj ? subj.name : 'The impostor';
    const ru = subj ? subj.name : 'Предатель';
    const ruU = subj ? `${subj.name}: ` : 'У предателя ';
    const pl = subj ? subj.name : 'Oszust';
    const n = c.neg;
    const have = n ? "doesn't have" : 'has';
    const plMa = n ? 'nie ma' : 'ma';
    if (c.more !== undefined) {
      return { en: `${S} has more than ${D.SD_NUMBERS[c.more]} ${c.more === 1 ? 'star' : 'stars'}.`,
        ru: `${ruU}больше ${numRuGen[c.more]} ${c.more === 1 ? 'звезды' : 'звёзд'}.`, pl: `${pl} ma więcej niż ${numPlAcc[c.more]}.` };
    }
    switch (c.k) {
      case 'color': {
        const cs = c.v.map(color);
        return { en: `${S} ${have} ${an(c.v[0])} ${c.v.join(' or ')} suit.`,
          ru: `${ruU}${n ? 'не ' : ''}${cs.map(x => x.ru).join(' или ')} скафандр.`,
          pl: `${pl} ${plMa} ${cs.map(x => n ? plGenAdj(x.pl) : x.pl).join(' lub ')} ${n ? 'skafandra' : 'skafander'}.` };
      }
      case 'head':
      case 'item': {
        const xs = c.v.map(c.k === 'head' ? head : item);
        return { en: `${S} ${have} ${xs.map(x => `${x.a} ${x.id}`).join(' or ')}.`,
          ru: n ? `${ruU}нет ${xs[0].ruGen}.` : `${ruU}${subj ? '' : 'есть '}${xs.map(x => x.ruAcc).join(' или ')}.`,
          pl: `${pl} ${plMa} ${xs.map(x => n ? x.plGen : x.plAcc).join(' lub ')}.` };
      }
      case 'glasses':
        return { en: `${S} ${have} glasses.`, ru: `${ruU}${n ? 'нет очков' : subj ? 'очки' : 'есть очки'}.`, pl: `${pl} ${plMa} ${n ? 'okularów' : 'okulary'}.` };
      case 'room': {
        const rs = c.v.map(room);
        return { en: `${S} is ${n ? 'not ' : ''}${rs.map(x => `in the ${x.id}`).join(' or ')}.`,
          ru: `${ru} ${n ? 'не ' : ''}${rs.map(x => x.ruLoc).join(' или ')}.`, pl: `${pl} ${n ? 'nie jest' : 'jest'} ${rs.map(x => x.plLoc).join(' lub ')}.` };
      }
      case 'mood': {
        const ms = c.v.map(mood);
        const f = subj && subj.g === 'girl';
        return { en: `${S} is ${n ? 'not ' : ''}${c.v.join(' or ')}.`,
          ru: `${ru} ${n ? 'не ' : ''}${ms.map(x => f ? ruFem(x.ru) : x.ru).join(' или ')}.`,
          pl: `${pl} ${n ? 'nie jest' : 'jest'} ${ms.map(x => f ? plFem(x.pl) : x.pl).join(' lub ')}.` };
      }
      case 'g': {
        const girl = c.v[0] === 'girl';
        return { en: `${S} is a ${c.v[0]}.`, ru: `${ru} — ${girl ? 'девочка' : 'мальчик'}.`, pl: `${pl} to ${girl ? 'dziewczynka' : 'chłopiec'}.` };
      }
      case 'stars':
        return { en: `${S} has ${D.SD_NUMBERS[c.v[0]]} ${c.v[0] === 1 ? 'star' : 'stars'}.`,
          ru: `${ruU}${numRu[c.v[0]]}.`, pl: `${pl} ma ${numPlAcc[c.v[0]]}.` };
      default: throw new Error(`unknown clue ${c.k}`);
    }
  }

  const plGenAdj = a => a.replace(/(ki|gi)$/, '$1ego').replace(/y$/, 'ego');   // czerwony → czerwonego
  const plFem = a => a.replace(/y$/, 'a').replace(/ący$/, 'ąca');
  const ruFem = a => a.replace(/ый$/, 'ая').replace(/ой$/, 'ая');

  // Почему подозреваемый не подходит: улика и то, что есть у него на самом деле.
  function whyNot(s, clues) {
    const c = clues.find(x => !matches(s, x));
    if (!c) return null;
    const val = s[c.k];
    const fact = val === null || val === false ? { k: c.k, v: [c.v[0]], neg: true } : { k: c.k, v: [val] };
    return { clue: c, fact: clueText(fact, s) };
  }

  // ---------- Задания в комнатах ----------

  const SPOT = {
    on: { ru: f => `на ${f.ruLoc}`, pl: f => `na ${f.plLoc}` },
    in: { ru: f => `в ${f.ruLoc}`, pl: f => `w ${f.plLoc}` },
    under: { ru: f => `под ${f.ruIns}`, pl: f => `pod ${f.plIns}` },
    'next to': { ru: f => `рядом с${f.id === 'table' || f.id === 'chair' ? 'о' : ''} ${f.ruIns}`, pl: f => `obok ${f.plGen}` },
    behind: { ru: f => `за ${f.ruIns}`, pl: f => `za ${f.plIns}` }
  };
  const lookText = (f, spot) => ({ en: `Look ${spot} the ${f.id}.`, ru: `Поищи ${SPOT[spot].ru(f)}.`, pl: `Poszukaj ${SPOT[spot].pl(f)}.` });

  function countText(n, it) {
    const ruN = n === 2 ? (it.fem ? 'две' : 'два') : n === 3 ? 'три' : 'четыре';
    const plN = n === 2 ? (it.fem ? 'dwie' : 'dwa') : n === 3 ? 'trzy' : 'cztery';
    return { en: `Take ${D.SD_NUMBERS[n]} ${it.many}.`, ru: `Возьми ${ruN} ${it.ruGen}.`, pl: `Weź ${plN} ${it.plMany}.` };
  }

  // type, text {en, ru, pl}, opts, ans, words — слова, которые проверяются.
  function makeTask(type, clue, rng = Math.random, weak = {}) {
    switch (type) {
      case 'box': {
        const ans = pickWeak(D.SD_COLORS.map(c => c.id), weak, rng);
        const opts = shuffle([ans, ...sample(D.SD_COLORS.map(c => c.id).filter(c => c !== ans), 3, rng)], rng);
        const c = color(ans);
        return { type, text: { en: `Open the ${ans} box.`, ru: `Открой ${c.ruF} коробку.`, pl: `Otwórz ${c.plN} pudełko.` }, opts, ans, words: [ans] };
      }
      case 'find': {
        const ans = pickWeak(D.SD_ITEMS.map(i => i.id), weak, rng);
        const opts = shuffle([ans, ...sample(D.SD_ITEMS.map(i => i.id).filter(i => i !== ans), 5, rng)], rng);
        return { type, text: { en: `Find the ${ans}.`, ru: `Найди ${item(ans).ruObj}.`, pl: `Znajdź ${item(ans).plAcc}.` }, opts, ans, words: [ans] };
      }
      case 'count': {
        const it = pickWeak(D.SD_ITEMS.map(i => i.id), weak, rng);
        const n = 2 + Math.floor(rng() * 3);
        const other = pick(D.SD_ITEMS.map(i => i.id).filter(i => i !== it), rng);
        const wrongN = shuffle([2, 3, 4].filter(x => x !== n), rng);
        const opts = shuffle([`${n} ${it}`, `${wrongN[0]} ${it}`, `${wrongN[1]} ${it}`, `${n} ${other}`], rng);
        return { type, text: countText(n, item(it)), opts, ans: `${n} ${it}`, words: [D.SD_NUMBERS[n], it] };
      }
      case 'prep': {
        const spots = [...new Set(D.SD_FURNITURE.flatMap(f => f.spots))];
        const ans = pickWeak(spots, weak, rng);
        const f = pick(D.SD_FURNITURE.filter(x => x.spots.includes(ans)), rng);
        return { type, furniture: f.id, text: lookText(f, ans), opts: f.spots, ans, words: [ans] };
      }
      case 'code': {
        const digits = [];
        while (digits.length < 3) {
          const w = pickWeak(D.SD_NUMBERS, weak, rng);
          if (!digits.includes(w)) digits.push(w);
        }
        const ans = digits.map(w => D.SD_NUMBERS.indexOf(w)).join('');
        return { type, text: { en: `The code is ${digits.join(', ')}.`, ru: `Код: ${[...ans].join(', ')}.`, pl: `Kod: ${[...ans].join(', ')}.` }, ans, words: digits };
      }
      case 'order': {
        const text = clueText(clue);
        const words = text.en.replace(/\.$/, '').split(' ');
        let mixed = shuffle(words, rng);
        for (let k = 0; k < 8 && mixed.join(' ') === words.join(' '); k++) mixed = shuffle(words, rng);
        return { type, text, opts: mixed, ans: words.join(' '), words: [] };
      }
      default: throw new Error(`unknown task ${type}`);
    }
  }

  // Что именно выбрал ребёнок, если ошибся (чтобы показать слово).
  function wrongLabel(task, value) {
    if (task.type === 'box') return `the ${value} box`;
    if (task.type === 'find') return `the ${value}`;
    if (task.type === 'prep') return `${value} the ${task.furniture}`;
    if (task.type === 'count') { const [n, it] = value.split(' '); return bagLabel(Array(+n).fill(it)); }
    return '';
  }

  // ---------- 3D: рюкзак, разговоры, куда идти ----------

  const groups = bag => [...new Set(bag)].map(id => [id, bag.filter(x => x === id).length]);
  // Что лежит в рюкзаке: «two apples and one egg».
  const bagLabel = bag => groups(bag).map(([id, n]) => `${D.SD_NUMBERS[n]} ${n === 1 ? id : item(id).many}`).join(' and ');
  // Ответ в том же виде, что и варианты задания count; смесь предметов верной не бывает.
  const bagValue = bag => (groups(bag).length === 1 ? `${bag.length} ${bag[0]}` : `mix ${bagLabel(bag)}`);

  const plLocTo = { kitchen: 'do kuchni', bedroom: 'do sypialni', bathroom: 'do łazienki', garden: 'do ogrodu', library: 'do biblioteki', gym: 'do sali gimnastycznej' };
  const ruTo = { kitchen: 'на кухню', bedroom: 'в спальню', bathroom: 'в ванную', garden: 'в сад', library: 'в библиотеку', gym: 'в спортзал' };
  const goText = id => ({ en: `Go to the ${id}.`, ru: `Иди ${ruTo[id]}.`, pl: `Idź ${plLocTo[id]}.` });
  const TABLE_TEXT = { en: 'Go to the table and press the red button.', ru: 'Иди к столу и нажми красную кнопку.', pl: 'Idź do stołu i naciśnij czerwony przycisk.' };
  const catchText = name => ({ en: `Catch ${name}!`, ru: `Поймай: ${name}!`, pl: `Złap: ${name}!` });

  // Что подозреваемый говорит о себе: по одной правде за разговор, по кругу.
  function sayLines(s, kinds) {
    const girl = s.g === 'girl';
    const out = [{ en: `Hi! I am ${s.name}.`, ru: `Привет! Я ${s.name}.`, pl: `Cześć! Jestem ${s.name}.` }];
    const c = color(s.color);
    if (kinds.includes('color')) out.push({ en: `I have ${an(s.color)} ${s.color} suit.`, ru: `У меня ${c.ru} скафандр.`, pl: `Mam ${c.pl} skafander.` });
    for (const [k, find] of [['head', head], ['item', item]]) {
      if (kinds.includes(k) && s[k]) { const x = find(s[k]); out.push({ en: `I have ${x.a} ${x.id}.`, ru: `У меня ${x.ruAcc}.`, pl: `Mam ${x.plAcc}.` }); }
    }
    if (kinds.includes('glasses')) out.push(s.glasses ? { en: 'I have glasses.', ru: 'У меня очки.', pl: 'Mam okulary.' } : { en: "I don't have glasses.", ru: 'У меня нет очков.', pl: 'Nie mam okularów.' });
    if (kinds.includes('room') && s.room) { const x = room(s.room); out.push({ en: `I am in the ${x.id}.`, ru: `Я ${x.ruLoc}.`, pl: `Jestem ${x.plLoc}.` }); }
    if (kinds.includes('mood')) { const x = mood(s.mood); out.push({ en: `I am ${x.id}.`, ru: `Я ${girl ? ruFem(x.ru) : x.ru}.`, pl: `Jestem ${girl ? plFem(x.pl) : x.pl}.` }); }
    if (kinds.includes('stars') && s.stars) out.push({ en: `I have ${D.SD_NUMBERS[s.stars]} ${s.stars === 1 ? 'star' : 'stars'}.`, ru: `У меня ${numRu[s.stars]}.`, pl: `Mam ${numPlAcc[s.stars]}.` });
    if (kinds.includes('gender')) out.push({ en: `I am a ${s.g}.`, ru: `Я ${girl ? 'девочка' : 'мальчик'}.`, pl: `Jestem ${girl ? 'dziewczynką' : 'chłopcem'}.` });
    return out;
  }

  // ---------- Дело ----------

  const FULL = D.SD_CHAPTERS.length * D.SD_CASES_PER_CHAPTER;

  // Номер дела → глава и сложность. После всех глав дела идут без конца на материале последней.
  function caseInfo(done) {
    const endless = done >= FULL;
    const ch = endless ? D.SD_CHAPTERS.length - 1 : Math.floor(done / D.SD_CASES_PER_CHAPTER);
    const i = endless ? 1 + (done - FULL) % 4 : done % D.SD_CASES_PER_CHAPTER;
    const finale = i === D.SD_CASES_PER_CHAPTER - 1;
    const suspects = ch === 0 ? [4, 5, 6, 6, 8][i] : finale ? 8 : 6;
    const clues = ch === 0 ? [2, 3, 3, 3, 3][i] : i < 2 ? 3 : 4;
    return { num: done + 1, ch, i, endless, finale: finale && !endless, suspects, clues };
  }

  function makeCase(done, rng = Math.random, weak = {}) {
    const info = caseInfo(done);
    const ch = D.SD_CHAPTERS[info.ch];
    for (let k = 0; k < 500; k++) {
      const suspects = makeSuspects(ch, info.suspects, rng);
      const culprit = Math.floor(rng() * suspects.length);
      // изредка нужного числа улик не подобрать: тогда хватит и на одну меньше, но дело будет всегда
      const clues = makeClues(ch, suspects, suspects[culprit], k < 300 ? info.clues : info.clues - 1, rng);
      if (!clues) continue;
      info.clues = clues.length;
      const rooms = sample(D.SD_ROOMS.map(r => r.id), clues.length, rng);
      const order = shuffle(ch.tasks, rng);
      let t = 0;
      const tasks = clues.map(c => {
        let type = order[t++ % order.length];
        // у «или» два верных порядка слов, поэтому такую улику не собираем
        if (type === 'order' && c.or) type = order[t++ % order.length];
        const task = makeTask(type, c, rng, weak);
        task.listen = type !== 'order' && rng() < (ch.listen || 0);
        return task;
      });
      return { info, crime: Math.floor(rng() * D.SD_CRIMES.length), suspects, culprit, clues, rooms, tasks,
        found: [], crossed: [], tries: 0, translated: false, solved: false };
    }
    throw new Error('case generation failed');
  }

  const foundClues = cs => cs.found.map(i => cs.clues[i]);

  function accuse(cs, idx) {
    if (idx === cs.culprit) { cs.solved = true; return { ok: true }; }
    cs.tries++;
    if (!cs.crossed.includes(idx)) cs.crossed.push(idx);
    return { ok: false, why: whyNot(cs.suspects[idx], foundClues(cs)) };
  }

  const caseStars = cs => [true, cs.tries === 0, !cs.translated];

  // ---------- Состояние ----------

  function defaultState() {
    return {
      v: 1, coins: 0, stars: 0, done: 0, cur: null,
      me: { color: 'blue', head: 'cap', glasses: false }, heads: ['cap'],
      items: {},            // { id: { on, x, y } } — купленные вещи, координаты в % каюты
      themes: ['grey'], theme: 'grey',
      wish: null, wishes: 0,
      met: {}, weak: {},
      settings: { sound: true, voice: true, lang: null, flat: false }   // flat — игра без 3D
    };
  }

  function normalizeState(raw) {
    const d = defaultState();
    const s = Object.assign(defaultState(), raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {});
    for (const k of ['items', 'met', 'weak', 'me', 'settings']) if (!s[k] || typeof s[k] !== 'object') s[k] = d[k];
    s.me = Object.assign(d.me, s.me);
    s.settings = Object.assign(d.settings, s.settings);
    if (!Array.isArray(s.themes) || !s.themes.includes('grey')) s.themes = ['grey'];
    if (!Array.isArray(s.heads)) s.heads = ['cap'];
    for (const k of ['coins', 'stars', 'done', 'wishes']) if (!Number.isFinite(s[k])) s[k] = 0;
    if (s.cur && !(Array.isArray(s.cur.suspects) && Array.isArray(s.cur.clues))) s.cur = null;
    return s;
  }

  function finishCase(st, cs) {
    const flags = caseStars(cs);
    const stars = flags.filter(Boolean).length;
    const coins = 10 + stars * 10 + (cs.info.finale ? 30 : 0);
    st.stars += stars;
    st.coins += coins;
    st.done++;
    st.cur = null;
    return { flags, stars, coins, part: cs.info.finale ? D.SD_CHAPTERS[cs.info.ch] : null, shipReady: st.done === FULL };
  }

  function rank(st) {
    let r = D.SD_RANKS[0];
    for (const x of D.SD_RANKS) if (st.stars >= x.min) r = x;
    return { ...r, next: D.SD_RANKS[D.SD_RANKS.indexOf(r) + 1] || null };
  }

  const parts = st => D.SD_CHAPTERS.map((c, i) => ({ ...c, got: st.done >= (i + 1) * D.SD_CASES_PER_CHAPTER }));

  const words = text => text.toLowerCase().replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean);
  function meet(st, text) {
    words(text).forEach(w => { st.met[w] = true; });
  }
  const isMet = (st, w) => words(w).every(x => st.met[x]);

  function recordWords(st, list, ok) {
    list.forEach(w => {
      const cur = st.weak[w] || 0;
      if (!ok) st.weak[w] = Math.min(5, cur + 1);
      else if (cur > 1) st.weak[w] = cur - 1;
      else delete st.weak[w];
    });
  }

  // ---------- Каюта ----------

  const PLACE_Y = { wall: 24, floor: 72, rug: 86 };
  // y — куда вещь можно двигать (центр, % высоты): стена сверху, пол снизу
  const LIMIT_Y = { wall: [10, 48], floor: [56, 88], rug: [70, 92] };

  function clampPos(id, x, y) {
    const t = thing(id);
    const [lo, hi] = LIMIT_Y[t.place];
    return { x: Math.round(Math.max(t.w / 2, Math.min(100 - t.w / 2, x)) * 10) / 10, y: Math.round(Math.max(lo, Math.min(hi, y)) * 10) / 10 };
  }

  function buyThing(st, id) {
    const t = thing(id);
    if (st.items[id]) return 'owned';
    if (st.coins < t.price) return 'poor';
    st.coins -= t.price;
    const n = Object.keys(st.items).length;
    // разные места, чтобы новые вещи не вставали друг на друга
    st.items[id] = { on: true, ...clampPos(id, 18 + (n * 37) % 68, PLACE_Y[t.place] + (n * 5 % 3 - 1) * 9) };
    return 'bought';
  }

  function buyTheme(st, id) {
    const t = byId(D.SD_THEMES, id);
    if (!st.themes.includes(id)) {
      if (st.coins < t.price) return 'poor';
      st.coins -= t.price;
      st.themes.push(id);
    }
    st.theme = id;
    return 'ok';
  }

  const HEAD_PRICE = 30;
  function buyHead(st, id) {
    if (id && !st.heads.includes(id)) {
      if (st.coins < HEAD_PRICE) return 'poor';
      st.coins -= HEAD_PRICE;
      st.heads.push(id);
    }
    st.me.head = id || null;
    return 'ok';
  }

  // Гость просит вещь, которой в каюте нет; сначала то, на что хватает монет (или почти хватает).
  function newWish(st, rng = Math.random) {
    const free = D.SD_SHOP.filter(t => !(st.items[t.id] && st.items[t.id].on));
    if (!free.length) { st.wish = null; return null; }
    const near = free.filter(t => st.items[t.id] || t.price <= Math.max(40, st.coins + 40));
    st.wish = { id: pick(near.length ? near : free, rng).id, t: Math.floor(rng() * D.SD_WISHES.length), who: pick([...D.SD_NAMES.girl, ...D.SD_NAMES.boy], rng),
      color: pick(D.SD_COLORS, rng).id };
    return st.wish;
  }

  function wishText(w) {
    const t = thing(w.id), tpl = D.SD_WISHES[w.t];
    return { en: tpl.en.replace('{x}', `${t.a} ${t.id}`), ru: tpl.ru.replace('{x}', t.ru), pl: tpl.pl.replace('{x}', t.pl) };
  }

  const WISH_COINS = 20;
  function grantWish(st, rng = Math.random) {
    const it = st.wish && st.items[st.wish.id];
    if (!it || !it.on) return false;
    st.coins += WISH_COINS;
    st.wishes++;
    newWish(st, rng);
    return true;
  }

  return {
    data: D, color, head, item, room, mood, furniture, thing, shuffle, pick, matches, left, clueText, whyNot, makeTask, wrongLabel, bagLabel, bagValue, goText, TABLE_TEXT, catchText, sayLines, caseInfo, makeCase,
    foundClues, accuse, caseStars, defaultState, normalizeState, finishCase, rank, parts, words, meet, isMet, recordWords, clampPos,
    buyThing, buyTheme, buyHead, newWish, wishText, grantWish, FULL, HEAD_PRICE, WISH_COINS
  };
})();

if (typeof module !== 'undefined') module.exports = SDE;
