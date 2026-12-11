import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
});

async function enterDemo(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.waitForTimeout(2500);
  await page.getByTestId("onboarding-demo").click();
}

test("onboarding, demo chat and history", async ({ page }) => {
  await enterDemo(page);

  await page.getByTestId("chat-input").fill("что ты умеешь?");
  await page.getByTestId("chat-send").click();

  await expect(page.getByText("Что умеет Aivex")).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.locator("table")).toBeVisible({ timeout: 20_000 });

  await page.getByTestId("menu-button").click();
  const menu = page.getByTestId("command-menu");
  await expect(menu).toBeVisible();
  await expect(menu.getByText("Инструменты")).toHaveCount(0);
  await expect(menu.getByText("Aivex", { exact: true })).toHaveCount(0);
  await expect(menu.getByText("Чат", { exact: true })).toBeVisible();
  await expect(menu.getByText("Приложение", { exact: true })).toBeVisible();
  await page.getByTestId("menu-history").click();
  const history = page.getByTestId("chat-history");
  await expect(history).toBeVisible();
  await expect(history.getByText("что ты умеешь?")).toBeVisible();
});

test("settings expose the AI key and custom model", async ({ page }) => {
  await enterDemo(page);

  await page.getByTestId("menu-button").click();
  await page.getByTestId("menu-settings").click();

  await expect(
    page.getByText("Ключ OpenRouter", { exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("api-key-input")).toBeVisible();
  await page.getByTestId("model-select").click();
  await expect(page.getByTestId("model-option").first()).toBeVisible();
  await page.getByTestId("model-select").click();
  await page.getByTestId("custom-model").click();
  await expect(page.getByTestId("custom-model-input")).toBeVisible();
});
