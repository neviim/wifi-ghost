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
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  const full = page.locator("#variationDetail");
  const dial = page.locator("#fullVariation .watch");
  const center = page.locator("#fullVariation strong");
  const click = (id) => page.locator("#" + id).click({ timeout: 8000 });
  const waitStatus = (text) =>
    page.waitForFunction(
      (text) => document.getElementById("variationState").textContent === text,
      text,
      { timeout: 16000 },
    );
  const hand = () =>
    page.locator("#fullVariation .sweep").evaluate((el) => el.style.transform);
  const readTime = () => page.textContent("#variationTime");
  const snap = async (name, el = full) => {
    await page.waitForTimeout(300);
    await el.screenshot({ path: ".data/" + name + ".png" });
  };
  let latest;
  page.on("response", async (res) => {
    if (res.url() === url + "api/estado" && res.ok())
      latest = await res.json().catch(() => null);
  });
  await page.goto(url + "#variacao");
  await waitStatus("Ao vivo");
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await full.isVisible());
  const live = await hand(),
    first = await readTime();
  await snap("variation-live");
  assert.notEqual(await hand(), live);
  await page.waitForFunction(
    (t) => document.getElementById("variationTime").textContent !== t,
    first,
  );
  await click("variationPlay");
  await waitStatus("Pausado");
  const time = await readTime(),
    angle = await hand();
  const { t, pontos } = latest;
  const points = pontos.filter((p) => p[0] >= t - 60000 && p[0] <= t);
  const counts = [0, 0, 0];
  for (let i = 1; i < points.length; i++) {
    const [before, old] = points[i - 1],
      [after, now] = points[i];
    if (after - before < 5000) counts[now === old ? 0 : now > old ? 1 : 2]++;
  }
  assert.deepEqual(
    (
      await page.locator("#fullVariation .distribution small").allTextContents()
    ).map((s) => parseInt(s)),
    counts,
  );
  console.log("Pares verificados com os pontos do monitor", counts);
  assert.equal(
    await center.textContent(),
    await page.textContent("#miniVariation strong"),
  );
  await page.waitForTimeout(2300);
  assert.equal(time, await readTime());
  assert.equal(angle, await hand());
  await dial.press("Home");
  assert.equal(await dial.getAttribute("aria-valuenow"), "1");
  await dial.press("ArrowRight");
  assert.equal(await dial.getAttribute("aria-valuenow"), "2");
  await dial.press("Enter");
  assert.match(await center.textContent(), /%/);
  await page
    .locator("#fullVariation .distribution canvas")
    .last()
    .hover({ position: { x: 2, y: 3 } });
  assert.equal(await dial.getAttribute("aria-valuenow"), "1");
  await page.mouse.move(10, 10);
  await click("variationPlay");
  await waitStatus("Ao vivo");
  await page.route("**/api/estado", (r) => r.abort());
  await waitStatus("Desconectado");
  const offline = await hand();
  await page.waitForTimeout(350);
  assert.equal(await hand(), offline);
  await page.unroute("**/api/estado");
  await waitStatus("Ao vivo");
  await click("closeVariation");
  await page.waitForFunction(() => !location.hash);
  await page.locator("#views button").nth(1).click();
  // The expand button covers the entire card, including the clock face.
  const mini = await page.locator("#miniVariation .watch").boundingBox();
  await page.mouse.click(mini.x + mini.width / 2, mini.y + mini.height / 2);
  assert.ok(await full.isVisible());
  await click("variationPlay");
  // A rotating square reaches its maximum horizontal extent at 45 degrees.
  const diagonal = await page.addStyleTag({
    content: ".sweep { transform: rotate(45deg) !important; }",
  });
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1280, 720],
    [1024, 768],
    [820, 1024],
    [605, 768],
    [390, 844],
    [360, 800],
    [320, 660],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(190);
    assert.equal(
      await full.evaluate((el) => el.scrollWidth - el.clientWidth),
      0,
      "janela " + width,
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
      0,
      "monitor " + width,
    );
    assert.ok(
      await page
        .locator(".varianceTitle h2")
        .evaluate((el) => el.clientHeight < 25),
      "título " + width,
    );
    if (width === 390) {
      await diagonal.evaluate((el) => (el.sheet.disabled = true));
      await snap("variation-mobile");
      await diagonal.evaluate((el) => (el.sheet.disabled = false));
    }
  }
  await diagonal.evaluate((el) => el.remove());
  const rect = await dial.boundingBox();
  await page.touchscreen.tap(
    rect.x + rect.width * 0.84,
    rect.y + rect.height * 0.5,
  );
  assert.match(
    await page.textContent("#fullVariation .watchCenter span"),
    /^\d\d:\d\d:\d\d$/,
  );
  await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
  assert.match(await center.textContent(), /%/);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1280, height: 720 });
  await click("replay");
  await click("demo");
  const seek = async (v) =>
    page.locator("#scrub").evaluate((el, v) => {
      el.value = v;
      el.dispatchEvent(new Event("input"));
    }, v);
  await seek(0);
  await click("openVariation");
  assert.equal(await center.textContent(), "—");
  assert.ok(await page.locator("#highPeak").isDisabled());
  await click("closeVariation");
  await seek(250);
  await click("openVariation");
  assert.equal(await page.textContent("#rise"), "+7 dB");
  assert.equal(await page.textContent("#fall"), "-7 dB");
  assert.equal(await center.textContent(), "3,4%");
  for (const [id, key] of [
    ["highPeak", "rise"],
    ["lowPeak", "fall"],
  ]) {
    await click(id);
    assert.equal(await center.textContent(), await page.textContent("#" + key));
    assert.equal(
      await page.textContent("#fullVariation .watchCenter span"),
      await page.textContent("#" + key + "At"),
    );
    assert.equal(await page.getAttribute("#" + id, "aria-pressed"), "true");
  }
  await click("lowPeak");
  assert.equal(await center.textContent(), "3,4%");
  await click("variationPlay");
  await waitStatus("Simulação");
  const replay = await readTime();
  await page.waitForFunction(
    (t) => document.getElementById("variationTime").textContent !== t,
    replay,
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url + "#variacao");
  await page.reload();
  await waitStatus("Ao vivo");
  const initial = await hand();
  await page.waitForTimeout(350);
  assert.equal(await hand(), initial, "movimento reduzido");
  assert.deepEqual(failures, []);
  console.log(
    "Variação OK. Sinal USB, pausa, inspeção, toque, reconexão, replay, movimento reduzido e nove larguras.",
  );
} finally {
  await browser.close();
}
