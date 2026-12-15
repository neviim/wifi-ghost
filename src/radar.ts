import { clock, fmt } from "./charts";
import { radarAngle, radarSeries, threshold, tint, type Feed } from "./data";
import { arc, disk, ray, bezel, type Pen } from "./instrument";

const tau = 2 * Math.PI;
const { sin, cos, min, max, abs } = Math;
const cyan = "#56e6fd",
  orange = "#ff9b4e",
  mint = "#82e8b9",
  violet = "#b399ff";
const mono = '"IBM Plex Mono", monospace',
  sans = '"Space Grotesk", sans-serif';
type Series = ReturnType<typeof radarSeries>;
type Sample = Series["rows"][number];

function face(g: Pen, r: number, large: boolean) {
  const metal = bezel(g, r);
  g.save();
  g.shadowColor = "#000b";
  g.shadowBlur = r * 0.1;
  g.shadowOffsetY = 5;
  disk(g, 0, 0, r * 0.955, metal);
  g.restore();
  disk(g, 0, 0, r * 0.943, "#060b10");
  const glass = g.createRadialGradient(0, -0.12 * r, 0, 0, 0, r);
  glass.addColorStop(0, "#103449");
  glass.addColorStop(0.53, "#0a2231");
  glass.addColorStop(0.86, "#09141d");
  glass.addColorStop(1, "#1b2831");
  disk(g, 0, 0, r * 0.929, glass);
  arc(g, r * 0.926, 0, tau, "#5e7888", 1);
  arc(g, r * 0.782, 0, tau, "#416175", 1);
  // Brushed minute scale and recessed divisions.
  for (let i = 0; i < 120; i++) {
    const a = (i * tau) / 120,
      major = i % 10 === 0,
      quarter = i % 30 === 0;
    ray(
      g,
      a,
      r * (major ? 0.894 : i % 2 ? 0.913 : 0.904),
      0.923 * r,
      quarter ? orange : major ? "#e6eff0" : i % 2 ? "#506779" : "#94aebd",
      quarter ? 2.8 : major ? 1.5 : 1,
    );
    if (major)
      ray(g, a, r * 0.29, r * 0.782, quarter ? "#476170" : "#274354", 0.8);
  }
  for (const f of [0.33, 0.4, 0.475, 0.55, 0.625, 0.7, 0.77]) {
    arc(g, r * f, 0, tau, "#315164", 0.72);
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (let i = 0; i < 60; i += 5) {
    const a = radarAngle(i * 1000),
      major = i % 15 === 0;
    if (!large && !major) continue;
    g.font =
      (major ? "600 " : "400 ") +
      max(major ? 10 : 9, min(major ? 22 : 16, r * (major ? 0.074 : 0.054))) +
      "px " +
      mono;
    g.fillStyle = major ? "#f1f8ff" : "#94b0bd";
    g.fillText(
      String(i).padStart(2, "0"),
      cos(a) * r * 0.837,
      sin(a) * r * 0.837,
    );
  }
}

// Each readout is linked to a raised outer gauge. All four use the same dBm scale.
function gauge(
  g: Pen,
  r: number,
  w: number,
  h: number,
  side: number,
  up: number,
  name: string,
  value: number,
  color: string,
  compact: boolean,
) {
  const a = Math.atan2(up, side);
  const start = a - 0.55,
    end = a + 0.55,
    mid = 0.995 * r;
  const has = Number.isFinite(value);
  const width = max(4, min(11, 0.035 * r));
  g.save();
  g.lineCap = "round";
  arc(g, mid, start, end, "#030608", width + 4);
  arc(g, mid, start, end, "#35404a", width);
  if (has) {
    const stop = start + (end - start) * min(1, max(0, (value + 90) / 60));
    g.shadowBlur = 7;
    g.shadowColor = color + "55";
    arc(g, mid, start, stop, color, width);
    g.shadowBlur = 0;
    const x = mid * cos(stop),
      y = mid * sin(stop);
    disk(g, x, y, width * 0.97, "#070d12");
    disk(g, x, y, width * 0.64, "#f5fdff");
  }
  const anchor = r * 0.747;
  const edge = min(w / 2 - 20, r * 1.78);
  const tx = side * edge;
  const ty = up * r * 0.61;
  if (!compact) {
    const corner = r * 0.9;
    g.beginPath();
    g.moveTo(side * anchor, up * anchor);
    g.lineTo(side * corner, ty);
    g.lineTo(tx, ty);
    g.strokeStyle = color + "8c";
    g.lineWidth = 1;
    g.stroke();
    disk(g, side * anchor, up * anchor, 2.65, color);
    g.textAlign = side < 0 ? "left" : "right";
    const unit = max(10, min(16, r * 0.059));
    g.fillStyle = "#c1cdd5";
    g.font = "500 " + unit + "px " + mono;
    g.fillText(name, tx, ty - unit * 1.38);
    g.font = "600 " + unit * 1.94 + "px " + sans;
    g.fillStyle = color;
    const number = has ? fmt(value) : "—";
    const sub = unit * 2.06,
      offset = g.measureText(number).width + 5;
    const suffix = has ? unit * 1.8 + 5 : 0;
    const room = edge - r * 0.915;
    const digits = min(offset - 5, room - suffix);
    g.fillText(number, side > 0 ? tx - suffix : tx, ty + sub, digits);
    if (has) {
      g.font = unit + "px " + mono;
      g.fillStyle = "#a1b1bc";
      g.fillText(
        "dBm",
        side > 0 ? tx : tx + digits + 5,
        ty + sub + unit * 0.28,
      );
    }
  } else {
    const x = side * (w / 2 - 7),
      y = up * (h / 2 - 13);
    g.textAlign = side < 0 ? "left" : "right";
    g.fillStyle = "#aabdc9";
    g.font = "10px " + mono;
    g.fillText(name, x, y - up * 7 - 6);
    g.fillStyle = color;
    g.font = "600 12px " + sans;
    g.fillText(has ? fmt(value) + " dBm" : "—", x, y - up * 7 + 7);
  }
  g.restore();
}

function trace(g: Pen, r: number, s: Series) {
  const base = 0.55 * r;
  if (s.relative) {
    g.setLineDash([4, 4]);
    arc(g, base, 0, tau, orange, 1.55);
    g.setLineDash([]);
  }
  let prev: Sample | undefined;
  const peaks: Sample[] = [];
  g.lineJoin = "round";
  for (const point of s.rows) {
    const { at, angle: a, radius, delta } = point;
    if (!Number.isFinite(radius)) {
      prev = undefined;
      continue;
    }
    const ink = tint(delta),
      out = abs(delta) >= threshold;
    const len = r * radius;
    const age = (s.t - at) / 60000;
    if (prev && at - prev.at < 5000) {
      const start = prev.angle,
        x = cos(start) * prev.radius * r,
        y = sin(start) * prev.radius * r;
      if (s.relative) {
        g.globalAlpha = 0.18 + 0.14 * (1 - age);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(cos(a) * len, sin(a) * len);
        g.lineTo(cos(a) * base, sin(a) * base);
        g.lineTo(cos(start) * base, sin(start) * base);
        g.fillStyle = ink;
        g.fill();
      }
      g.globalAlpha = 0.55 + 0.45 * (1 - age);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(cos(a) * len, sin(a) * len);
      g.strokeStyle = ink;
      g.lineWidth = out ? 2.5 : 1.85;
      g.stroke();
    }
    g.globalAlpha = 0.55 + 0.45 * (1 - age);
    disk(g, len * cos(a), len * sin(a), out ? 1.45 : 1.12, ink);
    if (out) {
      const last = peaks.at(-1);
      if (
        !last ||
        at - last.at >= 3500 ||
        Math.sign(delta) !== Math.sign(last.delta)
      )
        peaks.push(point);
      else if (abs(delta) > abs(last.delta)) peaks[peaks.length - 1] = point;
    }
    prev = point;
  }
  g.globalAlpha = 1;
  for (const peak of peaks) {
    const ink = tint(peak.delta);
    const x = r * peak.radius * cos(peak.angle),
      y = r * peak.radius * sin(peak.angle);
    disk(g, x, y, 5.4, ink + "42");
    disk(g, x, y, 2.9, ink);
    disk(g, x, y, 1.25, "white");
  }
}

function hub(g: Pen, r: number, s: Series) {
  const offset = s.current && s.current.value - s.base;
  const color = tint(offset ?? NaN);
  const unit = max(9, min(16, r * 0.056));
  const size = r * 0.275;
  const value = s.relative ? offset : s.current?.value;
  const label =
    value === undefined
      ? "—"
      : (s.relative && value > 0 ? "+" : "") + fmt(value);
  g.save();
  disk(g, 0, 0, size + 4, "#03090f");
  disk(g, 0, 0, size + 2, bezel(g, size));
  disk(g, 0, 0, size, "#11171f");
  arc(g, size - 3, 0, tau, color + "68", 1);
  const inner = g.createLinearGradient(0, -size, 0, size);
  inner.addColorStop(0, "#21313c");
  inner.addColorStop(1, "#090e14");
  disk(g, 0, 0, size - 5, inner);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "500 " + unit + "px " + mono;
  g.fillStyle = "#adbfcb";
  g.fillText(s.relative ? "DESVIO" : "SINAL", 0, -size * 0.47, size * 1.35);
  g.font = "600 " + min(52, size * 0.59) + "px " + sans;
  g.fillStyle = color;
  g.shadowColor = color + "44";
  g.shadowBlur = 10;
  const digits = min(size * 1.03, g.measureText(label).width);
  const suffix = s.relative ? "dB" : "dBm";
  const small = unit * 1.08;
  const tail = small * (s.relative ? 1.25 : 1.87);
  g.fillText(label, -tail / 2 - 1, 1, digits);
  g.shadowBlur = 0;
  g.font = small + "px " + mono;
  g.fillText(suffix, digits / 2 + 2, 1 + size * 0.06, tail);
  g.fillStyle = "#d0d8e2";
  g.font = unit + "px " + mono;
  g.fillText(
    s.current ? clock.format(s.current.at) : "—",
    0,
    size * 0.46,
    1.36 * size,
  );
  g.restore();
}

// The sweep follows time. Only the white-centered beacon is a received sample.
function sweep(g: Pen, r: number, angle: number, point: Sample, phase: number) {
  const start = angle - 0.88;
  const wash = g.createConicGradient(start, 0, 0);
  wash.addColorStop(0, "#4bdfff00");
  wash.addColorStop(0.105, "#4bdfff25");
  wash.addColorStop(0.88 / tau, "#68efff70");
  g.beginPath();
  g.arc(0, 0, 0.782 * r, start, angle);
  g.arc(0, 0, 0.275 * r + 5, angle, start, true);
  g.closePath();
  g.fillStyle = wash;
  g.fill();
  g.shadowColor = cyan;
  g.shadowBlur = 9;
  ray(g, angle, 0.275 * r + 4, 0.782 * r, "#a3faff", 1.8);
  g.shadowBlur = 0;
  const x = cos(angle) * r * 0.78,
    y = sin(angle) * r * 0.78;
  disk(g, x, y, 3.3, cyan);
  disk(g, x, y, 1.7, "white");
  if (!Number.isFinite(point.radius)) return;
  g.save();
  g.translate(
    cos(point.angle) * r * point.radius,
    sin(point.angle) * r * point.radius,
  );
  const color = tint(point.delta);
  const radius = max(4, min(9, r * 0.026));
  g.globalAlpha = 0.83 * (1 - phase);
  arc(g, radius * (1.45 + phase * 2.4), 0, tau, color, 1.6);
  g.globalAlpha = 1;
  g.shadowBlur = 13;
  g.shadowColor = color;
  disk(g, 0, 0, radius + 1, color);
  g.shadowBlur = 0;
  disk(g, 0, 0, radius * 0.72, "#0a1d25");
  disk(g, 0, 0, radius * 0.46, "white");
  g.restore();
}

export function radar(canvas: HTMLCanvasElement, caption: HTMLElement) {
  const g = canvas.getContext("2d")!;
  const layer = document.createElement("canvas");
  const base = layer.getContext("2d")!;
  let series: Series,
    w = 0,
    h = 0,
    r = 0,
    dpr = 1,
    dirty = false,
    last = 0,
    pointer: number | undefined;
  const title = "60 s por volta";
  function paint() {
    const s = series;
    const compact = w < 520 || h < 230;
    r = min(h * 0.468, compact ? w * 0.425 : (w / 2 - 105) / 0.99);
    if (r < 18) return;
    base.setTransform(dpr, 0, 0, dpr, 0, 0);
    base.clearRect(0, 0, w, h);
    base.translate(w / 2, h / 2);
    face(base, r, r > 132);
    gauge(
      base,
      r,
      w,
      h,
      -1,
      -1,
      "SINAL",
      s.current?.value ?? NaN,
      cyan,
      compact,
    );
    gauge(
      base,
      r,
      w,
      h,
      1,
      -1,
      s.estimated ? "MEDIANA" : "BASE",
      s.base,
      orange,
      compact,
    );
    gauge(base, r, w, h, -1, 1, "MÍNIMO", s.min, violet, compact);
    gauge(base, r, w, h, 1, 1, "MÁXIMO", s.max, mint, compact);
    trace(base, r, s);
    hub(base, r, s);
  }
  function inspect() {
    if (pointer === undefined) return;
    const s = series;
    const target = s.t - ((s.t - pointer + 60000) % 60000);
    const hit = s.rows.reduce<Sample | undefined>(
      (best, p) =>
        !best || abs(p.at - target) < abs(best.at - target) ? p : best,
      undefined,
    );
    if (!hit || abs(hit.at - target) > 1000 || !Number.isFinite(hit.radius)) {
      caption.textContent = "Sem leitura";
      return;
    }
    const { at, angle, radius, value } = hit;
    ray(g, angle, 0.29 * r, 0.79 * r, "#d7edf79c", 1);
    g.save();
    g.translate(cos(angle) * r * radius, sin(angle) * r * radius);
    arc(g, 6, 0, tau, "#fff", 1.7);
    g.restore();
    const label = clock.format(at) + " · " + fmt(value) + " dBm";
    if (caption.textContent !== label) caption.textContent = label;
  }
  let tapTimer: number | undefined;
  canvas.onpointerdown = canvas.onpointermove = (e) => {
    window.clearTimeout(tapTimer);
    const x = e.offsetX - w / 2,
      y = e.offsetY - h / 2;
    const d = Math.hypot(x, y);
    if (d < 0.29 * r || d > 0.94 * r) {
      clearPointer();
      return;
    }
    pointer = ((Math.atan2(y, x) / tau + 1.25) % 1) * 60000;
    dirty = true;
  };
  function clearPointer() {
    window.clearTimeout(tapTimer);
    if (pointer === undefined) return;
    pointer = undefined;
    if (!canvas.hidden) caption.textContent = title;
    dirty = true;
  }
  canvas.onkeydown = (e) => {
    if (e.key === "Escape" && pointer !== undefined) {
      e.stopPropagation();
      clearPointer();
      return;
    }
    if (!["ArrowLeft", "ArrowRight"].includes(e.key) || !series) return;
    e.preventDefault();
    const origin = pointer ?? series.t % 60000;
    pointer =
      (origin + (e.key === "ArrowRight" ? 1000 : -1000) + 60000) % 60000;
    dirty = true;
  };
  canvas.onblur = clearPointer;
  // Touch devices emit pointerleave immediately after a tap.
  canvas.onpointerleave = (e) => {
    if (e.pointerType === "touch")
      tapTimer = window.setTimeout(clearPointer, 3500);
    else clearPointer();
  };
  canvas.onpointercancel = clearPointer;
  return {
    clearPointer,
    update(f: Feed, t: number) {
      series = radarSeries(f, t);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      dpr = min(devicePixelRatio, 2);
      const width = Math.round(w * dpr),
        height = Math.round(h * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = layer.width = width;
        canvas.height = layer.height = height;
      }
      if (pointer === undefined) caption.textContent = title;
      const current = series.current;
      canvas.setAttribute(
        "aria-label",
        current
          ? "Radar dos últimos 60 segundos. Sinal " +
              fmt(current.value) +
              " dBm. " +
              (series.relative
                ? "Desvio " + fmt(current.value - series.base) + " dB."
                : "Sem referência.")
          : "Radar sem leitura atual.",
      );
      paint();
      dirty = true;
    },
    frame(ts: number, elapsed: number, animate: boolean, active: boolean) {
      if (
        !series ||
        !w ||
        !h ||
        r < 18 ||
        (!dirty && (!animate || ts - last < 32))
      )
        return;
      dirty = false;
      last = ts;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(layer, 0, 0);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.translate(w / 2, h / 2);
      if (active && series.current) {
        sweep(
          g,
          r,
          radarAngle(series.t + elapsed),
          series.current,
          animate ? (ts % 1400) / 1400 : 0,
        );
      }
      inspect();
    },
  };
}
