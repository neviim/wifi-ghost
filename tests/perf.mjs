import { chromium } from "playwright-core";
import { globSync } from "node:fs";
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
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  await page.addInitScript(() => {
    window.delivery = [];
    let t = 0;
    const original = Response.prototype.json;
    Response.prototype.json = async function () {
      const data = await original.call(this);
      if (this.url.endsWith("/api/estado")) t = performance.now();
      return data;
    };
    new MutationObserver((m) => {
      if (t && m.some((a) => a.target.id === "rssi")) {
        window.delivery.push(performance.now() - t);
        t = 0;
      }
    }).observe(document, { subtree: true, childList: true });
  });
  await page.goto("http://127.0.0.1:8767/");
  await page.waitForFunction(
    () => document.getElementById("connection").textContent === "Ao vivo",
  );
  await page.waitForTimeout(1500);
  const r = await page.evaluate(
    async (seconds) => {
      const gl = document.querySelector("#webgl").getContext("webgl2");
      const ext = gl?.getExtension("WEBGL_debug_renderer_info");
      const gpu = ext
        ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
        : "indisponível";
      const bins = Array(seconds).fill(0),
        start = performance.now();
      await new Promise((resolve) => {
        function loop(ts) {
          let i = Math.floor((ts - start) / 1000);
          if (i >= seconds) return resolve();
          if (i >= 0) bins[i]++;
          requestAnimationFrame(loop);
        }
        requestAnimationFrame(loop);
      });
      const p = window.delivery.sort((a, b) => a - b);
      return {
        gpu,
        seconds,
        frames: bins.reduce((a, b) => a + b),
        success: bins.filter((x) => x >= 30).length,
        requests: p.length,
        p95: p[Math.ceil(p.length * 0.95) - 1],
      };
    },
    Number(process.env.SECONDS_TEST || 12),
  );
  console.log(r);
} finally {
  await browser.close();
}
