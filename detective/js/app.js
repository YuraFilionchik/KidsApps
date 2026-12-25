// Space Detective: экраны. Логика — engine.js, рисунки — art.js.
'use strict';

const app = document.getElementById('app');
const KEY = 'detective.v1';
let st = null;
let W = null;         // 3D-мир; null — играем на плоских экранах
let task = null;      // задание в открытой комнате: { i, wrong, hidden, picked, code, done }
let cabinSel = null;  // выбранная вещь в каюте
let shopTab = 'things';

const D = SDE.data;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// ---------- Сохранение и язык ----------

function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
  st = SDE.normalizeState(raw);
  if (!st.settings.lang) {
    let other = null;
    try { other = localStorage.getItem('kotomatika.lang'); } catch (e) { other = null; }
    st.settings.lang = other === 'ru' ? 'ru' : 'pl';
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* приватный режим: играем без сохранения */ }
}
const lang = () => st.settings.lang;
const t = (key, x) => D.SD_UI[key][lang()].replace('{x}', x === undefined ? '' : x);

function applySettings() {
  SDSound.setSfx(st.settings.sound);
  SDSound.setVoice(st.settings.voice);
  document.documentElement.lang = lang();
}

// ---------- Общие кусочки ----------

function render(html, cls = '') {
  closeTip();
  // в 3D обычные экраны ложатся поверх станции, а сама она замирает
  if (W && !cls) W.view('idle');
  app.className = W ? cls || 'over' : cls;
  app.innerHTML = html;
  SDArt.hydrate(app);
  window.scrollTo(0, 0);
}

const topbar = (back, title, right = `<span class="pill coin">🪙 ${st.coins}</span>`) => `<div class="topbar">
  <button class="pill" data-act="${back}" aria-label="${t('home')}">←</button><b>${title}</b>${right}</div>`;

const wordSpan = w => `<span class="w" data-act="word" data-w="${esc(w)}">${esc(w)}</span>`;

// Английская фраза: каждое слово нажимается, рядом — послушать обычно и медленно.
function en(text, cls = '') {
  SDE.meet(st, text);
  return `<div class="en ${cls}"><p lang="en">${text.split(' ').map(wordSpan).join(' ')}</p>${sayBtns(text)}</div>`;
}
const sayBtns = text => `<span class="says"><button class="say" data-act="say" data-say="${esc(text)}" aria-label="Listen">🔊</button><button class="say" data-act="slow" data-say="${esc(text)}" aria-label="Slow">🐢</button></span>`;

function toast(html, ms = 1900) {
  const el = document.getElementById('toast');
  el.innerHTML = html;
  el.className = 'show';
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { el.className = ''; }, ms);
}

