// Zamek Wiedzy: ekrany i obsługa zadań. Logika — engine.js, dane — data.js.
'use strict';

const app = document.getElementById('app');
const KEY = 'zamek.v1';
let st = null;
let z = null;          // bieżąca sesja zadań

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const room = id => ZW.data.ZW_ROOMS.find(r => r.id === id);
const story = id => ZW.data.ZW_STORIES.find(s => s.id === id);
const PRAISE = ['Brawo!', 'Świetnie!', 'Super, rycerzu!', 'Dokładnie tak!', 'Doskonale!', 'Mistrzowsko!', 'Tak trzymać!'];

function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
  st = ZW.normalizeState(raw);
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* tryb prywatny — gramy bez zapisu */ }
}
function applySettings() {
  ZSound.setSfx(st.settings.sound);
  ZSound.setVoice(st.settings.voice);
}

function toast(html, ms = 1600) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.innerHTML = html;
  t.className = 'show';
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { t.className = ''; }, ms);
}

function burst(emojis = ['⭐', '✨', '🪙']) {
  for (let i = 0; i < 18; i++) {
    const e = document.createElement('div');
    e.className = 'burst';
    e.textContent = emojis[i % emojis.length];
    e.style.left = `${10 + Math.random() * 80}%`;
    e.style.animationDelay = `${Math.random() * 0.3}s`;
    e.style.fontSize = `${1.2 + Math.random() * 1.4}rem`;
    document.body.appendChild(e);
    setTimeout(() => e.remove(), 1800);
  }
}

const starsHTML = n => `<span class="stars">${'⭐'.repeat(n)}<span class="dim">${'⭐'.repeat(3 - n)}</span></span>`;
const sayBtn = (text, label = '🔊', cls = 'say') => `<button class="${cls}" data-act="say" data-say="${esc(text)}" aria-label="Posłuchaj">${label}</button>`;

function topbar(back, title, right = '') {
  return `<div class="topbar">
    ${back ? `<button class="pill" data-act="${back}">←</button>` : '<span></span>'}
    <b class="title">${title}</b>
    ${right || `<span class="pill coin">🪙 ${st.coins}</span>`}
  </div>`;
}

// ---------- Zamek (start) ----------

function showCastle() {
  z = null;
  ZSound.stop();
  const r = ZW.rank(st);
  const keys = ZW.keys(st);
  const rooms = ZW.data.ZW_ROOMS;
  const weak = Object.keys(st.weak).filter(id => !id.startsWith('czytanie')).length;
  const toNext = r.next ? `Do rangi „${r.next.name}”: ${r.next.min - r.total} ⭐` : 'Najwyższa ranga!';
  app.innerHTML = `
    <div class="topbar">
      <a class="pill" href="../">← Gry</a>
      <span class="pill">🗝️ ${keys}/${rooms.length}</span>
      <span class="pill coin">🪙 ${st.coins}</span>
    </div>
    <header class="hero">
      <div class="castle-art">🏰</div>
      <h1>Zamek Wiedzy</h1>
      <p class="tag3c">Sprawdzian dla 3C · półroczny</p>
      <div class="rank"><span>${r.icon}</span><div><b>${r.name}</b><small>${r.total} ⭐ · ${toNext}</small></div></div>
    </header>
    <button class="dragon-card" data-act="exam">
      <span class="dragon-ic">🐉</span>
      <span><b>Pokonaj Smoka!</b><small>Sprawdzian próbny ze wszystkich komnat${st.exam.best ? ` · najlepiej ${st.exam.best}% (ocena ${ZW.grade(st.exam.best)})` : ''}</small></span>
    </button>
    ${weak ? `<button class="wide-card" data-act="weak">🔁 <b>Powtórka błędów</b> <span class="badge">${weak}</span></button>` : ''}
    <h2 class="section">Komnaty zamku</h2>
    <div class="rooms">
      ${rooms.map(rm => `
        <button class="room ${(st.stars[rm.id] || 0) > 0 ? 'done' : ''}" style="--c:${rm.color}" data-act="room" data-id="${rm.id}">
          <span class="room-ic">${rm.icon}</span>
          <b>${rm.title}</b>
          <small>${rm.sub}</small>
          ${starsHTML(st.stars[rm.id] || 0)}
          ${(st.stars[rm.id] || 0) > 0 ? '<span class="key">🗝️</span>' : ''}
        </button>`).join('')}
    </div>
    <div class="settings">
      <button class="chip ${st.settings.sound ? 'on' : ''}" data-act="toggle-sound">${st.settings.sound ? '🔔' : '🔕'} Dźwięki</button>
      <button class="chip ${st.settings.voice ? 'on' : ''}" data-act="toggle-voice">${st.settings.voice ? '🗣️' : '🤐'} Lektor</button>
    </div>
    ${ZSound.canSpeak() && !ZSound.hasPolish() ? '<p class="note">⚠️ Nie znaleziono polskiego głosu – lektor może mówić z obcym akcentem. Najlepiej działa w Chrome lub Safari.</p>' : ''}`;
  window.scrollTo(0, 0);
}

