// Space Detective: рисунки. Космонавты, коробки и простая мебель — SVG, остальное — PNG из img/.
// Пока PNG нет, на его месте запасной рисунок или эмодзи. Список картинок: detective/IMAGES.md
'use strict';

const SDArt = (() => {
  const known = {};   // путь → true (загрузилась) | false (нет файла)
  const LINE = '#0f172a';

  // Место под картинку: сразу показываем запасной вариант, PNG подставит hydrate().
  function slot(path, fallback, cls = '') {
    return known[path] ? `<span class="art ${cls}"><img src="${path}" alt=""></span>`
      : `<span class="art ${cls}" data-art="${path}">${fallback}</span>`;
  }

  function hydrate(root = document) {
    root.querySelectorAll('[data-art]').forEach(el => {
      const path = el.dataset.art;
      el.removeAttribute('data-art');
      if (known[path] === false) return;
      const img = new Image();
      img.alt = '';
      img.onload = () => { known[path] = true; el.replaceChildren(img); };
      img.onerror = () => { known[path] = false; };
      img.src = path;
    });
  }

  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const emoji = e => `<span class="emoji">${e}</span>`;
  // эмодзи, которое тянется по ширине, как картинка
  const emojiSVG = e => `<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="80" font-size="80" text-anchor="middle">${e}</text></svg>`;
  const word = (name, e, cls = '') => slot(`../wordrun/img/words/${name}.png`, emoji(e), cls);
  const item = (id, cls = '') => word(id, SDE.item(id).e, cls);

  // ---------- Космонавты ----------

  const HAIR = ['#7c2d12', '#1c1917', '#f59e0b', '#a16207', '#be123c', '#44403c'];
  const SKIN = ['#ffd9b3', '#f1c08d', '#c98a5b', '#8d5a3a'];
  const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

  const HEADWEAR = {
    hat: `<path d="M34 27h52" stroke="${LINE}" stroke-width="11" stroke-linecap="round"/><path d="M34 27h52" stroke="#a16207" stroke-width="6" stroke-linecap="round"/>
      <path d="M44 25V7q0-4 4-4h24q4 0 4 4v18z" fill="#a16207" stroke="${LINE}" stroke-width="3"/><path d="M45 19h30" stroke="#fde68a" stroke-width="5"/>`,
    cap: `<path d="M36 27q0-21 24-21t24 21z" fill="#0ea5e9" stroke="${LINE}" stroke-width="3"/><path d="M60 27h36q4 0 2 4-3 4-9 4H62z" fill="#0369a1" stroke="${LINE}" stroke-width="3"/><circle cx="60" cy="6" r="3.5" fill="#fff" stroke="${LINE}" stroke-width="2"/>`,
    crown: `<path d="M38 28 34 7l14 9L60 2l12 14 14-9-4 21z" fill="#facc15" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="20" r="3.5" fill="#ef4444"/><circle cx="46" cy="21" r="2.5" fill="#3b82f6"/><circle cx="74" cy="21" r="2.5" fill="#3b82f6"/>`,
    bow: `<path d="M60 17 38 5q-4 12 0 24zM60 17 82 5q4 12 0 24z" fill="#ec4899" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="17" r="6" fill="#f9a8d4" stroke="${LINE}" stroke-width="3"/>`
  };

  function face(mood) {
    const brow = { angry: 'M43 48l11 5M77 48l-11 5', sad: 'M43 52l10-4M77 52l-10-4' }[mood];
    const eyes = mood === 'sleepy'
      ? `<path d="M43 58q5 4 10 0M67 58q5 4 10 0" stroke="${LINE}" stroke-width="3" fill="none" stroke-linecap="round"/><text x="84" y="44" font-size="13" font-weight="900" fill="#1d4ed8">z</text><text x="91" y="35" font-size="10" font-weight="900" fill="#1d4ed8">z</text>`
      : `<circle cx="48" cy="58" r="4" fill="${LINE}"/><circle cx="72" cy="58" r="4" fill="${LINE}"/><circle cx="49.5" cy="56.5" r="1.3" fill="#fff"/><circle cx="73.500" cy="56.5" r="1.3" fill="#fff"/>`;
    const mouth = { happy: 'M50 68q10 10 20 0', sad: 'M51 74q9-8 18 0', angry: 'M52 73q8-5 16 0', sleepy: 'M56 71q4 3 8 0' }[mood];
    return `${eyes}${brow ? `<path d="${brow}" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>` : ''}
      <path d="${mouth}" stroke="${LINE}" stroke-width="3" fill="none" stroke-linecap="round"/>${mood === 'sad' ? '<path d="M45 64q-3 5 0 7 3-2 0-7z" fill="#38bdf8"/>' : ''}`;
  }

  function astronaut(s, cls = '') {
    const h = hash(s.name || 'me');
    const hair = HAIR[h % HAIR.length], skin = SKIN[(h >> 3) % SKIN.length];
    const suit = SDE.color(s.color).hex;
    const girl = s.g === 'girl';
    const star = (x, y) => `<path transform="translate(${x} ${y}) scale(.68)" d="M0-10 3-3.500 10-3 4.500 1.500 6.500 9 0 5-6.500 9-4.500 1.500-10-3-3-3.500z" fill="#fde047" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>`;
    const n = s.stars || 0;
    // до трёх звёзд в ряд, остальные — вторым рядом: так их легко сосчитать
    const row = (k, y) => Array.from({ length: k }, (_, i) => star(60 + (i - (k - 1) / 2) * 16, y)).join('');
    const stars = n > 3 ? row(3, 102) + row(n - 3, 119) : n ? row(n, 108) : '';
    const thing = s.item ? `<image href="../wordrun/img/words/${s.item}.png" x="74" y="96" width="50" height="50"/>` : '';
    return `<svg class="astro ${cls}" viewBox="0 0 120 160" aria-hidden="true">
      <ellipse cx="60" cy="154" rx="32" ry="5" fill="#000" opacity=".18"/>
      <g stroke="${LINE}" stroke-width="3.500" stroke-linejoin="round">
        <rect x="39" y="126" width="17" height="27" rx="7" fill="${suit}"/><rect x="64" y="126" width="17" height="27" rx="7" fill="${suit}"/>
        <rect x="19" y="92" width="16" height="36" rx="8" fill="${suit}" transform="rotate(12 27 92)"/><rect x="85" y="92" width="16" height="36" rx="8" fill="${suit}" transform="rotate(-12 93 92)"/>
        <rect x="32" y="84" width="56" height="51" rx="17" fill="${suit}"/>
        ${n ? '' : '<rect x="44" y="108" width="32" height="10" rx="5" fill="#cbd5e1"/>'}
        <circle cx="60" cy="56" r="37" fill="#e0f2fe"/>
      </g>
      ${girl ? `<path d="M31 50q-6 24 5 28h48q11-4 5-28z" fill="${hair}"/>` : ''}
      <circle cx="60" cy="60" r="25" fill="${skin}"/>
      <path d="M34 56q1-27 26-27t26 27q-9-3-13-13-12 10-39 13z" fill="${hair}"/>
      ${face(s.mood || 'happy')}
      ${s.glasses ? `<g fill="#fff" fill-opacity=".45" stroke="#111827" stroke-width="3.500"><circle cx="48" cy="58" r="9.500"/><circle cx="72" cy="58" r="9.500"/><path d="M57.500 57q2.500-2 5 0" fill="none"/></g>` : ''}
      <circle cx="60" cy="56" r="37" fill="#fff" opacity=".1"/><path d="M33 42q6-13 18-16" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".85"/>
      ${s.head ? HEADWEAR[s.head] : ''}${stars}${thing}
    </svg>`;
  }

  const headIcon = id => `<svg class="head-icon" viewBox="28 -2 74 40" aria-hidden="true">${HEADWEAR[id]}</svg>`;

  // ---------- Мебель ----------

  const W = '#b45309', WL = '#d97706';
  const box = c => `<path d="M30 70h140v80H30z" fill="${c}"/><path d="M30 70 46 46h108l16 24z" fill="${c}"/><path d="M30 70 46 46h108l16 24z" fill="#fff" opacity=".3"/><path d="M88 46h24l4 104H84z" fill="#fff" opacity=".45"/>`;
  const FURN = {
    bed: `<path d="M14 40h14v110H14zM172 70h14v80h-14z" fill="${W}"/><rect x="24" y="86" width="152" height="28" rx="6" fill="#6366f1"/><rect x="30" y="68" width="42" height="22" rx="10" fill="#fff"/><path d="M78 78h98v22H78z" fill="#818cf8"/>`,
    table: `<path d="M34 76h14v74H34zM152 76h14v74h-14z" fill="${W}"/><rect x="16" y="58" width="168" height="20" rx="8" fill="${WL}"/>`,
    chair: `<path d="M56 10h14v140H56zM130 84h14v66h-14z" fill="${W}"/><rect x="58" y="18" width="16" height="60" rx="6" fill="${WL}"/><rect x="50" y="76" width="100" height="18" rx="8" fill="#ef4444"/>`,
    box: box('#c08457'),
    wardrobe: `<rect x="40" y="16" width="120" height="126" rx="6" fill="${WL}"/><path d="M50 142h14v10H50zM136 142h14v10h-14z" fill="${W}"/><path d="M48 26h48v106H48zM104 26h48v106h-48z" fill="${W}"/><circle cx="90" cy="80" r="4" fill="#fde047"/><circle cx="110" cy="80" r="4" fill="#fde047"/>`,
    rug: `<ellipse cx="100" cy="90" rx="96" ry="40" fill="#8b5cf6"/><ellipse cx="100" cy="90" rx="74" ry="28" fill="#c4b5fd"/><ellipse cx="100" cy="90" rx="46" ry="15" fill="#8b5cf6"/>`
  };
  const furnSVG = id => `<svg viewBox="0 0 200 160" aria-hidden="true"><g stroke="${LINE}" stroke-width="4" stroke-linejoin="round">${FURN[id]}</g></svg>`;
  const furniture = (id, cls = '') => slot(`img/furniture/${id}.png`, furnSVG(id), cls);
  const chest = id => `<svg class="chest" viewBox="20 36 160 124" aria-hidden="true"><g stroke="${LINE}" stroke-width="5" stroke-linejoin="round">${box(SDE.color(id).hex)}</g></svg>`;

  // кровать, стол, стул и шкаф — те же картинки, что в заданиях «где искать»
  const cabin = (id, cls = '') => slot(`img/${SDE.furniture(id) ? 'furniture' : 'cabin'}/${slug(id)}.png`, FURN[id] ? furnSVG(id) : emojiSVG(SDE.thing(id).e), cls);
  const captain = (mood = 'happy', cls = '') => slot(`img/captain/${mood}.png`, emoji(mood === 'worried' ? '🙀' : '😺'), `captain ${cls}`);
  const part = (p, cls = '') => slot(`img/parts/${p.part}.png`, emoji(p.e), cls);
  const roomBg = id => slot(`img/rooms/${id}.png`, '', 'room-bg');

  return { slot, hydrate, slug, emoji, word, item, astronaut, headIcon, furniture, chest, cabin, captain, part, roomBg };
})();