function modal(html) {
  closeModal();
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<section class="panel">${html}</section>`;
  document.body.appendChild(m);
  SDArt.hydrate(m);
}
const closeModal = () => document.querySelector('.modal')?.remove();

// Подсказка-перевод над словом.
function showTip(el, raw) {
  closeTip();
  const w = raw.toLowerCase().replace(/[.,!?]/g, '');
  const tr = D.SD_DICT[w];
  if (!tr) return;
  const tip = document.createElement('div');
  tip.id = 'tip';
  tip.innerHTML = `<b lang="en">${esc(w === 'i' || w === 'tv' ? w.toUpperCase() : w)}</b> ${tr[lang()]}`;
  document.body.appendChild(tip);
  const r = el.getBoundingClientRect();
  const x = Math.max(8, Math.min(window.innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2));
  const above = r.top - tip.offsetHeight - 8;
  tip.style.left = `${x}px`;
  tip.style.top = `${above > 4 ? above : r.bottom + 8}px`;
  SDSound.speak(w);
  showTip.t = setTimeout(closeTip, 2600);
}
function closeTip() {
  clearTimeout(showTip.t);
  document.getElementById('tip')?.remove();
}

const meAstro = cls => SDArt.astronaut({ ...st.me, name: 'me', g: 'boy', mood: 'happy' }, cls);

// ---------- Главный экран ----------

function showHome() {
  task = null;
  SDSound.stop();
  if (W) { SD3.home(); return; }
  const r = SDE.rank(st);
  const info = SDE.caseInfo(st.done);
  const ch = D.SD_CHAPTERS[info.ch];
  const parts = SDE.parts(st);
  render(`
    <div class="topbar"><a class="pill" href="../">${t('games')}</a><span class="pill">⭐ ${st.stars}</span><span class="pill coin">🪙 ${st.coins}</span></div>
    <header class="hero">
      <h1 lang="en">Space Detective</h1>
      <p>${t('tagline')}</p>
      <div class="hero-row">${SDArt.captain('happy')}${meAstro()}</div>
      <span class="pill rank">${r.e} ${r[lang()]}${r.next ? ` · ${st.stars}/${r.next.min} ⭐` : ''}</span>
    </header>
    <button class="btn main" data-act="play"><b>🔎 ${st.cur ? t('resume') : t('play')}</b>
      <small>${info.endless ? t('endless') : `${t('chapter')} ${info.ch + 1}. ${ch.title[lang()]} · ${info.i + 1}/${D.SD_CASES_PER_CHAPTER}`}</small></button>
    <div class="tiles">
      <button class="tile" data-act="cabin"><span>🛋️</span>${t('cabin')}${st.wish && st.items[st.wish.id]?.on ? '<i class="dot"></i>' : ''}</button>
      <button class="tile" data-act="words"><span>📖</span>${t('words')}</button>
      <button class="tile" data-act="me"><span>🧑‍🚀</span>${t('me')}</button>
    </div>
    <section class="panel"><h2>${t('parts')}</h2>
      <div class="parts">${parts.map(p => `<div class="part ${p.got ? 'got' : ''}">${SDArt.part(p)}<small>${p.partName[lang()]}</small></div>`).join('')}</div></section>
    <div class="settings">
      <button class="chip ${st.settings.sound ? 'on' : ''}" data-act="toggle" data-k="sound">🔔 ${t('sound')}</button>
      <button class="chip ${st.settings.voice ? 'on' : ''}" data-act="toggle" data-k="voice">🗣️ ${t('voice')}</button>
      <button class="chip" data-act="lang">${lang() === 'ru' ? '🇷🇺 Русский' : '🇵🇱 Polski'}</button>
      <button class="chip" data-act="flat">🎮 3D</button>
    </div>
    <p class="note" id="voice-note" hidden>${t('noVoice')}</p>`);
  // список голосов приходит не сразу
  setTimeout(() => { const n = document.getElementById('voice-note'); if (n && !SDSound.hasVoice()) n.hidden = false; }, 1500);
}

// ---------- Дело ----------

function play() {
  if (st.cur && st.cur.solved) { showSolved(); return; }
  if (st.cur) { showStation(); return; }
  st.cur = SDE.makeCase(st.done, Math.random, st.weak);
  const cs = st.cur, crime = D.SD_CRIMES[cs.crime];
  save();
  SDSound.alarm();
  if (W) { SD3.intro(crime); return; }
  render(`
    ${topbar('home', `${t('case_')} ${cs.info.num}`)}
    <section class="panel intro">
      ${SDArt.captain('worried', 'big')}
      <div class="bubble">${SDArt.word(crime.img, crime.e, 'crime')}${en(crime.en)}<small class="tr">${crime[lang()]}</small></div>
      <div class="lineup">${cs.suspects.map(s => SDArt.astronaut(s)).join('')}</div>
      <button class="btn main" data-act="station"><b>${t('goInvestigate')}</b></button>
      <p class="hint">${t('tapWord')}</p>
    </section>`);
  save();
  setTimeout(() => SDSound.speak(crime.en), 750);
}

const tabs = on => `<nav class="tabs">
  <button class="${on === 'station' ? 'on' : ''}" data-act="station">🛰️ ${t('station')}</button>
  <button class="${on === 'board' ? 'on' : ''}" data-act="board">👥 ${t('crew')} <em>${st.cur.found.length}/${st.cur.clues.length}</em></button></nav>`;

function showStation() {
  if (W) { SD3.explore(); return; }
  const cs = st.cur;
  task = null;
  const all = cs.found.length === cs.clues.length;
  render(`
    ${topbar('home', `${t('case_')} ${cs.info.num}`)}
    ${tabs('station')}
    <p class="lead">${all ? `🎉 ${t('allFound')}` : t('mapHint')}</p>
    <div class="map">${D.SD_ROOMS.map(r => {
      const i = cs.rooms.indexOf(r.id);
      const state = i < 0 ? 'idle' : cs.found.includes(i) ? 'found' : 'signal';
      return `<button class="room ${state}" style="--a:${r.bg[0]};--b:${r.bg[1]}" ${state === 'signal' ? `data-act="room" data-i="${i}"` : 'disabled'}>
        ${SDArt.roomBg(r.id)}<span class="room-e">${r.e}</span><b lang="en">${r.id}</b><i>${state === 'signal' ? '📶' : state === 'found' ? '✅' : ''}</i></button>`;
    }).join('')}</div>
    ${all ? `<button class="btn main" data-act="board"><b>${t('toSuspects')}</b></button>` : ''}`);
}

// ---------- Комната ----------

function openRoom(i) {
  const cs = st.cur, tk = cs.tasks[i];
  // «на слух» — только если озвучка действительно есть
  task = { i, wrong: false, hidden: tk.listen && st.settings.voice && SDSound.hasVoice(), picked: [], code: '', done: false };
  renderRoom();
  if (tk.type !== 'order') SDSound.speak(tk.text.en);
}

function renderRoom(msg = '') {
  const cs = st.cur, tk = cs.tasks[task.i], r = SDE.room(cs.rooms[task.i]);
  const order = tk.type === 'order';
  const title = order ? t('orderTitle') : t(task.hidden ? 'listenTitle' : 'taskTitle');
  render(`
    ${topbar('station', `${r.e} <span lang="en">${r.id}</span>`)}
    <section class="scene" style="--a:${r.bg[0]};--b:${r.bg[1]}">
      ${SDArt.roomBg(r.id)}
      <div class="panel ask"><h2>${title}</h2>
        ${order ? '' : task.hidden
          ? `<div class="en listen">${sayBtns(tk.text.en)}<button class="chip" data-act="show-text">👁 ${t('showText')}</button></div>`
          : en(tk.text.en)}
      </div>
      <div class="msg" role="status">${msg}</div>
      <div class="play">${taskBody(tk)}</div>
    </section>`);
  save();
}

const optBtn = (o, html, cls = '') => `<button class="opt ${cls}" data-act="pick" data-v="${esc(o)}" aria-label="option">${html}</button>`;

function taskBody(tk) {
  switch (tk.type) {
    case 'box': return `<div class="opts two">${tk.opts.map(o => optBtn(o, SDArt.chest(o), 'plain')).join('')}</div>`;
    case 'find': return `<div class="opts three">${tk.opts.map(o => optBtn(o, SDArt.item(o))).join('')}</div>`;
    case 'count': return `<div class="opts two">${tk.opts.map(o => {
      const [n, it] = o.split(' ');
      return optBtn(o, `<span class="heap">${SDArt.item(it).repeat(+n)}</span>`);
    }).join('')}</div>`;
    case 'prep': return `<div class="furn f-${tk.furniture}">${SDArt.furniture(tk.furniture, 'furn-art')}${tk.opts.map(o =>
      `<button class="spot s-${SDArt.slug(o)}" data-act="pick" data-v="${esc(o)}" aria-label="spot"><span>✨</span></button>`).join('')}</div>`;
    case 'code': return `<div class="keypad"><div class="display">${[0, 1, 2].map(i => `<span>${task.code[i] || ''}</span>`).join('')}</div>
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button data-act="digit" data-v="${n}">${n}</button>`).join('')}<button data-act="undigit" aria-label="delete">⌫</button></div>`;
    case 'order': return `<div class="line" lang="en">${task.picked.map(i => esc(tk.opts[i])).join(' ') || '…'}</div>
      <div class="chips" lang="en">${tk.opts.map((w, i) => `<button class="chip-w" data-act="place" data-i="${i}" ${task.picked.includes(i) ? 'disabled' : ''}>${esc(w)}</button>`).join('')}</div>
      <button class="btn soft" data-act="unplace" ${task.picked.length ? '' : 'disabled'}>↩ ${t('orderReset')}</button>`;
    default: return '';
  }
}