// ---------- Komnata ----------

function showRoom(id) {
  const rm = room(id);
  const best = st.best[id];
  app.innerHTML = `
    ${topbar('castle', `${rm.icon} ${rm.title}`)}
    <section class="room-view" style="--c:${rm.color}">
      <div class="banner"><span>${rm.icon}</span><div><b>${rm.title}</b><small>${rm.sub}</small></div>${starsHTML(st.stars[id] || 0)}</div>
      <button class="big-step" data-act="learn" data-id="${id}"><span>📖</span><b>Nauka</b><small>Krótko: zasady i przykłady</small></button>
      <button class="big-step primary" data-act="practice" data-id="${id}"><span>⚔️</span><b>Ćwiczenia</b><small>${id === 'czytanie' ? 'Tekst i pytania' : '10 zadań'}${best ? ` · najlepiej ${best}%` : ''}</small></button>
    </section>`;
  window.scrollTo(0, 0);
}

function showLearn(id) {
  const rm = room(id);
  app.innerHTML = `
    ${topbar('room-back', `📖 ${rm.title}`)}
    <section class="learn" style="--c:${rm.color}">
      <p class="hint">Dotknij <q>takiego tekstu</q> – lektor go przeczyta.</p>
      ${ZW.data.ZW_LEARN[id]}
      <button class="btn primary" data-act="practice" data-id="${id}">⚔️ Do ćwiczeń!</button>
    </section>`;
  z = { roomId: id };
  window.scrollTo(0, 0);
}

// ---------- Sesja zadań ----------

function startRoom(id) {
  const s = ZW.roomSession(id, st, 10);
  save();
  z = { mode: 'room', roomId: id, story: s.story, qs: s.qs, i: 0, right: 0, streak: 0, coins: 0, wrong: [] };
  if (s.story) showStory(true); else renderQ();
}

function startExam() {
  const s = ZW.examSession();
  const hits = Math.ceil(s.qs.length * 0.75);
  z = { mode: 'exam', story: s.story, qs: s.qs, i: 0, right: 0, streak: 0, coins: 0, wrong: [], hp: hits, hpMax: hits };
  app.innerHTML = `
    ${topbar('castle', '🐉 Smok')}
    <section class="intro">
      <div class="dragon big">🐉</div>
      <h2>Smok strzeże skarbca!</h2>
      <p>Odpowiedz na ${s.qs.length} pytań ze wszystkich komnat. Każda dobra odpowiedź to cios mieczem ⚔️.</p>
      <p>Podpowiedzi zobaczysz dopiero na końcu – jak na prawdziwym sprawdzianie.</p>
      <button class="btn primary big" data-act="exam-go">⚔️ Do boju!</button>
    </section>`;
  ZSound.roar();
}

function startWeak() {
  const s = ZW.weakSession(st, 10);
  if (!s.qs.length) { showCastle(); return; }
  z = { mode: 'weak', qs: s.qs, i: 0, right: 0, streak: 0, coins: 0, wrong: [] };
  renderQ();
}

