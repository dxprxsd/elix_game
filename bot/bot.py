"""
Elix — запасной вариант бота на Python (aiogram 3).
Нужен постоянно работающий компьютер/сервер. Если используешь Cloudflare Worker — этот файл не нужен.

Запуск:
    pip install -r requirements.txt
    export BOT_TOKEN="123456:ABC..."
    export WEBAPP_URL="https://YOUR_NAME.github.io/elix"
    python bot.py
"""
import asyncio
import os

from aiogram import Bot, Dispatcher
from aiogram.filters import Command, CommandStart
from aiogram.types import (
    BotCommand,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    MenuButtonWebApp,
    Message,
    WebAppInfo,
)

BOT_TOKEN = os.environ["BOT_TOKEN"]
WEBAPP_URL = os.environ["WEBAPP_URL"].rstrip("/")

dp = Dispatcher()

WELCOME = (
    "🕯 <b>Elix</b> — лавка тёмного алхимика\n\n"
    "Выращивай ядовитые травы, вари зелья и обслуживай странных гостей: "
    "ведьм, рыцарей и даже драконов.\n\n"
    "Нажми кнопку ниже, чтобы войти в хижину."
)


def play_kb() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text="⚗️ Открыть лавку Elix", web_app=WebAppInfo(url=WEBAPP_URL))]]
    )


@dp.message(CommandStart())
@dp.message(Command("play"))
async def start(message: Message, bot: Bot) -> None:
    for ext in ("jpeg", "jpg", "png", "webp"):
        try:
            await message.answer_photo(
                photo=f"{WEBAPP_URL}/assets/hijina.{ext}",
                caption=WELCOME,
                parse_mode="HTML",
                reply_markup=play_kb(),
            )
            return
        except Exception:
            continue
    await message.answer(WELCOME, parse_mode="HTML", reply_markup=play_kb())


@dp.message(Command("help"))
async def help_cmd(message: Message) -> None:
    await message.answer(
        "<b>Как играть</b>\n"
        "🌿 Сад — сажай ингредиенты (время настоящее)\n"
        "⚗️ Котёл — вари зелья по рецептам\n"
        "🏚 Хижина — гости делают заказы и платят монетами\n"
        "🪙 Лавка — улучшения и покупка ингредиентов",
        parse_mode="HTML",
        reply_markup=play_kb(),
    )


async def main() -> None:
    bot = Bot(BOT_TOKEN)
    await bot.set_chat_menu_button(
        menu_button=MenuButtonWebApp(text="Играть", web_app=WebAppInfo(url=WEBAPP_URL))
    )
    await bot.set_my_commands(
        [
            BotCommand(command="start", description="Открыть лавку Elix"),
            BotCommand(command="play", description="Играть"),
            BotCommand(command="help", description="Как играть"),
        ]
    )
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
