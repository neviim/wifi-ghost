import { chromium } from "playwright-core";
import { globSync } from "node:fs";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME ||
    globSync(
      process.env.HOME +
        "/.cache/ms-playwright/chromium_headless_shell*/chrome*/chrome-headless-shell",
    )[0],
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: {
    width: +process.argv[2] || 1440,
    height: +process.argv[3] || 900,
  },
});
page.on("pageerror", (e) => console.log(e.message));
page.on("console", (m) => console.log(m.text().slice(0, 300)));
await page.goto("http://127.0.0.1:8767/");
await page.waitForTimeout(1600);
await page.screenshot({
  path: ".data/ghost" + (process.argv[2] || 1440) + ".png",
  fullPage: true,
});
await browser.close();
