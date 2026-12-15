import test from "node:test";
import assert from "node:assert/strict";
import { displacement, field, routes, span, speed } from "../src/waves.ts";

test("Três trajetos ancorados, dois com atraso e atenuação", () => {
  assert.equal(routes.length, 3);
  for (const ray of routes) {
    for (const u of [0, 1])
      assert.equal(displacement(ray, u, 0.2, 2.4, 1, 1), 0);
  }
  assert.equal(
    routes.filter((r) => r.length === span && r.gain === 1).length,
    1,
  );
  assert.equal(routes.filter((r) => r.length > span && r.gain < 1).length, 2);
});

test("O desvio de RSSI ajusta a amplitude com saturação nos extremos", () => {
  assert.equal(field(0), 1);
  assert.ok(Math.abs(field(-6) - 0.5012) < 0.0001);
  assert.ok(field(4) > 1 && field(4) < field(6));
  assert.equal(field(100), field(6));
  assert.ok(field(-100) > 0);
  const sample = (a) => displacement(routes[2], 0.3, 1, 2.4, a, 0.2);
  assert.ok(Math.abs(sample(field(4)) / sample(1) - field(4)) < 1e-10);
});

test("Em ambas as bandas uma crista avança para o celular e perde amplitude", () => {
  for (const ray of routes) {
    for (const band of [2.4, 5]) {
      const dt = 0.2;
      const start = displacement(ray, 0.35, 0, band, 1, 0.75);
      const end = displacement(
        ray,
        0.35 + (dt * speed) / ray.length,
        dt,
        band,
        1,
        0.75,
      );
      assert.ok(start * end > 0 && Math.abs(start) > Math.abs(end));
      assert.ok(
        Math.abs(
          end / start -
            (1 + 0.055 * ray.length * 0.35) /
              (1 + 0.055 * (ray.length * 0.35 + dt * speed)),
        ) < 1e-10,
      );
    }
  }
});

test("5 GHz tem aproximadamente o dobro de ciclos de 2,4 GHz na mesma distância", () => {
  const count = (band) => {
    let n = 0,
      prev = 0;
    for (let i = 0; i <= 1000; i++) {
      const v = displacement(routes[2], i / 1000, 0, band, 1, 0);
      if (v > 0 && prev <= 0) n++;
      prev = v;
    }
    return n;
  };
  assert.equal(count(5), 2 * count(2.4));
});
