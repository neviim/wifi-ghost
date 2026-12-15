import { test } from "node:test";
import assert from "node:assert/strict";
import { variation } from "../src/data.ts";

const t = Date.UTC(2026, 11, 15, 3, 0, 0, 250);
const sample = (ms, value) => [t + ms, value];

test("O minuto conta cada par uma vez e preserva os dois sentidos no mesmo segundo", () => {
  const s = variation(
    [
      sample(-1400, -45),
      sample(-900, -45),
      sample(-700, -42),
      sample(-300, -46),
      sample(0, -45),
    ],
    t,
  );
  assert.equal(s.seconds.length, 60);
  assert.deepEqual(s.counts, [1, 2, 1]);
  assert.equal(s.changed, 3);
  assert.equal(s.total, 4);
  assert.deepEqual(s.high, sample(-700, 3));
  assert.deepEqual(s.low, sample(-300, -4));
  assert.deepEqual(s.seconds.at(-1), {
    end: t,
    counts: [1, 2, 1],
    rise: 3,
    fall: -4,
  });
});

test("Não inclui leituras anteriores à janela, futuras ou de outro lado de uma lacuna de 5 s", () => {
  const s = variation(
    [
      sample(-60100, -32),
      sample(-60000, -45),
      sample(-59000, -44),
      sample(-54000, -37),
      sample(-49001, -37),
      sample(0, -59),
      sample(1, -60),
    ],
    t,
  );
  assert.deepEqual(s.counts, [1, 1, 0]);
  assert.equal(s.low, undefined);
  assert.deepEqual(s.high, sample(-59000, 1));
  assert.equal(s.seconds[0].end, t - 59000);
  assert.equal(s.seconds[0].rise, 1);
  assert.deepEqual(s.seconds[59].counts, [0, 0, 0]);
});

test("Distingue sinal constante de ausência de comparações", () => {
  for (const points of [
    [],
    [sample(0, -42)],
    [sample(-8000, -53), sample(0, -42)],
  ]) {
    const s = variation(points, t);
    assert.equal(s.total, 0);
    assert.equal(s.high, undefined);
    assert.equal(s.low, undefined);
  }
  const flat = variation([sample(-300, -42), sample(0, -42)], t);
  assert.equal(flat.total, 1);
  assert.equal(flat.changed, 0);
  assert.deepEqual(flat.counts, [1, 0, 0]);
});

test("A virada do minuto mantém 60 intervalos distintos e o último par na posição atual", () => {
  const s = variation(
    Array.from({ length: 301 }, (_, i) =>
      sample(-60000 + i * 200, -41 + (i % 3) * 0.25),
    ),
    t,
  );
  assert.equal(s.total, 300);
  assert.equal(s.changed, 300);
  assert.ok(s.seconds.every((bin) => bin.counts.reduce((a, b) => a + b) === 5));
  assert.equal(s.seconds[59].fall, -0.5);
  assert.equal(s.seconds[0].rise, 0.25);
});
