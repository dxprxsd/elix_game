/* ==========================================================
   Elix — dark fantasy alchemy shop (Telegram Mini App)
   Весь код игры в одном файле, без сборки и зависимостей.
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Telegram ---------- */
  const TG = (window.Telegram && window.Telegram.WebApp) || null;
  function tgInit() {
    if (!TG) return;
    try { TG.ready(); } catch (e) {}
    try { TG.expand(); } catch (e) {}
    try { TG.setHeaderColor('#0d0a10'); TG.setBackgroundColor('#0d0a10'); } catch (e) {}
    try { if (TG.disableVerticalSwipes) TG.disableVerticalSwipes(); } catch (e) {}
  }
  function haptic(kind) {
    try {
      const h = TG && TG.HapticFeedback;
      if (!h) return;
      if (kind === 'ok') h.notificationOccurred('success');
      else if (kind === 'bad') h.notificationOccurred('error');
      else h.impactOccurred('light');
    } catch (e) {}
  }

  /* ---------- утилиты ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const now = () => Date.now();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const uid = () => Math.random().toString(36).slice(2, 9);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  function fmt(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    return h ? `${h}:${pad(m)}:${pad(ss)}` : `${m}:${pad(ss)}`;
  }
  const num = (n) => Math.round(n).toLocaleString('ru-RU');

  /* ==========================================================
     ДАННЫЕ ИГРЫ
     ========================================================== */

  // Растения-ингредиенты. grow — секунды РЕАЛЬНОГО времени.
  const PLANTS = [
    { id: 'thorn_root', name: 'Корень шиповника', emoji: '🥀', grow: 300,  seed: 4,  level: 1, desc: 'Колючий корень. Растёт 5 минут.' },
    { id: 'gravemoss',  name: 'Могильный мох',    emoji: '🍃', grow: 180,  seed: 5,  level: 1, desc: 'Любит сырость и старые плиты.' },
    { id: 'nightshade', name: 'Паслён безлунья',  emoji: '🫐', grow: 600,  seed: 10, level: 2, desc: 'Ягоды цветут только в новолуние.' },
    { id: 'ember_pepper', name: 'Пепельный перец', emoji: '🌶️', grow: 900,  seed: 14, level: 3, desc: 'Жжёт даже тени.' },
    { id: 'ghost_lily', name: 'Лилия призраков',  emoji: '🪷', grow: 1500, seed: 22, level: 4, desc: 'Её аромат шепчет имена мёртвых.' },
    { id: 'blood_orchid', name: 'Кровавая орхидея', emoji: '🌺', grow: 2400, seed: 35, level: 6, desc: 'Питается тем, о чём лучше не знать.' },
    { id: 'void_poppy', name: 'Мак бездны',       emoji: '🏵️', grow: 3600, seed: 55, level: 8, desc: 'Цветок, что растёт из пустоты.' },
  ];

  // Зелья. tier — нужное «Мастерство» (сложность). brew — секунды.
  const POTIONS = [
    { id: 'p_wind',   name: 'Эликсир Рваного Ветра',   emoji: '🧪', hue: 150, tier: 1, brew: 40,  price: 40,
      recipe: { thorn_root: 2, gravemoss: 1 }, desc: 'Ноги становятся быстрее самой смерти.' },
    { id: 'p_tear',   name: 'Слеза Шиповой Ночи',      emoji: '🍷', hue: 330, tier: 1, brew: 60,  price: 46,
      recipe: { thorn_root: 1, gravemoss: 2 }, desc: 'Затягивает раны. Оставляет шрамы в памяти.' },
    { id: 'p_sleep',  name: 'Отвар Чёрного Сна',       emoji: '⚗️', hue: 250, tier: 2, brew: 120, price: 110,
      recipe: { nightshade: 2, gravemoss: 1 }, desc: 'Сон без сновидений. Иногда без пробуждения.' },
    { id: 'p_snake',  name: 'Дыхание Пепельного Змея', emoji: '🔥', hue: 20,  tier: 2, brew: 180, price: 190,
      recipe: { ember_pepper: 2, thorn_root: 1 }, desc: 'Защита от пламени. Почти полная.' },
    { id: 'p_moon',   name: 'Шёпот Мёртвой Луны',      emoji: '🌙', hue: 210, tier: 3, brew: 300, price: 340,
      recipe: { ghost_lily: 2, nightshade: 1 }, desc: 'Позволяет услышать то, что молчит.' },
    { id: 'p_widow',  name: 'Поцелуй Багровой Вдовы',  emoji: '💋', hue: 350, tier: 3, brew: 480, price: 620,
      recipe: { blood_orchid: 2, ghost_lily: 1 }, desc: 'Сладкий яд. Для самых тёмных ремёсел.' },
    { id: 'p_star',   name: 'Кровь Падшей Звезды',     emoji: '☄️', hue: 275, tier: 4, brew: 900, price: 1200,
      recipe: { void_poppy: 2, blood_orchid: 1, ember_pepper: 1 }, desc: 'Одна капля — и небо запомнит твоё имя.' },
  ];

  // Посетители. Если есть assets/visitors/<id>.png — используется картинка.
  const VISITORS = [
    { id: 'witch',   name: 'Ведьма Гризельда',    emoji: '🧙‍♀️', min: 1 },
    { id: 'knight',  name: 'Сир Мортен Безрукий', emoji: '🛡️',  min: 1 },
    { id: 'goblin',  name: 'Гоблин Скрип',        emoji: '👺',   min: 1 },
    { id: 'ghost',   name: 'Призрак Эдмунд',      emoji: '👻',   min: 2 },
    { id: 'necro',   name: 'Некромант Вэйл',      emoji: '💀',   min: 3 },
    { id: 'plague',  name: 'Чумной лекарь',       emoji: '🐦‍⬛',  min: 3 },
    { id: 'vampire', name: 'Графиня Мирабель',    emoji: '🧛‍♀️',  min: 4 },
    { id: 'dragon',  name: 'Юный дракон Ашгар',   emoji: '🐉',   min: 5 },
  ];

  const ASK = [
    'Мне нужен {p}. Быстро, пока луна не скрылась.',
    '{p}. И не спрашивай, зачем.',
    'Говорят, ты варишь лучший {p} в округе…',
    'Принеси мне {p}. Заплачу монетой, а не душой.',
    'У меня к тебе дело. Нужен {p}.',
    'Тс-с… Мне нужен {p}. Никому ни слова.',
  ];
  const THANKS = [
    'Недурно. Монеты — твои.',
    'Хм. Яд почти не горчит. Держи плату.',
    'Тьма благодарит тебя, алхимик.',
    'Хорошая работа. Я не видел тебя здесь.',
    'Отлично! Я вернусь за добавкой.',
    'Ха! Вот это варево. Забирай золото.',
  ];

  const P = Object.fromEntries(PLANTS.map((p) => [p.id, p]));
  const POT = Object.fromEntries(POTIONS.map((p) => [p.id, p]));
  const VIS = Object.fromEntries(VISITORS.map((v) => [v.id, v]));

  /* ---------- баланс ---------- */
  const VAT_MAX = 4;
  const MAX_QUEUE = 4; // сколько клиентов может ждать у окна
  const MAX_PLOTS = 9;
  const START_PLOTS = 4;
  const MASTERY_COST = { 2: 250, 3: 700, 4: 1800 };
  const MAX_MASTERY = 4;
  const MAX_SPEED = 8;
  const speedCost = (n) => Math.round(60 * Math.pow(1.75, n));
  const plotCost = (n) => [90, 180, 350, 700, 1300][n - START_PLOTS] || 9999;
  const CAULDRON2_COST = 450;
  const xpNeed = (lvl) => Math.round(30 * Math.pow(lvl, 1.45));
  const maxOrders = () => Math.min(6, 3 + Math.floor(S.level / 4));
  const brewTime = (base) => Math.round(base * Math.pow(0.9, S.up.speed)) * 1000;
  const ingPrice = (id) => P[id].seed * 3;


  /* ==========================================================
     НАСТРОЙКИ ВНЕШНЕГО ВИДА
     ========================================================== */
  // Если в window.png нет прозрачного «стекла», посетитель рисуется в этом прямоугольнике
  // (числа — проценты от размера картинки: x, y — левый верхний угол, w, h — размер).
  const WINDOW_RECT = { x: 17, y: 6, w: 66, h: 40 };
  // Сколько реальных минут длится игровой день (06:00–20:00) и игровая ночь (20:00–06:00).
  // Поставьте оба в 0, чтобы время суток шло по часам устройства.
  const DAY_REAL_MIN = 15;
  const NIGHT_REAL_MIN = 10;
  const MAX_NAME = 16;

  // Адрес вашего воркера Cloudflare (там живёт база игроков для «Топа»), например:
  //   const API_URL = 'https://elix-bot.ИМЯ.workers.dev';
  // Пусто = топ отключён (игра работает как раньше). Подробности — в README.
  const API_URL = '';

  // Настройки мини-игры «Змейка»
  const SNAKE = {
    cols: 15, rows: 15,
    applePoints: 10,   // очков за яблоко
    coinChance: 0.4,   // шанс монетки на поле после каждого съеденного яблока
    coinLife: 9000,    // мс: сколько монетка лежит на поле
    scoreRate: 0.4,    // монет за каждое очко по итогам игры
    startMs: 170, minMs: 85, speedUp: 4, // скорость: мс на шаг, предел и ускорение за яблоко
  };

  /* ==========================================================
     ИГРОК, СОСТОЯНИЕ И СОХРАНЕНИЕ
     У каждого игрока Telegram своё сохранение: ключ содержит его id,
     а облако Telegram (CloudStorage) и так хранит данные отдельно для каждого аккаунта.
     ========================================================== */
  const tgUser = (() => { try { return (TG && TG.initDataUnsafe && TG.initDataUnsafe.user) || null; } catch (e) { return null; } })();
  const UID = tgUser && tgUser.id ? String(tgUser.id) : 'guest';
  const KEY = 'elix_save_' + UID;
  const CLOUD_KEY = 'elix_save';
  const cleanName = (s) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  const defaultName = () => cleanName(tgUser && (tgUser.first_name || tgUser.username)) || 'Алхимик';

  let S = null;

  function defState() {
    return {
      v: 3,
      name: defaultName(), named: false,
      coins: 30, xp: 0, level: 1,
      plots: Array(START_PLOTS).fill(null),       // null | {p, ready}
      inv: {},                                     // ингредиенты (только то, что выросло/куплено)
      potions: {},                                 // готовые зелья на полке выдачи
      cauldrons: [{ vat: {}, brewing: null }],     // brewing: {potion, ready}
      queue: [],                                   // клиенты, ждущие у окна
      orders: [],                                  // принятые заказы (бумажки на раме)
      up: { speed: 0, mastery: 1 },
      nextVisit: now() + 2500,
      savedAt: now(),
      served: 0,
      snake: { best: 0, games: 0, earned: 0 },
      music: true,
      intro: false,
    };
  }
  function migrate(s) {
    const d = defState();
    const out = Object.assign(d, s);
    out.up = Object.assign(d.up, s.up || {});
    if (!Array.isArray(out.plots) || !out.plots.length) out.plots = d.plots;
    if (!Array.isArray(out.cauldrons) || !out.cauldrons.length) out.cauldrons = d.cauldrons;
    if (!Array.isArray(out.queue)) out.queue = [];
    if (!Array.isArray(out.orders)) out.orders = [];
    out.snake = Object.assign({ best: 0, games: 0, earned: 0 }, s.snake || {});
    out.name = cleanName(out.name) || defaultName();
    out.v = 3;
    return out;
  }

  let cloudOK = false;
  function cloudGet() {
    return new Promise((res) => {
      let done = false;
      try {
        cloudOK = !!(TG && TG.CloudStorage && TG.isVersionAtLeast && TG.isVersionAtLeast('6.9'));
        if (!cloudOK) return res(null);
        const t = setTimeout(() => { if (!done) { done = true; res(null); } }, 2500);
        TG.CloudStorage.getItem(CLOUD_KEY, (err, val) => {
          if (done) return; done = true; clearTimeout(t);
          res(!err && val ? val : null);
        });
      } catch (e) { res(null); }
    });
  }
  async function loadState() {
    let local = null;
    try { local = localStorage.getItem(KEY); } catch (e) {}
    const cloud = await cloudGet();
    const cands = [local, cloud].map((x) => { try { return x ? JSON.parse(x) : null; } catch (e) { return null; } })
      .filter((x) => x && x.v >= 2);
    cands.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    return cands[0] ? migrate(cands[0]) : defState();
  }
  // В облаке Telegram значение не больше 4096 символов — лишнее (очередь клиентов) не отправляем
  function cloudPayload() {
    const o = Object.assign({}, S);
    let j = JSON.stringify(o);
    if (j.length > 3900) { o.queue = []; j = JSON.stringify(o); }
    if (j.length > 3900) { o.orders = o.orders.slice(0, 3); j = JSON.stringify(o); }
    return j.length <= 4000 ? j : null;
  }
  function save(toCloud) {
    if (!S) return;
    S.savedAt = now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (toCloud && cloudOK) {
      const j = cloudPayload();
      if (j) { try { TG.CloudStorage.setItem(CLOUD_KEY, j, () => {}); } catch (e) {} }
    }
  }

  /* ==========================================================
     КАРТИНКИ: найденные файлы заменяют эмодзи везде
       assets/plants/<id>.png   assets/potions/<id>.png   assets/visitors/<id>.png
     ========================================================== */
  const IMG = { plants: {}, potions: {}, visitors: {} };
  const SPRITE_EXTS = ['png', 'webp', 'jpg', 'jpeg'];
  const BG_EXTS = ['jpeg', 'jpg', 'png', 'webp', 'gif', 'avif', 'jfif', 'bmp', 'svg', 'JPEG', 'JPG', 'PNG'];

  // Ищет картинку assets/<name>.<любое расширение>
  function findImage(base, exts) {
    const urls = (exts || BG_EXTS).map((e) => `${base}.${e}`);
    return new Promise((res) => {
      let i = 0;
      const next = () => {
        if (i >= urls.length) return res(null);
        const u = urls[i++], im = new Image();
        im.onload = () => res(u);
        im.onerror = next;
        im.src = u;
      };
      next();
    });
  }
  function loadSprites() {
    const jobs = [];
    [['plants', PLANTS], ['potions', POTIONS], ['visitors', VISITORS]].forEach(([kind, list]) =>
      list.forEach((it) => jobs.push(findImage(`assets/${kind}/${it.id}`, SPRITE_EXTS).then((u) => { if (u) IMG[kind][it.id] = u; }))));
    return Promise.all(jobs);
  }
  function icon(kind, id) {
    const u = IMG[kind][id];
    if (u) return `<img class="ico-img" src="${u}" alt="">`;
    return ({ plants: P, potions: POT, visitors: VIS })[kind][id].emoji;
  }
  const plantIcon = (id) => icon('plants', id);
  const potionIcon = (id) => icon('potions', id);
  function visitorIcon(id) {
    const u = IMG.visitors[id];
    return u ? `<img class="v-img" src="${u}" alt="">` : `<span class="v-emo">${VIS[id].emoji}</span>`;
  }

  /* ---------- фон хижины: window.png ---------- */
  let WIN = null; // { url, ratio, hole:{x,y,w,h}|null }
  const winRect = () => (WIN && WIN.hole) || WINDOW_RECT;

  // Ищет в картинке самую большую прозрачную область, не касающуюся краёв, — это «стекло»:
  // за ним игра рисует небо и посетителя.
  function analyzeWindow(url) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        const out = { url, ratio: (im.naturalWidth / im.naturalHeight) || 0.6, hole: null };
        try {
          const W = 96, H = Math.max(8, Math.round(W / out.ratio));
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
          const cx = cv.getContext('2d', { willReadFrequently: true });
          cx.drawImage(im, 0, 0, W, H);
          const d = cx.getImageData(0, 0, W, H).data;
          const seen = new Uint8Array(W * H);
          const comps = [];
          for (let s = 0; s < W * H; s++) {
            if (seen[s] || d[s * 4 + 3] >= 110) continue;
            const stack = [s]; seen[s] = 1;
            let n = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, edge = false;
            while (stack.length) {
              const p = stack.pop(), x = p % W, y = (p / W) | 0;
              n++;
              if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
              if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = true;
              [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
                const nx = x + dx, ny = y + dy;
                if (nx < 0 || ny < 0 || nx >= W || ny >= H) return;
                const q = ny * W + nx;
                if (!seen[q] && d[q * 4 + 3] < 110) { seen[q] = 1; stack.push(q); }
              });
            }
            if (!edge) comps.push({ n, x0, y0, x1, y1 });
          }
          // «стекло» = самая большая прозрачная область + её соседи-створки (если окно разделено перекладинами)
          const big = comps.reduce((m, c) => (!m || c.n > m.n ? c : m), null);
          if (big && big.n >= W * H * 0.04) {
            const part = comps.filter((c) => c.n >= big.n * 0.15);
            const x0 = Math.min(...part.map((c) => c.x0)), y0 = Math.min(...part.map((c) => c.y0));
            const x1 = Math.max(...part.map((c) => c.x1)), y1 = Math.max(...part.map((c) => c.y1));
            out.hole = { x: x0 / W * 100, y: y0 / H * 100, w: (x1 - x0 + 1) / W * 100, h: (y1 - y0 + 1) / H * 100 };
          }
        } catch (e) { /* canvas недоступен — используем WINDOW_RECT */ }
        res(out);
      };
      im.onerror = () => res(null);
      im.src = url;
    });
  }

  /* ==========================================================
     ДЕНЬ И НОЧЬ: плавная смена по игровому времени
     ========================================================== */
  const ui = { screen: 'hut', cauldron: 0, cur: null, ring: 0, sel: null, hourOverride: null, lockModal: false, lastShown: '', top: { status: 'idle', rows: [], rank: null, total: 0 } };

  function gameHour() {
    if (ui.hourOverride != null) return ui.hourOverride;
    if (!DAY_REAL_MIN && !NIGHT_REAL_MIN) { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; }
    const dayMs = DAY_REAL_MIN * 60000, nightMs = NIGHT_REAL_MIN * 60000;
    const t = now() % (dayMs + nightMs);
    return t < dayMs ? 6 + (t / dayMs) * 14 : (20 + ((t - dayMs) / nightMs) * 10) % 24;
  }
  function hourPart() {
    const h = gameHour();
    if (h >= 5 && h < 11) return 'morning';
    if (h >= 11 && h < 18) return 'day';
    if (h >= 18 && h < 22.5) return 'evening';
    return 'night';
  }
  const PART_NAME = { morning: 'Утро', day: 'День', evening: 'Вечер', night: 'Ночь' };

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  // час, верх неба, середина, низ, оттенок интерьера [r,g,b,alpha]
  const KF = [
    [0,    '#05071a', '#0d1030', '#1d1738', [18, 22, 70, .42]],
    [4.5,  '#0a0e26', '#1d1c40', '#3a2a50', [22, 26, 76, .38]],
    [6,    '#2b2f5e', '#8a5a78', '#e29a6e', [255, 170, 150, .14]],
    [8,    '#4d5f86', '#8a8fa0', '#c9a47a', [255, 255, 255, 0]],
    [12,   '#6d7fa6', '#9aa5b8', '#c8b89a', [255, 255, 255, 0]],
    [17,   '#5a6490', '#a58a8a', '#dba070', [255, 255, 255, 0]],
    [19,   '#3a2a5a', '#b0506a', '#f08a50', [255, 150, 120, .16]],
    [20.5, '#1c1840', '#5a2f60', '#a04a60', [120, 90, 150, .28]],
    [22,   '#0a0c24', '#161236', '#261c42', [18, 22, 70, .4]],
    [24,   '#05071a', '#0d1030', '#1d1738', [18, 22, 70, .42]],
  ].map(([h, a, b, c, t]) => ({ h, a: hex(a), b: hex(b), c: hex(c), t }));
  const mix = (x, y, k) => x.map((v, i) => Math.round(v + (y[i] - v) * k));
  const rgb = (a) => `rgb(${a[0]},${a[1]},${a[2]})`;

  function skyAt(h) {
    h = ((h % 24) + 24) % 24;
    let i = 0;
    while (i < KF.length - 2 && h >= KF[i + 1].h) i++;
    const k0 = KF[i], k1 = KF[i + 1], k = (h - k0.h) / (k1.h - k0.h);
    const t = mix(k0.t.slice(0, 3), k1.t.slice(0, 3), k);
    const ta = k0.t[3] + (k1.t[3] - k0.t[3]) * k;
    return {
      top: rgb(mix(k0.a, k1.a, k)), mid: rgb(mix(k0.b, k1.b, k)), bot: rgb(mix(k0.c, k1.c, k)),
      tint: `rgba(${t[0]},${t[1]},${t[2]},${ta.toFixed(3)})`,
    };
  }
  function starsAt(h) {
    if (h >= 21 || h <= 5) return 1;
    if (h > 19.5) return (h - 19.5) / 1.5;
    if (h > 5 && h < 6.5) return 1 - (h - 5) / 1.5;
    return 0;
  }
  function bodiesAt(h) {
    const arc = (p) => ({ x: 8 + 84 * p, y: 82 - 66 * Math.sin(Math.PI * p) });
    const sp = (h - 5.5) / 14;                       // солнце: 5:30 → 19:30
    const hm = h >= 19 ? h - 19 : h + 5, mp = hm / 11; // луна: 19:00 → 6:00
    return {
      sun: sp > 0 && sp < 1 ? Object.assign(arc(sp), { low: 1 - Math.sin(Math.PI * sp) }) : null,
      moon: mp > 0 && mp < 1 ? arc(mp) : null,
    };
  }
  function applySky() {
    const st = $('.stage');
    if (!st) return;
    const h = gameHour(), c = skyAt(h), b = bodiesAt(h), sky = $('.sky', st);
    sky.style.setProperty('--s1', c.top); sky.style.setProperty('--s2', c.mid); sky.style.setProperty('--s3', c.bot);
    const sun = $('.sun', sky), moon = $('.moon', sky), stars = $('.stars', sky);
    if (b.sun) {
      const col = mix(hex('#f3d789'), hex('#e9743c'), Math.pow(b.sun.low, 1.4));
      sun.style.cssText = `opacity:1;left:${b.sun.x}%;top:${b.sun.y}%;background:${rgb(col)};box-shadow:0 0 30px 8px rgba(${col[0]},${col[1]},${col[2]},.45)`;
    } else sun.style.opacity = 0;
    if (b.moon) moon.style.cssText = `opacity:1;left:${b.moon.x}%;top:${b.moon.y}%`;
    else moon.style.opacity = 0;
    stars.style.opacity = starsAt(h);
    $('.tint', st).style.background = c.tint;
    const lbl = $('.hut-part'); if (lbl) lbl.textContent = PART_NAME[hourPart()];
  }

  // Подгоняет «сцену» (картинку окна) под экран по принципу cover и ставит посетителя в окно
  function layoutStage() {
    const hut = $('.hut'), st = $('.stage');
    if (!hut || !st) return;
    const W = hut.clientWidth, H = hut.clientHeight;
    if (!W || !H) return;
    const r = WIN ? WIN.ratio : W / H;
    let w = W, h = W / r;
    if (h < H) { h = H; w = H * r; }
    st.style.width = w + 'px'; st.style.height = h + 'px';
    st.style.left = (W - w) / 2 + 'px'; st.style.top = '0px';
    const R = winRect();
    st.style.setProperty('--wh', (h * R.h / 100) + 'px');
    // бумажки висят на раме под окном, но не уходят под полку, если экран низкий
    const pp = $('.papers', st), sh = $('.shelf', hut);
    if (pp && sh) {
      const want = h * (R.y + R.h) / 100 + h * 0.015;
      const maxTop = sh.offsetTop - pp.offsetHeight - 10;
      pp.style.top = Math.max(h * R.y / 100 + 40, Math.min(want, maxTop)) + 'px';
    }
  }

  /* ==========================================================
     ЛОГИКА
     ========================================================== */
  function addCoins(n) { S.coins += n; }
  function addXp(n) {
    S.xp += n;
    while (S.xp >= xpNeed(S.level)) {
      S.xp -= xpNeed(S.level);
      S.level++;
      const np = PLANTS.filter((p) => p.level === S.level).map((p) => plantIcon(p.id) + ' ' + esc(p.name));
      syncSoon();
      toast(`⭐ Уровень ${S.level}!` + (np.length ? ' Открыто: ' + np.join(', ') : ''));
      haptic('ok');
    }
  }

  function availablePotions() {
    return POTIONS.filter((p) => p.tier <= S.up.mastery &&
      Object.keys(p.recipe).every((id) => P[id].level <= S.level));
  }
  function makeOrder(forceId) {
    let pot;
    if (forceId) pot = POT[forceId];
    else {
      const bag = [];
      availablePotions().forEach((p) => { for (let i = 0; i < 1 + p.tier; i++) bag.push(p); });
      pot = pick(bag);
    }
    const vis = pick(VISITORS.filter((v) => v.min <= S.level));
    return {
      id: uid(), visitor: vis.id, potion: pot.id,
      reward: Math.round(pot.price * rnd(1.1, 1.4)),
      xp: 6 + pot.tier * 6, at: now(),
    };
  }
  function nextVisitDelay() {
    const base = { morning: [18, 35], day: [30, 55], evening: [30, 55], night: [60, 110] }[hourPart()];
    return rnd(base[0], base[1]) * 1000;
  }

  // Клиент подходит к окну, звенит в колокольчик и встаёт в очередь
  function arrive(first) {
    S.queue.push(makeOrder(first ? 'p_wind' : null));
    ui.ring = now() + 3000;
    ringBell();
    haptic();
  }

  // Отдать готовое зелье с полки по заказу
  function giveOrder(id) {
    const o = S.orders.find((x) => x.id === id);
    if (!o) return;
    if (!(S.potions[o.potion] > 0)) { toast(`Нет зелья «${esc(POT[o.potion].name)}» — свари его в котле`); haptic('bad'); return; }
    S.potions[o.potion]--;
    if (!S.potions[o.potion]) delete S.potions[o.potion];
    S.orders = S.orders.filter((x) => x.id !== id);
    addCoins(o.reward);
    S.served++;
    const v = VIS[o.visitor];
    ui.cur = { visitor: v, title: v.name, text: pick(THANKS), coins: o.reward, until: now() + 3800 };
    ui.sel = null;
    coinSound(); haptic('ok');
    addXp(o.xp);
    save(); render();
  }

  /* --- действия --- */
  const A = {};

  A.nav = (el) => {
    if (snake && snake.running) snakeFinish(false); // ушёл из змейки — партия засчитывается
    ui.screen = el.dataset.id; closeModal(); render();
  };
  A.goSnake = () => { snake = null; ui.screen = 'snake'; closeModal(); render(); };
  A.goTop = () => { ui.screen = 'top'; closeModal(); render(); loadTop(); };
  A.topRefresh = () => loadTop();

  // колокольчик: принять заказ у первого клиента в очереди
  A.bell = () => {
    if (!S.queue.length) return;
    if (S.orders.length >= maxOrders()) { toast('📜 Слишком много заказов! Сначала выполни текущие.'); haptic('bad'); return; }
    const o = S.queue.shift();
    S.orders.push(o);
    const v = VIS[o.visitor];
    ui.cur = { visitor: v, title: v.name, text: pick(ASK).replace('{p}', POT[o.potion].name), until: now() + 4800 };
    haptic('ok'); save(); render();
  };

  // полка выдачи: выбрать зелье, затем бумажку (или наоборот)
  A.pickPotion = (el) => {
    const id = el.dataset.id;
    if (!(S.potions[id] > 0)) return;
    if (ui.sel && ui.sel.kind === 'order') {
      const o = S.orders.find((x) => x.id === ui.sel.id);
      if (o && o.potion === id) return giveOrder(o.id);
      toast(`Этому клиенту нужно другое зелье: ${potionIcon(o.potion)} ${esc(POT[o.potion].name)}`); haptic('bad'); return;
    }
    ui.sel = ui.sel && ui.sel.kind === 'potion' && ui.sel.id === id ? null : { kind: 'potion', id };
    haptic(); render();
  };
  A.pickOrder = (el) => {
    const o = S.orders.find((x) => x.id === el.dataset.id);
    if (!o) return;
    if (ui.sel && ui.sel.kind === 'potion') {
      if (ui.sel.id === o.potion) return giveOrder(o.id);
      toast(`Этот заказ просит: ${potionIcon(o.potion)} ${esc(POT[o.potion].name)}`); haptic('bad'); return;
    }
    if (ui.sel && ui.sel.kind === 'order' && ui.sel.id === o.id) { ui.sel = null; render(); return; }
    ui.sel = { kind: 'order', id: o.id };
    if (!(S.potions[o.potion] > 0)) toast(`Нужно: ${potionIcon(o.potion)} ${esc(POT[o.potion].name)}. Зелья пока нет — свари его в котле`);
    haptic(); render();
  };
  A.giveOrder = (el) => { closeModal(); giveOrder(el.dataset.id); };

  // сад
  A.plot = (el) => {
    const i = +el.dataset.i, pl = S.plots[i];
    if (!pl) return openSeeds(i);
    if (pl.ready <= now()) return harvest(i);
    toast(`${plantIcon(pl.p)} ${esc(P[pl.p].name)}: ещё ${fmt(pl.ready - now())}`);
  };
  A.plant = (el) => {
    const i = +el.dataset.i, p = P[el.dataset.id];
    if (S.plots[i] || S.level < p.level || S.coins < p.seed) return;
    S.coins -= p.seed;
    S.plots[i] = { p: p.id, ready: now() + p.grow * 1000 };
    closeModal(); haptic(); save(); render();
  };
  function harvest(i) {
    const pl = S.plots[i]; if (!pl) return;
    S.inv[pl.p] = (S.inv[pl.p] || 0) + 1;
    S.plots[i] = null;
    addXp(2);
    toast(`${plantIcon(pl.p)} +1 ${esc(P[pl.p].name)}`);
    haptic('ok'); save(); render();
  }

  // котёл
  const cauldron = () => S.cauldrons[ui.cauldron] || S.cauldrons[0];
  const vatCount = (c) => Object.values(c.vat).reduce((a, b) => a + b, 0);
  function matchRecipe(vat) {
    const keys = Object.keys(vat).filter((k) => vat[k] > 0);
    if (!keys.length) return null;
    return POTIONS.find((p) => {
      const rk = Object.keys(p.recipe);
      return rk.length === keys.length && rk.every((k) => vat[k] === p.recipe[k]);
    }) || null;
  }
  A.cauldronTab = (el) => { ui.cauldron = +el.dataset.i; render(); };
  A.addvat = (el) => {
    const c = cauldron(), id = el.dataset.id;
    if (c.brewing || vatCount(c) >= VAT_MAX || !(S.inv[id] > 0)) return;
    S.inv[id]--; if (!S.inv[id]) delete S.inv[id];
    c.vat[id] = (c.vat[id] || 0) + 1;
    haptic(); save(); render();
  };
  A.clearvat = () => {
    const c = cauldron(); if (c.brewing) return;
    for (const id in c.vat) S.inv[id] = (S.inv[id] || 0) + c.vat[id];
    c.vat = {}; save(); render();
  };
  A.brew = () => {
    const c = cauldron(); if (c.brewing) return;
    const p = matchRecipe(c.vat);
    if (!p || p.tier > S.up.mastery) return;
    c.brewing = { potion: p.id, ready: now() + brewTime(p.brew) };
    c.vat = {};
    haptic('ok'); save(); render();
  };
  A.collect = () => {
    const c = cauldron();
    if (!c.brewing || c.brewing.ready > now()) return;
    const p = POT[c.brewing.potion];
    S.potions[p.id] = (S.potions[p.id] || 0) + 1;
    c.brewing = null;
    addXp(3 + p.tier * 3);
    toast(`${potionIcon(p.id)} ${esc(p.name)} — лежит на полке в Хижине`);
    haptic('ok'); save(); render();
  };

  // лавка
  A.buyIng = (el) => {
    const id = el.dataset.id, price = ingPrice(id);
    if (S.coins < price || S.level < P[id].level) return;
    S.coins -= price; S.inv[id] = (S.inv[id] || 0) + 1;
    haptic(); save(); render();
  };
  A.upSpeed = () => {
    const c = speedCost(S.up.speed);
    if (S.up.speed >= MAX_SPEED || S.coins < c) return;
    S.coins -= c; S.up.speed++; haptic('ok'); toast('⚡ Котёл кипит быстрее!'); save(); render();
  };
  A.upMastery = () => {
    const n = S.up.mastery + 1, c = MASTERY_COST[n];
    if (!c || S.coins < c) return;
    S.coins -= c; S.up.mastery = n; haptic('ok'); toast('📜 Мастерство ' + n + '! Открыты новые зелья'); save(); render();
  };
  A.buyPlot = () => {
    const c = plotCost(S.plots.length);
    if (S.plots.length >= MAX_PLOTS || S.coins < c) return;
    S.coins -= c; S.plots.push(null); haptic('ok'); toast('🌱 Новая грядка!'); save(); render();
  };
  A.buyCauldron = () => {
    if (S.cauldrons.length >= 2 || S.coins < CAULDRON2_COST) return;
    S.coins -= CAULDRON2_COST; S.cauldrons.push({ vat: {}, brewing: null });
    haptic('ok'); toast('⚗️ Второй котёл установлен!'); save(); render();
  };

  // профиль
  A.rename = () => openName(false);
  A.nameFromTg = () => { const inp = $('#name-input'); if (inp) inp.value = defaultName(); };
  A.saveName = () => {
    const inp = $('#name-input');
    S.name = cleanName(inp ? inp.value : '') || defaultName();
    S.named = true;
    closeModal(); save(true); render(); syncSoon();
    if (!S.intro) setTimeout(openIntro, 300);
  };

  // прочее
  A.orders = () => openOrders();
  A.recipes = () => openRecipes();
  A.close = () => closeModal();
  A.music = () => {
    S.music = !S.music;
    if (S.music) startMusic(); else bgm.pause();
    save(); renderTop();
  };

  /* ==========================================================
     МИНИ-ИГРА «ЗМЕЙКА»
     Яблоко — очки. После каждого яблока с шансом 40% на поле появляется монетка.
     Итог партии: монеты с поля + очки × 0.4 → на счёт игрока.
     ========================================================== */
  let snake = null;
  let snakeSize = 300;

  function freeCell(g) {
    const taken = new Set(g.body.map((c) => c.x + ',' + c.y));
    if (g.apple) taken.add(g.apple.x + ',' + g.apple.y);
    if (g.coin) taken.add(g.coin.x + ',' + g.coin.y);
    const free = [];
    for (let y = 0; y < SNAKE.rows; y++) for (let x = 0; x < SNAKE.cols; x++) if (!taken.has(x + ',' + y)) free.push({ x, y });
    return free.length ? pick(free) : null;
  }
  function snakeNew() {
    const cx = Math.floor(SNAKE.cols / 2), cy = Math.floor(SNAKE.rows / 2);
    const g = {
      body: [{ x: cx, y: cy }, { x: cx - 1, y: cy }, { x: cx - 2, y: cy }], dir: { x: 1, y: 0 }, queue: [],
      apple: null, coin: null, score: 0, apples: 0, coins: 0, ms: SNAKE.startMs,
      running: false, paused: false, timer: null, result: null,
    };
    g.apple = freeCell(g);
    return g;
  }
  function snakeTurn(dx, dy) {
    const g = snake; if (!g || !g.running || g.paused) return;
    const ref = g.queue.length ? g.queue[g.queue.length - 1] : g.dir;
    if ((dx === -ref.x && dy === -ref.y) || (dx === ref.x && dy === ref.y)) return; // назад и «туда же» нельзя
    if (g.queue.length < 2) g.queue.push({ x: dx, y: dy });
  }
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  A.snakeDir = (el) => { const d = DIRS[el.dataset.d]; if (d) snakeTurn(d[0], d[1]); };

  function snakeStep() {
    const g = snake;
    if (!g || !g.running || g.paused) return;
    if (g.queue.length) g.dir = g.queue.shift();
    const head = g.body[0], nx = head.x + g.dir.x, ny = head.y + g.dir.y;
    const eats = !!(g.apple && nx === g.apple.x && ny === g.apple.y);
    const solid = eats ? g.body : g.body.slice(0, -1); // хвост освобождает клетку, если не растём
    if (nx < 0 || ny < 0 || nx >= SNAKE.cols || ny >= SNAKE.rows || solid.some((c) => c.x === nx && c.y === ny)) return snakeFinish(true);
    g.body.unshift({ x: nx, y: ny });
    if (eats) {
      g.score += SNAKE.applePoints; g.apples++;
      g.ms = Math.max(SNAKE.minMs, g.ms - SNAKE.speedUp);
      g.apple = freeCell(g);
      if (!g.coin && Math.random() < SNAKE.coinChance) {
        const c = freeCell(g);
        if (c) g.coin = { x: c.x, y: c.y, until: now() + SNAKE.coinLife };
      }
      eatSound(); haptic();
    } else g.body.pop();
    if (g.coin) {
      if (g.coin.x === nx && g.coin.y === ny) { g.coins++; g.coin = null; coinSound(); haptic('ok'); }
      else if (now() > g.coin.until) g.coin = null;
    }
    if (!g.apple) return snakeFinish(true); // поле заполнено — победа
    snakeHud(); snakeDraw();
  }
  function snakeLoop() {
    const g = snake;
    if (!g || !g.running || g.paused) return;
    snakeStep();
    if (snake === g && g.running && !g.paused) g.timer = setTimeout(snakeLoop, g.ms);
  }
  A.snakeStart = () => {
    if (ui.screen !== 'snake') return;
    clearTimeout(snake && snake.timer);
    snake = snakeNew(); snake.running = true;
    snakeOverlay('none'); snakeHud(); snakeDraw();
    snake.timer = setTimeout(snakeLoop, snake.ms);
    haptic();
  };
  function snakePause(on) {
    const g = snake; if (!g || !g.running) return;
    g.paused = on == null ? !g.paused : on;
    clearTimeout(g.timer);
    if (g.paused) snakeOverlay('pause');
    else { snakeOverlay('none'); g.timer = setTimeout(snakeLoop, g.ms); }
  }
  A.snakePause = () => snakePause();

  function snakeFinish(died) {
    const g = snake;
    if (!g || !g.running) return;
    g.running = false; clearTimeout(g.timer);
    const bonus = Math.round(g.score * SNAKE.scoreRate), reward = bonus + g.coins;
    const record = g.score > S.snake.best;
    addCoins(reward);
    S.snake.games++; S.snake.earned += reward;
    if (record) S.snake.best = g.score;
    g.result = { score: g.score, apples: g.apples, coins: g.coins, bonus, reward, record };
    save(true); renderTop(); syncSoon();
    if (reward) coinSound();
    if (ui.screen === 'snake') { snakeHud(); snakeDraw(); snakeOverlay('over'); }
    else if (reward) toast(`🐍 Змейка: +${reward} 🪙`);
  }

  function snakeHud() {
    const g = snake; if (!g) return;
    const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
    set('#sn-score', g.score); set('#sn-coins', g.coins);
  }
  function snakeOverlay(kind) {
    const ov = $('#snake-ov'); if (!ov) return;
    if (kind === 'none') { ov.classList.add('hide'); ov.innerHTML = ''; return; }
    ov.classList.remove('hide');
    if (kind === 'start') ov.innerHTML = `<h3>Змейка</h3>
      <div class="snake-rules">🍎 Яблоко: +${SNAKE.applePoints} очков<br>
      🪙 После яблока с шансом ${Math.round(SNAKE.coinChance * 100)}% появляется монетка — успей её съесть<br>
      🏁 В конце: очки × ${SNAKE.scoreRate} тоже превращаются в монеты<br>
      Управление: свайп по полю или кнопки</div>
      <button class="btn gold wide" data-act="snakeStart">Начать</button>`;
    else if (kind === 'pause') ov.innerHTML = `<h3>Пауза</h3><button class="btn gold wide" data-act="snakePause">Продолжить</button>`;
    else if (kind === 'over') {
      const r = snake.result;
      ov.innerHTML = `<h3>Игра окончена</h3>
        <div class="snake-rules">🍎 Яблок: ${r.apples} · очков: <b>${r.score}</b><br>
        🪙 Монеток съедено: ${r.coins}<br>
        📈 За счёт: ${r.score} × ${SNAKE.scoreRate} = ${r.bonus}<br>
        <b class="snake-total">Итого: +${r.reward} 🪙</b>${r.record ? '<br>🏆 Новый рекорд!' : ''}</div>
        <button class="btn gold wide" data-act="snakeStart">Ещё раз</button>
        <button class="btn wide" data-act="nav" data-id="games">Выйти</button>`;
    }
  }

  function snakeDraw() {
    const cv = $('#snake-cv'), g = snake;
    if (!cv || !g) return;
    let c = null;
    try { c = cv.getContext('2d'); } catch (e) {}
    if (!c) return;
    const n = SNAKE.cols, cell = snakeSize / n, dpr = window.devicePixelRatio || 1;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (let y = 0; y < SNAKE.rows; y++) for (let x = 0; x < n; x++) {
      c.fillStyle = (x + y) % 2 ? '#150f1b' : '#1a1322';
      c.fillRect(x * cell, y * cell, cell, cell);
    }
    g.body.forEach((b, i) => {
      const t = i / Math.max(1, g.body.length - 1);
      c.fillStyle = i === 0 ? '#a6e8a2' : `rgb(${Math.round(100 - 40 * t)},${Math.round(190 - 70 * t)},${Math.round(110 - 30 * t)})`;
      c.fillRect(b.x * cell + 1, b.y * cell + 1, cell - 2, cell - 2);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(b.x * cell + 1, (b.y + 1) * cell - 4, cell - 2, 3);
    });
    // два глаза чуть впереди центра головы, по бокам от направления движения
    const h = g.body[0], fx = g.dir.x, fy = g.dir.y, es = cell * .16;
    const ox = h.x * cell + cell / 2 + fx * cell * .15, oy = h.y * cell + cell / 2 + fy * cell * .15;
    c.fillStyle = '#10080f';
    [1, -1].forEach((sg) => c.fillRect(ox - fy * sg * cell * .2 - es / 2, oy + fx * sg * cell * .2 - es / 2, es, es));
    c.font = `${Math.floor(cell * .82)}px serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (g.apple) c.fillText('🍎', (g.apple.x + .5) * cell, (g.apple.y + .55) * cell);
    if (g.coin && !(g.coin.until - now() < 2500 && Math.floor(now() / 180) % 2)) c.fillText('🪙', (g.coin.x + .5) * cell, (g.coin.y + .55) * cell);
  }

  function snakeMount() {
    const cv = $('#snake-cv'), board = $('#snake-board');
    if (!cv || !board) return;
    const avail = (elScreen.clientWidth || 360) - 28;
    snakeSize = Math.max(SNAKE.cols * 10, Math.floor(Math.min(avail, 380) / SNAKE.cols) * SNAKE.cols);
    const dpr = window.devicePixelRatio || 1;
    cv.width = cv.height = Math.round(snakeSize * dpr);
    cv.style.width = cv.style.height = snakeSize + 'px';
    if (!snake || (!snake.running && !snake.result)) snake = snakeNew();
    // свайпы по полю
    let sx = 0, sy = 0;
    board.addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    board.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
      if (Math.abs(dx) > Math.abs(dy)) snakeTurn(dx > 0 ? 1 : -1, 0); else snakeTurn(0, dy > 0 ? 1 : -1);
      sx = t.clientX; sy = t.clientY;
    }, { passive: false });
    snakeHud(); snakeDraw();
    snakeOverlay(snake.running ? (snake.paused ? 'pause' : 'none') : snake.result ? 'over' : 'start');
  }

  /* ==========================================================
     ТОП ИГРОКОВ
     Игра хранит прогресс у самого игрока (Telegram CloudStorage), общей базы там нет.
     Для топа игрок отправляет свой уровень на сервер (Cloudflare Worker + база D1, см. README),
     а сервер сам проверяет подпись Telegram, чтобы нельзя было писать данные за другого человека.
     ========================================================== */
  const hasInit = () => !!(TG && TG.initData);
  async function apiCall(path, body) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
    try {
      const r = await fetch(API_URL.replace(/\/+$/, '') + path, body
        ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal }
        : { signal: ctl.signal });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || 'HTTP ' + r.status);
      return j;
    } finally { clearTimeout(to); }
  }
  const profileSig = () => [S.name, S.level, S.xp, S.served, S.snake.best].join('|');
  let lastSig = '', syncTimer = null;
  function syncSoon() { if (API_URL && hasInit()) { clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), 4000); } }
  async function syncNow(force) {
    if (!API_URL || !hasInit() || !S || (!force && profileSig() === lastSig)) return null;
    const sig = profileSig();
    try {
      const j = await apiCall('/api/sync', { initData: TG.initData, name: S.name, level: S.level, xp: S.xp, served: S.served, snake: S.snake.best });
      lastSig = sig; return j;
    } catch (e) { return null; }
  }
  async function loadTop() {
    if (!API_URL) return;
    ui.top.status = 'loading'; if (ui.screen === 'top') render();
    try {
      const j = hasInit()
        ? await apiCall('/api/sync', { initData: TG.initData, name: S.name, level: S.level, xp: S.xp, served: S.served, snake: S.snake.best })
        : await apiCall('/api/top');
      if (hasInit()) lastSig = profileSig();
      ui.top = { status: 'ok', rows: j.top || [], rank: j.rank || null, total: j.total || 0 };
    } catch (e) { ui.top = { status: 'error', rows: [], rank: null, total: 0 }; }
    if (ui.screen === 'top') render();
  }

  /* ==========================================================
     РЕНДЕР
     ========================================================== */
  const elScreen = $('#screen'), elTop = $('#topbar'), elNav = $('#nav');
  const modalRoot = $('#modal-root'), toastRoot = $('#toast-root');

  // msg — html (все подставляемые имена экранируются через esc())
  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.innerHTML = msg;
    toastRoot.appendChild(t);
    setTimeout(() => t.remove(), 2700);
  }

  function renderTop() {
    const need = xpNeed(S.level);
    elTop.innerHTML = `
      <div class="chip coins">🪙 <span>${num(S.coins)}</span></div>
      <div class="lvl">
        <div class="row"><span><span class="pname" data-act="rename" title="Сменить имя">${esc(S.name)}</span> · Ур. ${S.level}</span><span>${S.xp}/${need}</span></div>
        <div class="xpbar"><i style="width:${Math.min(100, S.xp / need * 100)}%"></i></div>
        ${S.queue.length ? `<button class="btn bell ${ui.ring > now() ? 'ring' : ''}" data-act="bell">🔔 Принять<span class="badge">${S.queue.length}</span></button>` : ''}
      </div>
      <button class="btn icon-btn" data-act="music" title="Музыка" ${musicBroken ? 'style="display:none"' : ''}>${S.music ? '🔊' : '🔇'}</button>`;
  }
  function renderNav() {
    const items = [['hut', '🏚️', 'Хижина'], ['garden', '🌿', 'Сад'], ['lab', '⚗️', 'Котёл'], ['shop', '🪙', 'Лавка'], ['games', '🐍', 'Игры']];
    elNav.innerHTML = items.map(([id, ic, nm]) =>
      `<button class="btn nav-btn ${ui.screen === id || (id === 'games' && (ui.screen === 'snake' || ui.screen === 'top')) ? 'active' : ''}" data-act="nav" data-id="${id}"><b>${ic}</b>${nm}</button>`).join('');
  }

  function hutHtml() {
    const cur = ui.cur && ui.cur.until > now() ? ui.cur : null;
    const waiting = !cur && S.queue.length ? VIS[S.queue[0].visitor] : null;
    const shown = cur ? cur.visitor : waiting;
    const key = shown ? shown.id + (cur ? ':c' : ':w') : '';
    const anim = key !== ui.lastShown; ui.lastShown = key;
    const behind = S.queue.slice(cur ? 0 : 1).map((o) => `<span>${visitorIcon(o.visitor)}</span>`).join('');

    const selPotion = ui.sel && ui.sel.kind === 'potion' ? ui.sel.id : null;
    const selOrder = ui.sel && ui.sel.kind === 'order' ? S.orders.find((x) => x.id === ui.sel.id) : null;

    const papers = S.orders.map((o) => {
      const have = S.potions[o.potion] > 0;
      const cls = [have ? 'ready' : '', selOrder && selOrder.id === o.id ? 'sel' : '', selPotion === o.potion ? 'match' : ''].join(' ');
      return `<div class="paper ${cls}" data-act="pickOrder" data-id="${o.id}">
        <span class="pe">${potionIcon(o.potion)}</span>${esc(POT[o.potion].name)}<span class="pr">🪙 ${o.reward}</span></div>`;
    }).join('');

    const shelfItems = Object.entries(S.potions).filter(([, n]) => n > 0).map(([id, n]) =>
      `<button class="sitem ${selPotion === id ? 'sel' : ''} ${selOrder && selOrder.potion === id ? 'match' : ''}" data-act="pickPotion" data-id="${id}" title="${esc(POT[id].name)}">${potionIcon(id)}<small>×${n}</small></button>`).join('');
    let help = 'Свари зелье в котле — оно появится на этой полке';
    if (selPotion) help = `Выбрано: ${POT[selPotion].name}. Теперь нажми на бумажку с этим заказом`;
    else if (selOrder) help = `Заказ: ${POT[selOrder.potion].name}. Выбери это зелье на полке`;
    else if (shelfItems) help = 'Нажми на зелье, затем на бумажку с заказом';

    const R = winRect(), mode = WIN ? (WIN.hole ? 'hole' : 'opaque') : 'none';
    const pos = (r) => `left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%`;
    const bubble = cur
      ? `<b>${esc(cur.title)}</b>${esc(cur.text)}${cur.coins ? ` <b style="display:inline;font-family:inherit;color:#6a4a10">+${cur.coins} 🪙</b>` : ''}`
      : waiting ? `<b>${esc(waiting.name)}</b>🔔 Динь-динь! Есть дело…` : '';

    return `
    <div class="hut">
      <div class="stage m-${mode}">
        <div class="stage-bg"></div>
        ${WIN ? `<img class="stage-img" src="${WIN.url}" alt="" draggable="false">` : ''}
        <div class="sky" style="${pos(R)}">
          <div class="stars"></div><div class="orb sun"></div><div class="orb moon"></div><div class="hills"></div>
          <div class="visitor ${shown ? 'in' : ''} ${shown && anim ? 'anim' : ''}">${shown ? visitorIcon(shown.id) : ''}</div>
          ${behind ? `<div class="queue-row" title="В очереди">${behind}</div>` : ''}
        </div>
        <div class="win-frame" style="${pos(R)}"></div>
        <div class="tint"></div>
        <div class="bubble ${shown ? 'show' : ''}" style="left:${R.x + 3}%;top:${Math.max(0, R.y - 3)}%;width:${Math.max(30, R.w - 6)}%">${bubble}</div>
        <div class="papers" style="left:${R.x}%;top:${R.y + R.h + 1.5}%;width:${R.w}%">${papers}</div>
      </div>
      <div class="hut-hint"><span class="hut-part">${PART_NAME[hourPart()]}</span> · ${S.queue.length ? 'жми 🔔' : S.orders.length ? 'заказы на раме' : 'ждём гостей…'}</div>
      <button class="btn orders-btn" data-act="orders">📜 Заказы<span class="badge">${S.orders.length}</span></button>
      <div class="shelf">
        <div class="shelf-title">${esc(help)}</div>
        <div class="shelf-row">${shelfItems || '<span class="shelf-empty">полка пуста</span>'}</div>
      </div>
    </div>`;
  }

  function gardenHtml() {
    const cells = S.plots.map((pl, i) => {
      if (!pl) return `<button class="plot empty" data-act="plot" data-i="${i}"><span class="pi">＋</span><span class="pt">посадить</span></button>`;
      const p = P[pl.p], ready = pl.ready <= now();
      if (ready) return `<button class="plot ready" data-act="plot" data-i="${i}"><span class="pi">${plantIcon(p.id)}</span><span class="pt">Собрать!</span></button>`;
      const total = p.grow * 1000;
      return `<button class="plot growing" data-act="plot" data-i="${i}"><span class="pi">${plantIcon(p.id)}</span>
        <div class="pbar"><i data-bar data-from="${pl.ready - total}" data-to="${pl.ready}"></i></div>
        <span class="pt" data-t="${pl.ready}">${fmt(pl.ready - now())}</span></button>`;
    }).join('');
    return `<div class="garden screen-pad">
      <h2 class="screen-title">Сад теней</h2>
      <div class="plots">${cells}</div>
      <div class="parch muted">Растения растут в реальном времени, даже когда ты ушёл. В сумке они появляются только после сбора урожая.${S.plots.length < MAX_PLOTS ? ' Новые грядки — в Лавке.' : ''}</div>
    </div>`;
  }

  function labHtml() {
    const c = cauldron();
    const tabs = S.cauldrons.length > 1 ? `<div class="tabs">${S.cauldrons.map((_, i) =>
      `<button class="btn small ${i === ui.cauldron ? 'gold' : ''}" data-act="cauldronTab" data-i="${i}">Котёл ${i + 1}</button>`).join('')}</div>` : '';
    const stock = Object.entries(S.potions).map(([id, n]) => `${potionIcon(id)} ${esc(POT[id].name)} ×${n}`).join(' · ');

    let body = '';
    if (c.brewing) {
      const p = POT[c.brewing.potion], total = brewTime(p.brew);
      const done = c.brewing.ready <= now();
      body = `
        <div class="status ok">${potionIcon(p.id)} Варится: <b>${esc(p.name)}</b></div>
        ${done ? '' : `<div class="pbar" style="margin:0 auto 6px;width:70%"><i data-bar data-from="${c.brewing.ready - total}" data-to="${c.brewing.ready}"></i></div>
        <div class="status" data-t="${c.brewing.ready}">${fmt(c.brewing.ready - now())}</div>`}
        <button class="btn gold wide ${done ? '' : 'off'}" data-act="collect">${done ? '🧪 Забрать зелье на полку' : '⏳ Варится…'}</button>`;
    } else {
      const total = vatCount(c);
      const flat = Object.entries(c.vat).flatMap(([id, n]) => Array(n).fill(id));
      const slots = Array.from({ length: VAT_MAX }, (_, i) =>
        flat[i] ? `<div class="slot full">${plantIcon(flat[i])}</div>` : '<div class="slot"></div>').join('');
      const m = matchRecipe(c.vat);
      let st = 'Положи ингредиенты в котёл', cls = '';
      if (total) {
        if (m && m.tier <= S.up.mastery) { st = `Получится: ${potionIcon(m.id)} ${esc(m.name)}`; cls = 'ok'; }
        else if (m) { st = `Нужно Мастерство ${m.tier} (Лавка)`; cls = 'bad'; }
        else { st = 'Эти ингредиенты не складываются в зелье'; cls = 'bad'; }
      }
      const invBtns = Object.entries(S.inv).filter(([, n]) => n > 0).map(([id, n]) =>
        `<button class="btn" data-act="addvat" data-id="${id}"><span>${plantIcon(id)}</span>${esc(P[id].name)} ×${n}</button>`).join('')
        || '<div class="muted" style="padding:8px;text-align:center">Нет ингредиентов — вырасти их в Саду или купи в Лавке</div>';
      const ok = m && m.tier <= S.up.mastery;
      body = `
        <div class="vat">${slots}</div>
        <div class="status ${cls}">${st}</div>
        <div style="display:flex;gap:4px">
          <button class="btn red ${total ? '' : 'off'}" style="flex:1" data-act="clearvat">🗑 Очистить</button>
          <button class="btn green ${ok ? '' : 'off'}" style="flex:2" data-act="brew">🔥 Варить${ok ? ` (${fmt(brewTime(m.brew))})` : ''}</button>
        </div>
        <h3 style="margin:14px 0 6px;font-size:17px;text-align:center">Ингредиенты</h3>
        <div class="inv">${invBtns}</div>`;
    }

    return `<div class="lab screen-pad">
      <h2 class="screen-title">Алхимический котёл</h2>
      ${tabs}
      <div class="cauldron ${c.brewing ? 'busy' : ''}">
        ${c.brewing ? `<div class="brew-ico">${potionIcon(c.brewing.potion)}</div>` : ''}
        <div class="bubbles">${c.brewing ? '◦ ○ ◦' : ''}</div>
        <div class="pot"></div><div class="rim"></div><div class="brew"></div><div class="fire">🔥</div>
      </div>
      ${body}
      <button class="btn wide" style="margin-top:12px" data-act="recipes">📖 Книга рецептов</button>
      <div class="parch muted">${stock ? 'На полке в Хижине: ' + stock : 'Готовые зелья появляются на полке в Хижине — оттуда ты отдаёшь их клиентам.'}</div>
    </div>`;
  }

  function shopHtml() {
    const sp = S.up.speed, ms = S.up.mastery;
    const nextMs = MASTERY_COST[ms + 1];
    const ups = [];
    ups.push(`<div class="parch item"><div class="ico">⚡</div><div class="meta"><b>Скорость готовки</b>
      <small>Ур. ${sp}/${MAX_SPEED} · −10% ко времени варки за уровень</small></div>
      ${sp >= MAX_SPEED ? '<span class="muted">МАКС</span>' : `<button class="btn small gold ${S.coins >= speedCost(sp) ? '' : 'off'}" data-act="upSpeed">🪙 ${num(speedCost(sp))}</button>`}</div>`);
    ups.push(`<div class="parch item"><div class="ico">📜</div><div class="meta"><b>Мастерство (сложность зелий)</b>
      <small>Ур. ${ms}/${MAX_MASTERY} · открывает новые рецепты</small></div>
      ${nextMs ? `<button class="btn small gold ${S.coins >= nextMs ? '' : 'off'}" data-act="upMastery">🪙 ${num(nextMs)}</button>` : '<span class="muted">МАКС</span>'}</div>`);
    if (S.plots.length < MAX_PLOTS) ups.push(`<div class="parch item"><div class="ico">🌱</div><div class="meta"><b>Новая грядка</b>
      <small>Сейчас ${S.plots.length} из ${MAX_PLOTS}</small></div>
      <button class="btn small gold ${S.coins >= plotCost(S.plots.length) ? '' : 'off'}" data-act="buyPlot">🪙 ${num(plotCost(S.plots.length))}</button></div>`);
    if (S.cauldrons.length < 2) ups.push(`<div class="parch item"><div class="ico">⚗️</div><div class="meta"><b>Второй котёл</b>
      <small>Вари два зелья одновременно</small></div>
      <button class="btn small gold ${S.coins >= CAULDRON2_COST ? '' : 'off'}" data-act="buyCauldron">🪙 ${num(CAULDRON2_COST)}</button></div>`);

    const ings = PLANTS.map((p) => {
      if (p.level > S.level) return `<div class="parch item" style="opacity:.5"><div class="ico">🔒</div><div class="meta"><b>???</b><small>Откроется на уровне ${p.level}</small></div></div>`;
      const pr = ingPrice(p.id);
      return `<div class="parch item"><div class="ico">${plantIcon(p.id)}</div><div class="meta"><b>${esc(p.name)}</b>
        <small>${esc(p.desc)} В запасе: ${S.inv[p.id] || 0}</small></div>
        <button class="btn small ${S.coins >= pr ? '' : 'off'}" data-act="buyIng" data-id="${p.id}">🪙 ${pr}</button></div>`;
    }).join('');

    return `<div class="shop screen-pad">
      <h2 class="screen-title">Лавка</h2>
      <h3 style="text-align:center;margin:0 0 4px">Улучшения</h3>${ups.join('')}
      <h3 style="text-align:center;margin:16px 0 4px">Ингредиенты</h3>
      <div class="parch muted">Дороже, чем вырастить самому — зато мгновенно. Семена для грядок покупаются при посадке.</div>
      ${ings}
    </div>`;
  }

  function gamesHtml() {
    return `<div class="games screen-pad">
      <h2 class="screen-title">Игры</h2>
      <div class="parch item"><div class="ico">🐍</div><div class="meta"><b>Змейка</b>
        <small>Рекорд: ${S.snake.best} · сыграно: ${S.snake.games} · заработано: ${num(S.snake.earned)} 🪙</small>
        <small>Яблоки — очки, монетки на поле, очки × ${SNAKE.scoreRate} в награду</small></div>
        <button class="btn small gold" data-act="goSnake">Играть</button></div>
      <div class="parch item"><div class="ico">🏆</div><div class="meta"><b>Топ игроков</b>
        <small>Лучшие алхимики по уровню</small></div>
        <button class="btn small" data-act="goTop">Смотреть</button></div>
    </div>`;
  }
  function snakeHtml() {
    const dp = (d, ch) => `<button class="btn dp ${d}" data-act="snakeDir" data-d="${d}">${ch}</button>`;
    return `<div class="snake-screen screen-pad">
      <h2 class="screen-title">Змейка</h2>
      <div class="snake-hud"><span>Очки <b id="sn-score">0</b></span><span>🪙 на поле <b id="sn-coins">0</b></span><span>Рекорд <b>${S.snake.best}</b></span>
        <button class="btn small" data-act="snakePause" title="Пауза">⏸</button></div>
      <div class="snake-board" id="snake-board"><canvas id="snake-cv"></canvas><div class="snake-ov" id="snake-ov"></div></div>
      <div class="dpad">${dp('up', '▲')}${dp('left', '◀')}${dp('down', '▼')}${dp('right', '▶')}</div>
      <button class="btn wide" data-act="nav" data-id="games">← Назад</button>
    </div>`;
  }
  function topHtml() {
    const t = ui.top;
    let body;
    if (!API_URL) body = `<div class="parch">🔌 Таблица лидеров ещё не подключена. Чтобы включить её, укажите адрес воркера в <b>API_URL</b> (начало <b>js/game.js</b>) и подключите базу D1 — шаги в README.</div>`;
    else if (t.status === 'loading' || t.status === 'idle') body = '<div class="parch" style="text-align:center">Читаю свитки…</div>';
    else if (t.status === 'error') body = '<div class="parch">Не удалось загрузить топ. Проверь соединение и попробуй ещё раз.</div><button class="btn wide" data-act="topRefresh">Повторить</button>';
    else {
      const medal = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}.`;
      const rows = t.rows.map((r, i) => `<div class="parch toprow ${r.me ? 'me' : ''}">
        <span class="tr-pos">${medal(i)}</span><span class="tr-name">${esc(r.name)}${r.me ? ' (ты)' : ''}</span>
        <span class="tr-lvl">Ур. ${r.level}</span>${r.snake ? `<span class="tr-snk">🐍 ${r.snake}</span>` : ''}</div>`).join('');
      const me = hasInit()
        ? (t.rank ? `<div class="parch" style="text-align:center">Твоё место: <b>${t.rank}</b> из ${t.total}</div>` : '')
        : '<div class="parch muted" style="text-align:center">Открой игру через Telegram, чтобы попасть в таблицу.</div>';
      body = me + (rows || '<div class="parch" style="text-align:center">Пока здесь никого нет. Стань первым!</div>') +
        '<button class="btn wide" data-act="topRefresh">⟳ Обновить</button>';
    }
    return `<div class="toppage screen-pad"><h2 class="screen-title">Топ игроков</h2>${body}
      <button class="btn wide" data-act="nav" data-id="games">← Назад</button></div>`;
  }

  function render() {
    if (!S) return;
    renderTop(); renderNav();
    // пока идёт партия, поле змейки не пересоздаём (его не должны сбрасывать таймеры и гости)
    if (ui.screen === 'snake' && snake && snake.running) return;
    const html = { hut: hutHtml, garden: gardenHtml, lab: labHtml, shop: shopHtml, games: gamesHtml, snake: snakeHtml, top: topHtml }[ui.screen]();
    const keep = elScreen.scrollTop;
    elScreen.innerHTML = html;
    elScreen.scrollTop = keep;
    elScreen.classList.toggle('with-bell', ui.screen !== 'hut' && S.queue.length > 0); // место под колокольчик
    if (ui.screen === 'hut') { layoutStage(); applySky(); }
    if (ui.screen === 'snake') snakeMount();
    tick(true);
  }

  /* ---------- модальные окна ---------- */
  function openModal(html) {
    modalRoot.innerHTML = `<div class="modal-back" data-act="backdrop"><div class="modal">${html}</div></div>`;
  }
  function closeModal() { modalRoot.innerHTML = ''; ui.lockModal = false; }

  function openSeeds(i) {
    const rows = PLANTS.map((p) => {
      if (p.level > S.level) return `<div class="parch item" style="opacity:.5"><div class="ico">🔒</div><div class="meta"><b>???</b><small>Откроется на уровне ${p.level}</small></div></div>`;
      const can = S.coins >= p.seed;
      return `<div class="parch item"><div class="ico">${plantIcon(p.id)}</div><div class="meta"><b>${esc(p.name)}</b>
        <small>Растёт ${fmt(p.grow * 1000)} · ${esc(p.desc)}</small></div>
        <button class="btn small green ${can ? '' : 'off'}" data-act="plant" data-i="${i}" data-id="${p.id}">🪙 ${p.seed}</button></div>`;
    }).join('');
    openModal(`<h3>Что посадить?</h3>${rows}<button class="btn wide" data-act="close">Закрыть</button>`);
  }

  const recipeLine = (p) => Object.entries(p.recipe).map(([id, n]) => `${plantIcon(id)}×${n}`).join(' + ');

  function openOrders() {
    const rows = S.orders.map((o) => {
      const p = POT[o.potion], v = VIS[o.visitor], have = S.potions[o.potion] > 0;
      return `<div class="parch item"><div class="ico">${potionIcon(p.id)}</div><div class="meta"><b>${esc(p.name)}</b>
        <small>${icon('visitors', v.id)} ${esc(v.name)} · ${recipeLine(p)}</small>
        <small>${have ? '✅ Зелье на полке' : `Варка: ${fmt(brewTime(p.brew))}`}</small></div>
        <div>${have ? `<button class="btn small green" data-act="giveOrder" data-id="${o.id}">Отдать</button>` : ''}<div class="cost" style="text-align:right">🪙 ${o.reward}</div></div></div>`;
    }).join('') || '<div class="parch" style="text-align:center">Заказов нет. Подожди гостей у окна.</div>';
    openModal(`<h3>Заказы</h3>${rows}<button class="btn wide" data-act="close">Закрыть</button>`);
  }
  function openRecipes() {
    const rows = POTIONS.map((p) => {
      if (p.tier > S.up.mastery) return `<div class="parch item" style="opacity:.55"><div class="ico">🔒</div><div class="meta"><b>${esc(p.name)}</b>
        <small>Нужно Мастерство ${p.tier}</small></div></div>`;
      return `<div class="parch item"><div class="ico">${potionIcon(p.id)}</div><div class="meta"><b>${esc(p.name)}</b>
        <small>${recipeLine(p)} · варка ${fmt(brewTime(p.brew))}</small><small><i>${esc(p.desc)}</i></small></div>
        <div class="cost">🪙 ${p.price}</div></div>`;
    }).join('');
    openModal(`<h3>Книга рецептов</h3>${rows}<button class="btn wide" data-act="close">Закрыть</button>`);
  }
  function openName(first) {
    ui.lockModal = !!first;
    openModal(`<h3>${first ? 'Как тебя зовут, алхимик?' : 'Сменить имя'}</h3>
      <div class="parch">Под этим именем тебя будут знать гости лавки. Прогресс у каждого игрока свой.
        <input id="name-input" class="name-input" maxlength="${MAX_NAME}" value="${esc(S.name)}" autocomplete="off" placeholder="Твоё имя">
        ${tgUser ? `<button class="btn small wide" data-act="nameFromTg">Взять из Telegram: ${esc(defaultName())}</button>` : ''}</div>
      <button class="btn gold wide" data-act="saveName">Подтвердить</button>
      ${first ? '' : '<button class="btn wide" data-act="close">Отмена</button>'}`);
  }
  function openIntro() {
    openModal(`<h3>Добро пожаловать, ${esc(S.name)}</h3>
      <div class="parch">Ты — хозяин хижины алхимика на краю проклятого леса. Гости подходят к окну и звонят в колокольчик. Нажми 🔔 сверху — заказ примут, а он повиснет бумажкой на раме. Если гостей много, они ждут в очереди.<br><br>
      1. 🌿 <b>Сад</b> — посади ингредиенты и подожди (время настоящее). Пока они не выросли, в сумке их нет.<br>
      2. ⚗️ <b>Котёл</b> — сложи ингредиенты по рецепту и вари зелье. Готовое попадает на полку в Хижине.<br>
      3. 🏚️ <b>Хижина</b> — нажми на зелье на полке, затем на бумажку с этим заказом — и клиент заплатит.<br>
      4. 🪙 <b>Лавка</b> — улучшай скорость, мастерство и грядки.<br><br>
      Первый гость уже ждёт у окна — нажми 🔔. Ему нужен Эликсир Рваного Ветра. Чтобы его сварить, нужны 2 корня шиповника и 1 мох — купи семена в Саду.</div>
      <button class="btn gold wide" data-act="close">Начать</button>`);
    S.intro = true; save();
  }

  /* ---------- периодическое обновление ---------- */
  function tick(initial) {
    if (!S) return;
    const t = now();
    let needRender = false;

    // таймеры и полосы
    $$('[data-t]').forEach((el) => {
      const end = +el.dataset.t, left = end - t;
      if (left <= 0) { if (!initial) needRender = true; el.textContent = 'Готово'; }
      else el.textContent = fmt(left);
    });
    $$('[data-bar]').forEach((el) => {
      const a = +el.dataset.from, b = +el.dataset.to;
      el.style.width = Math.max(0, Math.min(100, (t - a) / (b - a) * 100)) + '%';
    });

    if (initial) return;

    if (ui.screen === 'hut') applySky();

    // гость ушёл
    if (ui.cur && ui.cur.until <= t) { ui.cur = null; if (ui.screen === 'hut') needRender = true; }

    // новые клиенты подходят к окну и встают в очередь (заказ сам не принимается)
    if (t >= S.nextVisit) {
      if (S.queue.length < MAX_QUEUE) { arrive(false); needRender = true; save(); S.nextVisit = t + nextVisitDelay(); }
      else S.nextVisit = t + 15000;
    }
    if (needRender) render();
  }

  /* ---------- события ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'backdrop') { if (e.target === el && !ui.lockModal) closeModal(); return; }
    if (A[act]) { startMusic(); A[act](el); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target && e.target.id === 'name-input') A.saveName();
    if (ui.screen === 'snake' && snake && snake.running) {
      const k = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' }[e.key];
      if (k) { e.preventDefault(); snakeTurn(DIRS[k][0], DIRS[k][1]); }
      else if (e.key === ' ') { e.preventDefault(); snakePause(); }
    }
  });
  window.addEventListener('resize', layoutStage);
  try { if (TG && TG.onEvent) TG.onEvent('viewportChanged', layoutStage); } catch (e) {}

  /* ---------- звуки (синтез, без файлов) ---------- */
  let actx = null;
  function tone(freqs, off, len, vol, type) {
    const t = actx.currentTime + off;
    freqs.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol / (i + 1), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(actx.destination);
      o.start(t); o.stop(t + len + 0.05);
    });
  }
  function audio() {
    if (!S || !S.music) return false;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      return true;
    } catch (e) { return false; }
  }
  function ringBell() { if (audio()) { try { tone([660, 1822, 3564], 0, 1.2, 0.2); tone([660, 1822, 3564], 0.32, 1.2, 0.2); } catch (e) {} } }
  function eatSound() { if (audio()) { try { tone([520], 0, 0.1, 0.09, 'square'); } catch (e) {} } }
  function coinSound() { if (audio()) { try { tone([1318], 0, 0.25, 0.15, 'square'); tone([1760], 0.09, 0.4, 0.15, 'square'); } catch (e) {} } }

  /* ==========================================================
     МУЗЫКА
     ========================================================== */
  const bgm = $('#bgm');
  let musicBroken = true; // станет false, когда файл найден
  bgm.volume = 0.22;      // приглушённо
  bgm.addEventListener('error', () => { musicBroken = true; if (S) renderTop(); });
  async function findMusic() {
    for (const e of ['mp3', 'ogg', 'm4a', 'wav', 'opus', 'aac', 'flac', 'MP3']) {
      const u = 'assets/music.' + e;
      try { const r = await fetch(u, { method: 'HEAD' }); if (r.ok) { bgm.src = u; musicBroken = false; return; } } catch (err) {}
    }
  }
  function startMusic() {
    if (!S || !S.music || musicBroken || !bgm.paused) return;
    const p = bgm.play(); if (p && p.catch) p.catch(() => {});
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { bgm.pause(); snakePause(true); save(true); }
    else if (S && S.music) startMusic();
  });
  window.addEventListener('pagehide', () => save(true));

  /* ==========================================================
     ЗАПУСК
     ========================================================== */
  async function boot() {
    tgInit();
    const fill = $('#loader-fill'), hint = $('#loader-hint'), loader = $('#loader');
    const logo = $('#loader-logo'), title = $('#loader-title');
    let prog = 0;
    const bump = (v) => { prog = Math.max(prog, v); fill.style.width = prog + '%'; };
    const crawl = setInterval(() => bump(Math.min(90, prog + 4)), 150);

    const t0 = now();
    // всё ищется в любом формате: logo.*, hijina.*, window.*, спрайты, музыка
    const logoP = findImage('assets/logo').then((u) => {
      if (u) { logo.src = u; logo.hidden = false; title.hidden = true; } else title.hidden = false;
    });
    const bgP = findImage('assets/hijina').then((u) => {
      if (u) loader.style.background =
        `linear-gradient(rgba(0,0,0,.30),rgba(0,0,0,.62)), url("${u}") center/cover no-repeat, radial-gradient(circle at 50% 30%,#2e1c3a,#0d0a10 70%)`;
    });
    const winP = findImage('assets/window').then((u) => (u ? analyzeWindow(u) : null)).then((w) => { WIN = w; });
    const spritesP = loadSprites();
    const musicP = findMusic();
    const fonts = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    const all = Promise.all([logoP, bgP, winP, spritesP, musicP, fonts]);
    const timeout = new Promise((r) => setTimeout(r, 4500));

    S = await loadState();
    await Promise.race([all, timeout]);
    if (logo.hidden && title.hidden) title.hidden = false;
    all.then(() => { if (S) render(); }); // если что-то подгрузилось позже — перерисуем
    const wait = Math.max(0, 1800 - (now() - t0));
    await new Promise((r) => setTimeout(r, wait));

    clearInterval(crawl); bump(100);

    // «Пока тебя не было»: у окна собрались гости
    const away = now() - (S.savedAt || now());
    if (S.intro && away > 60000) {
      const n = Math.min(2, Math.floor(away / 90000));
      for (let i = 0; i < n && S.queue.length < MAX_QUEUE; i++) S.queue.push(makeOrder());
      if (n) setTimeout(() => toast('🔔 Пока тебя не было, у окна собрались гости'), 1200);
    }
    if (S.nextVisit < now()) S.nextVisit = now() + 3000;

    hint.textContent = 'Коснитесь, чтобы войти';
    loader.classList.add('ready');
    render();

    const enter = () => {
      loader.removeEventListener('pointerdown', enter);
      loader.classList.add('hide');
      setTimeout(() => loader.remove(), 800);
      startMusic();
      if (!S.intro && !S.queue.length && !S.orders.length) {
        arrive(true);
        S.nextVisit = now() + nextVisitDelay() * 1.5;
      }
      render();
      if (!S.named) setTimeout(() => openName(true), 400);
      else if (!S.intro) setTimeout(openIntro, 500);
    };
    loader.addEventListener('pointerdown', enter);

    setInterval(() => tick(false), 500);
    setInterval(() => save(false), 8000);
    setInterval(() => save(true), 30000);
    setInterval(() => syncNow(), 60000);
    syncSoon();
  }

  // хуки для отладки/тестов
  window.__ELIX__ = {
    get S() { return S; }, get WIN() { return WIN; }, get snake() { return snake; }, snakeStep, snakeFinish, SNAKE, loadTop, syncNow, ui, A, IMG, render, tick, applySky, giveOrder,
    POTIONS, PLANTS, matchRecipe, skyAt, gameHour, boot, KEY,
  };

  boot();
})();