function showStory(first = false) {
  const s = story(z.story);
  const text = s.text.join(' ');
  const body = `
    <h2>📜 ${s.title}</h2>
    ${s.text.map(p => `<p>${p}</p>`).join('')}
    <div class="row">
      ${sayBtn(text, '🔊 Przeczytaj mi', 'btn soft')}
      <button class="btn primary" data-act="${first ? 'story-go' : 'story-close'}">${first ? 'Przeczytane! Pytania ▶' : 'Wracam do pytania'}</button>
    </div>`;
  if (first) {
    app.innerHTML = `${topbar('castle', '📜 Biblioteka')}<section class="story">${body}<p class="hint">Możesz wracać do tekstu przyciskiem 📜 podczas pytań.</p></section>`;
    window.scrollTo(0, 0);
  } else {
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `<section class="story">${body}</section>`;
    document.body.appendChild(m);
  }
}

function progressBar() {
  const pct = Math.round(z.i / z.qs.length * 100);
  if (z.mode === 'exam') {
    const hp = Math.max(0, z.hp) / z.hpMax * 100;
    return `<div class="dragon-bar"><span class="dragon ${z.hp <= 0 ? 'sleep' : ''}" id="dragon">${z.hp <= 0 ? '😴' : '🐉'}</span>
      <div class="hp"><i style="width:${hp}%"></i></div><small>${z.i + 1}/${z.qs.length}</small></div>`;
  }
  return `<div class="qbar"><i style="width:${pct}%"></i></div>`;
}

function renderQ() {
  const q = z.qs[z.i];
  const rm = room(q.room);
  z.answered = false;
  z.ui = { placed: [], sel: new Set(), map: {}, picks: [] };
  const title = z.mode === 'exam' ? '🐉 Sprawdzian' : z.mode === 'weak' ? '🔁 Powtórka' : `${rm.icon} ${rm.title}`;
  const right = `<span class="pill">${z.streak >= 3 ? `🔥 ${z.streak}` : `✅ ${z.right}`}</span>`;
  app.innerHTML = `
    ${topbar('quit', title, right)}
    <section class="quiz" style="--c:${rm.color}">
      ${progressBar()}
      <div class="qcard">
        <div class="qhead">
          <span class="qroom">${rm.icon} ${rm.sub}</span>
          ${q.story ? '<button class="pill small" data-act="story-open">📜 Tekst</button>' : ''}
        </div>
        <div class="qtext">${esc(q.q)} ${sayBtn(q.q + (q.prompt ? ' ' + q.prompt : ''), '🔊', 'say mini')}</div>
        <div class="qbody">${bodyHTML(q)}</div>
      </div>
      <div class="feedback"></div>
    </section>`;
  if (q.type === 'type' && q.say) setTimeout(() => ZSound.speakSlow(q.say), 300);
  const inp = document.getElementById('ans');
  if (inp) setTimeout(() => inp.focus(), 80);
  window.scrollTo(0, 0);
}

function bodyHTML(q) {
  const prompt = q.prompt ? `<div class="prompt ${q.gap ? 'gapword' : ''}">${q.prompt}</div>` : '';
  switch (q.type) {
    case 'choice': {
      const long = q.opts.some(o => o.length > 22);
      return `${prompt}<div class="opts ${long ? 'col' : ''} n${q.opts.length}">${q.opts.map(o =>
        `<button class="opt" data-act="opt" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    }
    case 'order': return orderHTML(q);
    case 'tap': return tapHTML(q);
    case 'sort': return sortHTML(q);
    case 'type': return `${prompt}
      ${q.say ? `<div class="row center">${sayBtn(q.say, '🔊 Jeszcze raz', 'btn soft')}<button class="btn soft" data-act="slow" data-say="${esc(q.say)}">🐢 Wolno</button></div>` : ''}
      <form class="typeform" data-form="type"><input id="ans" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="wpisz tutaj">
      <button class="btn primary">Sprawdź</button></form>
      <div class="pl-keys">${'ą ć ę ł ń ó ś ź ż'.split(' ').map(ch => `<button class="key" data-act="char" data-ch="${ch}">${ch}</button>`).join('')}</div>`;
    case 'build': return buildHTML(q);
    default: return '';
  }
}

