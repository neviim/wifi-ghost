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
  await page.goto("http://127.0.0.1:8767/");
  await page.waitForFunction(
    () => document.getElementById("connection").textContent === "Ao vivo",
  );
  const capture = async (name) => {
    await page.waitForTimeout(400);
    await page.screenshot({ path: ".data/" + name + ".png", fullPage: true });
  };
  await capture("real");
  await page.locator("#views button").nth(1).click();
  await capture("radar");
  await page.locator("#views button").first().click();
  await page.click("#replay");
  await page.click("#demo");
  await page.click("#play");
  const seek = async (s) =>
    page.locator("#scrub").evaluate((el, s) => {
      el.value = String(Math.ceil((1000 * s) / 479));
      el.dispatchEvent(new Event("input"));
    }, s);
  for (const [s, delta, tag] of [
    [95, "0 dB", "Na faixa"],
    [152, "+6 dB", "Acima"],
    [245, "-6 dB", "Abaixo"],
  ]) {
    await seek(s);
    assert.equal(await page.textContent("#delta"), delta);
    assert.equal(await page.textContent("#badge"), tag);
    if (s === 245) {
      const colors = await page.locator("#plot").evaluate((canvas) => {
        const rgba = canvas
          .getContext("2d")
          .getImageData(0, 0, canvas.width, canvas.height).data;
        const hits = { orange: 0, red: 0, purple: 0 };
        for (let i = 0; i < rgba.length; i += 4) {
          const [r, g, b, a] = rgba.subarray(i, i + 4);
          if (a < 160) continue;
          if (r > 246 && g > 130 && g < 170 && b < 70) hits.orange++;
          if (r > 240 && g < 100 && b < 100) hits.red++;
          if (r > 165 && g < 135 && b > 238) hits.purple++;
        }
        return hits;
      });
      assert.ok(
        colors.orange > 40 && colors.red > 40 && colors.purple > 40,
        JSON.stringify(colors),
      );
      console.log(
        "Base tracejada e dois desvios encontrados no canvas",
        colors,
      );
    }
    await capture("demo-" + s);
  }
  await page.locator("#views button").nth(1).click();
  await capture("demo-radar");
  await page.setViewportSize({ width: 390, height: 844 });
  await capture("mobile-radar");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
