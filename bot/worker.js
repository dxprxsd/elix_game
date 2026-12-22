/**
 * Elix — Telegram-бот на Cloudflare Workers (бесплатно, работает 24/7).
 *
 * Переменные окружения (Settings → Variables):
 *   BOT_TOKEN       — токен от @BotFather            (Secret)
 *   WEBHOOK_SECRET  — любая длинная случайная строка  (Secret)
 *   WEBAPP_URL      — адрес игры, например https://username.github.io/elix  (без / на конце)
 *   DB              — привязка базы Cloudflare D1 (для «Топа игроков», необязательно, см. README)
 *
 * После деплоя один раз открой в браузере:
 *   https://<твой-воркер>.workers.dev/setup?key=<WEBHOOK_SECRET>
 * Это подключит webhook, кнопку «Играть» в меню бота и команды.
 */

const API = (token, method) => `https://api.telegram.org/bot${token}/${method}`;

async function tg(env, method, body) {
  const r = await fetch(API(env.BOT_TOKEN, method), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return r.json();
}

const playKeyboard = (env) => ({
  inline_keyboard: [[{ text: '⚗️ Открыть лавку Elix', web_app: { url: env.WEBAPP_URL } }]],
});

const WELCOME =
  '🕯 <b>Elix</b> — лавка тёмного алхимика\n\n' +
  'Выращивай ядовитые травы, вари зелья и обслуживай странных гостей: ведьм, рыцарей и даже драконов.\n\n' +
  'Нажми кнопку ниже, чтобы войти в хижину.';

async function handleMessage(env, msg) {
  const chatId = msg.chat.id;
  const text = (msg.text || '').trim();

  if (text.startsWith('/help')) {
    return tg(env, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text:
        '<b>Как играть</b>\n' +
        '🌿 Сад — сажай ингредиенты (время настоящее)\n' +
        '⚗️ Котёл — вари зелья по рецептам\n' +
        '🏚 Хижина — гости делают заказы и платят монетами\n' +
        '🪙 Лавка — улучшения и покупка ингредиентов\n\n' +
        'Прогресс сохраняется автоматически и доступен на любом устройстве с твоим Telegram.',
      reply_markup: playKeyboard(env),
    });
  }

  // /start, /play и любое другое сообщение: пробуем картинку в разных форматах
  for (const ext of ['jpeg', 'jpg', 'png', 'webp']) {
    const photo = await tg(env, 'sendPhoto', {
      chat_id: chatId,
      photo: `${env.WEBAPP_URL}/assets/hijina.${ext}`,
      caption: WELCOME,
      parse_mode: 'HTML',
      reply_markup: playKeyboard(env),
    });
    if (photo.ok) return photo;
  }
  // картинки нет — обычное сообщение
  return tg(env, 'sendMessage', {
    chat_id: chatId,
    text: WELCOME,
    parse_mode: 'HTML',
    reply_markup: playKeyboard(env),
  });
}

/* ==========================================================
   ТОП ИГРОКОВ: API + база Cloudflare D1
   POST /api/sync  — игра присылает профиль; сервер проверяет подпись Telegram,
                     записывает/обновляет игрока и возвращает топ и место игрока
   GET  /api/top   — публичный топ (без подписи)
   Сервер не доверяет id из запроса: id берётся только из проверенной подписи initData.
   ========================================================== */
const TOP_LIMIT = 30;
const INIT_MAX_AGE = 3 * 24 * 3600; // подпись Telegram считается свежей 3 суток

const allowedOrigin = (env) => { try { return new URL(env.WEBAPP_URL).origin; } catch (e) { return '*'; } };
const corsHeaders = (env) => ({
  'Access-Control-Allow-Origin': allowedOrigin(env),
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
});
const json = (env, data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...corsHeaders(env) } });

const cleanName = (s) => String(s || '').replace(/[<>\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const clampInt = (v, min, max) => Math.min(max, Math.max(min, Math.floor(Number(v) || 0)));

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// Проверка подписи Telegram Mini App (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app)
async function verifyInitData(initData, token, now = Date.now()) {
  if (!initData || typeof initData !== 'string' || initData.length > 4096 || !token) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const dataCheck = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const enc = new TextEncoder();
  const hmac = async (keyBytes, data) => {
    const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
  };
  const secret = await hmac(enc.encode('WebAppData'), token);
  const sig = [...(await hmac(secret, dataCheck))].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (!safeEqual(sig, hash)) return null;
  const authDate = Number(params.get('auth_date'));
  if (!authDate || now / 1000 - authDate > INIT_MAX_AGE) return null;
  try {
    const user = JSON.parse(params.get('user'));
    return user && Number.isInteger(user.id) ? user : null;
  } catch (e) { return null; }
}

let schemaReady = false;
async function ensureSchema(env) {
  if (schemaReady) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY, name TEXT NOT NULL, level INTEGER NOT NULL DEFAULT 1, xp INTEGER NOT NULL DEFAULT 0, served INTEGER NOT NULL DEFAULT 0, snake_best INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL)').run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_players_rank ON players (level DESC, xp DESC, served DESC)').run();
  schemaReady = true;
}

