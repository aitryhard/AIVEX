import re

from models import ChatRequest

DEMO_NOTE = (
    "\n\n---\n"
    "_Демо-режим: этот ответ собран локально, без обращения к AI. "
    "Вставьте ключ OpenRouter в Настройках → AI, чтобы общаться с настоящей моделью._"
)


def _has_cyrillic(text: str) -> bool:
    return bool(re.search(r"[а-яА-ЯёЁ]", text))


def _pick(text: str, *keys: str) -> bool:
    lower = text.lower()
    return any(key in lower for key in keys)


def _code_example(text: str) -> str:
    lower = text.lower()
    if _pick(lower, "фибонач", "fibonacci"):
        return (
            "```python\n"
            "def fibonacci(n: int) -> list[int]:\n"
            "    result = []\n"
            "    a, b = 0, 1\n"
            "    for _ in range(n):\n"
            "        result.append(a)\n"
            "        a, b = b, a + b\n"
            "    return result\n\n"
            "print(fibonacci(10))  # [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]\n"
            "```"
        )
    if _pick(lower, "факториал", "factorial"):
        return (
            "```python\n"
            "def factorial(n: int) -> int:\n"
            "    if n < 0:\n"
            "        raise ValueError(\"n must be >= 0\")\n"
            "    return 1 if n < 2 else n * factorial(n - 1)\n\n"
            "print(factorial(5))  # 120\n"
            "```"
        )
    if _pick(lower, "сортиров", "sort"):
        return (
            "```python\n"
            "items = [\"banana\", \"apple\", \"cherry\"]\n"
            "items.sort(key=len)\n"
            "print(items)  # ['apple', 'banana', 'cherry']\n"
            "```"
        )
    return (
        "```ts\n"
        "// Переворот строки без встроенных методов\n"
        "function reverse(value: string): string {\n"
        "  let result = \"\";\n"
        "  for (let i = value.length - 1; i >= 0; i--) {\n"
        "    result += value[i];\n"
        "  }\n"
        "  return result;\n"
        "}\n\n"
        "console.log(reverse(\"Aivex\")); // \"xeviA\"\n"
        "```"
    )


def build_demo_response(payload: ChatRequest) -> str:
    text = (payload.text or "").strip()
    lower = text.lower()
    cyrillic = _has_cyrillic(text) or not text

    if payload.images:
        count = len(payload.images)
        unit = "изображение" if count == 1 else "изображения"
        return (
            f"Получил {count} {unit}.\n\n"
            "**В демо-режиме** анализ картинок недоступен: для этого нужен ключ OpenRouter "
            "и модель с поддержкой vision (например, GPT-4o).\n\n"
            "Что можно сделать прямо сейчас:\n"
            "- открыть **Настройки → AI** и вставить ключ;\n"
            "- выбрать модель **GPT-4o**;\n"
            "- отправить изображение повторно."
            + DEMO_NOTE
        )

    if not text:
        return (
            "Напишите вопрос — и я покажу, как выглядит интерфейс Aivex.\n\n"
            "В демо-режиме ответы генерируются локально, поэтому можно спокойно "
            "проверить темы, профили, Markdown и работу интерфейса."
            + DEMO_NOTE
        )

    if _pick(lower, "привет", "здравств", "hello", "hi", "hey"):
        return (
            "Привет! Я **Aivex** — локальный AI-ассистент для Windows.\n\n"
            "Сейчас вы видите **демо-режим**. Здесь работают:\n"
            "- чат и Markdown с подсветкой кода;\n"
            "- профили (Quick, Detailed, Tutor, Code) и свои промпты;\n"
            "- 9 тем и редактор цветов;\n"
            "- Screen Peek, изображения и аудио (при наличии компонентов).\n\n"
            "Чтобы включить настоящую модель, откройте **Настройки → AI** и вставьте "
            "ключ OpenRouter."
            + DEMO_NOTE
        )

    if _pick(lower, "что ты умеешь", "возможност", "help", "помощь", "умеешь", "features"):
        return (
            "### Что умеет Aivex\n\n"
            "| Возможность | Демо | С ключом |\n"
            "|---|---|---|\n"
            "| Чат с AI | локальные ответы | любая модель OpenRouter |\n"
            "| Профили и промпты | ✅ | ✅ |\n"
            "| Темы и кастомизация | ✅ | ✅ |\n"
            "| Изображения | ограниченно | vision-модели |\n"
            "| Screen Peek | демо-анализ | реальный анализ экрана |\n"
            "| Аудио | зависит от сборки | Whisper локально |\n\n"
            "Всё это — одно настольное приложение на **Tauri + React + FastAPI**."
            + DEMO_NOTE
        )

    if _pick(lower, "код", "code", "python", "javascript", "typescript", "функци", "напиши"):
        return (
            "Вот пример, который показывает подсветку кода и Markdown:\n\n"
            f"{_code_example(text)}\n\n"
            "**Как это работает:** простая функция без внешних зависимостей, "
            "с понятным именем и примером вызова.\n\n"
            "В live-режиме Aivex разберёт вашу задачу и предложит решение под контекст."
            + DEMO_NOTE
        )

    if not cyrillic:
        return (
            "This is a **demo response** generated locally by Aivex.\n\n"
            "The interface, themes, Markdown and profiles are fully functional. "
            "To talk to a real model, open **Settings → AI** and paste an OpenRouter API key."
            + DEMO_NOTE
        )

    topic = text if len(text) <= 120 else text[:117] + "…"
    return (
        f"Разберём запрос: **{topic}**\n\n"
        "В демо-режиме я не обращаюсь к языковой модели, но могу показать, "
        "как устроен ответ:\n\n"
        "1. **Суть** — короткий ответ на вопрос.\n"
        "2. **Детали** — аргументы, примеры и ограничения.\n"
        "3. **Итог** — что делать дальше.\n\n"
        "С подключённым ключом OpenRouter здесь будет полноценный ответ выбранной модели — "
        "с учётом профиля и истории диалога."
        + DEMO_NOTE
    )
