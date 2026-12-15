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
  const url = "http://127.0.0.1:8767/";
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const radar = page.locator("#alternative");
  const click = (id) => page.locator("#" + id).click();
  const snap = async (name) => {
    await page.waitForTimeout(350);
    await page.locator("#stage").screenshot({ path: ".data/" + name + ".png" });
  };
  const frame = async () => {
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    return radar.evaluate((el) => el.toDataURL());
  };
  const connection = (label) =>
    page.waitForFunction(
      (label) => document.getElementById("connection").textContent === label,
      label,
      { timeout: 16000 },
    );
  await page.goto(url + "#radar");
  assert.equal(
    await page.locator("#views button").nth(1).getAttribute("aria-pressed"),
    "true",
  );
  assert.ok(await radar.isVisible());
  await connection("Ao vivo");
  await page.mouse.move(10, 10);
  await snap("radar-live");
  await page.screenshot({ path: ".data/radar.png", fullPage: true });
  const entering = await frame();
  await page.waitForTimeout(400);
  assert.ok(entering !== (await frame()), "varredura ao vivo");
  const stamp = await page.textContent("#stamp");
  await page.waitForFunction(
    (stamp) => document.getElementById("stamp").textContent !== stamp,
    stamp,
  );
  const label = await radar.getAttribute("aria-label");
  assert.ok(label.includes((await page.textContent("#rssi")) + " dBm"));
  console.log(label);
  await click("play");
  const frozen = await frame();
  await page.waitForTimeout(2300);
  assert.ok(frozen === (await frame()), "O mostrador deve congelar na pausa");
  await radar.press("ArrowLeft");
  await frame();
  assert.match(await page.textContent("#caption"), /dBm/);
  await page.keyboard.press("Escape");
  assert.equal(await page.textContent("#caption"), "60 s por volta");
  await click("follow");
  await click("expand");
  await page.mouse.move(10, 10);
  await snap("radar-focus");
  await page.keyboard.press("Escape");
  for (const width of [1366, 1024, 820, 390, 320]) {
    await page.setViewportSize({ width, height: width === 1366 ? 768 : 844 });
    await snap("radar-" + width);
    assert.equal(
      await page.evaluate(() => document.body.scrollWidth - innerWidth),
      0,
    );
  }
  const rect = await radar.boundingBox();
  await page.touchscreen.tap(
    rect.x + rect.width * 0.75,
    rect.y + rect.height / 2,
  );
  await frame();
  assert.match(
    await page.textContent("#caption"),
    /dBm/,
    "A leitura deve continuar visível após o toque",
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/api/estado", (r) => r.abort());
  await connection("Desconectado");
  const offline = await frame();
  await page.waitForTimeout(500);
  assert.ok(offline === (await frame()), "varredura sem monitor");
  await page.unroute("**/api/estado");
  await connection("Ao vivo");
  assert.ok(offline !== (await frame()), "retorno do monitor");
  await click("replay");
  await click("demo");
  await click("play");
  const seek = async (v) =>
    page.locator("#scrub").evaluate((el, v) => {
      el.value = v;
      el.dispatchEvent(new Event("input"));
    }, v);
  for (const [pos, expected] of [
    [315, "6 dB."],
    [513, "-6 dB."],
    [701, "sem leitura atual."],
    [750, "Sem referência."],
  ]) {
    await seek(pos);
    await frame();
    const label = await radar.getAttribute("aria-label");
    assert.ok(label.endsWith(expected), label);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.locator("#views button").nth(1).click();
  await connection("Ao vivo");
  await page.mouse.move(10, 10);
  await page.evaluate(() => document.fonts.ready);
  const still = await frame();
  await page.waitForTimeout(350);
  assert.ok(still === (await frame()), "Movimento reduzido entre amostras");
  assert.deepEqual(errors, []);
  console.log(
    "Radar OK. Varredura, leitura, pausa, inspeção, telas, conexão, replay e movimento reduzido.",
  );
} finally {
  await browser.close();
}