function answer(value) {
  const cs = st.cur, tk = cs.tasks[task.i];
  if (task.done) return;
  if (value === tk.ans) {
    task.done = true;
    SDE.recordWords(st, tk.words, !task.wrong);
    cs.found.push(task.i);
    const text = SDE.clueText(cs.clues[task.i]);
    SDSound.clue();
    save();
    if (W) { SD3.solved(value, text); return; }
    setTimeout(() => showClue(text), 450);
    document.querySelector('.scene')?.classList.add('ok');
    return;
  }
  if (!task.wrong) { task.wrong = true; SDE.recordWords(st, tk.words, false); }
  SDSound.bad();
  const label = SDE.wrongLabel(tk, value);
  task.code = '';
  task.picked = [];
  if (W) { SD3.wrong(value, label); return; }
  renderRoom(label ? t('wrongIs', `<b lang="en">${label}</b>`) : t('tryAgain'));
  document.querySelector('.play').classList.add('shake');
  if (label) setTimeout(() => SDSound.speak(label), 250);
}

function showClue(text) {
  if (!st.cur) return;
  const all = st.cur.found.length === st.cur.clues.length;
  modal(`<div class="clue-big">🔎</div><h2>${t('found')}</h2>${en(text.en, 'large')}
    <button class="btn main" data-act="${all ? 'board' : 'station'}"><b>${t(all ? 'toSuspects' : 'toMap')}</b></button>
    <button class="btn soft" data-act="${all ? 'station' : 'board'}">${t(all ? 'toMap' : 'toSuspects')}</button>`);
  save();
  setTimeout(() => SDSound.speak(text.en), 550);
}

