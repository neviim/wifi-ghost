import test from "node:test";
import assert from "node:assert/strict";
import { empty, radarSeries, radarAngle } from "../src/data.ts";

const start = Date.UTC(2026, 11, 15, 3, 0);
test("Radar mede os segundos em sentido horário e volta ao topo na virada", () => {
  for (const [time, angle] of [
    [0, -Math.PI / 2],
    [15, 0],
    [30, Math.PI / 2],
    [45, Math.PI],
    [60, -Math.PI / 2],
  ])
    assert.equal(radarAngle(start + time * 1000), angle);
});

test("A janela do radar respeita o instante e a referência de cada amostra", () => {
  const f = empty("csv");
  f.bases = [
    [start, -45],
    [start + 42000, -40],
  ];
  f.points = [
    [start, -90],
    [start + 100, -45],
    [start + 41000, -40],
    [start + 49000, -40],
    [start + 60000, -43],
    [start + 61000, -23],
  ];
  const s = radarSeries(f, start + 60000);
  assert.equal(s.min, -45);
  assert.equal(s.max, -40);
  assert.deepEqual(
    s.rows.map((r) => r.delta),
    [0, 5, 0, -3],
  );
  assert.equal(s.rows[0].radius, 0.55);
  assert.ok(s.rows[1].radius > 0.55);
  assert.ok(s.current.radius < 0.55);
  assert.equal(s.current.value, -43);
});

test("Sem base, usa o RSSI absoluto. Lacunas não geram pontos ou leitura atual", () => {
  const f = empty("demo");
  f.points = [
    [start, -51],
    [start + 18000, -39],
  ];
  const s = radarSeries(f, start + 23000);
  assert.equal(s.relative, false);
  assert.equal(s.rows.length, 2);
  assert.equal(s.current, undefined);
  assert.ok(s.rows[1].radius > s.rows[0].radius);
  assert.ok(Number.isNaN(s.rows[1].delta));
  assert.equal(radarSeries(f, start + 78000).rows.length, 0);
});

test("O radar identifica a mediana estimada e não recua a base no tempo", () => {
  const f = empty("csv");
  f.points = [
    [start, -48],
    [start + 3000, -41],
  ];
  f.estimates = [[start + 2000, -42]];
  const s = radarSeries(f, start + 3000);
  assert.equal(s.estimated, true);
  assert.ok(Number.isNaN(s.rows[0].radius));
  assert.equal(s.rows[1].delta, 1);
});
