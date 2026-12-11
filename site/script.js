const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

if (hero && appWindow && !reducedMotion && window.matchMedia("(pointer: fine)").matches) {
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

const MODES = {
  demo: {
    title: "Демо",
    text: "Без ключей и интернета. Ответы собираются локально — можно посмотреть темы, профили, историю и общий вид приложения.",
    list: ["Не нужен аккаунт", "Работает офлайн", "Подходит, чтобы просто посмотреть"],
    mode: "demo",
    key: "—",
    model: "demo/local",
  },
  live: {
    title: "Live",
    text: "Свой ключ OpenRouter. Ключ шифруется через Windows DPAPI и уходит только в запросах к OpenRouter.",
    list: ["Любая модель OpenRouter", "Изображения и Screen Peek", "Потоковые ответы"],
    mode: "live",
    key: "•••• 7f3a",
    model: "openai/gpt-4o",
  },
};

const modePanel = $("#modePanel");
const modeTitle = $("#modeTitle");
const modeText = $("#modeText");
const modeList = $("#modeList");
const modeValue = $("#modeValue");
const modeKey = $("#modeKey");
const modeModel = $("#modeModel");

function setMode(name) {
  const mode = MODES[name];
  if (!mode || !modePanel) return;

  $$(".mode-btn").forEach((button) => {
    const active = button.dataset.mode === name;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  });

  modePanel.classList.add("is-switching");

  window.setTimeout(() => {
    modeTitle.textContent = mode.title;
    modeText.textContent = mode.text;
    modeList.replaceChildren(
      ...mode.list.map((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        return li;
      }),
    );
    modeValue.textContent = mode.mode;
    modeKey.textContent = mode.key;
    modeModel.textContent = mode.model;
    modePanel.classList.remove("is-switching");
  }, 160);
}

$$(".mode-btn").forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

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
    const whisper = assets.find(
      (asset) => /whisper.*x64-setup\.exe$/i.test(asset.name),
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

const year = $("#year");
if (year) year.textContent = String(new Date().getFullYear());