// ---------- Подозреваемые ----------

function clueList() {
  const cs = st.cur;
  if (!cs.found.length) return `<p class="hint">${t('noClues')}</p>`;
  return cs.found.map(i => {
    const text = SDE.clueText(cs.clues[i]);
    const open = (cs.shown || []).includes(i);
    SDE.meet(st, text.en);
    return `<div class="clue"><div class="en"><p lang="en">${text.en.split(' ').map(wordSpan).join(' ')}</p>
      <span class="says"><button class="say" data-act="say" data-say="${esc(text.en)}" aria-label="Listen">🔊</button>
      ${open ? '' : `<button class="say trans" data-act="translate" data-i="${i}" aria-label="${t('translate')}">${lang().toUpperCase()}${cs.translated ? '' : '<br>−⭐'}</button>`}</span></div>
      ${open ? `<small class="tr">${text[lang()]}</small>` : ''}</div>`;
  }).join('');
}

function suspectCard(s, i, act, crossed) {
  const r = s.room && SDE.room(s.room);
  return `<button class="suspect ${crossed ? 'crossed' : ''}" data-act="${act}" data-i="${i}">
    ${r ? `<span class="where" style="--a:${r.bg[0]}">${r.e}</span>` : ''}${SDArt.astronaut(s)}<b lang="en">${s.name}</b><small lang="en">${s.g}</small></button>`;
}

function showBoard(keepScroll = false) {
  const cs = st.cur, y = window.scrollY;
  if (!W) task = null;
  render(`
    ${W ? topbar('station', `${t('case_')} ${cs.info.num}`) : topbar('home', `${t('case_')} ${cs.info.num}`) + tabs('board')}
    <section class="panel clues"><h2>🔎 ${t('clues')}</h2>${clueList()}</section>
    ${st.done < 4 ? `<p class="lead">${t('crossHint')}</p>` : ''}
    <div class="suspects">${cs.suspects.map((s, i) => suspectCard(s, i, 'cross', cs.crossed.includes(i))).join('')}</div>
    <button class="btn main sticky" data-act="meeting" ${cs.found.length ? '' : 'disabled'}><b>🚨 ${t('meeting')}</b></button>`);
  if (keepScroll) window.scrollTo(0, y);
  save();
}