async function readTop(env, meId) {
  const list = await env.DB.prepare('SELECT id, name, level, snake_best FROM players ORDER BY level DESC, xp DESC, served DESC, updated_at ASC LIMIT ?').bind(TOP_LIMIT).all();
  const total = await env.DB.prepare('SELECT COUNT(*) AS n FROM players').first();
  return {
    top: (list.results || []).map((r) => ({ name: r.name, level: r.level, snake: r.snake_best, me: meId != null && r.id === meId })),
    total: total ? total.n : 0,
  };
}

async function handleApi(request, env, url) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(env) });
  if (!env.DB) return json(env, { ok: false, error: 'no_db' }, 503);
  try {
    await ensureSchema(env);

    if (url.pathname === '/api/top' && request.method === 'GET') {
      return json(env, { ok: true, ...(await readTop(env, null)) });
    }

    if (url.pathname === '/api/sync' && request.method === 'POST') {
      const text = await request.text();
      if (text.length > 8192) return json(env, { ok: false, error: 'too_big' }, 413);
      let body;
      try { body = JSON.parse(text); } catch (e) { return json(env, { ok: false, error: 'bad_json' }, 400); }
      const user = await verifyInitData(body.initData, env.BOT_TOKEN);
      if (!user) return json(env, { ok: false, error: 'auth' }, 401);

      const name = cleanName(body.name) || cleanName(user.first_name) || 'Алхимик';
      const level = clampInt(body.level, 1, 200), xp = clampInt(body.xp, 0, 10000000);
      const served = clampInt(body.served, 0, 10000000), snake = clampInt(body.snake, 0, 1000000);

      // Уровень и опыт только растут: пустое сохранение на новом устройстве не сбросит игрока в топе
      const better = 'excluded.level > players.level OR (excluded.level = players.level AND excluded.xp >= players.xp)';
      await env.DB.prepare(
        'INSERT INTO players (id, name, level, xp, served, snake_best, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ' +
        'ON CONFLICT(id) DO UPDATE SET name = excluded.name, ' +
        `level = CASE WHEN ${better} THEN excluded.level ELSE players.level END, ` +
        `xp = CASE WHEN ${better} THEN excluded.xp ELSE players.xp END, ` +
        'served = MAX(players.served, excluded.served), snake_best = MAX(players.snake_best, excluded.snake_best), updated_at = excluded.updated_at'
      ).bind(user.id, name, level, xp, served, snake, Math.floor(Date.now() / 1000)).run();

      const me = await env.DB.prepare('SELECT level, xp, served FROM players WHERE id = ?').bind(user.id).first();
      const rank = await env.DB.prepare(
        'SELECT COUNT(*) + 1 AS r FROM players WHERE level > ? OR (level = ? AND (xp > ? OR (xp = ? AND served > ?)))'
      ).bind(me.level, me.level, me.xp, me.xp, me.served).first();
      return json(env, { ok: true, rank: rank.r, ...(await readTop(env, user.id)) });
    }
    return json(env, { ok: false, error: 'not_found' }, 404);
  } catch (e) {
    return json(env, { ok: false, error: 'server' }, 500);
  }
}

async function setup(env, origin) {
  const out = {};
  out.webhook = await tg(env, 'setWebhook', {
    url: origin + '/',
    secret_token: env.WEBHOOK_SECRET,
    allowed_updates: ['message'],
    drop_pending_updates: true,
  });
  out.menu = await tg(env, 'setChatMenuButton', {
    menu_button: { type: 'web_app', text: 'Играть', web_app: { url: env.WEBAPP_URL } },
  });
  out.commands = await tg(env, 'setMyCommands', {
    commands: [
      { command: 'start', description: 'Открыть лавку Elix' },
      { command: 'play', description: 'Играть' },
      { command: 'help', description: 'Как играть' },
    ],
  });
  out.description = await tg(env, 'setMyDescription', {
    description: 'Elix — тёмная алхимия. Выращивай травы, вари зелья, обслуживай странных гостей.',
  });
  if (env.DB) {
    try { await ensureSchema(env); out.db = { ok: true }; } catch (e) { out.db = { ok: false, error: String(e) }; }
  } else out.db = { ok: false, error: 'база D1 не привязана (переменная DB) — топ игроков отключён' };
  return new Response(JSON.stringify(out, null, 2), { headers: { 'content-type': 'application/json' } });
}

export { verifyInitData };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) return handleApi(request, env, url);

    if (request.method === 'GET') {
      if (url.pathname === '/setup') {
        if (!env.WEBHOOK_SECRET || url.searchParams.get('key') !== env.WEBHOOK_SECRET) {
          return new Response('forbidden', { status: 403 });
        }
        return setup(env, url.origin);
      }
      return new Response('Elix bot is alive 🕯');
    }

    if (request.method !== 'POST') return new Response('ok');

    if (request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) {
      return new Response('forbidden', { status: 403 });
    }

    let update;
    try { update = await request.json(); } catch (e) { return new Response('bad request', { status: 400 }); }

    if (update.message && update.message.chat && update.message.chat.type === 'private') {
      try { await handleMessage(env, update.message); } catch (e) { /* не роняем webhook */ }
    }
    return new Response('ok');
  },
};
