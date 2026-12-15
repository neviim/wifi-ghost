import test from "node:test";
import assert from "node:assert/strict";
import {
  heat,
  readCSV,
  mergeFeed,
  status,
  simulation,
  segment,
  empty,
  indexAt,
  reference,
  reliefRows,
} from "../src/data.ts";
const t = 1797295152000;
const state = {
  status: "Ao vivo",
  t,
  rssi: -42,
  consulta: t,
  pontos: [
    [t, -42],
    [t - 200, -40],
    [t, -42],
  ],
  janela: { base_apos: -41 },
  perfil: { perfil: "P02" },
};
test("ignora instantes repetidos e usa correção do monitor", () => {
  const a = mergeFeed(empty("live"), state);
  const b = mergeFeed(a, {
    ...state,
    pontos: [
      [t - 200, -41],
      [t, -42],
    ],
  });
  assert.deepEqual(b.points, [
    [t - 200, -41],
    [t, -42],
  ]);
  assert.deepEqual(b.bases, [[t, -41]]);
  assert.ok(Number.isNaN(reference(b, t - 10)));
  assert.equal(reference(b, t), -41);
  assert.ok(Number.isNaN(reference(b, t + 5010)));
});
test("respostas incompletas, desconexão, atraso e recuperação", () => {
  assert.equal(status(null), "Resposta inválida");
  assert.equal(status({ status: "USB indisponível" }), "USB indisponível");
  assert.equal(status({ ...state, pontos: null }, t), "Resposta incompleta");
  assert.equal(status({ ...state, consulta: t - 10100 }, t), "Dados antigos");
  assert.equal(
    status({ ...state, consulta: t + 16000 }, t + 16000),
    "Dados antigos",
  );
  assert.equal(status(state, t), "Ao vivo");
});
test("roteiro sintético de oito minutos", () => {
  const d = simulation(),
    t0 = d.points[0][0],
    time = (i) => t0 + i * 1000;
  assert.equal(d.points.length, 465);
  assert.equal(
    d.points[indexAt(d.points, time(100))][1] - reference(d, time(100)),
    7,
  );
  assert.equal(reference(d, time(209)), -42);
  assert.equal(reference(d, time(210)), -36);
  assert.deepEqual(
    d.events.map((e) => e.t),
    [time(210), time(300)],
  );
  assert.equal(segment(d.points, time(330), time(344)).length, 0);
  assert.ok(Number.isNaN(reference(d, time(345))));
  assert.equal(reference(d, time(450)), -42);
});
test("mapa exige 54 s e pondera um voto por segundo", () => {
  const a = t - (t % 60000);
  const p = Array.from({ length: 53 }, (_, i) => [a + 1000 * i, -40]);
  assert.ok(Number.isNaN(heat(p)[0].amp));
  p.push(...Array.from({ length: 500 }, (_, i) => [a + 53000 + i, -70]));
  assert.equal(heat(p)[0].amp, 0);
});
const csv = (rows) =>
  readCSV(
    new Blob([
      "timestamp;comodo;rssi_dbm;link_mbps;indice;movimento\r\n",
      ...rows.map(([t, v]) => t + ";;" + v + ";72;0;0\n"),
    ]).stream(),
    new AbortController().signal,
  );
test("CSV com virada do dia, duplicação, inválidos e conflito", async () => {
  const a = Date.parse("2026-12-14T00:00:00-03:00");
  const result = await csv([
    [a, -41],
    [a, -41],
    [a - 500, -38],
    [a + 1, -127],
    [a + 2, -41],
    [a + 2, -45],
    [a + 2, -41],
  ]);
  assert.deepEqual(result.points, [
    [a - 500, -38],
    [a, -41],
  ]);
  assert.equal(result.invalid, 2);
});
test("rejeita arquivo estranho", async () => {
  await assert.rejects(
    readCSV(new Blob(["errado"]).stream(), new AbortController().signal),
    /Cabeçalho/,
  );
});