function showMeeting() {
  const cs = st.cur;
  if (W) { SD3.meeting(); return; }
  render(`
    ${topbar('board', t('whoIsIt'))}
    <section class="panel clues">${clueList()}</section>
    <div class="suspects">${cs.suspects.map((s, i) => (cs.crossed.includes(i) ? '' : suspectCard(s, i, 'ask-accuse', false))).join('')}</div>`);
}

function askAccuse(i) {
  const s = st.cur.suspects[i];
  modal(`${SDArt.astronaut(s, 'big')}<h2>${t('accuse', s.name)}</h2>
    <button class="btn main" data-act="accuse" data-i="${i}"><b>🚨 ${t('accuse', s.name)}</b></button>
    <button class="btn soft" data-act="close">${t('think')}</button>`);
}

function accuse(i) {
  const cs = st.cur, s = cs.suspects[i];
  const r = SDE.accuse(cs, i);
  if (r.ok) { save(); if (W) SD3.chase(i); else showSolved(); return; }
  SDSound.bad();
  save();
  if (W) SD3.meeting(); else showBoard();
  if (!r.why) { modal(`${SDArt.captain('think', 'mid')}<h2>${t('notEnough', s.name)}</h2><button class="btn main" data-act="close"><b>${t('ok')}</b></button>`); return; }
  modal(`${SDArt.astronaut(s, 'big')}<h2>${t('notHim', s.name)}</h2>
    ${en(SDE.clueText(r.why.clue).en)}${en(r.why.fact.en, 'but')}<small class="tr">${r.why.fact[lang()]}</small>
    <button class="btn main" data-act="close"><b>${t('ok')}</b></button>`);
  setTimeout(() => SDSound.speak(r.why.fact.en), 350);
}

function showSolved() {
  const cs = st.cur, s = cs.suspects[cs.culprit], crime = D.SD_CRIMES[cs.crime];
  const r = SDE.finishCase(st, cs);
  if (!st.wish) SDE.newWish(st);
  SDSound.win();
  const sorry = crime.sorry;
  const tr = lang() === 'pl' && s.g === 'girl' && sorry.plF ? sorry.plF : sorry[lang()];
  render(`
    ${topbar('home', t('solved'))}
    <section class="panel solved">
      <div class="hero-row">${SDArt.astronaut({ ...s, mood: 'sad' }, 'big')}${SDArt.word(crime.img, crime.e, 'crime')}${SDArt.captain('cheer')}</div>
      <div class="bubble">${en(sorry.en)}<small class="tr">${tr}</small></div>
      <ul class="flags">${['s1', 's2', 's3'].map((k, i) => `<li class="${r.flags[i] ? 'yes' : ''}">⭐ ${t(k)}</li>`).join('')}</ul>
      <p class="reward">${t('reward')}: <b>+${r.coins} 🪙</b></p>
      ${r.part ? `<div class="part got big">${SDArt.part(r.part)}<b>${t('partFound', r.part.partName[lang()])}</b></div>` : ''}
      ${r.shipReady ? `<p class="lead">🚀 ${t('shipReady')}</p>` : ''}
      <button class="btn main" data-act="play"><b>${t('nextCase')}</b></button>
      <button class="btn soft" data-act="cabin">🛋️ ${t('toCabin')}</button>
    </section>`);
  save();
  if (W) W.view('pause');
  setTimeout(() => SDSound.speak(sorry.en), 900);
}

// ---------- Каюта ----------

function showCabin() {
  if (!st.wish) SDE.newWish(st);
  const theme = D.SD_THEMES.find(x => x.id === st.theme);
  const placed = Object.entries(st.items).filter(([, v]) => v.on);
  const me = st.mePos || { x: 50, y: 74 };
  const z = (id, y) => { const p = SDE.thing(id).place; return p === 'wall' ? 1 : p === 'rug' ? 2 : 10 + Math.round(y); };
  if (W) { SD3.cabin(); return; }
  render(`
    ${topbar('home', `🛋️ ${t('cabin')}`)}
    <div class="cabin" id="cabin" style="--wall:${theme.wall};--floor:${theme.floor}">
      ${SDArt.slot(`img/cabin/wall-${theme.id}.png`, '', 'cabin-bg')}
      ${placed.map(([id, p]) => `<div class="put ${cabinSel === id ? 'sel' : ''}" data-id="${esc(id)}" style="left:${p.x}%;top:${p.y}%;width:${SDE.thing(id).w}%;z-index:${z(id, p.y)}">${SDArt.cabin(id)}</div>`).join('')}
      <div class="put me" data-id="@me" style="left:${me.x}%;top:${me.y}%;width:19%;z-index:${10 + Math.round(me.y)}">${meAstro()}</div>
      ${placed.length ? '' : `<p class="cabin-empty">${t('emptyCabin')}</p>`}
    </div>
    <div id="cabin-info">${cabinInfo()}</div>
    ${guestPanel()}
    <button class="btn main" data-act="shop"><b>🛒 ${t('shop')}</b></button>`);
  save();
}

