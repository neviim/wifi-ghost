// Distances in scene units. Time and wavelengths are magnified for display.
export const span = 8.45;
export const routes = [
  { y: 0.66, z: -1.12, gain: 0.78, phase: Math.PI * 0.65 },
  { y: -0.46, z: 1.04, gain: 0.66, phase: -Math.PI * 0.56 },
  { y: 0, z: 0, gain: 1, phase: 0 },
].map((ray) => ({ ...ray, length: Math.hypot(span, 2 * ray.y, 2 * ray.z) }));

// Convert relative power (dB) to field amplitude, limiting the visual range.
export function field(delta: number) {
  return Math.max(0.45, Math.min(1.95, 10 ** (delta / 20)));
}

export const speed = 1.55;
export function displacement(
  ray: (typeof routes)[number],
  u: number,
  time: number,
  band: number,
  amplitude: number,
  activity: number,
) {
  if (u <= 0 || u >= 1) return 0;
  const distance = ray.length * u;
  const travel = distance - speed * time;
  const phase = Math.PI * band * travel + ray.phase;
  const taper = Math.min(1, 10 * Math.min(u, 1 - u));
  const envelope = 1 + activity * 0.38 * Math.cos(2.9 * travel + ray.phase);
  return (
    (0.17 * amplitude * envelope * taper * ray.gain * Math.sin(phase)) /
    (1 + 0.055 * distance)
  );
}

type Point = [number, number];
export function waveLayer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  let start: Point, end: Point, vertical: number, bends: Point[];
  let time = 0,
    amplitude = 1,
    activity = 0;
  return {
    // The orthographic camera projects straight segments linearly.
    project(
      w: number,
      h: number,
      project: (x: number, y: number, z: number) => Point,
    ) {
      const dpr = Math.min(2, devicePixelRatio);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      start = project(-span / 2, 0, 0);
      end = project(span / 2, 0, 0);
      vertical = project(0, 1, 0)[1] - project(0, 0, 0)[1];
      bends = routes.map((ray) => project(0, ray.y, ray.z));
    },
    render(
      dt: number,
      available: boolean,
      band: number,
      delta: number,
      spread: number,
      pulse: number,
      color: string,
    ) {
      if (!start) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!available) return;
      time += dt;
      const blend = dt ? 1 - Math.exp(-dt * 6) : 1;
      amplitude += (field(delta) - amplitude) * blend;
      activity += (Math.min(1, spread / 10 + pulse * 0.65) - activity) * blend;
      ctx.lineJoin = "round";
      ctx.globalCompositeOperation = "lighter";
      routes.forEach((ray, i) => {
        const bend = bends[i];
        const point = (u: number): Point => {
          const tip = u < 0.5 ? start : end;
          const f = 2 * Math.min(u, 1 - u);
          return [
            tip[0] + (bend[0] - tip[0]) * f,
            tip[1] +
              (bend[1] - tip[1]) * f +
              vertical * displacement(ray, u, time, band, amplitude, activity),
          ];
        };
        const ink = ["#70ccff", "#ffb675", color][i];
        const gradient = ctx.createLinearGradient(...start, ...end);
        for (const u of [0, 0.22, 0.78, 1]) gradient.addColorStop(u, ink);
        gradient.addColorStop(0.5, ink + "24");
        ctx.strokeStyle = gradient;
        const alpha =
          ray.gain * Math.min(1, 0.56 + amplitude * 0.22 + activity * 0.22);
        // Filaments share the ray's phase. They fade into the back of the field.
        const line = new Path2D();
        const ribbons = new Path2D();
        line.moveTo(...start);
        for (let k = 1; k <= 240; k++) {
          const u = k / 240;
          const [x, y] = point(u);
          line.lineTo(x, y);
          if (k % 2) continue;
          const extent =
            Math.sin(2 * Math.PI * u) *
            vertical *
            (0.16 + activity * 0.12) *
            Math.sin(6.2 * (u * ray.length - time * speed) + ray.phase);
          ribbons.moveTo(x, y);
          ribbons.lineTo(x, y + extent);
        }
        ctx.globalAlpha = alpha * 0.22;
        ctx.lineWidth = Math.min(5, Math.max(1, Math.abs(vertical) * 0.06));
        ctx.stroke(ribbons);
        ctx.lineWidth = 7 * ray.gain;
        ctx.globalAlpha = alpha * 0.12;
        ctx.stroke(line);
        ctx.lineWidth = 1.65 * ray.gain;
        ctx.globalAlpha = alpha;
        ctx.stroke(line);
        // A pair of traveling highlights follows the same delay as the carrier.
        for (let k = 0; k < 2; k++) {
          const u = (((time * speed) / ray.length + i / 6) % 0.5) + k / 2;
          const [x, y] = point(u);
          const glow = ctx.createRadialGradient(x, y, 0, x, y, 9);
          glow.addColorStop(0, "#ffffff");
          glow.addColorStop(0.18, ink);
          glow.addColorStop(1, ink + "00");
          ctx.fillStyle = glow;
          ctx.globalAlpha = Math.min(1, Math.abs(u - 0.5) * 6) * alpha;
          ctx.fillRect(x - 9, y - 9, 18, 18);
        }
      });
    },
  };
}