function orderHTML(q) {
  const placed = z.ui.placed;
  return `<div class="order-slots">${q.items.map((_, i) => placed[i] !== undefined
      ? `<button class="chip-item placed" data-act="unplace" data-i="${i}"><i>${i + 1}</i>${esc(q.shuffled[placed[i]])}</button>`
      : `<span class="chip-item empty"><i>${i + 1}</i></span>`).join('')}</div>
    <div class="order-pool">${q.shuffled.map((t, i) => placed.includes(i) ? '' :
      `<button class="chip-item" data-act="place" data-i="${i}">${esc(t)}</button>`).join('')}</div>
    <p class="hint">Dotykaj po kolei. Pomyłka? Dotknij ułożonego, żeby go zdjąć.</p>
    <button class="btn primary" data-act="check" ${placed.length === q.items.length ? '' : 'disabled'}>Sprawdź</button>`;
}

function tapHTML(q) {
  return `<div class="tap-sentence">${q.tokens.map((t, i) =>
      `<button class="word ${z.ui.sel.has(i) ? 'sel' : ''}" data-act="tapw" data-i="${i}">${esc(t.t)}</button>${t.punct ? `<span class="punct">${t.punct}</span>` : ''}`).join(' ')}</div>
    <button class="btn primary" data-act="check" ${z.ui.sel.size ? '' : 'disabled'}>Sprawdź</button>`;
}

const SORT_SHORT = { 'roślinożerne': '🌿 roślino', 'mięsożerne': '🥩 mięso', 'wszystkożerne': '🍎 wszystko', 'przeszły': '⬅️ przeszły', 'teraźniejszy': '⏺️ teraz', 'przyszły': '➡️ przyszły' };

function sortHTML(q) {
  return `<div class="sort-legend">${q.buckets.map(b => `<span>${SORT_SHORT[b] || b} = <b>${b}</b></span>`).join('')}</div>
    <div class="sort-list">${q.itemsShown.map(it => {
      const i = q.items.indexOf(it);
      return `<div class="sort-row" data-row="${i}"><b>${esc(it.t)}</b><div class="seg">${q.buckets.map(b =>
        `<button class="${z.ui.map[i] === b ? 'on' : ''}" data-act="sortpick" data-i="${i}" data-b="${esc(b)}">${SORT_SHORT[b] || b}</button>`).join('')}</div></div>`;
    }).join('')}</div>
    <button class="btn primary" data-act="check" ${Object.keys(z.ui.map).length === q.items.length ? '' : 'disabled'}>Sprawdź</button>`;
}

