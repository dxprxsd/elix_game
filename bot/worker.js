/**
 * Elix — Telegram-бот на Cloudflare Workers (бесплатно, работает 24/7).
 *
 * Переменные окружения (Settings → Variables):
 *   BOT_TOKEN       — токен от @BotFather            (Secret)
 *   WEBHOOK_SECRET  — любая длинная случайная строка  (Secret)
 *   WEBAPP_URL      — адрес игры, например https://username.github.io/elix  (без / на конце)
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
  return new Response(JSON.stringify(out, null, 2), { headers: { 'content-type': 'application/json' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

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
