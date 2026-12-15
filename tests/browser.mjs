import { chromium } from "playwright-core";
import { globSync } from "node:fs";
import assert from "node:assert/strict";
const executablePath =
  process.env.CHROME ||
  globSync(
    process.env.HOME +
      "/.cache/ms-playwright/chromium_headless_shell*/chrome*/chrome-headless-shell",
  )[0];
const browser = await chromium.launch({
  executablePath,
  args: ["--enable-unsafe-swiftshader"],
});
const url = "http://127.0.0.1:8767/";
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith(url) || r.method() !== "GET")
      errors.push("Tráfego inesperado: " + r.url());
  });
  const click = (id) => page.locator("#" + id).click({ timeout: 8000 });

  const expectLabel = async (s) =>
    page.waitForFunction(
      (s) => document.querySelector("#connection").textContent === s,
      s,
      { timeout: 16000 },
    );
  await page.goto(url);
  await expectLabel("Ao vivo");
  await page.waitForFunction(
    () => document.getElementById("rssi").textContent !== "—",
  );
  assert.equal(await page.locator("#webgl").isVisible(), true);
  const waveImage = () =>
    page.locator("#waves").evaluate((el) => el.toDataURL());
  const waveVisible = () =>
    page.locator("#waves").evaluate((el) =>
      el
        .getContext("2d")
        .getImageData(0, 0, el.width, el.height)
        .data.some((v) => v > 0),
    );
  await page.waitForTimeout(450);
  assert.ok(await waveVisible());
  const moving = await waveImage();
  await page.waitForTimeout(300);
  assert.ok(moving !== (await waveImage()), "Ondas paradas ao vivo");
  const data = await (await fetch(url + "api/estado")).json();
  const raw = await (await fetch(url + "api/leituras.csv")).text();
  const samples = new Map(
    raw
      .trim()
      .split("\n")
      .slice(1)
      .map((row) => row.split(";"))
      .map((v) => [+v[0], +v[2]]),
  );
  assert.ok(data.pontos.length >= 10);
  for (const [t, v] of data.pontos.slice(-10)) assert.equal(v, samples.get(t));
  console.log("USB: 10 amostras idênticas ao CSV");
  await click("play");
  const frozen = await page.textContent("#stamp");
  await page.waitForTimeout(300);
  const paused = await waveImage();
  await page.waitForTimeout(2300);
  assert.ok(paused === (await waveImage()), "Ondas em movimento durante pausa");
  await click("settings");
  await page.selectOption("#waveBand", "5");
  await click("close");
  await page.waitForTimeout(300);
  assert.match(await page.textContent("#caption"), /5 GHz/);
  assert.ok(
    paused !== (await waveImage()),
    "A banda não mudou a forma das ondas",
  );
  assert.equal(frozen, await page.textContent("#stamp"));
  await click("follow");
  await expectLabel("Ao vivo");
  await click("settings");
  await click("reduced");
  await click("close");
  await click("plus");
  await click("reset");
  await click("expand");
  await page.keyboard.press("Escape");
  for (const i of [1, 2, 0]) await page.locator("#views button").nth(i).click();
  await click("replay");
  await click("demo");
  await expectLabel("Simulação");
  assert.equal(await page.inputValue("#speed"), "1");
  const firstValue = await page.inputValue("#scrub");
  await page.waitForFunction(
    (v) => Number(document.querySelector("#scrub").value) > Number(v),
    firstValue,
    { timeout: 6000 },
  );
  await page.selectOption("#speed", "4");
  assert.equal(await page.inputValue("#speed"), "4");
  await click("play");
  const seek = async (v) =>
    page.locator("#scrub").evaluate((el, v) => {
      el.value = v;
      el.dispatchEvent(new Event("input"));
    }, v);
  // A reduced-motion frame still changes at the RSSI spike at 100 s.
  // Compare only within a constant stretch, with playback moving at 4x.
  await seek(110);
  await click("inPoint");
  await seek(160);
  await click("outPoint");
  assert.match(await page.textContent("#interval"), /Repetir/);
  await click("clearLoop");
  const start = await page.inputValue("#scrub");
  const still = await waveImage();
  await page.waitForFunction(
    (v) => Number(document.getElementById("scrub").value) > Number(v),
    start,
    { timeout: 6000 },
  );
  assert.equal(await page.textContent("#rssi"), "-42");
  assert.ok(still === (await waveImage()));
  await seek(210);
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => resolve())),
  );
  assert.equal(await page.textContent("#rssi"), "-35");
  assert.ok(
    still !== (await waveImage()),
    "O pico deve alterar a amplitude mesmo com movimento reduzido",
  );
  await seek(701);
  await page.waitForTimeout(250);
  assert.ok(!(await waveVisible()), "Ondas durante lacuna");
  console.log("Ondas em movimento, pausa, troca de banda e lacuna OK");
  assert.equal(await page.textContent("#rssi"), "—");
  await seek(640);
  assert.equal(await page.locator("#log .event").count(), 2);
  await click("analysis");
  await page.locator("#b").press("ArrowLeft");
  await click("close");
  await click("replay");
  await click("history");
  await click("begin");
  await expectLabel("Arquivo CSV");
  await click("analysis");
  console.log("Histórico", await page.textContent("#unusual"));
  await click("close");
  await click("replay");
  await page.setInputFiles("#file", {
    name: "amostra.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(raw.split("\n").slice(0, 70).join("\n")),
  });
  await click("begin");
  await click("home");
  await expectLabel("Ao vivo");
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [390, 844],
    [360, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(200);
    const overflow = await page.evaluate(
      () => document.body.scrollWidth - innerWidth,
    );
    assert.equal(overflow, 0, "overflow em " + width);
  }
  await page.route("**/api/estado", (r) => r.abort());
  await expectLabel("Desconectado");
  await page.waitForTimeout(300);
  assert.ok(!(await waveVisible()), "Ondas sem conexão");
  await page.reload();
  await expectLabel("Desconectado");
  assert.match(await page.textContent("#caption"), /5 GHz/);
  assert.equal(await page.textContent("#rssi"), "—");
  await page.unroute("**/api/estado");
  await expectLabel("Ao vivo");
  console.log("Reconexão do navegador OK");
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl") ? null : get.call(this, type, ...args);
    };
  });
  await page.reload();
  await expectLabel("Ao vivo");
  assert.ok(await page.locator("#alternative").isVisible());
  assert.deepEqual(errors, []);
  console.log("Sem WebGL: radar 2D OK. Sem erros de página.");
} finally {
  await browser.close();
}
