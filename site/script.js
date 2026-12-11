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
    prompt: "Что приготовить на ужин за 20 минут?",
    answer:
      "Паста с томатами: обжарьте чеснок, добавьте томаты и тушите 10 минут. Готово.",
  },
  {
    profile: "Tutor",
    prompt: "Объясни, как работает GPS",
    answer:
      "Спутники передают время и координаты. Телефон ловит сигналы четырёх спутников, по задержкам считает расстояние до каждого и находит точку на карте.",
  },
  {
    profile: "Code",
    prompt: "Почему Python ругается на IndentationError?",
    answer:
      "Сбит отступ или смешаны табы и пробелы. Выровняйте блок одинаковыми пробелами — обычно четырьмя.",
  },
  {
    profile: "Detailed",
    prompt: "Как подготовиться к тесту за вечер?",
    answer:
      "Сначала просмотрите темы и отметьте незнакомые. Разберите их и перескажите вслух. В конце пройдите пробный тест и повторите только ошибки.",
  },
  {
    profile: "Quick",
    prompt: "Как убрать пятно от кофе с футболки?",
    answer:
      "Промокните, нанесите кашицу из соды и воды на 10 минут, затем постирайте.",
  },
  {
    profile: "Code",
    prompt: "Как перевернуть строку в Python?",
    answer: "Срез с шагом -1: s[::-1]. Для списка работает так же.",
  },
  {
    profile: "Tutor",
    prompt: "Как быстро выучить 20 английских слов?",
    answer:
      "Разбейте слова на группы по пять, придумайте ассоциации и повторите трижды: сразу, через час и вечером.",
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

function trimThread() {
  if (!appChat || !appThread) return;
  const limit = appChat.clientHeight - 40;
  let guard = 0;
  while (
    appThread.scrollHeight > limit &&
    appThread.children.length > 3 &&
    guard < 24
  ) {
    appThread.firstElementChild.remove();
    if (appThread.firstElementChild) {
      appThread.firstElementChild.remove();
    }
    guard += 1;
  }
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
  trimThread();
}

function addAiMessage(text, time = appTime()) {
  const row = document.createElement("div");
  row.className = "app-msg app-msg-ai";

  const bubble = document.createElement("div");
  bubble.className = "app-bubble app-bubble-ai";
  bubble.textContent = text;

  const side = document.createElement("div");
  side.className = "app-msg-side";
  const stamp = document.createElement("span");
  stamp.className = "app-time";
  stamp.textContent = time;
  side.append(stamp);

  row.append(bubble, side);
  appThread.append(row);
  trimThread();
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
  trimThread();
  return row;
}

async function typeInto(element, text, speed) {
  element.textContent = "";
  for (const char of text) {
    element.textContent += char;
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
    appStart.classList.add("is-hidden");
    addUserMessage(APP_DIALOG[0].prompt, "14:32");
    addAiMessage(APP_DIALOG[0].answer, "14:33");
    addUserMessage(APP_DIALOG[1].prompt, "14:34");
    addAiMessage(APP_DIALOG[1].answer, "14:35");
    setProfile(APP_DIALOG[1].profile);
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
      const bubble = row.querySelector(".app-bubble");
      await typeInto(bubble, step.answer, 13);
      trimThread();
      await wait(1400);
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
    await wait(700);
  }
}

runAppDemo();

const year = $("#year");
if (year) year.textContent = String(new Date().getFullYear());
