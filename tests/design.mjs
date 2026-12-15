import { chromium } from "playwright-core";
import { globSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".data", { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME ||
    globSync(
      process.env.HOME +
        "/.cache/ms-playwright/chromium_headless_shell*/chrome*/chrome-headless-shell",
    )[0],
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 500));
  });
  const local = "http://127.0.0.1:8767/";
  page.on("request", (r) => {
    if (!r.url().startsWith(local)) errors.push(r.url().slice(0, 120));
  });
  await page.goto(local);
  await page.waitForFunction(
    () => document.querySelector("#connection").textContent === "Ao vivo",
  );
  await page.evaluate(() => document.fonts.ready);
  const shot = async (id, el = page) => {
    await page.waitForTimeout(400);
    await el.screenshot({
      path: ".data/" + id + ".png",
      ...(el === page ? { fullPage: true } : {}),
    });
  };
  const click = (id) => page.locator("#" + id).click();
  await click("play");
  await shot("console");
  const fit = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    const size = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
      document.getElementById("timeline").getBoundingClientRect().bottom,
    ]);
    console.log(width, height, size);
    assert.ok(size[0] <= width, "overflow " + width);
  };
  await click("expand");
  await shot("focus");
  await page.keyboard.press("Escape");
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1280, 720],
    [1024, 768],
    [820, 1024],
    [390, 844],
    [360, 800],
    [320, 660],
  ]) {
    await fit(width, height);
    if ([1366, 390, 320].includes(width)) await shot("design" + width);
  }
  await fit(1440, 900);
  for (const id of ["settings", "replay", "analysis", "all"]) {
    await click(id);
    await shot("window-" + id, page.locator("#modal"));
    await click("close");
  }
  assert.equal(await page.locator("#modelError").isVisible(), false);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
