import { reliefRows, tint, type Feed } from "./data";
import { orbit } from "./orbit";

const { sin, cos, abs, min, max } = Math;
const width = 3.35,
  depth = 2.65;
// The center of each cross-section carries the measurement. Side lobes are illustrative.
const profile = Array.from({ length: 121 }, (_, i) => {
  const u = (i - 60) / 60;
  return {
    x: width * u,
    height: Math.exp(-5 * u * u) * (0.69 + 0.31 * cos(19 * u)),
  };
});

export function relief(canvas: HTMLCanvasElement) {
  const g = canvas.getContext("2d")!;
  let dirty = true,
    stamp = 0,
    swing = 0,
    last = 0;
  const camera = orbit(canvas, 0.36, 0.69, () => {
    dirty = true;
  });
  let series: ReturnType<typeof reliefRows> = { rows: [], relative: false };
  return {
    camera,
    update(f: Feed, t: number, limit: number) {
      series = reliefRows(f, t, limit);
      stamp = t;
      dirty = true;
      return series.rows.length;
    },
    frame(ts: number, animate: boolean) {
      const { rows, relative } = series;
      const auto = animate && rows.length > 0 && !camera.manual;
      if (!dirty && (!auto || ts - last < 32)) {
        if (!auto) last = 0;
        return;
      }
      if (auto && last) swing += min(80, ts - last) * 0.00042;
      last = auto ? ts : 0;
      dirty = false;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const dpr = min(devicePixelRatio, 2);
      if (
        canvas.width !== Math.round(w * dpr) ||
        canvas.height !== Math.round(h * dpr)
      ) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.font = '11px "IBM Plex Mono", monospace';
      g.textAlign = "left";
      g.fillStyle = "#91adbf";
      g.fillText(relative ? "Desvio · dB" : "Δ da média · dB", 12, 24);
      if (!rows.length) {
        g.textAlign = "center";
        g.fillText("Sem leituras nos últimos 60 s", w / 2, h / 2);
        return;
      }
      // Orthographic camera, same handedness and controls as the hologram.
      const yaw = camera.yaw + sin(swing) * 0.16;
      const a = cos(yaw),
        b = sin(yaw),
        tilt = sin(camera.elev);
      const extent = max(3.25, tilt * (width * abs(b) + depth * abs(a)));
      const scale = min((w - 36) / 8.6, (h - 70) / (2 * extent)) * camera.zoom;
      const cx = w / 2,
        cy = h / 2 + 12;
      const project = (x: number, z: number): [number, number] => [
        cx + scale * (a * x - b * z),
        cy + scale * tilt * (b * x + a * z),
      ];
      const line = (
        x: number,
        z: number,
        X: number,
        Z: number,
        ink: string,
      ) => {
        g.beginPath();
        g.moveTo(...project(x, z));
        g.lineTo(...project(X, Z));
        g.strokeStyle = ink;
        g.stroke();
      };
      g.lineWidth = 1;
      for (let i = -4; i <= 4; i++)
        line((i * width) / 4, -depth, (i * width) / 4, depth, "#23658380");
      for (let i = -3; i <= 3; i++)
        line(-width, (i * depth) / 3, width, (i * depth) / 3, "#2b748888");
      g.setLineDash([4, 5]);
      line(0, -depth, 0, depth, "#ff9e49");
      g.setLineDash([]);
      const unit = scale * cos(camera.elev) * 0.27;
      const opacity = min(
        0.68,
        max(0.14, (0.3 * scale * tilt * depth * 2) / rows.length),
      );
      // Draw distant rows first and accent the newest sample.
      g.lineJoin = "round";
      for (let i = 0; i < rows.length; i++) {
        const j = a >= 0 ? i : rows.length - 1 - i;
        const [at, delta] = rows[j];
        const age = (stamp - at) / 60000;
        const [x, y] = project(0, depth * (1 - 2 * age));
        const height = unit * max(-10, min(10, delta));
        const latest = j === rows.length - 1 && stamp - at < 5000;
        // A brighter contour every second keeps dense stacks legible.
        const contour =
          j === rows.length - 1 ||
          Math.floor((stamp - at) / 1000) !==
            Math.floor((stamp - rows[j + 1][0]) / 1000);
        const ink = relative ? tint(delta) : "#42e3fa";
        g.beginPath();
        for (const p of profile)
          g.lineTo(
            x + scale * a * p.x,
            y + scale * tilt * b * p.x - height * p.height,
          );
        g.strokeStyle = ink;
        g.lineWidth = latest ? 2 : 1;
        g.globalAlpha = latest
          ? 1
          : min(
              1,
              ((contour ? 0.97 : opacity) + (abs(delta) >= 3 ? 0.12 : 0)) *
                (1 - age * 0.36),
            );
        if (latest) {
          g.shadowColor = ink;
          g.shadowBlur = 8;
        }
        g.stroke();
        if (latest) g.shadowBlur = 0;
      }
      g.globalAlpha = 1;
      g.textAlign = "center";
      for (const age of [0, 60]) {
        // Anchor time labels near the flat ends, outside the measured peaks.
        const side = age ? -1 : 1;
        const [x, y] = project(-side * width * 0.79, side * depth);
        const offset = (side * 17) / Math.hypot(a, tilt * b);
        const label = age ? "−60 s" : "AGORA";
        const tx = max(26, min(w - 26, x - tilt * b * offset)),
          ty = max(48, min(h - 8, y + a * offset + 4));
        g.lineWidth = 4;
        g.strokeStyle = "#07121ce6";
        g.strokeText(label, tx, ty);
        g.fillStyle = age ? "#96b6ce" : "#60ebff";
        g.fillText(label, tx, ty);
      }
    },
  };
}