function buildHTML(q) {
  const picks = z.ui.picks;
  const preview = ZW.buildSentence(q, q.slots.map((s, i) => picks[i] ? `<b>${esc(picks[i])}</b>` : '<span class="blank">…</span>'));
  return `<div class="prompt">„${esc(q.base)}”</div>
    <div class="build-preview">${preview}</div>
    ${q.slots.map((s, i) => `<div class="slot"><span class="ask">${esc(s.ask)}</span><div class="slot-opts">${s.opts.map(o =>
      `<button class="chip-item ${picks[i] === o ? 'on' : ''}" data-act="buildpick" data-i="${i}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`).join('')}
    <button class="btn primary" data-act="check" ${picks.filter(Boolean).length === q.slots.length ? '' : 'disabled'}>Sprawdź</button>`;
}

function rerenderBody() {
  const q = z.qs[z.i];
  document.querySelector('.qbody').innerHTML = bodyHTML(q);
}

function currentValue(q) {
  switch (q.type) {
    case 'order': return z.ui.placed.map(i => q.shuffled[i]);
    case 'tap': return [...z.ui.sel];
    case 'sort': return z.ui.map;
    case 'build': return z.ui.picks;
    case 'type': return document.getElementById('ans').value;
    default: return null;
  }
}

function submit(value) {
  if (!z || z.answered) return;
  const q = z.qs[z.i];
  const res = ZW.check(q, value);
  z.answered = true;
  ZW.recordAnswer(st, q, res.ok);
  if (res.ok) {
    z.right++;
    z.streak++;
    const c = z.mode === 'exam' ? 2 : 1;
    st.coins += c;
    z.coins += c;
  } else {
    z.streak = 0;
    z.wrong.push({ q, value });
  }
  save();
  markAnswer(q, value, res);

  if (z.mode === 'exam') {
    if (res.ok) {
      z.hp--;
      ZSound.sword();
      const d = document.getElementById('dragon');
      d?.classList.add('hit');
      if (z.hp === 0) { ZSound.roar(); toast('😴 Smok zasnął! Dokończ sprawdzian.'); }
    } else {
      ZSound.bad();
      document.querySelector('.quiz')?.classList.add('fire');
    }
    setTimeout(next, res.ok ? 700 : 900);
    return;
  }

  if (res.ok) {
    ZSound.good(z.streak);
    if (z.streak === 3 || z.streak === 6 || z.streak === 9) toast(`🔥 Seria ${z.streak}! +🪙`);
  } else ZSound.bad();
  if (q.type === 'type' && q.say) setTimeout(() => ZSound.speak(q.accept[0]), 400);
  const fb = document.querySelector('.feedback');
  const nearNote = res.near ? '<div class="near">Prawie! Sprawdź polskie litery (ą, ę, ó, ż…).</div>' : '';
  fb.innerHTML = `<div class="fb ${res.ok ? 'good' : 'bad'}">
      <b>${res.ok ? `✅ ${PRAISE[Math.floor(Math.random() * PRAISE.length)]}` : '❌ Nie tym razem'}</b>
      ${!res.ok && q.type === 'choice' ? `<div>Dobra odpowiedź: <b>${esc(q.ans)}</b></div>` : ''}
      ${!res.ok && q.type === 'type' ? `<div>Poprawnie: <b>${esc(q.accept[0])}</b></div>` : ''}
      ${nearNote}
      <div class="explain">${q.explain}</div>
    </div>
    <button class="btn primary big" data-act="next">Dalej ▶</button>`;
  fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Pokolorowanie odpowiedzi w zależności od typu zadania.
function markAnswer(q, value, res) {
  document.querySelectorAll('.qbody button, .qbody input').forEach(b => { b.disabled = true; });
  if (z.mode === 'exam') {
    // na sprawdzianie tylko krótkie mignięcie: dobrze / źle
    document.querySelector('.qcard').classList.add(res.ok ? 'flash-good' : 'flash-bad');
    return;
  }
  if (q.type === 'choice') {
    document.querySelectorAll('.opt').forEach(b => {
      if (b.dataset.v === q.ans) b.classList.add('good');
      else if (b.dataset.v === value) b.classList.add('bad');
    });
  } else if (q.type === 'tap') {
    document.querySelectorAll('.word').forEach(b => {
      const i = +b.dataset.i;
      const t = q.tokens[i];
      if (t.mark === q.target) b.classList.add(z.ui.sel.has(i) ? 'good' : 'missed');
      else if (z.ui.sel.has(i)) b.classList.add('bad');
      if (q.target === 'x' && t.fix) b.innerHTML = `<s>${esc(t.t)}</s> ${esc(t.fix)}`;
    });
  } else if (q.type === 'sort') {
    q.items.forEach((it, i) => {
      const row = document.querySelector(`.sort-row[data-row="${i}"]`);
      row.classList.add(res.wrong.includes(i) ? 'bad' : 'good');
      if (res.wrong.includes(i)) row.querySelector('b').innerHTML += ` → <span class="fix">${it.b}</span>`;
    });
  } else if (q.type === 'order') {
    document.querySelector('.order-slots').classList.add(res.ok ? 'good' : 'bad');
    if (!res.ok) document.querySelector('.order-pool').innerHTML = `<div class="answer-line">✔ ${q.items.map(esc).join(' → ')}</div>`;
  } else if (q.type === 'build') {
    document.querySelectorAll('.slot').forEach((s, i) => s.classList.add(res.wrong.includes(i) ? 'bad' : 'good'));
  } else if (q.type === 'type') {
    document.getElementById('ans').classList.add(res.ok ? 'good' : 'bad');
  }
}

function next() {
  if (!z) return;
  z.i++;
  if (z.i >= z.qs.length) { finish(); return; }
  renderQ();
}

function finish() {
  const total = z.qs.length;
  if (z.mode === 'exam') {
    const r = ZW.finishExam(st, z.right, total);
    save();
    const won = r.grade >= 4;
    won ? (ZSound.fanfare(), burst(['💎', '👑', '🪙', '⭐'])) : ZSound.sad();
    app.innerHTML = `
      ${topbar('castle', '🐉 Wynik')}
      <section class="result">
        <div class="dragon big">${won ? '😴' : '🐉'}</div>
        <h2>${won ? 'Smok pokonany! Skarbiec jest Twój!' : 'Smok jeszcze się broni…'}</h2>
        <div class="grade g${r.grade}">${r.grade}<small>${r.gradeName}</small></div>
        <div class="stats"><span>Dobrze<b>${z.right}/${total}</b></span><span>Wynik<b>${r.pct}%</b></span><span>Monety<b>+${z.coins} 🪙</b></span></div>
        ${reviewHTML()}
        <button class="btn primary big" data-act="exam">🔄 Jeszcze raz</button>
        <button class="btn soft" data-act="castle">🏰 Do zamku</button>
      </section>`;
    window.scrollTo(0, 0);
    return;
  }
  let head = '';
  if (z.mode === 'room') {
    const before = ZW.rank(st).name;
    const r = ZW.finishRoom(st, z.roomId, z.right, total);
    const after = ZW.rank(st);
    save();
    r.stars >= 2 ? (ZSound.fanfare(), burst()) : r.stars ? ZSound.key() : ZSound.sad();
    if (r.firstKey) setTimeout(() => { ZSound.key(); toast('🗝️ Zdobywasz klucz do komnaty!'); }, 700);
    if (after.name !== before) setTimeout(() => toast(`${after.icon} Nowa ranga: <b>${after.name}</b>!`, 2400), 2300);
    head = `<div class="big-stars">${starsHTML(r.stars)}</div><h2>${r.stars === 3 ? 'Wspaniale!' : r.stars === 2 ? 'Bardzo dobrze!' : r.stars === 1 ? 'Dobrze, ale poćwicz jeszcze!' : 'Spróbuj jeszcze raz!'}</h2>`;
  } else {
    ZSound.key();
    head = '<h2>Powtórka skończona!</h2>';
  }
  const pct = Math.round(z.right / total * 100);
  app.innerHTML = `
    ${topbar('castle', z.mode === 'room' ? `${room(z.roomId).icon} ${room(z.roomId).title}` : '🔁 Powtórka')}
    <section class="result">
      ${head}
      <div class="stats"><span>Dobrze<b>${z.right}/${total}</b></span><span>Wynik<b>${pct}%</b></span><span>Monety<b>+${z.coins} 🪙</b></span></div>
      ${reviewHTML()}
      <button class="btn primary big" data-act="${z.mode === 'room' ? 'practice' : 'weak'}" data-id="${z.roomId || ''}">🔄 Jeszcze raz</button>
      <button class="btn soft" data-act="castle">🏰 Do zamku</button>
    </section>`;
  window.scrollTo(0, 0);
}

function answerText(q, value) {
  if (q.type === 'choice' || q.type === 'type') return esc(value || '—');
  return '';
}

function reviewHTML() {
  if (!z.wrong.length) return '<p class="perfect">🌟 Bez błędów!</p>';
  return `<div class="review"><b>Popraw błędy:</b>${z.wrong.map(({ q, value }) => `
    <div class="rev">
      <div class="rev-q">${room(q.room).icon} ${esc(q.q)} ${q.prompt ? `<span class="rev-p">${q.prompt}</span>` : ''}</div>
      ${answerText(q, value) ? `<div class="rev-a">Twoja odpowiedź: <s>${answerText(q, value)}</s></div>` : ''}
      <div class="rev-e">${q.type === 'choice' ? `✔ <b>${esc(q.ans)}</b><br>` : q.type === 'type' ? `✔ <b>${esc(q.accept[0])}</b><br>` : ''}${q.explain}</div>
    </div>`).join('')}</div>`;
}

// ---------- Obsługa zdarzeń ----------

const actions = {
  castle: showCastle,
  room: el => showRoom(el.dataset.id),
  'room-back': () => showRoom(z.roomId),
  learn: el => showLearn(el.dataset.id),
  practice: el => startRoom(el.dataset.id || z.roomId),
  exam: startExam,
  'exam-go': () => renderQ(),
  weak: startWeak,
  quit: () => { if (confirm('Przerwać? Postęp tej rundy nie zostanie zapisany.')) { z.mode === 'room' ? showRoom(z.roomId) : showCastle(); } },
  'story-go': () => renderQ(),
  'story-open': () => showStory(false),
  'story-close': () => { document.querySelector('.modal')?.remove(); ZSound.stop(); },
  say: el => ZSound.speak(el.dataset.say),
  slow: el => ZSound.speakSlow(el.dataset.say),
  opt: el => submit(el.dataset.v),
  check: () => submit(currentValue(z.qs[z.i])),
  next,
  place: el => { z.ui.placed.push(+el.dataset.i); ZSound.click(); rerenderBody(); },
  unplace: el => { z.ui.placed.splice(+el.dataset.i); rerenderBody(); },
  tapw: el => { const i = +el.dataset.i; z.ui.sel.has(i) ? z.ui.sel.delete(i) : z.ui.sel.add(i); ZSound.click(); rerenderBody(); },
  sortpick: el => { z.ui.map[+el.dataset.i] = el.dataset.b; ZSound.click(); rerenderBody(); },
  buildpick: el => { z.ui.picks[+el.dataset.i] = el.dataset.v; ZSound.click(); rerenderBody(); },
  char: el => {
    const inp = document.getElementById('ans');
    const s = inp.selectionStart ?? inp.value.length;
    inp.value = inp.value.slice(0, s) + el.dataset.ch + inp.value.slice(inp.selectionEnd ?? s);
    inp.focus();
    inp.setSelectionRange(s + 1, s + 1);
  },
  'toggle-sound': () => { st.settings.sound = !st.settings.sound; save(); applySettings(); ZSound.click(); showCastle(); },
  'toggle-voice': () => { st.settings.voice = !st.settings.voice; save(); applySettings(); ZSound.speak('Witaj w Zamku Wiedzy!'); showCastle(); }
};

document.addEventListener('click', e => {
  const q = e.target.closest('.learn q, .story q');
  if (q) { ZSound.speak(q.textContent); return; }
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  ZSound.unlock();
  const fn = actions[el.dataset.act];
  if (fn) fn(el);
});

document.addEventListener('submit', e => {
  if (e.target.dataset.form !== 'type') return;
  e.preventDefault();
  const v = document.getElementById('ans').value;
  if (v.trim()) submit(v);
});

// Klawiatura: 1–4 wybór, Enter dalej.
window.addEventListener('keydown', e => {
  if (!z || !z.qs || e.target.tagName === 'INPUT') return;
  const n = parseInt(e.key, 10);
  const opts = document.querySelectorAll('.opt');
  if (n >= 1 && n <= opts.length && !z.answered) opts[n - 1].click();
  if (e.key === 'Enter' && z.answered) document.querySelector('[data-act="next"]')?.click();
});

load();
applySettings();
showCastle();
