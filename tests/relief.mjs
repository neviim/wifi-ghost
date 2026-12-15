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
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const view = (i) => page.locator("#views button").nth(i).click();
  const scene = page.locator("#relief");
  const frame = async () => {
    await page.waitForTimeout(150);
    return scene.evaluate((c) => c.toDataURL());
  };
  const capture = async (name) => {
    await page.waitForTimeout(200);
    await page.locator("#stage").screenshot({ path: ".data/" + name + ".png" });
  };
  await page.goto("http://127.0.0.1:8767/");
  await page.waitForFunction(
    () => document.getElementById("connection").textContent === "Ao vivo",
  );
  await view(2);
  assert.equal(await page.inputValue("#density"), "300");
  await capture("relief");
  assert.ok((await frame()) !== (await frame()), "giro suave");
  await page.click("#play");
  const base = await frame();
  assert.ok(base === (await frame()), "pausa");
  const box = await scene.boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 178, y + 42, { steps: 8 });
  await page.mouse.up();
  const turned = await frame();
  assert.ok(base !== turned, "arraste");
  await capture("relief-rotated");
  await scene.press("ArrowRight");
  const right = await frame();
  assert.ok(turned !== right, "teclado");
  await page.mouse.wheel(0, -120);
  const zoom = await frame();
  assert.ok(zoom !== right, "roda");
  await page.click("#plus");
  assert.ok(zoom !== (await frame()), "zoom");
  await view(1);
  assert.ok(
    (await scene.isHidden()) && (await page.locator("#plus").isHidden()),
  );
  await view(2);
  await page.click("#reset");
  assert.ok(base === (await frame()), "restaurar câmera");
  for (const limit of [300, 120, 60]) {
    await page.selectOption("#density", String(limit));
    const label = await page.textContent("#caption");
    console.log(limit, label);
    assert.ok(parseInt(label) > 0 && parseInt(label) <= limit);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await capture("relief-mobile");
  const beforeTouch = await frame();
  const client = await page.context().newCDPSession(page);
  const rect = await scene.boundingBox();
  const touch = (type, points) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  await touch("touchStart", [{ x: rect.x + 100, y: rect.y + 160 }]);
  await touch("touchMove", [{ x: rect.x + 180, y: rect.y + 120 }]);
  await touch("touchEnd", []);
  assert.ok(beforeTouch !== (await frame()), "toque");
  await page.click("#expand");
  assert.ok(await page.locator("#stage.wide").isVisible());
  await page.keyboard.press("Escape");
  await page.reload();
  await view(2);
  assert.equal(await page.inputValue("#density"), "60");
  assert.deepEqual(errors, []);
  console.log("Relevo OK");
} finally {
  await browser.close();
}
