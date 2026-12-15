import { indexAt, guide, tint, threshold, type Feed, type Point } from "./data";
export const clock = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
export const date = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
});
export const when = (t: number) => date.format(t) + " · " + clock.format(t);
export const fmt = (v: number) =>
  Number.isFinite(v)
    ? v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })
    : "—";
const cyan = "#42e3fa";
export function ctx(c: HTMLCanvasElement) {
  const w = c.clientWidth,
    h = c.clientHeight,
    d = Math.min(devicePixelRatio, 2);
  c.width = w * d;
  c.height = h * d;
  const g = c.getContext("2d")!;
  g.scale(d, d);
  g.font = '11px "IBM Plex Mono",monospace';
  return { w, h, g };
}
function line(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  X: number,
  Y: number,
  color: string,
  width = 1,
) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(X, Y);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
function dot(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  col: string | CanvasGradient,
) {
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
export function limits(p: Point[]) {
  let low = Infinity,
    high = -Infinity;
  for (const [, v] of p) {
    low = Math.min(v, low);
    high = Math.max(v, high);
  }
  return [low, high];
}
// Preserve both extremes of every pixel column, including short spikes.
function reduce(p: Point[], x: (t: number) => number) {
  const out: Point[] = [];
  for (let i = 0; i < p.length;) {
    let a = i,
      b = i,
      start = i,
      k = Math.floor(x(p[i][0]));
    while (
      i < p.length &&
      Math.floor(x(p[i][0])) === k &&
      (i === start || p[i][0] - p[i - 1][0] < 5000)
    ) {
      if (p[i][1] < p[a][1]) a = i;
      if (p[i][1] > p[b][1]) b = i;
      i++;
    }
    for (const j of new Set([start, Math.min(a, b), Math.max(a, b), i - 1]))
      out.push(p[j]);
  }
  return out;
}
export function chart(
  c: HTMLCanvasElement,
  p: Point[],
  a: number,
  b: number,
  mark: number,
  small = false,
  extra: Point[] = [],
  history?: Feed,
) {
  const { w, h, g } = ctx(c);
  if ((!p.length && !extra.length) || w < 10) return;
  const l = small ? 3 : 38,
    r = w - (small ? 5 : 12),
    top = small ? 4 : 16,
    bottom = h - (small ? 5 : 25);
  const [min, max] = limits(p),
    [m2, h2] = limits(extra);
  const x = (t: number) => l + ((r - l) * (t - a)) / Math.max(1, b - a);
  const trace = history
    ? reduce(p, x).map(([time, value]) => ({
        time,
        value,
        base: guide(history, time),
      }))
    : [];
  let lo = min,
    hi = max;
  for (const { base } of trace)
    if (Number.isFinite(base)) {
      lo = Math.min(lo, base);
      hi = Math.max(hi, base);
    }
  const low = Math.floor(Math.min(lo, m2)) - (small ? 0 : 1),
    high = Math.ceil(Math.max(hi, h2)) + (small ? 0 : 1);
  const y = (v: number) =>
    high === low
      ? (bottom + top) / 2
      : top + ((high - v) / (high - low)) * (bottom - top);
  if (!small) {
    g.fillStyle = "#9ba3ab";
    const step = Math.max(1, Math.ceil((high - low) / 4));
    for (let v = high; v >= low; v -= step) {
      line(g, l, y(v), r, y(v), "#333638");
      g.fillText(String(v), 0, y(v) + 3);
    }
    const ticks = Math.max(2, Math.floor((r - l) / 142));
    for (let i = 0; i <= ticks; i++) {
      const t = a + (i * (b - a)) / ticks,
        land = x(t);
      line(g, land, top, land, bottom, "#26292c");
      g.textAlign = i === ticks ? "right" : i === 0 ? "left" : "center";
      g.fillText(clock.format(t), land, h - 4);
    }
  }
  function one(points: Point[], color: string) {
    const view = reduce(points, x),
      fill = g.createLinearGradient(0, top, 0, bottom + 4);
    fill.addColorStop(0, color + "4d");
    fill.addColorStop(1, color + "00");
    for (let i = 0; i < view.length;) {
      const start = i;
      g.beginPath();
      g.moveTo(x(view[i][0]), y(view[i][1]));
      i++;
      while (
        i < view.length &&
        (view[i][0] - view[i - 1][0] < 5000 ||
          (!small && (b - a) / (r - l) >= 5000))
      ) {
        const prev = view[i - 1],
          pt = view[i];
        if (
          pt[0] - prev[0] >= 5000 &&
          indexAt(points, pt[0]) - indexAt(points, prev[0]) === 1
        )
          break;
        g.lineTo(x(pt[0]), y(pt[1]));
        i++;
      }
      const last = view[i - 1];
      g.strokeStyle = color;
      g.lineWidth = small ? 1.45 : 1.55;
      g.shadowBlur = 5;
      g.shadowColor = color + "55";
      g.stroke();
      g.shadowBlur = 0;
      if (start + 1 === i) dot(g, x(last[0]), y(last[1]), 2, color);
      g.lineTo(x(last[0]), bottom + 1);
      g.lineTo(x(view[start][0]), bottom + 1);
      g.fillStyle = fill;
      g.fill();
    }
  }
  if (!history) one(p, cyan);
  else {
    // Paint the signed area only between the sample and its own reference.
    // A level change or gap starts a new region, never a diagonal reference.

    g.lineJoin = "round";
    for (let i = 0; i < trace.length; i++) {
      const { time, value, base } = trace[i],
        prev = trace[i - 1];
      const X = x(time),
        Y = y(value),
        d = value - base;
      const color = tint(d);
      if (
        !prev ||
        (time - prev.time >= 5000 &&
          indexAt(p, time) - indexAt(p, prev.time) === 1)
      ) {
        dot(g, X, Y, 2, color);
        continue;
      }
      const x0 = x(prev.time),
        y0 = y(prev.value);
      if (Number.isFinite(base) && base === prev.base) {
        const B = y(base);

        const piece = (
          l: number,
          v: number,
          r: number,
          u: number,
          diff: number,
        ) => {
          const c = tint(diff);
          if (diff !== 0) {
            g.beginPath();
            g.moveTo(l, B);
            g.lineTo(l, v);
            g.lineTo(r, u);
            g.lineTo(r, B);
            g.closePath();
            g.fillStyle = c + (Math.abs(diff) >= threshold ? "55" : "2b");
            g.fill();
          }
          line(g, l, v, r, u, c, Math.abs(diff) >= threshold ? 2.5 : 1.8);
        };
        const old = prev.value - base;
        if (old * d < 0) {
          const cross = x0 + ((X - x0) * old) / (old - d);
          piece(x0, y0, cross, B, old);
          piece(cross, B, X, Y, d);
        } else piece(x0, y0, X, Y, Math.abs(d) >= Math.abs(old) ? d : old);
      } else line(g, x0, y0, X, Y, cyan, 1.6);
      if (
        Math.abs(d) >= threshold &&
        Math.abs(prev.value - prev.base) < threshold
      )
        dot(g, X, Y, 3, color);
    }
    g.save();
    g.setLineDash([7, 5]);
    g.lineWidth = 1.7;
    g.strokeStyle = "#ff962c";
    // Use a continuous dash phase even for very densely sampled series.
    g.beginPath();
    for (let i = 0; i < trace.length; i++) {
      const { time, base } = trace[i],
        prev = trace[i - 1];
      if (!Number.isFinite(base)) continue;
      if (
        !prev ||
        !Number.isFinite(prev.base) ||
        (time - prev.time >= 5000 &&
          indexAt(p, time) - indexAt(p, prev.time) === 1)
      )
        g.moveTo(x(time), y(base));
      else {
        g.lineTo(x(time), y(prev.base));
        if (prev.base !== base) g.lineTo(x(time), y(base));
      }
    }
    g.stroke();
    g.restore();
  }
  if (extra.length) one(extra, "#ad8dff");
  const pt = p[indexAt(p, mark)];
  if (pt && mark <= b && mark - pt[0] < 5000) {
    if (!small) line(g, x(pt[0]), top, x(pt[0]), bottom, "#53e5fb66");
    g.shadowBlur = 10;
    const color = history ? tint(pt[1] - guide(history, pt[0])) : cyan;
    g.shadowColor = color;
    dot(g, x(pt[0]), y(pt[1]), 4, color);
    dot(g, x(pt[0]), y(pt[1]), 1.6, "#ffffff");
    g.shadowBlur = 0;
  }
}