import { guide, estimates, tint, radial } from "../src/data.ts";
test("radar amplia 1 dB, preserva sinal e limita extremos", () => {
  assert.ok(radial(1) - radial(0) > 0.13);
  assert.ok(radial(0) - radial(-1) > 0.13);
  assert.ok(radial(70) < 1 && radial(-70) > 0);
  assert.equal(new Set([-3, -2, -1, 0, 1, 2, 3].map(tint)).size, 7);
});
test("linha segue a referência disponível, sem cruzar interrupção", () => {
  const f = simulation(),
    a = f.points[0][0];
  assert.equal(guide(f, a + 209000), -42);
  assert.equal(guide(f, a + 210000), -36);
  assert.ok(Number.isNaN(guide(f, a + 337000)));
  assert.equal(tint(6), "#ff524f");
  assert.equal(tint(-6), "#be73ff");
});
test("estimativa visual por trecho só onde falta histórico anterior", () => {
  const f = empty("csv");
  const samples = (start, v) =>
    Array.from({ length: 15 }, (_, i) => [start + 1000 * i, v]);
  f.estimates = estimates([...samples(t, -39), ...samples(t + 40000, -48)]);
  assert.equal(guide(f, t), -39);
  assert.ok(Number.isNaN(guide(f, t + 22000)));
  assert.equal(guide(f, t + 45000), -48);
  f.source = "live";
  f.bases = [[t + 46000, -42]];
  assert.equal(guide(f, t + 46000), -42);
  assert.ok(Number.isNaN(guide(f, t + 53000)));
  assert.deepEqual(estimates([[t, -40]]), []);
});

test("perda da base exibe uma estimativa separada até a recuperação", () => {
  const gap = { ...state, janela: null, perfil: null, pontos: [[t, -42]] };
  const normal = mergeFeed(empty("live"), state);
  const paused = mergeFeed(normal, {
    ...gap,
    t: t + 9000,
    pontos: [
      [t, -42],
      [t + 9000, -42],
    ],
  });
  assert.ok(Number.isNaN(guide(paused, t + 9000)));
  const pontos = Array.from({ length: 12 }, (_, i) => [
    t + 9000 + 1000 * i,
    i === 11 ? -42 : -38,
  ]);
  const estimated = mergeFeed(paused, { ...gap, t: t + 20000, pontos });
  assert.equal(guide(estimated, t + 20000), -38);
  assert.ok(Number.isNaN(reference(estimated, t + 20000)));
  const restored = mergeFeed(estimated, {
    ...state,
    t: t + 22000,
    pontos: [...pontos, [t + 22000, -42]],
  });
  assert.equal(guide(restored, t + 22000), -41);
  assert.equal(guide(restored, t + 20000), -38);
});

test("Relevo denso usa até cinco amostras por segundo e preserva picos", () => {
  const f = empty("csv");
  f.bases = [[t, -42]];
  for (let i = 0; i <= 300; i++) f.points.push([t + i * 200, -42]);
  f.points[1][1] = -35;
  f.points[3][1] = -48;
  f.points.push([t + 60100, -20]);
  for (const limit of [60, 120, 300]) {
    const { rows, relative } = reliefRows(f, t + 60000, limit);
    assert.equal(relative, true);
    assert.equal(rows.length, limit);
    assert.deepEqual(rows[0], [t + 200, 7]);
    assert.equal(rows.at(-1)[0], t + 60000);
  }
});
test("Relevo mantém as lacunas e usa a média apenas sem referência", () => {
  const f = empty("csv");
  f.points = [
    [t, -45],
    [t + 200, -42],
    [t + 30000, -39],
  ];
  assert.deepEqual(reliefRows(f, t + 30000, 300), {
    relative: false,
    rows: [
      [t, -3],
      [t + 200, 0],
      [t + 30000, 3],
    ],
  });
  f.bases = [[t + 200, -41]];
  assert.deepEqual(reliefRows(f, t + 30000, 300), {
    relative: true,
    rows: [
      [t + 200, -1],
      [t + 30000, 2],
    ],
  });
  assert.deepEqual(reliefRows(f, t + 100000, 300).rows, []);
});