function guestPanel() {
  const w = st.wish;
  if (!w) return '';
  const who = `<b lang="en">${w.who}</b>`;
  return `<section class="panel guest"><div class="guest-who">${SDArt.astronaut({ name: w.who, g: D.SD_NAMES.girl.includes(w.who) ? 'girl' : 'boy', color: w.color, mood: 'happy' })}${who}</div>
      <div>${en(SDE.wishText(w).en)}<button class="btn soft" data-act="grant">${t('give')} +${SDE.WISH_COINS} 🪙</button></div></section>`;
}

function cabinInfo() {
  if (!cabinSel || !st.items[cabinSel]?.on) return `<p class="hint">${t('dragHint')}</p>`;
  return `<div class="row">${en(cabinSel)}<button class="btn soft small" data-act="unput">${t('remove')}</button></div>`;
}

// Перетаскивание: палец двигает вещь, стена и пол не дают поставить её куда попало.
let drag = null;
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('.put');
  if (!el) return;
  e.preventDefault();
  const box = document.getElementById('cabin').getBoundingClientRect();
  const id = el.dataset.id;
  const p = id === '@me' ? st.mePos || { x: 50, y: 74 } : st.items[id];
  drag = { el, id, box, dx: e.clientX - p.x * box.width / 100, dy: e.clientY - p.y * box.height / 100, moved: false };
  el.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  const x = (e.clientX - drag.dx) / drag.box.width * 100, y = (e.clientY - drag.dy) / drag.box.height * 100;
  drag.pos = drag.id === '@me' ? { x: Math.max(9, Math.min(91, x)), y: Math.max(58, Math.min(84, y)) } : SDE.clampPos(drag.id, x, y);
  drag.moved = true;
  drag.el.style.left = `${drag.pos.x}%`;
  drag.el.style.top = `${drag.pos.y}%`;
  if (drag.id === '@me' || SDE.thing(drag.id).place === 'floor') drag.el.style.zIndex = 10 + Math.round(drag.pos.y);
});
function endDrag() {
  if (!drag) return;
  const { id, pos, moved, el } = drag;
  drag = null;
  if (moved && pos) {
    if (id === '@me') st.mePos = pos; else Object.assign(st.items[id], pos);
    save();
  }
  if (id === '@me') return;
  const changed = cabinSel !== id;
  cabinSel = id;
  document.querySelectorAll('.put.sel').forEach(x => x.classList.remove('sel'));
  el.classList.add('sel');
  if (changed) { document.getElementById('cabin-info').innerHTML = cabinInfo(); SDSound.speak(id); }
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);

