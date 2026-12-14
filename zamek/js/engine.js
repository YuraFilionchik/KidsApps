// Zamek Wiedzy: logika bez DOM — generowanie zadań z banku (data.js), sprawdzanie odpowiedzi,
// kolejność alfabetyczna, ocena i postęp. Testy: tests/unit/zamek.test.js
'use strict';

const ZW = (() => {
  const D = (typeof ZW_ROOMS !== 'undefined')
    ? { ZW_STORIES, ZW_SENTENCES, ZW_WORDCLASS, ZW_CASTLE, ZW_BUILD, ZW_HELPERS, ZW_BEST_SENTENCE, ZW_ORTHO, ZW_RULES,
        ZW_ERRORS, ZW_FAMILIES, ZW_DIMINUTIVES, ZW_DIM_TRAPS, ZW_TENSE_WORDS, ZW_TENSE_SENTENCES, ZW_TENSE_CHANGE,
        ZW_ANIMALS, ZW_ANIMAL_GROUPS, ZW_ANIMAL_DESC, ZW_ALPHA_SETS, ZW_QUESTIONS, ZW_QWORDS, ZW_ROOMS, ZW_LEARN }
    : require('./data.js');

  // ---------- Losowość ----------

  function shuffle(arr, rng = Math.random) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];
  const sample = (arr, n, rng = Math.random) => shuffle(arr, rng).slice(0, n);

  // ---------- Alfabet polski ----------

  const ALPHABET = 'aąbcćdeęfghijklłmnńoóprsśtuwyzźż';
  const letterRank = ch => {
    const i = ALPHABET.indexOf(ch);
    return i < 0 ? 100 + ch.charCodeAt(0) : i;   // litery spoza alfabetu (q, v, x) — na końcu
  };

  // „ch” to zwykłe c + h, więc wystarczy porównywać litera po literze.
  function plCompare(a, b) {
    const x = a.toLowerCase(), y = b.toLowerCase();
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
      if (x[i] !== y[i]) return letterRank(x[i]) - letterRank(y[i]);
    }
    return x.length - y.length;
  }

  const plSort = words => [...words].sort(plCompare);

  // ---------- Zdania z oznaczeniami ----------
  // „Mały pies|n gonił|v …”, „[bawiły się]|v”, „Kruł|x=Król” → tokeny {t, mark, fix, punct}.
  function parseMarked(str) {
    const grouped = str.replace(/\[([^\]]+)\]/g, (m, inner) => inner.replace(/ /g, ' '));
    return grouped.split(' ').filter(Boolean).map(chunk => {
      const m = chunk.match(/^(.+?)(?:\|([nvx])(?:=([^,.!?]+))?)?([,.!?]*)$/);
      return { t: m[1].replace(/ /g, ' '), mark: m[2] || '', fix: m[3] || '', punct: m[4] || '' };
    });
  }

  const tokensText = tokens => tokens.map(t => t.t + t.punct).join(' ');
  const fixedText = tokens => tokens.map(t => (t.fix || t.t) + t.punct).join(' ');

  // __podkreślone__ → HTML
  const underline = s => s.replace(/__(.+?)__/g, '<u>$1</u>');
  const plain = s => s.replace(/__/g, '');

  // ---------- Generatory zadań dla komnat ----------
  // Każde zadanie: { id, room, type, q, ...dane typu, explain }.
  // Typy: choice (opts, ans), order (items), tap (tokens, target), sort (buckets, items),
  //       type (accept, say), build (base, template, slots).

  function storyQuestions(story) {
    return story.questions.map((x, i) => {
      const base = { id: `czytanie:${story.id}:${i}`, room: 'czytanie', story: story.id };
      if (x.type === 'order') return { ...base, type: 'order', q: x.q, items: x.items, explain: x.items.join(' → ') };
      if (x.type === 'tf') {
        const tn = x.mode === 'TN';
        const opts = tn ? ['T – tekst to mówi', 'N – tekst tego nie mówi'] : ['P – prawda', 'F – fałsz'];
        const ans = opts.find(o => o[0] === x.ans);
        return { ...base, type: 'choice', q: tn ? 'Informacja z tekstu (T) czy domysł (N)?' : 'Prawda (P) czy fałsz (F)?',
          prompt: `„${x.s}”`, opts, ans, explain: x.why || (tn ? 'Tak jest napisane w tekście.' : 'Sprawdź w tekście – tak jest napisane.') };
      }
      return { ...base, type: 'choice', q: x.q, opts: x.opts, ans: x.ans, explain: x.why || 'Odpowiedź jest w tekście – wróć do niego przyciskiem 📜 i znajdź ten fragment.' };
    });
  }

  function roomCzytanie() {
    return D.ZW_STORIES.flatMap(storyQuestions);
  }

  function roomCzesci() {
    const out = [];
    D.ZW_SENTENCES.forEach((s, i) => {
      const tokens = parseMarked(s);
      for (const target of ['n', 'v']) {
        const words = tokens.filter(t => t.mark === target).map(t => t.t);
        out.push({ id: `czesci:tap:${i}:${target}`, room: 'czesci', type: 'tap', target, tokens,
          q: target === 'n' ? 'Dotknij wszystkich rzeczowników (kto? co?).' : 'Dotknij wszystkich czasowników (co robi?).',
          explain: `${target === 'n' ? 'Rzeczowniki' : 'Czasowniki'}: <b>${words.join(', ')}</b>` });
      }
    });
    D.ZW_WORDCLASS.forEach(({ w, c }) => out.push({ id: `czesci:class:${w}`, room: 'czesci', type: 'choice',
      q: 'Rzeczownik czy czasownik?', prompt: `„${w}”`, opts: ['rzeczownik', 'czasownik'], ans: c,
      explain: c === 'rzeczownik' ? `Pytamy: kto? co? → ${w}. To rzeczownik.` : `Pytamy: co robi? → ${w}. To czasownik.` }));
    return out;
  }

  function roomZamek() {
    return D.ZW_CASTLE.map((x, i) => ({ id: `zamek:${i}`, room: 'zamek', type: 'choice', q: x.q, opts: x.opts, ans: x.ans,
      explain: x.why || x.ans }));
  }

  function roomZdania() {
    const out = D.ZW_BUILD.map((b, i) => ({ id: `zdania:build:${i}`, room: 'zdania', type: 'build', q: 'Rozwiń zdanie – wybierz odpowiedzi na pytania.',
      base: b.base, template: b.template, slots: b.slots, explain: `Rozwinięte zdanie: <b>${buildSentence(b, b.slots.map(s => s.ans))}</b>` }));
    const answers = [...new Set(D.ZW_HELPERS.map(h => h.a))];
    D.ZW_HELPERS.forEach(h => out.push({ id: `zdania:help:${h.w}`, room: 'zdania', type: 'choice',
      q: 'Na jakie pytanie odpowiada ten wyraz?', prompt: `„${h.w}”`, opts: [h.a, ...answers.filter(a => a !== h.a).slice(0, 3)],
      ans: h.a, explain: `„${h.w}” odpowiada na pytanie <b>${h.a}</b>` }));
    D.ZW_BEST_SENTENCE.forEach((x, i) => out.push({ id: `zdania:best:${i}`, room: 'zdania', type: 'choice', q: x.q, opts: x.opts, ans: x.ans, explain: x.ans }));
    return out;
  }

  function buildSentence(b, picks) {
    let s = b.template;
    picks.forEach((p, i) => { s = s.replace(`{${i}}`, p); });
    return s.replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1');
  }

  const ruleText = r => D.ZW_RULES[r];

  function roomOrto() {
    const out = [];
    const ruleKeys = Object.keys(D.ZW_RULES);
    D.ZW_ORTHO.forEach(o => {
      const opts = o.ans === 'rz' || o.alt === 'rz' || o.alt === 'sz' || o.ans === 'sz' ? ['rz', 'ż', 'sz'] : ['ó', 'u'];
      out.push({ id: `orto:fill:${o.word}`, room: 'orto', type: 'choice', q: 'Jaka litera pasuje?', gap: o.gap, word: o.word,
        prompt: o.gap.replace('_', '<span class="gap">?</span>'), opts, ans: o.ans,
        explain: `<b>${o.word}</b> – ${ruleText(o.rule)}${o.proof ? ` (${o.word} – ${o.proof})` : ''}` });
      // dlaczego tak? — reguły tej samej litery są najlepszymi pułapkami
      const family = ruleKeys.filter(k => k !== o.rule && k[0] === o.rule[0]);
      const others = ruleKeys.filter(k => k !== o.rule && k[0] !== o.rule[0]);
      const distract = [...family, ...others].slice(0, 3);
      out.push({ id: `orto:rule:${o.word}`, room: 'orto', type: 'choice', q: 'Dlaczego tak piszemy?', prompt: `„${o.word}”`,
        opts: [ruleText(o.rule), ...distract.map(ruleText)], ans: ruleText(o.rule),
        explain: `<b>${o.word}</b> – ${ruleText(o.rule)}${o.proof ? `: ${o.word} – <b>${o.proof}</b>` : ''}` });
      if (o.proof) {
        const fake = D.ZW_ORTHO.filter(x => x.proof && x.word !== o.word).map(x => x.proof).slice(0, 12);
        out.push({ id: `orto:proof:${o.word}`, room: 'orto', type: 'choice', q: `Który wyraz uzasadnia pisownię „${o.ans}”?`,
          prompt: `„${o.word}”`, opts: [o.proof, ...fake], ans: o.proof, pickOpts: 3,
          explain: `${o.word} – <b>${o.proof}</b>: ${ruleText(o.rule)}` });
      }
    });
    D.ZW_ERRORS.forEach((s, i) => {
      const tokens = parseMarked(s);
      out.push({ id: `orto:err:${i}`, room: 'orto', type: 'tap', target: 'x', tokens, q: 'Znajdź i dotknij wszystkich wyrazów z błędem.',
        explain: `Poprawnie: <b>${fixedText(tokens)}</b>` });
    });
    return out;
  }

  // Wyrazy do dyktanda: z bazy ortografii + wyrazy z dyktand ze sprawdzianu.
  const EXTRA_DICT = [
    { word: 'brzozy', note: 'rz po b' }, { word: 'grzyby', note: 'rz po g' }, { word: 'krzewy', note: 'rz po k' },
    { word: 'ścieżka', note: 'ż – ścieżka, ścieżce (do zapamiętania)' }, { word: 'dróżnik', note: 'ó wymienne: droga; ż wymienne: droga (g)' },
    { word: 'obrazek', note: 'z – obraz' }
  ];

  function roomDyktando() {
    const words = D.ZW_ORTHO.map(o => ({ word: o.word, note: `${ruleText(o.rule)}${o.proof ? ` (${o.proof})` : ''}` })).concat(EXTRA_DICT.filter(e => !D.ZW_ORTHO.some(o => o.word === e.word)));
    return words.map(w => ({ id: `dyktando:${w.word}`, room: 'dyktando', type: 'type', q: 'Posłuchaj i napisz wyraz.', say: w.word,
      accept: [w.word], explain: `<b>${w.word}</b> – ${w.note}` }));
  }

  function roomRodzina() {
    const out = [];
    D.ZW_FAMILIES.forEach(f => {
      const odd = f.odd[0];
      out.push({ id: `rodzina:odd:${f.root}`, room: 'rodzina', type: 'choice', q: 'Który wyraz NIE pasuje do rodziny?',
        opts: [f.root, ...f.family.slice(0, 2), odd], ans: odd,
        explain: `<b>${odd}</b> tylko brzmi podobnie. Rodzina: ${f.root}, ${f.family.join(', ')}.` });
      f.family.forEach(m => out.push({ id: `rodzina:mem:${f.root}:${m}`, room: 'rodzina', type: 'choice',
        q: `Który wyraz należy do rodziny wyrazu „${f.root}”?`, opts: [m, ...f.odd], ans: m,
        explain: `Rodzina wyrazu ${f.root}: ${f.family.join(', ')}.` }));
    });
    D.ZW_DIMINUTIVES.forEach(x => {
      const traps = D.ZW_DIM_TRAPS[x.w] || [];
      out.push({ id: `rodzina:dim:${x.w}`, room: 'rodzina', type: 'choice', q: 'Wybierz zdrobnienie.', prompt: `„${x.w}”`,
        opts: [x.d[0], ...traps], ans: x.d[0], explain: `${x.w} → <b>${x.d.join(' / ')}</b> (coś małego albo czule)` });
      out.push({ id: `rodzina:dimtype:${x.w}`, room: 'rodzina', type: 'type', q: 'Napisz zdrobnienie.', prompt: `„${x.w}”`,
        accept: x.d, explain: `${x.w} → <b>${x.d.join(' / ')}</b>` });
    });
    return out;
  }

  const TENSES = ['przeszły', 'teraźniejszy', 'przyszły'];

  function roomCzasy() {
    const out = [];
    D.ZW_TENSE_WORDS.forEach(([w, t]) => out.push({ id: `czasy:word:${w}`, room: 'czasy', type: 'choice', q: 'Jaki to czas?',
      prompt: `„${w}”`, opts: TENSES, ans: t, explain: `<b>${w}</b> – czas ${t}${tenseHint(t)}` }));
    D.ZW_TENSE_SENTENCES.forEach((x, i) => out.push({ id: `czasy:sent:${i}`, room: 'czasy', type: 'choice', q: 'Jaki czas ma podkreślony czasownik?',
      prompt: underline(x.s), opts: TENSES, ans: x.a, explain: `${underline(x.s)} – czas <b>${x.a}</b>${tenseHint(x.a)}` }));
    D.ZW_TENSE_CHANGE.forEach((x, i) => out.push({ id: `czasy:change:${i}`, room: 'czasy', type: 'choice', q: `Zmień na czas ${x.to}.`,
      prompt: `„${x.s}”`, opts: [x.ans, ...x.traps.filter(t => t !== x.ans)], ans: x.ans, explain: `Czas ${x.to}: <b>${x.ans}</b>` }));
    for (let k = 0; k < 6; k++) {
      out.push({ id: `czasy:sort:${k}`, room: 'czasy', type: 'sort', q: 'Rozdziel czasowniki według czasu.', buckets: TENSES,
        gen: rng => TENSES.flatMap(t => sample(D.ZW_TENSE_WORDS.filter(x => x[1] === t), 2, rng)).map(([w, t]) => ({ t: w, b: t })),
        explain: 'teraz → teraźniejszy · wcześniej → przeszły · później → przyszły' });
    }
    return out;
  }

  const tenseHint = t => t === 'przeszły' ? ' (już się wydarzyło)' : t === 'teraźniejszy' ? ' (dzieje się teraz)' : ' (dopiero się wydarzy)';

  const GROUPS = ['roślinożerne', 'mięsożerne', 'wszystkożerne'];

  function roomZwierzeta() {
    const out = [];
    D.ZW_ANIMALS.forEach(x => out.push({ id: `zwierzeta:one:${x.a}`, room: 'zwierzeta', type: 'choice', q: 'Do jakiej grupy należy zwierzę?',
      prompt: `${x.e} ${x.a}`, opts: GROUPS, ans: x.g, explain: `<b>${x.a}</b> – ${x.g}: ${D.ZW_ANIMAL_GROUPS[x.g]}` }));
    D.ZW_ANIMAL_DESC.forEach((x, i) => out.push({ id: `zwierzeta:desc:${i}`, room: 'zwierzeta', type: 'choice',
      q: 'Jaka to grupa zwierząt?', prompt: x.d, opts: GROUPS, ans: x.g, explain: `${x.g} – ${D.ZW_ANIMAL_GROUPS[x.g]}` }));
    GROUPS.forEach(g => out.push({ id: `zwierzeta:def:${g}`, room: 'zwierzeta', type: 'choice', q: `Czym żywią się zwierzęta ${g}?`,
      opts: GROUPS.map(x => D.ZW_ANIMAL_GROUPS[x]), ans: D.ZW_ANIMAL_GROUPS[g], explain: `${g} – ${D.ZW_ANIMAL_GROUPS[g]}` }));
    for (let k = 0; k < 6; k++) {
      out.push({ id: `zwierzeta:sort:${k}`, room: 'zwierzeta', type: 'sort', q: 'Wpisz każde zwierzę do właściwej grupy.', buckets: GROUPS,
        gen: rng => GROUPS.flatMap(g => sample(D.ZW_ANIMALS.filter(x => x.g === g), 2, rng)).map(x => ({ t: `${x.e} ${x.a}`, b: x.g })),
        explain: 'roślinożerne – rośliny · mięsożerne – mięso · wszystkożerne – jedno i drugie' });
    }
    return out;
  }

  function roomAlfabet() {
    const out = D.ZW_ALPHA_SETS.map((set, i) => ({ id: `alfabet:set:${i}`, room: 'alfabet', type: 'order',
      q: 'Ułóż wyrazy w kolejności alfabetycznej.', items: plSort(set), explain: plSort(set).join(', ') }));
    const pairs = [['s', 'ż'], ['l', 'ł'], ['z', 'ż'], ['o', 'ó'], ['c', 'ć'], ['e', 'ę'], ['n', 'ń'], ['ś', 't'], ['a', 'ą']];
    pairs.forEach(([a, b]) => out.push({ id: `alfabet:letter:${a}${b}`, room: 'alfabet', type: 'choice',
      q: 'Która litera jest wcześniej w alfabecie?', opts: [a, b], ans: plCompare(a, b) < 0 ? a : b,
      explain: `Najpierw <b>${plCompare(a, b) < 0 ? a : b}</b>, potem ${plCompare(a, b) < 0 ? b : a}.` }));
    const firstPairs = [['dom', 'arbuz'], ['zamek', 'żaba'], ['lampa', 'łódka'], ['kotek', 'koszyk'], ['praca', 'próba'], ['cebula', 'chmura'], ['sowa', 'ślimak']];
    firstPairs.forEach(([a, b]) => {
      const f = plCompare(a, b) < 0 ? a : b;
      out.push({ id: `alfabet:first:${a}`, room: 'alfabet', type: 'choice', q: 'Który wyraz będzie pierwszy?', opts: [a, b], ans: f,
        explain: `Pierwszy: <b>${f}</b> (${plSort([a, b]).join(', ')})` });
    });
    return out;
  }

  // Leading question word, the longest first („Z kim” before „Z”).
  function splitQuestion(q) {
    const w = [...D.ZW_QWORDS].sort((a, b) => b.length - a.length).find(x => q.startsWith(x + ' '));
    return w ? [w, q.slice(w.length)] : [null, q];
  }

  function roomPytania() {
    return D.ZW_QUESTIONS.map((x, i) => {
      const [w, rest] = splitQuestion(x.a);
      const others = D.ZW_QWORDS.filter(q => q !== w);
      return { id: `pytania:${i}`, room: 'pytania', type: 'choice', q: 'Ułóż pytanie do podkreślonego wyrazu.',
        prompt: underline(x.s), opts: [x.a, ...others.map(o => o + rest)], ans: x.a, pickOpts: 4,
        explain: `<b>${x.a}</b> → ${plain(x.s).replace(/\.$/, '')}.` };
    });
  }

  const BUILDERS = { czytanie: roomCzytanie, czesci: roomCzesci, zamek: roomZamek, zdania: roomZdania, orto: roomOrto,
    dyktando: roomDyktando, rodzina: roomRodzina, czasy: roomCzasy, zwierzeta: roomZwierzeta, alfabet: roomAlfabet, pytania: roomPytania };

  const poolCache = {};
  function pool(roomId) {
    if (!poolCache[roomId]) poolCache[roomId] = BUILDERS[roomId]();
    return poolCache[roomId];
  }

  function allQuestions() {
    return D.ZW_ROOMS.flatMap(r => pool(r.id));
  }

  // Przygotowanie zadania do pokazania: losowa kolejność wariantów, wygenerowane elementy.
  function prepare(q, rng = Math.random) {
    const p = { ...q };
    if (q.opts) {
      let opts = [...new Set(q.opts)];
      if (q.pickOpts) opts = [q.ans, ...shuffle(opts.filter(o => o !== q.ans), rng).slice(0, q.pickOpts - 1)];
      // stałe zestawy (czasy, grupy zwierząt, litery, P/F) zawsze w tej samej kolejności — łatwiej się w nich odnaleźć
      const keepOrder = [TENSES[0], GROUPS[0], 'rzeczownik', 'ó', 'rz'].includes(q.opts[0]) || /^[PT] –/.test(q.opts[0]);
      p.opts = keepOrder ? opts : shuffle(opts, rng);
    }
    if (q.type === 'order') p.shuffled = shuffleNot(q.items, rng);
    if (q.type === 'sort') { p.items = q.gen(rng); p.itemsShown = shuffle(p.items, rng); }
    if (q.type === 'build') p.slots = q.slots.map(s => ({ ...s, opts: shuffle(s.opts, rng) }));
    return p;
  }

  // Tasowanie, które na pewno zmienia kolejność (żeby nie było gotowej odpowiedzi).
  function shuffleNot(items, rng) {
    let s = shuffle(items, rng);
    for (let k = 0; k < 8 && items.length > 1 && s.join('|') === items.join('|'); k++) s = shuffle(items, rng);
    return s;
  }

  // ---------- Sesje ----------

  function roomSession(roomId, st, n = 10, rng = Math.random) {
    if (roomId === 'czytanie') {
      // jedna historia na raz, pytania po kolei
      const seen = (st && st.storyIdx) || 0;
      const story = D.ZW_STORIES[seen % D.ZW_STORIES.length];
      if (st) st.storyIdx = seen + 1;
      return { story: story.id, qs: storyQuestions(story).slice(0, Math.max(n, 8)).map(q => prepare(q, rng)) };
    }
    const list = pool(roomId);
    const weak = (st && st.weak) || {};
    const weighted = list.flatMap(q => Array(1 + Math.min(3, weak[q.id] || 0) * 2).fill(q));
    const chosen = [];
    const used = new Set();
    for (let k = 0; chosen.length < Math.min(n, list.length) && k < 500; k++) {
      const q = pick(weighted, rng);
      if (used.has(q.id)) continue;
      used.add(q.id);
      chosen.push(q);
    }
    return { qs: chosen.map(q => prepare(q, rng)) };
  }

  // Smok — sprawdzian próbny: po 2 zadania z każdej komnaty, czytanie z jednej historii.
  function examSession(rng = Math.random) {
    const story = pick(D.ZW_STORIES, rng);
    const qs = [];
    const reading = shuffle(storyQuestions(story).filter(q => q.type === 'choice'), rng).slice(0, 3);
    qs.push(...reading);
    for (const r of D.ZW_ROOMS) {
      if (r.id === 'czytanie') continue;
      qs.push(...sample(pool(r.id), 2, rng));
    }
    return { story: story.id, qs: [...reading.map(q => prepare(q, rng)), ...shuffle(qs.slice(reading.length), rng).map(q => prepare(q, rng))] };
  }

  function weakSession(st, n = 10, rng = Math.random) {
    const weak = (st && st.weak) || {};
    const list = allQuestions().filter(q => weak[q.id] && q.room !== 'czytanie');
    return { qs: sample(list, n, rng).map(q => prepare(q, rng)) };
  }

  // ---------- Sprawdzanie ----------

  const norm = s => String(s || '').toLowerCase().replace(/ /g, ' ').replace(/\s+/g, ' ').trim().replace(/[.!?]$/, '');

  // value: choice — tekst; order — tablica; tap — tablica indeksów; sort — {indeks: kosz}; type — tekst; build — tablica.
  function check(q, value) {
    switch (q.type) {
      case 'choice': return { ok: value === q.ans };
      case 'order': return { ok: Array.isArray(value) && value.join('|') === q.items.join('|') };
      case 'tap': {
        const want = q.tokens.map((t, i) => t.mark === q.target ? i : -1).filter(i => i >= 0);
        const got = [...new Set(value || [])].sort((a, b) => a - b);
        const missed = want.filter(i => !got.includes(i));
        const extra = got.filter(i => !want.includes(i));
        return { ok: !missed.length && !extra.length, missed, extra };
      }
      case 'sort': {
        const wrong = q.items.map((it, i) => (value || {})[i] === it.b ? -1 : i).filter(i => i >= 0);
        return { ok: !wrong.length, wrong };
      }
      case 'type': {
        const v = norm(value);
        const ok = q.accept.some(a => norm(a) === v);
        // prawie dobrze: inna wielkość liter się nie liczy, ale brak polskiej litery – tak
        const noDia = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');
        const near = !ok && q.accept.some(a => noDia(norm(a)) === noDia(v));
        return { ok, near };
      }
      case 'build': {
        const wrong = q.slots.map((s, i) => (value || [])[i] === s.ans ? -1 : i).filter(i => i >= 0);
        return { ok: !wrong.length, wrong };
      }
      default: return { ok: false };
    }
  }

  // ---------- Ocena i postęp ----------

  // Skala szkolna 1–6.
  function grade(pct) {
    if (pct >= 96) return 6;
    if (pct >= 86) return 5;
    if (pct >= 71) return 4;
    if (pct >= 51) return 3;
    if (pct >= 31) return 2;
    return 1;
  }
  const GRADE_NAMES = { 6: 'celujący', 5: 'bardzo dobry', 4: 'dobry', 3: 'dostateczny', 2: 'dopuszczający', 1: 'niedostateczny' };

  function stars(pct) {
    return pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
  }

  const RANKS = [
    { min: 0, name: 'Paź', icon: '🧒' }, { min: 5, name: 'Giermek', icon: '🛡️' }, { min: 12, name: 'Rycerz', icon: '⚔️' },
    { min: 22, name: 'Strażnik Zamku', icon: '🏰' }, { min: 30, name: 'Mistrz Wiedzy', icon: '👑' }
  ];

  function defaultState() {
    return { v: 1, coins: 0, stars: {}, best: {}, weak: {}, exam: { best: 0, tries: 0, won: 0 }, storyIdx: 0, settings: { sound: true, voice: true } };
  }

  function normalizeState(raw) {
    const d = defaultState();
    const s = Object.assign(d, raw && typeof raw === 'object' ? raw : {});
    for (const k of ['stars', 'best', 'weak']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
    s.exam = Object.assign(defaultState().exam, s.exam || {});
    s.settings = Object.assign(defaultState().settings, s.settings || {});
    return s;
  }

  function totalStars(st) {
    return Object.values(st.stars).reduce((a, b) => a + b, 0);
  }

  function rank(st) {
    const t = totalStars(st);
    let r = RANKS[0];
    for (const x of RANKS) if (t >= x.min) r = x;
    const next = RANKS[RANKS.indexOf(r) + 1];
    return { ...r, total: t, next: next || null };
  }

  function keys(st) {
    return D.ZW_ROOMS.filter(r => (st.stars[r.id] || 0) > 0).length;
  }

  function recordAnswer(st, q, ok) {
    const cur = st.weak[q.id] || 0;
    if (ok) { if (cur > 1) st.weak[q.id] = cur - 1; else delete st.weak[q.id]; }
    else st.weak[q.id] = cur + 1;
  }

  function finishRoom(st, roomId, right, total) {
    const pct = Math.round(right / total * 100);
    const s = stars(pct);
    const before = st.stars[roomId] || 0;
    st.stars[roomId] = Math.max(before, s);
    st.best[roomId] = Math.max(st.best[roomId] || 0, pct);
    return { pct, stars: s, newStars: Math.max(0, s - before), firstKey: before === 0 && s > 0 };
  }

  function finishExam(st, right, total) {
    const pct = Math.round(right / total * 100);
    st.exam.tries++;
    st.exam.best = Math.max(st.exam.best, pct);
    const g = grade(pct);
    if (g >= 4) st.exam.won++;
    return { pct, grade: g, gradeName: GRADE_NAMES[g] };
  }

  return {
    data: D, shuffle, plCompare, plSort, parseMarked, tokensText, fixedText, underline, buildSentence, pool, allQuestions,
    prepare, roomSession, examSession, weakSession, check, grade, GRADE_NAMES, stars, defaultState, normalizeState,
    totalStars, rank, keys, recordAnswer, finishRoom, finishExam, ruleText, TENSES, GROUPS
  };
})();

if (typeof module !== 'undefined') module.exports = ZW;
