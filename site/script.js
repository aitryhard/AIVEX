const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) =>
  Array.from(root.querySelectorAll(selector));
const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

const header = $("#siteHeader");
const progress = $(".progress span");

function onScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = `${max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0}%`;
  header.classList.toggle("is-scrolled", window.scrollY > 12);
}

onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

if (reducedMotion) {
  $$(".reveal").forEach((element) => element.classList.add("is-visible"));
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
  );

  $$(".reveal").forEach((element) => observer.observe(element));
}

const hero = $(".hero");
const appWindow = $("#appWindow");

if (
  hero &&
  appWindow &&
  !reducedMotion &&
  window.matchMedia("(pointer: fine)").matches
) {
  hero.addEventListener("pointermove", (event) => {
    const rect = hero.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    appWindow.style.setProperty("--ry", `${x * 7}deg`);
    appWindow.style.setProperty("--rx", `${-y * 7}deg`);
  });

  hero.addEventListener("pointerleave", () => {
    appWindow.style.setProperty("--ry", "0deg");
    appWindow.style.setProperty("--rx", "0deg");
  });
}

const glow = $(".cursor-glow");
if (glow && !reducedMotion && window.matchMedia("(pointer: fine)").matches) {
  document.body.classList.add("has-pointer");
  document.addEventListener(
    "pointermove",
    (event) => {
      glow.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
    },
    { passive: true },
  );
}

function formatSize(bytes) {
  if (!bytes) return "";
  const mb = bytes / 1024 / 1024;
  return `~${Math.round(mb)} МБ`;
}

async function loadRelease() {
  try {
    const response = await fetch(
      "https://api.github.com/repos/aitryhard/AIVEX/releases/latest",
      { headers: { Accept: "application/vnd.github+json" } },
    );
    if (!response.ok) return;

    const release = await response.json();
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const lite = assets.find(
      (asset) =>
        /x64-setup\.exe$/i.test(asset.name) && !/whisper/i.test(asset.name),
    );
    const whisper = assets.find((asset) =>
      /whisper.*x64-setup\.exe$/i.test(asset.name),
    );

    if (release.tag_name) {
      const version = $("#releaseVersion");
      if (version) version.textContent = release.tag_name.replace(/^v/, "");
    }

    if (lite?.browser_download_url) {
      $$('[data-download="lite"]').forEach((link) => {
        link.href = lite.browser_download_url;
      });
      const size = $('[data-size="lite"]');
      if (size && lite.size) size.textContent = formatSize(lite.size);
    }

    if (whisper?.browser_download_url) {
      $$('[data-download="whisper"]').forEach((link) => {
        link.href = whisper.browser_download_url;
      });
      const size = $('[data-size="whisper"]');
      if (size && whisper.size) size.textContent = formatSize(whisper.size);
    }
  } catch {
    // Offline or the API is rate-limited: the release page links still work.
  }
}

loadRelease();

const appChat = $("#appChat");
const appThread = $("#appThread");
const appStart = $("#appStart");
const appTyped = $("#appTyped");
const appPlaceholder = $("#appPlaceholder");
const appCaret = $("#appCaret");
const appProfile = $("#appProfile");

const APP_DIALOG = [
  {
    profile: "Quick",
    prompt: "Как быстро закрыть зависшее приложение?",
    answer: "Ctrl+Shift+Esc → выберите процесс → «Снять задачу».",
  },
  {
    profile: "Tutor",
    prompt: "Объясни, зачем браузеру кэш",
    answer:
      "Представьте, что вы каждый раз читаете книгу с начала. Кэш — это закладки: браузер сохраняет картинки и скрипты, чтобы не скачивать их снова. Сайты открываются быстрее, но иногда показывают старую версию — тогда нажмите Ctrl+F5.",
  },
  {
    profile: "Code",
    prompt: "Как перевернуть строку в Python?",
    answer: "Срез с шагом -1:",
    code: {
      lang: "Python",
      html: `word = <span class="tok-str">"Aivex"</span>
reversed_word = word[::-1]

<span class="tok-fn">print</span>(reversed_word)  <span class="tok-com"># xeviA</span>`,
    },
  },
  {
    profile: "Detailed",
    prompt: "Почему ноутбук шумит и греется?",
    answer:
      "Нагрев — это нормально под нагрузкой, но постоянный шум говорит о перегреве. Проверьте, не забиты ли вентиляционные отверстия пылью и не стоит ли ноутбук на мягкой поверхности. Посмотрите нагрузку в диспетчере задач: фоновые программы и браузер могут держать процессор занятым. Если шум остаётся в простое, почистите кулер и замените термопасту.",
  },
  {
    profile: "Quick",
    prompt: "Что делает Screen Peek?",
    answer: "Показывает экран модели, когда вы об этом попросите.",
  },
  {
    profile: "Code",
    prompt: "Как прочитать JSON в Python?",
    answer: "Через json.load:",
    code: {
      lang: "Python",
      html: `<span class="tok-key">import</span> json

<span class="tok-key">with</span> <span class="tok-fn">open</span>(<span class="tok-str">"data.json"</span>, encoding=<span class="tok-str">"utf-8"</span>) <span class="tok-key">as</span> f:
    data = json.<span class="tok-fn">load</span>(f)

<span class="tok-fn">print</span>(data[<span class="tok-str">"name"</span>])`,
    },
  },
  {
    profile: "Tutor",
    prompt: "Как подготовиться к тесту по информатике за вечер?",
    answer:
      "Разбейте вечер на три подхода: сначала повторите теорию, потом разберите задачи, затем пройдите пробный тест. Каждые 40 минут делайте короткий перерыв. Перед сном просмотрите только свои ошибки — так материал закрепится.",
  },
];