function showShop(keepScroll = false) {
  const y = window.scrollY;
  const price = (owned, p) => (owned ? '' : `<span class="price ${st.coins < p ? 'no' : ''}">🪙 ${p}</span>`);
  const things = D.SD_SHOP.map(x => {
    const own = st.items[x.id];
    return `<div class="good">${SDArt.cabin(x.id)}<b lang="en">${x.id.split(' ').map(wordSpan).join(' ')}</b>
      <button class="btn ${own ? 'soft' : 'buy'} small" data-act="thing" data-id="${esc(x.id)}">${own ? t(own.on ? 'remove' : 'put') : `${t('buy')} ${price(false, x.price)}`}</button></div>`;
  }).join('');
  const walls = D.SD_THEMES.map(x => {
    const own = st.themes.includes(x.id);
    return `<div class="good"><span class="swatch" style="--wall:${x.wall};--floor:${x.floor}">${SDArt.slot(`img/cabin/wall-${x.id}.png`, '')}</span><b lang="en">${x.en}</b>
      <button class="btn ${own ? 'soft' : 'buy'} small" data-act="theme" data-id="${x.id}" ${st.theme === x.id ? 'disabled' : ''}>${st.theme === x.id ? t('used') : own ? t('use') : `${t('buy')} ${price(false, x.price)}`}</button></div>`;
  }).join('');
  render(`
    ${topbar('cabin', `🛒 ${t('shop')}`)}
    <nav class="tabs"><button class="${shopTab === 'things' ? 'on' : ''}" data-act="shop-tab" data-v="things">🪑 ${t('things')}</button>
      <button class="${shopTab === 'walls' ? 'on' : ''}" data-act="shop-tab" data-v="walls">🎨 ${t('walls')}</button></nav>
    <div class="goods">${shopTab === 'things' ? things : walls}</div>`);
  if (keepScroll) window.scrollTo(0, y);
}

function useThing(id) {
  const own = st.items[id], x = SDE.thing(id);
  if (own) own.on = !own.on;
  else {
    if (SDE.buyThing(st, id) === 'poor') { SDSound.bad(); toast(t('need', x.price - st.coins)); return; }
    SDSound.coin();
    SDE.meet(st, id);
    toast(`${x.e} <b lang="en">${id}</b>`);
  }
  save();
  showShop(true);
  if (!own) SDSound.speak(`${x.a} ${id}`);
}

// ---------- Герой и словарик ----------

const mePanel = () => `<h2>${t('colorOf')}</h2><div class="swatches">${D.SD_COLORS.map(c => `<button class="dotc ${st.me.color === c.id ? 'on' : ''}" style="background:${c.hex}" data-act="me-color" data-v="${c.id}" aria-label="${c.id}"></button>`).join('')}</div>
      <h2>${t('headOf')}</h2><div class="opts three">
        <button class="opt ${st.me.head ? '' : 'on'}" data-act="me-head" data-v="">${t('nothing')}</button>
        ${D.SD_HEADS.map(h => `<button class="opt ${st.me.head === h.id ? 'on' : ''}" data-act="me-head" data-v="${h.id}">${SDArt.headIcon(h.id)}<b lang="en">${h.id}</b>${st.heads.includes(h.id) ? '' : `<span class="price">🪙 ${SDE.HEAD_PRICE}</span>`}</button>`).join('')}
        <button class="opt ${st.me.glasses ? 'on' : ''}" data-act="me-glasses"><span class="emoji">👓</span><b lang="en">glasses</b></button></div>`;

function showMe() {
  if (W) { SD3.me(); return; }
  render(`
    ${topbar('home', t('me'))}
    <section class="panel me-view">${meAstro('big')}${mePanel()}</section>`);
}

function showWords() {
  render(`
    ${topbar('home', `📖 ${t('words')}`)}
    <p class="lead">${t('wordsHint')}</p>
    ${D.SD_WORDBOOK.map(g => {
      const met = g.words.filter(w => SDE.isMet(st, w));
      return `<section class="panel"><h2>${g.e} ${g[lang()]} <em>${met.length}/${g.words.length}</em></h2><div class="wordlist">${g.words.map(w => {
        if (!met.includes(w)) return '<span class="wcard locked">🔒</span>';
        const shop = SDE.thing(w);
        const tr = shop ? shop[lang()] : w === 'next to' ? { ru: 'рядом с', pl: 'obok' }[lang()] : D.SD_DICT[w.toLowerCase()][lang()];
        return `<button class="wcard" data-act="say" data-say="${esc(w)}"><b lang="en">${w}</b><small>${tr}</small></button>`;
      }).join('')}</div></section>`;
    }).join('')}`);
}

// ---------- Нажатия ----------

