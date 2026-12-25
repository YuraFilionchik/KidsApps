// Space Detective: игра в 3D. Связывает правила (engine.js) и экраны (app.js) с миром (world/main.js).
// Здесь же запуск: если 3D не загрузилось, открываются плоские экраны из app.js.
'use strict';

const SD3 = (() => {
  const VERB = { Open: 'open', Take: 'take', Look: 'look', Press: 'press', Talk: 'talk', Give: 'take' };
  const $ = q => app.querySelector(q);
  const icon = (name, cls = '') => `<img class="ic ${cls}" src="img/icons/${name}.png" alt="">`;
  let aim = null;        // комната, куда сейчас ведёт задание
  let runner = null;     // кого ловим
  let msg = '';
  let talk = null;       // { i, at }
  let hint = 0;          // когда показали подсказку про управление
  const said = {};       // сколько раз поговорили с каждым

  const pet = () => ['cat', 'robot'].find(id => st.items[id]?.on) || null;
  const signals = () => st.cur.rooms.filter((_, i) => !st.cur.found.includes(i));

  // Нижняя панель закрывает часть экрана: сдвигаем сцену так, чтобы главное было видно.
  function fit() {
    const sheet = $('.sheet'), bar = $('.topbar');
    W.setShift(sheet ? (sheet.offsetHeight - (bar ? bar.offsetHeight : 0)) / 2 : 0);
  }

  const top3 = (back, title) => `<div class="topbar"><button class="pill" data-act="${back}" aria-label="${t('back')}">←</button><b>${title}</b><span class="pill coin">🪙 <span id="coins">${st.coins}</span></span></div>`;

  // ---------- Меню ----------

  function home() {
    const r = SDE.rank(st), info = SDE.caseInfo(st.done), ch = D.SD_CHAPTERS[info.ch];
    render(`
      <div class="topbar"><a class="pill" href="../">${t('games')}</a><span class="pill">⭐ ${st.stars}</span><span class="pill coin">🪙 ${st.coins}</span></div>
      <h1 class="logo" lang="en">Space Detective</h1>
      <span class="pill rank">${r.e} ${r[lang()]}${r.next ? ` · ${st.stars}/${r.next.min} ⭐` : ''}</span>
      <div class="sheet">
        <button class="btn main" data-act="play"><b>${st.cur ? t('resume') : t('play')}</b>
          <small>${info.endless ? t('endless') : `${t('chapter')} ${info.ch + 1}. ${ch.title[lang()]} · ${info.i + 1}/${D.SD_CASES_PER_CHAPTER}`}</small></button>
        <div class="tiles">
          <button class="tile" data-act="cabin">${icon('cabin')}${t('cabin')}${st.wish && st.items[st.wish.id]?.on ? '<i class="dot"></i>' : ''}</button>
          <button class="tile" data-act="words">${icon('words')}${t('words')}</button>
          <button class="tile" data-act="me">${icon('hero')}${t('me')}</button>
        </div>
        <div class="settings">
          <button class="chip ${st.settings.sound ? 'on' : ''}" data-act="toggle" data-k="sound" aria-pressed="${st.settings.sound}">🔔 ${t('sound')}</button>
          <button class="chip ${st.settings.voice ? 'on' : ''}" data-act="toggle" data-k="voice" aria-pressed="${st.settings.voice}">🗣️ ${t('voice')}</button>
          <button class="chip" data-act="lang">${lang() === 'ru' ? '🇷🇺 RU' : '🇵🇱 PL'}</button>
          <button class="chip" data-act="flat">2D</button>
        </div>
        <p class="note" id="voice-note" hidden>${t('noVoice')}</p>
      </div>`, 'hud');
    W.setHero(st.me, pet());
    W.menu(SDE.parts(st).map(p => p.got));
    fit();
    setTimeout(() => { const n = document.getElementById('voice-note'); if (n && !SDSound.hasVoice()) { n.hidden = false; fit(); } }, 1500);
  }

  function me() {
    render(`${top3('home', t('me'))}<div class="sheet panel me-view">${mePanel()}</div>`, 'hud');
    W.setHero(st.me, pet());
    W.view('hero');
    fit();
  }

  // ---------- Дело ----------

  function active() {
    const list = signals();
    if (!list.includes(aim)) aim = list[0] || null;
    W.setActive({ rooms: list, target: aim || 'table', button: !list.length });
  }

  function intro(crime) {
    task = null; aim = null;
    render(`${top3('home', `${t('case_')} ${st.cur.info.num}`)}
      <div class="sheet panel intro">
        <div class="speech">${SDArt.captain('worried')}<div>${en(crime.en, 'large')}<small class="tr">${crime[lang()]}</small></div>${SDArt.word(crime.img, crime.e, 'crime')}</div>
        <button class="btn main" data-act="station"><b>${t('goInvestigate')}</b></button>
        <p class="hint">${t('tapWord')}</p>
      </div>`, 'hud');
    W.setHero(st.me, pet());
    W.loadCase(st.cur, { rooms: [], target: null, button: false });
    W.intro();
    fit();
    save();
    setTimeout(() => SDSound.speak(crime.en), 750);
  }

  function explore() {
    if (W.cs !== st.cur) {
      W.setHero(st.me, pet());
      W.loadCase(st.cur, { rooms: [], target: null, button: false });
      W.put(0, 3.4, Math.PI);
    }
    runner = null; msg = '';
    const inside = task && !task.done && st.cur.rooms[task.i] === W.zone;
    if (!inside) task = null;
    hud();
    W.setCrossed(st.cur.crossed);
    active();
    W.explore();
    if (!inside) enter(W.zone, true);
    drawCard();
    if (!st.done && !st.cur.found.length && !hint) {
      hint = performance.now();
      const el = document.createElement('p');
      el.className = 'how point';
      el.innerHTML = SDArt.captain('point') + t(matchMedia('(pointer: coarse)').matches ? 'controls' : 'controlsPc');
      $('.low').before(el);
      SDArt.hydrate(el);
    }
  }

  // Кнопки поверх станции. Карточка с заданием обновляется отдельно, чтобы не мигать остальным.
  function hud() {
    const cs = st.cur;
    render(`${top3('home', runner ? '' : `${t('case_')} ${cs.info.num}`)}
      <div class="panel card" aria-live="polite"></div>
      <div class="low">
        <div class="side">${runner ? '' : `
          <button class="round" data-act="board" aria-label="${t('toSuspects')}">${icon('tablet')}<em>${cs.found.length}/${cs.clues.length}</em></button>
          <button class="round" data-act="map" aria-label="${t('mapTitle')}">${icon('map')}</button>`}</div>
        <div class="side right">
          <button class="round do" data-tap="act" hidden></button>
          <button class="round" data-tap="jump" aria-label="${t('jump')}">${icon('jump')}</button>
        </div>
      </div>`, 'hud');
    W.setShift(0);
    W.near = undefined;
  }

  function drawCard() {
    const el = $('.card');
    if (!el) return;
    closeTip();
    el.innerHTML = cardBody() + (msg ? `<p class="msg" role="status">${msg}</p>` : '');
    SDArt.hydrate(el);
    save();
  }

  function cardBody() {
    if (runner) return `<div class="run">${icon('catch')}${en(SDE.catchText(runner).en, 'large')}</div>`;
    if (!task || task.done) return en(aim ? SDE.goText(aim).en : SDE.TABLE_TEXT.en);
    const tk = st.cur.tasks[task.i];
    if (tk.type === 'order') {
      return `<h2>${t('orderTitle')}</h2><div class="line" lang="en">${task.picked.map(i => esc(tk.opts[i])).join(' ') || '…'}</div>
        <div class="tools">${task.picked.length ? `<button class="chip" data-act="undo">↩ ${t('orderReset')}</button>` : `<small>${t('orderHint')}</small>`}</div>`;
    }
    const text = task.hidden
      ? `<h2>${t('listenTitle')}</h2><div class="en listen">${sayBtns(tk.text.en)}<button class="chip" data-act="show-text">👁 ${t('showText')}</button></div>` : en(tk.text.en);
    if (tk.type === 'count') {
      return `${text}<div class="tools">${task.bag.length ? `<span class="bag">${task.bag.map(id => SDArt.item(id)).join('')}</span><button class="chip" data-act="undo" aria-label="${t('orderReset')}">↩</button>` : `<small>${t('countHint')}</small>`}</div>`;
    }
    if (tk.type === 'code') {
      return `${text}<div class="tools">${task.code ? `<span class="digits">${[0, 1, 2].map(i => `<b>${task.code[i] || ''}</b>`).join('')}</span><button class="chip" data-act="undo" aria-label="${t('orderReset')}">↩</button>` : `<small>${t('codeHint')}</small>`}</div>`;
    }
    return text;
  }

  // Герой вошёл в комнату: если там сигнал, начинается задание.
  function enter(zone, quiet = false) {
    const i = st.cur.rooms.indexOf(zone);
    msg = '';
    if (i < 0 || st.cur.found.includes(i)) { if (task && !task.done) task = null; return; }
    const tk = st.cur.tasks[i];
    task = { i, wrong: false, hidden: tk.listen && st.settings.voice && SDSound.hasVoice(), picked: [], code: '', bag: [], done: false };
    aim = zone;
    active();
    if (!quiet || task.hidden) SDSound.pop();
    if (tk.type !== 'order') SDSound.speak(tk.text.en);
  }

  function solved(value, text) {
    const id = st.cur.rooms[task.i], cs = st.cur;
    W.taskResult(id, true, value);
    msg = '';
    aim = null;
    active();
    const badge = $('.round em');
    if (badge) badge.textContent = `${cs.found.length}/${cs.clues.length}`;
    drawCard();
    setTimeout(() => {
      // за эти полторы секунды могли уйти в меню
      if (st.cur !== cs || app.className !== 'hud' || W.mode !== 'play') return;
      const all = cs.found.length === cs.clues.length;
      modal(`${all ? SDArt.captain('wow', 'mid') : icon('clue', 'big')}<h2>${t(all ? 'allFound' : 'found')}</h2>${en(text.en, 'large')}
        <button class="btn main" data-act="go-on"><b>${t('goOn')}</b></button>
        <button class="btn soft" data-act="board">${t('toSuspects')}</button>`);
      save();
      SDSound.speak(text.en);
    }, 1500);
  }

  function wrong(value, label) {
    W.taskResult(st.cur.rooms[task.i], false, value);
    task.bag = [];
    msg = label ? t('wrongIs', `<b lang="en">${label}</b>`) : t('tryAgain');
    drawCard();
    $('.card').classList.remove('shake');
    void $('.card').offsetWidth;
    $('.card').classList.add('shake');
    if (label) setTimeout(() => SDSound.speak(label), 250);
  }

  function undo() {
    if (!task || task.done) return;
    task.picked = []; task.code = ''; task.bag = []; msg = '';
    W.resetTask();
    drawCard();
  }

  function map() {
    const cs = st.cur;
    modal(`<h2>${t('mapTitle')}</h2><p class="hint">${t('chooseRoom')}</p><div class="map">${D.SD_ROOMS.map(r => {
      const i = cs.rooms.indexOf(r.id), state = i < 0 ? 'idle' : cs.found.includes(i) ? 'found' : 'signal';
      return `<button class="room ${state}" style="--a:${r.bg[0]};--b:${r.bg[1]}" data-act="walk" data-id="${r.id}">
        ${SDArt.roomBg(r.id)}<span class="room-e">${r.e}</span><b lang="en">${r.id}</b><i>${state === 'signal' ? '🔎' : state === 'found' ? '✅' : ''}</i></button>`;
    }).join('')}</div>
      <button class="btn ${signals().length ? 'soft' : 'main'}" data-act="walk" data-id="table"><span class="with-ic">${icon('siren')}<b lang="en">table</b></span></button>
      <button class="btn soft" data-act="close">${t('back')}</button>`);
  }
  function walk(id) {
    closeModal();
    if (id === 'table') { W.goTo(0, 2.0); return; }
    if (signals().includes(id)) { aim = id; active(); drawCard(); }
    W.goToRoom(id);
  }

  // ---------- Разговоры ----------

  function closeTalk() { if (talk) { talk = null; $('.talk')?.remove(); } }
  function openTalk(i) {
    closeTalk();
    const cs = st.cur, s = cs.suspects[i], list = SDE.sayLines(s, D.SD_CHAPTERS[cs.info.ch].kinds);
    const key = `${cs.info.num}-${i}`, line = list[(said[key] || 0) % list.length];
    said[key] = (said[key] || 0) + 1;
    const el = document.createElement('div');
    el.className = 'panel talk';
    el.innerHTML = `<b lang="en">${s.name}</b>${en(line.en)}<div class="tools"><button class="chip" data-act="talk-more" data-i="${i}">${icon('talk')} ${t('goOn')}</button>
      <button class="chip" data-act="talk-cross" data-i="${i}">✕ ${t(cs.crossed.includes(i) ? 'uncross' : 'crossOut')}</button></div>`;
    $('.low').before(el);
    talk = { i, at: performance.now() };
    SDSound.speak(line.en);
    save();
  }
  function crossHere(i) {
    const c = st.cur.crossed;
    if (c.includes(i)) c.splice(c.indexOf(i), 1); else c.push(i);
    SDSound.cross();
    W.setCrossed(c);
    save();
    closeTalk();
  }

  // ---------- Собрание и погоня ----------

  function meeting() {
    const cs = st.cur;
    task = null;
    render(`${top3('station', t('whoIsIt'))}
      <div class="sheet panel clues"><p class="lead">${t('tapCrew')}</p>${clueList()}</div>`, 'hud');
    const list = cs.suspects.map((_, i) => i).filter(i => !cs.crossed.includes(i));
    W.setCrossed([]);
    W.meeting(list.length ? list : cs.suspects.map((_, i) => i));
    fit();
  }

  function chase(i) {
    closeModal();
    const s = st.cur.suspects[i];
    runner = s.name; task = null; msg = t('runAway');
    hud();
    W.setCrossed([]);
    W.setActive({ rooms: [], target: null, button: false });
    W.chase(i);
    drawCard();
    SDSound.alarm();
    setTimeout(() => SDSound.speak(SDE.catchText(s.name).en), 700);
  }

  // ---------- Каюта ----------

  function cabin() {
    if (!st.wish) SDE.newWish(st);
    render(`${top3('home', t('cabin'))}
      ${Object.values(st.items).some(v => v.on) ? '' : `<p class="how">${t('emptyCabin')}</p>`}
      <div class="sheet"><div id="cabin-info">${cabinInfo()}</div>${guestPanel()}
        <button class="btn main" data-act="shop"><b>${t('shop')}</b></button></div>`, 'hud');
    W.clearCase();
    W.setHero(st.me, pet());
    W.setCabin(st.items, st.theme);
    W.setGuest(st.wish);
    W.view('cabin');
    fit();
    save();
  }
  function pickItem(id) {
    cabinSel = id;
    document.getElementById('cabin-info').innerHTML = cabinInfo();
    SDSound.speak(id);
    fit();
  }

  // ---------- События мира ----------

  const hooks = {
    near(verb) {
      const b = $('.do');
      if (!b) return;
      b.hidden = !verb;
      if (verb) b.innerHTML = `${icon(VERB[verb])}<b lang="en">${verb}</b>`;
    },
    moved() {
      const now = performance.now();
      if (talk && now - talk.at > 700) closeTalk();
      if (hint > 0 && now - hint > 2500) { hint = -1; $('.how')?.remove(); }
    },
    jump: () => SDSound.jump(),
    zone(z) { if (runner || !st.cur) return; closeTalk(); enter(z); drawCard(); },
    crystal(i) {
      st.coins++;
      if (st.cur && !st.cur.gems?.length) toast(`<span class="with-ic">${icon('crystal')} +1 🪙</span>`, 1300);
      if (i >= 0 && st.cur) (st.cur.gems ||= []).push(i);
      SDSound.coin();
      const c = document.getElementById('coins');
      if (c) c.textContent = st.coins;
      save();
    },
    talk: openTalk,
    button: () => { closeTalk(); SDSound.alarm(); meeting(); },
    bag(bag) { if (!task || task.done) return; task.bag = [...bag]; msg = ''; SDSound.pop(); SDSound.speak(SDE.bagLabel(bag)); drawCard(); },
    give(bag) { if (!task || task.done) return; if (!bag.length) { toast(t('bagEmpty')); return; } answer(SDE.bagValue(bag)); },
    use(value) {
      if (!task || task.done) return;
      const tk = st.cur.tasks[task.i];
      if (tk.type === 'code') {
        if (task.code.length > 2) return;
        task.code += value; msg = '';
        SDSound.click();
        drawCard();
        const now = task;
        if (task.code.length === 3) setTimeout(() => { if (task === now && task.code.length === 3) answer(task.code); }, 350);
        return;
      }
      if (tk.type === 'order') {
        task.picked.push(value); msg = '';
        SDSound.speak(tk.opts[value]);
        drawCard();
        if (task.picked.length === tk.opts.length) answer(task.picked.map(i => tk.opts[i]).join(' '));
        return;
      }
      answer(value);
    },
    suspect: i => { SDSound.click(); askAccuse(i); },
    // выскользнул: дразнится по-английски и убегает дальше
    slip(i, n) {
      const line = D.SD_TAUNTS[(n - 1) % D.SD_TAUNTS.length];
      msg = `<b lang="en">${st.cur.suspects[i].name}: ${line.en}</b><br><small>${line[lang()]}</small>`;
      drawCard();
      SDE.meet(st, line.en);
      SDSound.jump();
      SDSound.speak(line.en);
    },
    caught() {
      SDSound.win();
      msg = '';
      toast(`<b>${t('caught')}</b>`, 1500);
      const cs = st.cur;
      setTimeout(() => { if (st.cur === cs && cs.solved && W.mode === 'play') { runner = null; showSolved(); } }, 1700);
    },
    cabinMove(id, p) { Object.assign(st.items[id], p); save(); pickItem(id); },
    cabinPick: pickItem
  };

  Object.assign(actions, {
    map, undo,
    walk: el => walk(el.dataset.id),
    'go-on': () => { closeModal(); task = null; drawCard(); },
    'talk-more': el => openTalk(+el.dataset.i),
    'talk-cross': el => crossHere(+el.dataset.i)
  });
  const show2d = actions['show-text'];
  actions['show-text'] = () => { if (!W) { show2d(); return; } task.hidden = false; drawCard(); };

  // Прыжок и действие — на касание, а не на click: второй палец в это время держит джойстик.
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest?.('[data-tap]');
    if (!b || !W) return;
    e.preventDefault();
    SDSound.unlock();
    if (b.dataset.tap === 'act') W.act(); else W.hop();
  });

  return { home, me, intro, explore, solved, wrong, meeting, chase, cabin, hooks };
})();

// ---------- Запуск ----------

(function boot() {
  load();
  applySettings();
  const splash = document.getElementById('boot');
  const label = splash.querySelector('b');
  label.textContent = t('loading');
  let over = false;
  const start = () => {
    if (over) return;
    over = true;
    if (window.SDWorld && !st.settings.flat) {
      try {
        W = window.SDWorld.create(document.getElementById('world'), SD3.hooks);
        document.body.classList.add('w3');
      } catch (e) { console.warn('3D недоступно, играем на плоских экранах', e); W = null; }
    }
    showHome();
    splash.classList.add('off');
    setTimeout(() => splash.remove(), 500);
  };
  if (st.settings.flat || window.SDWorld) { start(); return; }
  window.addEventListener('sdworld', start);
  window.addEventListener('sdworld-fail', start);
  setTimeout(start, 9000);   // медленная сеть: лучше плоская игра, чем бесконечная загрузка
})();