function setProfile(name) {
  if (!appProfile || appProfile.textContent === name) return;
  appProfile.textContent = name;
  appProfile.classList.remove("is-switching");
  void appProfile.offsetWidth;
  appProfile.classList.add("is-switching");
}

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

function appTime() {
  return new Date().toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function scrollChat() {
  if (appChat) appChat.scrollTop = appChat.scrollHeight;
}

function addUserMessage(text, time = appTime()) {
  const row = document.createElement("div");
  row.className = "app-msg app-msg-user";

  const bubble = document.createElement("div");
  bubble.className = "app-bubble app-bubble-user";
  bubble.textContent = text;

  const stamp = document.createElement("span");
  stamp.className = "app-time";
  stamp.textContent = time;

  row.append(bubble, stamp);
  appThread.append(row);
  scrollChat();
}

function addAiMessage(text, time = appTime()) {
  const row = document.createElement("div");
  row.className = "app-msg app-msg-ai";

  const bubble = document.createElement("div");
  bubble.className = "app-bubble app-bubble-ai";
  const content = document.createElement("span");
  content.className = "app-answer-text";
  content.textContent = text;
  bubble.append(content);

  const side = document.createElement("div");
  side.className = "app-msg-side";
  const stamp = document.createElement("span");
  stamp.className = "app-time";
  stamp.textContent = time;
  side.append(stamp);

  row.append(bubble, side);
  appThread.append(row);
  scrollChat();
  return row;
}

function addThinking() {
  const row = document.createElement("div");
  row.className = "app-msg app-msg-ai";

  const bubble = document.createElement("div");
  bubble.className = "app-bubble app-bubble-ai app-thinking";

  const dots = document.createElement("span");
  dots.className = "app-dots";
  dots.innerHTML = "<i></i><i></i><i></i>";

  const label = document.createElement("span");
  label.textContent = "Aivex думает";

  bubble.append(dots, label);
  row.append(bubble);
  appThread.append(row);
  scrollChat();
  return row;
}

function addCodeBlock(row, code) {
  const bubble = row.querySelector(".app-bubble-ai");
  if (!bubble || !code) return;

  const block = document.createElement("div");
  block.className = "app-code";
  block.innerHTML = `<div class="app-code-head">
    <span class="app-code-lang"><i></i>${code.lang}</span>
    <button class="app-code-copy" type="button" aria-label="Скопировать код">
      <svg class="icon-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
      <svg class="icon-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
    </button>
  </div>
  <pre><code>${code.html}</code></pre>`;

  bubble.append(block);
  requestAnimationFrame(() => block.classList.add("is-in"));
  scrollChat();
}

appThread?.addEventListener("click", async (event) => {
  const button = event.target.closest(".app-code-copy");
  if (!button) return;
  const code =
    button.closest(".app-code")?.querySelector("code")?.textContent || "";
  try {
    await navigator.clipboard.writeText(code);
  } catch {
    // Clipboard may be unavailable; the demo still works.
  }
  button.classList.add("is-copied");
  window.setTimeout(() => button.classList.remove("is-copied"), 1500);
});

async function typeInto(element, text, speed, onTick) {
  element.textContent = "";
  for (const char of text) {
    element.textContent += char;
    if (onTick) onTick();
    await wait(speed);
  }
}

async function runAppDemo() {
  if (
    !appChat ||
    !appThread ||
    !appStart ||
    !appTyped ||
    !appPlaceholder ||
    !appCaret
  ) {
    return;
  }

  if (reducedMotion) {
    const step = APP_DIALOG[2];
    appStart.classList.add("is-hidden");
    setProfile(step.profile);
    addUserMessage(step.prompt, "14:32");
    const row = addAiMessage(step.answer, "14:33");
    addCodeBlock(row, step.code);
    return;
  }

  await wait(900);

  for (;;) {
    for (const step of APP_DIALOG) {
      setProfile(step.profile);
      await wait(280);

      appPlaceholder.hidden = true;
      appCaret.hidden = false;
      await typeInto(appTyped, step.prompt, 26);
      await wait(420);

      appStart.classList.add("is-hidden");
      addUserMessage(step.prompt);

      appTyped.textContent = "";
      appCaret.hidden = true;
      appPlaceholder.hidden = false;
      await wait(320);

      const thinking = addThinking();
      await wait(800);
      thinking.remove();

      const row = addAiMessage("");
      const content = row.querySelector(".app-answer-text");
      await typeInto(content, step.answer, 13, scrollChat);

      if (step.code) {
        addCodeBlock(row, step.code);
        await wait(800);
      }

      scrollChat();
      await wait(1500);
    }

    await wait(2200);
    appThread.classList.add("is-resetting");
    await wait(420);
    appThread.replaceChildren();
    appThread.classList.remove("is-resetting");
    appStart.classList.remove("is-hidden");
    appTyped.textContent = "";
    appCaret.hidden = true;
    appPlaceholder.hidden = false;
    appChat.scrollTop = 0;
    await wait(700);
  }
}

runAppDemo();

const year = $("#year");
if (year) year.textContent = String(new Date().getFullYear());