const actions = {
  home: showHome,
  play,
  station: () => { closeModal(); showStation(); },
  board: () => { closeModal(); showBoard(); },
  room: el => openRoom(+el.dataset.i),
  'show-text': () => { task.hidden = false; renderRoom(); },
  pick: el => { if (task.done) return; el.classList.add('picked'); answer(el.dataset.v); },
  digit: el => {
    if (task.done || task.code.length > 2) return;
    task.code += el.dataset.v;
    SDSound.click();
    document.querySelectorAll('.display span').forEach((s, i) => { s.textContent = task.code[i] || ''; });
    if (task.code.length === 3) setTimeout(() => answer(task.code), 250);
  },
  undigit: () => {
    if (task.done || task.code.length > 2) return;
    task.code = task.code.slice(0, -1);
    document.querySelectorAll('.display span').forEach((s, i) => { s.textContent = task.code[i] || ''; });
  },
  place: el => {
    const tk = st.cur.tasks[task.i];
    if (task.done) return;
    task.picked.push(+el.dataset.i);
    SDSound.speak(tk.opts[+el.dataset.i]);
    if (task.picked.length === tk.opts.length) { const v = task.picked.map(i => tk.opts[i]).join(' '); if (v !== tk.ans) { answer(v); return; } renderRoom(); answer(v); } else renderRoom();
  },
  unplace: () => { task.picked = []; renderRoom(); },
  cross: el => {
    const i = +el.dataset.i, c = st.cur.crossed;
    if (c.includes(i)) c.splice(c.indexOf(i), 1); else c.push(i);
    SDSound.cross();
    el.classList.toggle('crossed');
    save();
  },
  translate: el => {
    const cs = st.cur;
    cs.translated = true;
    cs.shown = [...(cs.shown || []), +el.dataset.i];
    save();
    document.querySelectorAll('.clues').forEach(p => { const h = p.querySelector('h2'); p.innerHTML = (h ? h.outerHTML : '') + clueList(); });
  },
  meeting: () => { SDSound.alarm(); showMeeting(); },
  'ask-accuse': el => askAccuse(+el.dataset.i),
  accuse: el => { closeModal(); accuse(+el.dataset.i); },
  close: closeModal,
  cabin: () => { cabinSel = null; showCabin(); },
  shop: () => showShop(),
  'shop-tab': el => { shopTab = el.dataset.v; showShop(); },
  thing: el => useThing(el.dataset.id),
  theme: el => {
    const x = D.SD_THEMES.find(q => q.id === el.dataset.id);
    if (SDE.buyTheme(st, x.id) === 'poor') { SDSound.bad(); toast(t('need', x.price - st.coins)); return; }
    SDSound.coin(); save(); showShop(true);
  },
  unput: () => { st.items[cabinSel].on = false; cabinSel = null; showCabin(); },
  grant: () => {
    if (SDE.grantWish(st)) { SDSound.coin(); toast(`😊 ${t('wishYes')} +${SDE.WISH_COINS} 🪙`); showCabin(); } else { SDSound.bad(); toast(t('wishNo')); }
  },
  me: showMe,
  'me-color': el => { st.me.color = el.dataset.v; save(); showMe(); SDSound.speak(el.dataset.v); },
  'me-head': el => {
    if (SDE.buyHead(st, el.dataset.v) === 'poor') { SDSound.bad(); toast(t('need', SDE.HEAD_PRICE - st.coins)); return; }
    SDSound.click(); save(); showMe();
  },
  'me-glasses': () => { st.me.glasses = !st.me.glasses; save(); SDSound.click(); showMe(); },
  words: showWords,
  say: el => SDSound.speak(el.dataset.say),
  slow: el => SDSound.speakSlow(el.dataset.say),
  word: el => showTip(el, el.dataset.w),
  toggle: el => { const k = el.dataset.k; st.settings[k] = !st.settings[k]; applySettings(); save(); showHome(); },
  flat: () => { st.settings.flat = !st.settings.flat; save(); location.reload(); },
  lang: () => { st.settings.lang = lang() === 'ru' ? 'pl' : 'ru'; applySettings(); save(); showHome(); }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.dataset.act !== 'word') closeTip();
  if (!el || el.disabled) return;
  if (W && e.detail) el.blur();   // иначе пробел и Enter снова нажмут эту кнопку, а не управляют героем
  SDSound.unlock();
  actions[el.dataset.act]?.(el);
});

// Запуск — в play3d.js: сначала пробуем 3D, без него открываем плоские экраны.
