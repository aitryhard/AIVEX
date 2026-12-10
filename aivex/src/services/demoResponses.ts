export const DEMO_NOTE =
  "\n\n---\n_Демо-режим: ответ собран локально, без обращения к AI. " +
  "Вставьте ключ OpenRouter в Настройках → AI, чтобы общаться с настоящей моделью._";

function hasCyrillic(text: string): boolean {
  return /[а-яА-ЯёЁ]/.test(text);
}

function pick(text: string, ...keys: string[]): boolean {
  const lower = text.toLowerCase();
  return keys.some((key) => lower.includes(key));
}

function codeExample(text: string): string {
  if (pick(text, "фибонач", "fibonacci")) {
    return [
      "```python",
      "def fibonacci(n: int) -> list[int]:",
      "    result = []",
      "    a, b = 0, 1",
      "    for _ in range(n):",
      "        result.append(a)",
      "        a, b = b, a + b",
      "    return result",
      "",
      "print(fibonacci(10))  # [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]",
      "```",
    ].join("\n");
  }

  if (pick(text, "факториал", "factorial")) {
    return [
      "```python",
      "def factorial(n: int) -> int:",
      "    if n < 0:",
      '        raise ValueError("n must be >= 0")',
      "    return 1 if n < 2 else n * factorial(n - 1)",
      "",
      "print(factorial(5))  # 120",
      "```",
    ].join("\n");
  }

  return [
    "```ts",
    "// Переворот строки без встроенных методов",
    "function reverse(value: string): string {",
    '  let result = "";',
    "  for (let i = value.length - 1; i >= 0; i--) {",
    "    result += value[i];",
    "  }",
    "  return result;",
    "}",
    "",
    'console.log(reverse("Aivex")); // "xeviA"',
    "```",
  ].join("\n");
}

export function buildDemoResponse({
  text,
  images,
}: {
  text: string;
  images?: string[];
}): string {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  if (images?.length) {
    const count = images.length;
    return (
      `Получил ${count} ${count === 1 ? "изображение" : "изображения"}.\n\n` +
      "**В демо-режиме** анализ картинок недоступен: для этого нужен ключ OpenRouter " +
      "и модель с поддержкой vision (например, GPT-4o).\n\n" +
      "Что можно сделать прямо сейчас:\n" +
      "- открыть **Настройки → AI** и вставить ключ;\n" +
      "- выбрать модель **GPT-4o**;\n" +
      "- отправить изображение повторно." +
      DEMO_NOTE
    );
  }

  if (!trimmed) {
    return (
      "Напишите вопрос — и я покажу, как выглядит интерфейс Aivex.\n\n" +
      "В демо-режиме ответы генерируются локально, поэтому можно спокойно " +
      "проверить темы, профили, Markdown и работу интерфейса." +
      DEMO_NOTE
    );
  }

  if (pick(lower, "привет", "здравств", "hello", "hi", "hey")) {
    return (
      "Привет! Я **Aivex** — локальный AI-ассистент для Windows.\n\n" +
      "Сейчас вы видите **демо-режим**. Здесь работают:\n" +
      "- чат и Markdown с подсветкой кода;\n" +
      "- профили (Quick, Detailed, Tutor, Code) и свои промпты;\n" +
      "- 8 тем и редактор цветов;\n" +
      "- Screen Peek, изображения и аудио (при наличии компонентов).\n\n" +
      "Чтобы включить настоящую модель, откройте **Настройки → AI** и вставьте " +
      "ключ OpenRouter." +
      DEMO_NOTE
    );
  }

  if (
    pick(
      lower,
      "что ты умеешь",
      "возможност",
      "help",
      "помощь",
      "умеешь",
      "features",
    )
  ) {
    return (
      "### Что умеет Aivex\n\n" +
      "| Возможность | Демо | С ключом |\n" +
      "|---|---|---|\n" +
      "| Чат с AI | локальные ответы | модели OpenRouter |\n" +
      "| Профили и промпты | ✅ | ✅ |\n" +
      "| Темы и кастомизация | ✅ | ✅ |\n" +
      "| Изображения | ограниченно | vision-модели |\n" +
      "| Screen Peek | демо-анализ | реальный анализ экрана |\n" +
      "| Аудио | зависит от сборки | Whisper локально |\n\n" +
      "Всё это — одно настольное приложение на **Tauri + React + FastAPI**." +
      DEMO_NOTE
    );
  }

  if (
    pick(
      lower,
      "код",
      "code",
      "python",
      "javascript",
      "typescript",
      "функци",
      "напиши",
    )
  ) {
    return (
      "Вот пример, который показывает подсветку кода и Markdown:\n\n" +
      codeExample(lower) +
      "\n\n**Как это работает:** простая функция без внешних зависимостей, " +
      "с понятным именем и примером вызова.\n\n" +
      "В live-режиме Aivex разберёт вашу задачу и предложит решение под контекст." +
      DEMO_NOTE
    );
  }

  if (!hasCyrillic(trimmed)) {
    return (
      "This is a **demo response** generated locally by Aivex.\n\n" +
      "The interface, themes, Markdown and profiles are fully functional. " +
      "To talk to a real model, open **Settings → AI** and paste an OpenRouter API key." +
      DEMO_NOTE
    );
  }

  const topic = trimmed.length <= 120 ? trimmed : `${trimmed.slice(0, 117)}…`;
  return (
    `Разберём запрос: **${topic}**\n\n` +
    "В демо-режиме я не обращаюсь к языковой модели, но могу показать, " +
    "как устроен ответ:\n\n" +
    "1. **Суть** — короткий ответ на вопрос.\n" +
    "2. **Детали** — аргументы, примеры и ограничения.\n" +
    "3. **Итог** — что делать дальше.\n\n" +
    "С подключённым ключом OpenRouter здесь будет полноценный ответ выбранной модели — " +
    "с учётом профиля и истории диалога." +
    DEMO_NOTE
  );
}

export const DEMO_LATENCY_MS = 550;
