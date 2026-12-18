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
     СОСТОЯНИЕ И СОХРАНЕНИЕ
     ========================================================== */
  const KEY = 'elix_save_v1';
  let S = null;

  function defState() {
    return {
      v: 1,
      coins: 30, xp: 0, level: 1,
      plots: Array(START_PLOTS).fill(null),       // null | {p, ready}
      inv: { thorn_root: 2, gravemoss: 1 },        // ингредиенты
      potions: {},                                 // готовые зелья
      cauldrons: [{ vat: {}, brewing: null }],     // brewing: {potion, ready}
      orders: [],
      up: { speed: 0, mastery: 1 },
      nextVisit: now() + 2500,
      savedAt: now(),
      served: 0,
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
        TG.CloudStorage.getItem(KEY, (err, val) => {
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
    const cands = [local, cloud].map((x) => { try { return x ? JSON.parse(x) : null; } catch (e) { return null; } }).filter(Boolean);
    cands.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    return cands[0] ? migrate(cands[0]) : defState();
  }
  function save(toCloud) {
    if (!S) return;
    S.savedAt = now();
    const j = JSON.stringify(S);
    try { localStorage.setItem(KEY, j); } catch (e) {}
    if (toCloud && cloudOK && j.length < 4000) {
      try { TG.CloudStorage.setItem(KEY, j, () => {}); } catch (e) {}
    }
  }

  /* ==========================================================
     ЛОГИКА
     ========================================================== */
  const ui = { screen: 'hut', cauldron: 0, cur: null, status: null };

  function hourPart() {
    const h = new Date().getHours();
    if (h >= 6 && h < 11) return 'morning';
    if (h >= 11 && h < 18) return 'day';
    if (h >= 18 && h < 23) return 'evening';
    return 'night';
  }
  const PART_NAME = { morning: 'Утро', day: 'День', evening: 'Вечер', night: 'Ночь' };

  function addCoins(n) { S.coins += n; }
  function addXp(n) {
    S.xp += n;
    let ups = [];
    while (S.xp >= xpNeed(S.level)) {
      S.xp -= xpNeed(S.level);
      S.level++;
      ups.push(S.level);
      const newPlants = PLANTS.filter((p) => p.level === S.level).map((p) => p.emoji + ' ' + p.name);
      toast(`⭐ Уровень ${S.level}!` + (newPlants.length ? ' Открыто: ' + newPlants.join(', ') : ''));
      haptic('ok');
    }
    return ups;
  }

  function availablePotions() {
    return POTIONS.filter((p) => p.tier <= S.up.mastery &&
      Object.keys(p.recipe).every((id) => P[id].level <= S.level));
  }
  function makeOrder(forceId) {
    const avail = availablePotions();
    let pot;
    if (forceId) pot = POT[forceId];
    else {
      const bag = [];
      avail.forEach((p) => { for (let i = 0; i < 1 + p.tier; i++) bag.push(p); });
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

  function spawnVisit(first) {
    const order = makeOrder(first ? 'p_wind' : null);
    const v = VIS[order.visitor];
    const text = pick(ASK).replace('{p}', POT[order.potion].name);
    S.orders.push(order);
    ui.cur = { visitor: v, title: v.name, text, until: now() + 4800 };
    haptic();
  }
  function tryDeliver() {
    const o = S.orders.find((x) => (S.potions[x.potion] || 0) > 0);
    if (!o) return false;
    S.potions[o.potion]--;
    if (!S.potions[o.potion]) delete S.potions[o.potion];
    S.orders = S.orders.filter((x) => x.id !== o.id);
    addCoins(o.reward);
    S.served++;
    const v = VIS[o.visitor];
    ui.cur = { visitor: v, title: v.name, text: pick(THANKS), coins: o.reward, until: now() + 3800 };
    addXp(o.xp);
    haptic('ok');
    return true;
  }

  /* --- действия --- */
  const A = {};

  A.nav = (el) => { ui.screen = el.dataset.id; ui.status = null; closeModal(); render(); };

  // сад
  A.plot = (el) => {
    const i = +el.dataset.i, pl = S.plots[i];
    if (!pl) return openSeeds(i);
    if (pl.ready <= now()) return harvest(i);
    toast(`${P[pl.p].emoji} ${P[pl.p].name}: ещё ${fmt(pl.ready - now())}`);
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
    const n = 1 + (Math.random() < 0.35 ? 1 : 0);
    S.inv[pl.p] = (S.inv[pl.p] || 0) + n;
    S.plots[i] = null;
    addXp(2);
    toast(`${P[pl.p].emoji} +${n} ${P[pl.p].name}`);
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
    toast(`${p.emoji} Готово: ${p.name}`);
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
     РЕНДЕР
     ========================================================== */
  const elScreen = $('#screen'), elTop = $('#topbar'), elNav = $('#nav');
  const modalRoot = $('#modal-root'), toastRoot = $('#toast-root');

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    toastRoot.appendChild(t);
    setTimeout(() => t.remove(), 2700);
  }

  function renderTop() {
    const need = xpNeed(S.level);
    elTop.innerHTML = `
      <div class="chip coins">🪙 <span>${num(S.coins)}</span></div>
      <div class="lvl">
        <div class="row"><span>Ур. ${S.level}</span><span>${S.xp}/${need}</span></div>
        <div class="xpbar"><i style="width:${Math.min(100, S.xp / need * 100)}%"></i></div>
      </div>
      <button class="btn icon-btn" data-act="music" title="Музыка" ${musicBroken ? 'style="display:none"' : ''}>${S.music ? '🔊' : '🔇'}</button>`;
  }
  function renderNav() {
    const items = [['hut', '🏚️', 'Хижина'], ['garden', '🌿', 'Сад'], ['lab', '⚗️', 'Котёл'], ['shop', '🪙', 'Лавка']];
    elNav.innerHTML = items.map(([id, ic, nm]) =>
      `<button class="btn nav-btn ${ui.screen === id ? 'active' : ''}" data-act="nav" data-id="${id}"><b>${ic}</b>${nm}</button>`).join('');
  }

  function visitorImg(v) {
    return `<img src="assets/visitors/${v.id}.png" alt="" onerror="this.outerHTML='${v.emoji}'">`;
  }

  // Иконки зелий и растений: если PNG по ID найден — показываем его,
  // если файла нет или он не загрузился — автоматически возвращаем эмодзи.
  function assetImg(folder, item, size = 36) {
    return `<img class="asset-icon" src="assets/${folder}/${item.id}.png" alt=""
      style="width:${size}px;height:${size}px;object-fit:contain;vertical-align:middle;display:inline-block"
      onerror="this.outerHTML='${item.emoji}'">`;
  }
  const potionImg = (p, size = 36) => assetImg('potions', p, size);
  const plantImg = (p, size = 36) => assetImg('plants', p, size);

  function hutHtml() {
    const part = hourPart();
    const cur = ui.cur && ui.cur.until > now() ? ui.cur : null;
    const papers = S.orders.map((o) => {
      const p = POT[o.potion];
      const have = (S.potions[o.potion] || 0) > 0;
      return `<div class="paper ${have ? 'ready' : ''}" data-act="orders">
        <span class="pe">${potionImg(p, 30)}</span>${esc(p.name)}<span class="pr">🪙 ${o.reward}</span></div>`;
    }).join('');
    const shelf = Object.entries(S.potions).map(([id, n]) => `<span title="${esc(POT[id].name)}">${potionImg(POT[id], 28)}<small style="font-size:11px">×${n}</small></span>`).join('') || '<span style="opacity:.35;font-size:13px;align-self:center">полка пуста</span>';
    const cnt = S.orders.length;
    return `
    <div class="hut">
      <div class="window">
        <div class="view sky-${part}">
          <div class="stars"></div><div class="orb"></div><div class="hills"></div><div class="trees"></div>
          <div class="visitor ${cur ? 'in' : ''}">${cur ? visitorImg(cur.visitor) : ''}</div>
        </div>
        <div class="bubble ${cur ? 'show' : ''}">${cur ? `<b>${esc(cur.title)}</b>${esc(cur.text)}${cur.coins ? ` <b style="display:inline;color:#6a4a10">+${cur.coins} 🪙</b>` : ''}` : ''}</div>
        <div class="glass"></div>
      </div>
      <div class="papers">${papers}</div>
      <div class="candle" style="left:5%">🕯️</div><div class="candle" style="right:5%">🕯️</div>
      <div class="shelf">${shelf}</div>
      <div class="hut-hint">${PART_NAME[part]} · ${cnt ? 'нажми на бумажку' : 'ждём гостей…'}</div>
      <button class="btn orders-btn" data-act="orders">📜 Заказы<span class="badge">${cnt}</span></button>
    </div>`;
  }

  function gardenHtml() {
    const cells = S.plots.map((pl, i) => {
      if (!pl) return `<button class="plot empty" data-act="plot" data-i="${i}"><span class="pi">＋</span><span class="pt">посадить</span></button>`;
      const p = P[pl.p], ready = pl.ready <= now();
      if (ready) return `<button class="plot ready" data-act="plot" data-i="${i}"><span class="pi">${plantImg(p, 38)}</span><span class="pt">Собрать!</span></button>`;
      const total = p.grow * 1000;
      return `<button class="plot growing" data-act="plot" data-i="${i}"><span class="pi">${plantImg(p, 38)}</span>
        <div class="pbar"><i data-bar data-from="${pl.ready - total}" data-to="${pl.ready}"></i></div>
        <span class="pt" data-t="${pl.ready}">${fmt(pl.ready - now())}</span></button>`;
    }).join('');
    return `<div class="garden screen-pad">
      <h2 class="screen-title">Сад теней</h2>
      <div class="plots">${cells}</div>
      <div class="parch muted">Растения растут в реальном времени, даже когда ты ушёл. Иногда урожай даёт двойную порцию.${S.plots.length < MAX_PLOTS ? ' Новые грядки — в Лавке.' : ''}</div>
    </div>`;
  }

  function labHtml() {
    const c = cauldron();
    const tabs = S.cauldrons.length > 1 ? `<div class="tabs">${S.cauldrons.map((_, i) =>
      `<button class="btn small ${i === ui.cauldron ? 'gold' : ''}" data-act="cauldronTab" data-i="${i}">Котёл ${i + 1}</button>`).join('')}</div>` : '';
    const stock = Object.entries(S.potions).map(([id, n]) => `${potionImg(POT[id], 26)} ${esc(POT[id].name)} ×${n}`).join(' · ');

    let body = '';
    if (c.brewing) {
      const p = POT[c.brewing.potion], total = brewTime(p.brew);
      const done = c.brewing.ready <= now();
      body = `
        <div class="status ok">${potionImg(p, 30)} Варится: <b>${esc(p.name)}</b></div>
        ${done ? '' : `<div class="pbar" style="margin:0 auto 6px;width:70%"><i data-bar data-from="${c.brewing.ready - total}" data-to="${c.brewing.ready}"></i></div>
        <div class="status" data-t="${c.brewing.ready}">${fmt(c.brewing.ready - now())}</div>`}
        <button class="btn gold wide ${done ? '' : 'off'}" data-act="collect">${done ? '🧪 Забрать зелье' : '⏳ Варится…'}</button>`;
    } else {
      const total = vatCount(c);
      const slots = Array.from({ length: VAT_MAX }, (_, i) => {
        const flat = Object.entries(c.vat).flatMap(([id, n]) => Array(n).fill(id));
        return flat[i] ? `<div class="slot full">${plantImg(P[flat[i]], 28)}</div>` : '<div class="slot"></div>';
      }).join('');
      const m = matchRecipe(c.vat);
      let st = 'Положи ингредиенты в котёл', cls = '';
      if (total) {
        if (m && m.tier <= S.up.mastery) { st = `Получится: ${potionImg(m, 28)} ${esc(m.name)}`; cls = 'ok'; }
        else if (m) { st = `Нужно Мастерство ${m.tier} (Лавка)`; cls = 'bad'; }
        else { st = 'Эти ингредиенты не складываются в зелье'; cls = 'bad'; }
      }
      const invBtns = Object.entries(S.inv).filter(([, n]) => n > 0).map(([id, n]) =>
        `<button class="btn" data-act="addvat" data-id="${id}"><span>${plantImg(P[id], 28)}</span>${esc(P[id].name)} ×${n}</button>`).join('')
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
        <div class="bubbles">${c.brewing ? '◦ ○ ◦' : ''}</div>
        <div class="pot"></div><div class="rim"></div><div class="brew"></div><div class="fire">🔥</div>
      </div>
      ${body}
      <button class="btn wide" style="margin-top:12px" data-act="recipes">📖 Книга рецептов</button>
      <div class="parch muted">${stock ? 'Готовые зелья: ' + stock : 'Готовых зелий пока нет. Клиенты заберут зелье сами, как только оно появится на полке.'}</div>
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
      return `<div class="parch item"><div class="ico">${plantImg(p, 42)}</div><div class="meta"><b>${esc(p.name)}</b>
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

  function render() {
    if (!S) return;
    renderTop(); renderNav();
    const html = { hut: hutHtml, garden: gardenHtml, lab: labHtml, shop: shopHtml }[ui.screen]();
    const keep = elScreen.scrollTop;
    elScreen.innerHTML = html;
    elScreen.scrollTop = keep;
    tick(true);
  }

  /* ---------- модальные окна ---------- */
  function openModal(html) {
    modalRoot.innerHTML = `<div class="modal-back" data-act="backdrop"><div class="modal">${html}</div></div>`;
  }
  function closeModal() { modalRoot.innerHTML = ''; }

  function openSeeds(i) {
    const rows = PLANTS.map((p) => {
      const locked = p.level > S.level;
      if (locked) return `<div class="parch item" style="opacity:.5"><div class="ico">🔒</div><div class="meta"><b>???</b><small>Откроется на уровне ${p.level}</small></div></div>`;
      const can = S.coins >= p.seed;
      return `<div class="parch item"><div class="ico">${plantImg(p, 42)}</div><div class="meta"><b>${esc(p.name)}</b>
        <small>Растёт ${fmt(p.grow * 1000)} · ${esc(p.desc)}</small></div>
        <button class="btn small green ${can ? '' : 'off'}" data-act="plant" data-i="${i}" data-id="${p.id}">🪙 ${p.seed}</button></div>`;
    }).join('');
    openModal(`<h3>Что посадить?</h3>${rows}<button class="btn wide" data-act="close">Закрыть</button>`);
  }

  function recipeLine(p) {
    return Object.entries(p.recipe).map(([id, n]) => `${plantImg(P[id], 22)}×${n}`).join(' + ');
  }
  function openOrders() {
    const rows = S.orders.map((o) => {
      const p = POT[o.potion], v = VIS[o.visitor], have = (S.potions[o.potion] || 0) > 0;
      return `<div class="parch item"><div class="ico">${potionImg(p, 42)}</div><div class="meta"><b>${esc(p.name)}</b>
        <small>${v.emoji} ${esc(v.name)} · ${recipeLine(p)}</small>
        <small>${have ? '✅ Зелье готово — гость скоро заберёт' : `Варка: ${fmt(brewTime(p.brew))}`}</small></div>
        <div class="cost">🪙 ${o.reward}</div></div>`;
    }).join('') || '<div class="parch" style="text-align:center">Заказов нет. Подожди гостей у окна.</div>';
    openModal(`<h3>Заказы</h3>${rows}<button class="btn wide" data-act="close">Закрыть</button>`);
  }
  function openRecipes() {
    const rows = POTIONS.map((p) => {
      if (p.tier > S.up.mastery) return `<div class="parch item" style="opacity:.55"><div class="ico">🔒</div><div class="meta"><b>${esc(p.name)}</b>
        <small>Нужно Мастерство ${p.tier}</small></div></div>`;
      return `<div class="parch item"><div class="ico">${potionImg(p, 42)}</div><div class="meta"><b>${esc(p.name)}</b>
        <small>${recipeLine(p)} · варка ${fmt(brewTime(p.brew))}</small><small><i>${esc(p.desc)}</i></small></div>
        <div class="cost">🪙 ${p.price}</div></div>`;
    }).join('');
    openModal(`<h3>Книга рецептов</h3>${rows}<button class="btn wide" data-act="close">Закрыть</button>`);
  }
  function openIntro() {
    openModal(`<h3>Добро пожаловать в Elix</h3>
      <div class="parch">Ты — хозяин хижины алхимика на краю проклятого леса. Гости стучатся в окно и оставляют заказы.<br><br>
      1. 🌿 <b>Сад</b> — посади ингредиенты и подожди (время настоящее).<br>
      2. ⚗️ <b>Котёл</b> — сложи ингредиенты по рецепту и вари зелье.<br>
      3. 🏚️ <b>Хижина</b> — готовое зелье заберёт гость и заплатит монетами.<br>
      4. 🪙 <b>Лавка</b> — улучшай скорость, мастерство и грядки.<br><br>
      Первый заказ — Эликсир Рваного Ветра. Ингредиенты уже в сумке!</div>
      <button class="btn gold wide" data-act="close">Начать</button>`);
    S.intro = true; save();
  }

  /* ---------- периодическое обновление ---------- */
  let doneFlags = new Set();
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

    // гость ушёл
    if (ui.cur && ui.cur.until <= t) { ui.cur = null; if (ui.screen === 'hut') needRender = true; }

    // доставка / новые гости
    if (!ui.cur) {
      if (tryDeliver()) { needRender = true; save(); }
      else if (t >= S.nextVisit) {
        if (S.orders.length < maxOrders()) { spawnVisit(false); needRender = true; save(); }
        S.nextVisit = t + (S.orders.length < maxOrders() ? nextVisitDelay() : 15000);
      }
    }
    if (needRender) render();
  }

  /* ---------- события ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'backdrop') { if (e.target === el) closeModal(); return; }
    if (A[act]) { startMusic(); A[act](el); }
  });

  /* ==========================================================
     МУЗЫКА
     ========================================================== */
  const bgm = $('#bgm');
  let musicBroken = false;
  bgm.volume = 0.22; // приглушённо
  bgm.addEventListener('error', () => { musicBroken = true; if (S) renderTop(); });
  function startMusic() {
    if (!S || !S.music || musicBroken || !bgm.paused) return;
    const p = bgm.play(); if (p && p.catch) p.catch(() => {});
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { bgm.pause(); save(true); }
    else if (S && S.music) startMusic();
  });
  window.addEventListener('pagehide', () => save(true));

  /* ==========================================================
     ЗАПУСК
     ========================================================== */
  async function boot() {
    tgInit();
    const fill = $('#loader-fill'), hint = $('#loader-hint'), loader = $('#loader');
    let prog = 0;
    const bump = (v) => { prog = Math.max(prog, v); fill.style.width = prog + '%'; };
    const crawl = setInterval(() => bump(Math.min(90, prog + 4)), 150);

    const t0 = now();
    const img = new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = 'assets/hijina.jpeg'; });
    const fonts = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    const timeout = new Promise((r) => setTimeout(r, 4000));

    S = await loadState();
    await Promise.race([Promise.all([img, fonts]), timeout]);
    const wait = Math.max(0, 1800 - (now() - t0));
    await new Promise((r) => setTimeout(r, wait));

    clearInterval(crawl); bump(100);

    // «Пока тебя не было»: гости оставили записки
    const away = now() - (S.savedAt || now());
    if (S.intro && away > 60000) {
      const n = Math.min(2, Math.floor(away / 90000));
      for (let i = 0; i < n && S.orders.length < maxOrders(); i++) S.orders.push(makeOrder());
      if (n) setTimeout(() => toast('📜 Пока тебя не было, гости оставили заказы'), 1200);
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
      if (!S.intro) {
        spawnVisit(true); render();
        S.nextVisit = now() + nextVisitDelay() * 1.5;
        setTimeout(openIntro, 500);
      }
    };
    loader.addEventListener('pointerdown', enter);

    setInterval(() => tick(false), 500);
    setInterval(() => save(false), 8000);
    setInterval(() => save(true), 30000);
  }

  // хуки для отладки/тестов
  window.__ELIX__ = { get S() { return S; }, ui, A, render, tick, POTIONS, PLANTS, matchRecipe, boot };

  boot();
})();
