export type Point = [number, number];
export type Mark = {
  t: number;
  tipo: string;
  anterior: number;
  mediana: number;
};
export type Note = [number, string, string];
export type Source = "live" | "demo" | "csv";
export interface Feed {
  points: Point[];
  estimates?: Point[];
  events: Mark[];
  notes: Note[];
  bases: Point[];
  profiles: [number, string][];
  source: Source;
}
export const empty = (source: Source): Feed => ({
  points: [],
  events: [],
  notes: [],
  bases: [],
  profiles: [],
  source,
});
export const valid = (t: number, v: number) =>
  Number.isSafeInteger(t) &&
  t >= 1e12 &&
  t < 1e13 &&
  Number.isFinite(v) &&
  v < 0 &&
  v > -127;
export function indexAt(p: [number, unknown][], t: number) {
  let lo = 0,
    hi = p.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (p[mid][0] <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}
export function segment(p: Point[], a: number, b: number) {
  return p.slice(indexAt(p, a - 1) + 1, indexAt(p, b) + 1);
}
export function median(v: number[]) {
  const a = [...v].sort((a, b) => a - b);
  return (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2;
}
export function status(d: any, now = Date.now()) {
  if (!d || typeof d.status !== "string") return "Resposta inválida";
  if (d.status !== "Ao vivo") return d.status;
  if (
    !valid(d.t, d.rssi) ||
    !Number.isFinite(d.consulta) ||
    !Array.isArray(d.pontos) ||
    !d.pontos.some(
      (p: any) => Array.isArray(p) && p[0] === d.t && p[1] === d.rssi,
    )
  )
    return "Resposta incompleta";
  return Math.abs(now - d.t) > 15000 || Math.abs(now - d.consulta) > 10000
    ? "Dados antigos"
    : "Ao vivo";
}
export function mergeFeed(prev: Feed, d: any): Feed {
  const t = d.t;
  const points: Point[] = [
    ...new Map<number, number>(
      d.pontos.filter(
        (p: any) =>
          Array.isArray(p) &&
          valid(p[0], p[1]) &&
          p[0] >= t - 300000 &&
          p[0] <= t,
      ),
    ),
  ].sort((a, b) => a[0] - b[0]);
  const events: Mark[] = Array.isArray(d.eventos)
    ? d.eventos.filter(
        (e: any) =>
          e &&
          valid(e.t, e.mediana) &&
          valid(e.t, e.anterior) &&
          ["retorno", "mudança"].includes(e.tipo) &&
          e.t <= t,
      )
    : [];
  const notes: Note[] = Array.isArray(d.notas)
    ? d.notas.filter(
        (n: any) =>
          Array.isArray(n) &&
          Number.isFinite(n[0]) &&
          ["aberta", "fechada"].includes(n[1]),
      )
    : [];
  const cutoff = t - 330000;
  const bases: Point[] = prev.bases.filter(([x]) => x >= cutoff && x < t);
  const profiles = prev.profiles.filter(([x]) => x >= cutoff && x < t);
  const base = d.janela?.base_apos;
  bases.push([t, valid(t, base) ? base : NaN]);
  profiles.push([
    t,
    typeof d.perfil?.perfil === "string" ? d.perfil.perfil : "—",
  ]);
  const initial = !prev.points.length || t - prev.points.at(-1)![0] >= 5000;
  const visual = initial
    ? estimates(points)
    : (prev.estimates ?? []).filter(([stamp]) => stamp < t);
  // Keep estimates outside the measured base and never carry one over an outage.
  if (!valid(t, base)) {
    let start = points.length - 1;
    while (
      start > 0 &&
      t - points[start - 1][0] <= 30000 &&
      points[start][0] - points[start - 1][0] < 5000
    )
      start--;
    visual.push([
      t,
      t - points[start][0] >= 10000
        ? median(points.slice(start).map((p) => p[1]))
        : NaN,
    ]);
  } else if (Number.isFinite(visual.at(-1)?.[1])) visual.push([t, NaN]);
  const keep = Math.max(0, indexAt(visual, cutoff));
  return {
    points,
    source: "live",
    events,
    notes,
    bases,
    profiles,
    estimates: visual.slice(keep),
  };
}
export function reference(feed: Feed, t: number) {
  const i = indexAt(feed.bases, t),
    b = feed.bases[i];
  return b && (feed.source !== "live" || t - b[0] < 5000) ? b[1] : NaN;
}
export function simulation(): Feed {
  const f = empty("demo"),
    start = Date.UTC(2026, 11, 14, 17),
    time = (s: number) => start + s * 1000;
  for (let s = 0; s < 480; s++)
    if (s < 330 || s >= 345)
      f.points.push([
        time(s),
        s === 100 ? -35 : s >= 120 && s < 210 ? -36 : -42,
      ]);
  f.events = [
    { t: time(210), tipo: "mudança", anterior: -42, mediana: -36 },
    { t: time(300), tipo: "retorno", anterior: -36, mediana: -42 },
  ];
  f.bases = [
    [time(90), -42],
    [time(210), -36],
    [time(300), -42],
    [time(330), NaN],
    [time(450), -42],
  ];
  f.profiles = [
    [time(90), "P01"],
    [time(210), "P02"],
    [time(300), "P01"],
    [time(330), "—"],
    [time(450), "P03"],
  ];
  f.notes = [[time(100), "aberta", "Simulação"]];
  return f;
}
export async function readCSV(
  stream: ReadableStream<Uint8Array<ArrayBuffer>>,
  signal: AbortSignal,
) {
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader();
  const map = new Map<number, number>(),
    seen = new Set<number>();
  let rest = "",
    header = false,
    count = 0,
    invalid = 0;
  function line(row: string) {
    if (!row.trim()) return;
    if (!header) {
      if (row.trim() !== "timestamp;comodo;rssi_dbm;link_mbps;indice;movimento")
        throw Error("Cabeçalho incompatível com o Sensor Wi-Fi.");
      header = true;
      return;
    }
    const p = row.split(";"),
      t = Number(p[0]),
      v = Number(p[2]);
    if (p.length !== 6 || !valid(t, v)) {
      invalid++;
      return;
    }
    if (map.has(t) && map.get(t) !== v) {
      seen.add(t);
      map.delete(t);
      return;
    }
    if (!seen.has(t)) map.set(t, v);
  }
  try {
    while (true) {
      signal.throwIfAborted();
      const { value, done } = await reader.read();
      if (done) break;
      rest += value;
      const rows = rest.split("\n");
      rest = rows.pop()!;
      if (rest.length > 65536) throw Error("Linha muito longa.");
      for (const r of rows) line(r);
      if (map.size > 1_000_000)
        throw Error("Selecione até um milhão de leituras.");
      if (++count % 15 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    line(rest);
  } finally {
    await reader.cancel().catch(() => {});
  }
  if (map.size < 2) throw Error("Faltam leituras válidas no arquivo.");
  return {
    points: [...map].sort((a, b) => a[0] - b[0]),
    invalid: invalid + seen.size,
  };
}
// Each represented second has equal weight. A minute with <90% coverage stays blank.
export function heat(points: Point[]) {
  const minutes = new Map<number, number[]>();
  for (let i = 0; i < points.length;) {
    const second = Math.floor(points[i][0] / 1000),
      minute = Math.floor(second / 60) * 60000;
    const values = [];
    while (i < points.length && Math.floor(points[i][0] / 1000) === second)
      values.push(points[i++][1]);
    if (!minutes.has(minute)) minutes.set(minute, []);
    minutes.get(minute)!.push(median(values));
  }
  return [...minutes].map(([t, vs]) => {
    vs.sort((a, b) => a - b);
    const q = (p: number) => {
      const i = (vs.length - 1) * p;
      return (
        vs[Math.floor(i)] + (vs[Math.ceil(i)] - vs[Math.floor(i)]) * (i % 1)
      );
    };
    return {
      t,
      coverage: vs.length,
      amp: vs.length >= 54 ? q(0.9) - q(0.1) : NaN,
    };
  });
}

// The monitor is authoritative. Estimates are only a visual guide for imported
// measurements or the initial part of a live feed that has no recorded baseline.
export function estimates(points: Point[]) {
  const out: Point[] = [];
  for (let i = 0; i < points.length;) {
    const begin = i,
      start = points[i][0];
    while (
      i < points.length &&
      points[i][0] - start < 30000 &&
      (i === begin || points[i][0] - points[i - 1][0] < 5000)
    )
      i++;
    const end = points[i - 1][0];
    if (end - start >= 10000)
      out.push([start, median(points.slice(begin, i).map((p) => p[1]))]);
    while (i < points.length && points[i][0] - points[i - 1][0] < 5000) i++;
    if (i < points.length) out.push([points[i - 1][0] + 1, NaN]);
  }
  return out;
}
export function guide(f: Feed, t: number) {
  const actual = reference(f, t);
  if (Number.isFinite(actual) || !f.estimates?.length) return actual;
  const est = f.estimates[indexAt(f.estimates, t)];
  if (!est) return NaN;
  if (
    f.source === "live" &&
    t >= (f.bases[0]?.[0] ?? Infinity) &&
    t - est[0] >= 5000
  )
    return NaN;
  return est[1];
}
export const threshold = 3;
export function tint(delta: number) {
  if (!Number.isFinite(delta) || delta === 0) return "#42e3fa";
  if (delta > 0)
    return delta >= threshold ? "#ff524f" : delta >= 2 ? "#ff8c60" : "#ffbf77";
  return delta <= -threshold ? "#be73ff" : delta <= -2 ? "#997dff" : "#869fff";
}
// Soft saturation leaves room for extreme values without sacrificing small changes.
export function radial(delta: number) {
  return 0.6 + 0.39 * Math.tanh(delta / 2.65);
}

// Use at most one measured point per interval, keeping brief excursions and gaps.
export function reliefRows(f: Feed, t: number, limit: number) {
  const points = segment(f.points, t - 60000 + 1, t);
  const relative = points.some(([at]) => Number.isFinite(guide(f, at)));
  const mean =
    points.reduce((sum, [, v]) => sum + v, 0) / Math.max(1, points.length);
  const rows: Point[] = [];
  let previous = -1;
  for (const [at, v] of points) {
    const delta = v - (relative ? guide(f, at) : mean);
    if (!Number.isFinite(delta)) continue;
    const bucket = Math.floor(((t - at) * limit) / 60000);
    if (bucket === previous) {
      if (Math.abs(rows[rows.length - 1][1]) > Math.abs(delta)) continue;
      rows.pop();
    }
    rows.push([at, delta]);
    previous = bucket;
  }
  return { rows, relative };
}

// One clockwise turn per minute, with second 00 at twelve o'clock.
export function radarAngle(time: number) {
  return ((time % 60000) / 60000 - 0.25) * 2 * Math.PI;
}

export function radarSeries(f: Feed, t: number) {
  const base = guide(f, t),
    relative = Number.isFinite(base);
  let min = Infinity,
    max = -Infinity;
  const rows = segment(f.points, t - 59999, t).map(([at, value]) => {
    min = Math.min(min, value);
    max = Math.max(max, value);
    const delta = relative ? value - guide(f, at) : NaN;
    // Reserve the hub and chapter ring for the central display and seconds.
    const radius = relative
      ? 0.55 + 0.56 * (radial(delta) - radial(0))
      : 0.33 + 0.44 * Math.min(1, Math.max(0, (value + 100) / 80));
    return { at, value, delta, radius, angle: radarAngle(at) };
  });
  const end = rows.at(-1);
  const current = end && t - end.at < 5000 ? end : undefined;
  return {
    t,
    base,
    relative,
    estimated: relative && !Number.isFinite(reference(f, t)),
    rows,
    current,
    min,
    max,
  };
}

export const variationIndex = (t: number, at: number) =>
  59 - Math.floor((t - at) / 1000);

// The caller passes the sorted points in [t - 60 s, t]. The second reading
// timestamps each comparison. Bins run oldest first and end exactly at t.
export function variation(points: Point[], t: number) {
  const seconds = Array.from({ length: 60 }, (_, i) => ({
    end: t - (59 - i) * 1000,
    counts: [0, 0, 0],
    rise: 0,
    fall: 0,
  }));
  const counts = [0, 0, 0];
  let high: Point | undefined, low: Point | undefined;
  for (let i = 1; i < points.length; i++) {
    const [at, value] = points[i],
      [previous, last] = points[i - 1];
    if (
      previous < t - 60000 ||
      at > t ||
      at <= previous ||
      at - previous >= 5000
    )
      continue;
    const bin = seconds[variationIndex(t, at)];
    const change = value - last;
    const direction = change === 0 ? 0 : change > 0 ? 1 : 2;
    counts[direction]++;
    bin.counts[direction]++;
    bin.rise = Math.max(bin.rise, change);
    bin.fall = Math.min(bin.fall, change);
    if (change > (high?.[1] ?? 0)) high = [at, change];
    if (change < (low?.[1] ?? 0)) low = [at, change];
  }
  const changed = counts[1] + counts[2];
  return { counts, changed, total: counts[0] + changed, seconds, high, low };
}
