import { clock, fmt } from "./charts";
import { radarAngle, variation, variationIndex, type Point } from "./data";
import { arc, bezel, disk, ray } from "./instrument";

const tau = Math.PI * 2;
const colors = ["#5ee6f8", "#ffa35b", "#b79aff"];
type Stats = ReturnType<typeof variation>;
const percent = (value: number, total: number) =>
  total ? ((100 * value) / total).toFixed(1).replace(".", ",") + "%" : "—";
const delta = (v: number) => (v > 0 ? "+" : "") + fmt(v) + " dB";

function context(canvas: HTMLCanvasElement, w: number, h: number) {
  const scale = Math.min(3, Math.max(2, devicePixelRatio));
  canvas.width = w * scale;
  canvas.height = h * scale;
  const g = canvas.getContext("2d")!;
  g.scale(scale, scale);
  return g;
}

// Draw only when the readings or the dimensions change. The sweep is a
// separate, composited layer so that the dial doesn't need a 60 Hz redraw.
function paint(canvas: HTMLCanvasElement, stats: Stats, large: boolean) {
  const size = canvas.clientWidth;
  if (!size) return;
  const r = size / 2,
    g = context(canvas, size, size);
  g.translate(r, r);
  const metal = bezel(g, r);
  disk(g, 0, 0, r * 0.993, metal);
  disk(g, 0, 0, r * 0.977, "#05090d");
  const glass = g.createRadialGradient(0, -r * 0.32, 0, 0, 0, r);
  glass.addColorStop(0, "#183649");
  glass.addColorStop(0.67, "#0c202f");
  glass.addColorStop(1, "#080f16");
  disk(g, 0, 0, r * 0.95, glass);
  arc(g, r * 0.947, 0, tau, "#405663", 0.85);
  const track = large ? 0.635 : 0.705,
    mid = r * track;
  const width = r * (large ? 0.041 : 0.048);
  if (large) {
    for (const k of [0.475, 0.55, 0.72, 0.795])
      arc(g, k * r, 0, tau, "#284153", 0.7);
    g.textBaseline = "middle";
    g.textAlign = "center";
    for (let i = 0; i < 120; i++) {
      const a = radarAngle(i * 500),
        main = i % 10 === 0,
        quarter = i % 30 === 0;
      ray(
        g,
        a,
        r * 0.932,
        r * (main ? 0.887 : i % 2 ? 0.918 : 0.908),
        quarter ? colors[1] : main ? "#e4eef8" : "#607787",
        main ? r * 0.011 : 0.9,
      );
      if (!main) continue;
      ray(g, a, r * 0.444, r * 0.795, "#395264", 0.7);
      g.font =
        (quarter ? "600 " : "400 ") +
        Math.max(10, r * (quarter ? 0.087 : 0.066)) +
        'px "IBM Plex Mono",monospace';
      g.fillStyle = quarter ? "#f2faff" : "#aac1cf";
      g.fillText(
        String(i / 2).padStart(2, "0"),
        r * 0.843 * Math.cos(a),
        r * 0.843 * Math.sin(a),
      );
    }
  } else {
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0;
      ray(
        g,
        radarAngle(i * 1000),
        r * 0.924,
        r * (major ? 0.854 : 0.893),
        i % 15 === 0 ? "#f4faff" : major ? "#acbeca" : "#4b6577",
        major ? 1.2 : 0.75,
      );
    }
  }
  // A dark slot is a gap. Both extremes can light up in the same slot.
  g.lineCap = "round";
  const extent = (db: number) =>
    r * (0.083 + ((large ? 0.072 : 0.08) * Math.abs(db)) / (2 + Math.abs(db)));
  for (const bin of stats.seconds) {
    const a = radarAngle(bin.end - 500);
    ray(g, a, mid - r * 0.033, mid + r * 0.033, "#324852", width);
    const tick = (color: string, from: number, to: number) => {
      g.shadowColor = color + "99";
      g.shadowBlur = width * 2.1;
      ray(g, a, from, to, color, width);
      g.shadowBlur = 0;
      ray(g, a, from, to, "#ffffff3a", width * 0.38);
    };
    if (bin.counts[0]) tick(colors[0], mid - r * 0.023, mid + r * 0.023);
    if (bin.rise) tick(colors[1], mid + r * 0.044, mid + extent(bin.rise));
    if (bin.fall) tick(colors[2], mid - r * 0.044, mid - extent(bin.fall));
  }
  const core = r * (large ? 0.433 : 0.508);
  disk(g, 0, 0, core, "#04080c");
  arc(g, core * 0.96, 0, tau, metal, Math.max(1, r * 0.011));
  const cap = g.createLinearGradient(0, -core, 0, core);
  cap.addColorStop(0, "#233440");
  cap.addColorStop(1, "#0b1018");
  disk(g, 0, 0, core * 0.91, cap);
  arc(g, core * 0.91, 0, tau, "#ffffff23", 0.8);
}

// One column per second. Height represents the count of this kind of pair.
function strip(canvas: HTMLCanvasElement, s: Stats, index: number) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const g = context(canvas, w, h);
  const max = Math.max(1, ...s.seconds.map((b) => b.counts[index]));
  g.lineWidth = Math.max(1, (w / 60) * 0.65);
  for (const [i, bin] of s.seconds.entries()) {
    const n = bin.counts[index],
      x = ((i + 0.5) * w) / 60;
    g.strokeStyle = n ? colors[index] : "#43515b";
    g.beginPath();
    g.moveTo(x, h);
    g.lineTo(
      x,
      h - (n ? Math.max(h * 0.25, (h * n) / max) : Math.min(2, h * 0.35)),
    );
    g.stroke();
  }
}

function panel(root: HTMLElement, large: boolean) {
  const template =
    document.querySelector<HTMLTemplateElement>("#variationTemplate")!;
  root.append(template.content.cloneNode(true));
  const watch = root.querySelector<HTMLElement>(".watch")!,
    sweep = root.querySelector<HTMLElement>(".sweep")!,
    face = watch.querySelector("canvas")!,
    label = watch.querySelector("span")!,
    value = watch.querySelector("strong")!,
    note = watch.querySelector("small")!,
    rows = Array.from(
      root.querySelectorAll<HTMLElement>(".distribution > div"),
    );
  let data: Stats, selected: number | undefined;
  const distribution = root.querySelector<HTMLElement>(".distribution")!;
  let hoverAngle: number | undefined;
  const peaks = large
    ? Array.from(document.querySelectorAll<HTMLButtonElement>(".peaks button"))
    : [];
  const peakKeys = ["high", "low"] as const;
  let pinned: "high" | "low" | undefined;
  peaks.forEach((button, i) => {
    const key = peakKeys[i];
    button.onclick = () => {
      pinned = pinned === key ? undefined : key;
      hoverAngle = selected = undefined;
      center();
    };
  });
  function secondAt(angle: number) {
    const age =
      ((radarAngle(data.seconds[59].end) - angle + tau * 2) % tau) / tau;
    return 59 - Math.floor(age * 60);
  }
  function center() {
    const peak = pinned && data[pinned];
    if (pinned) {
      selected = peak
        ? variationIndex(data.seconds[59].end, peak[0])
        : undefined;
      if (!peak) pinned = undefined;
    }
    peaks.forEach((button, i) => {
      button.disabled = !data[peakKeys[i]];
      button.setAttribute("aria-pressed", String(pinned === peakKeys[i]));
    });
    const bin = selected === undefined ? undefined : data.seconds[selected];
    root.classList.toggle("inspecting", !!bin);
    if (bin) {
      distribution.style.setProperty(
        "--position",
        ((selected! + 0.5) * 100) / 60 + "%",
      );
      watch.style.setProperty(
        "--angle",
        radarAngle(bin.end - 500) + Math.PI / 2 + "rad",
      );
      const count = bin.counts.reduce((a, b) => a + b);
      label.textContent = clock.format(peak?.[0] ?? bin.end);
      value.textContent = peak
        ? delta(peak[1])
        : !count
          ? "Sem pares"
          : !bin.rise && !bin.fall
            ? "Igual"
            : [bin.rise, bin.fall].filter(Boolean).map(delta).join("\n");
      note.textContent = count === 1 ? "1 par" : count + " pares";
    } else {
      label.textContent = "Mudou";
      value.textContent = percent(data.changed, data.total);
      note.textContent = data.total
        ? data.changed + " de " + data.total
        : "Sem pares";
    }
    if (large) {
      watch.setAttribute("aria-valuenow", String((selected ?? 59) + 1));
      watch.setAttribute(
        "aria-valuetext",
        [label.textContent, value.textContent, note.textContent].join(" "),
      );
    }
  }
  function inspect(i?: number, angle?: number) {
    hoverAngle = angle;
    if (i === selected && !pinned) return;
    pinned = undefined;
    selected = i;
    center();
  }
  if (large) {
    watch.tabIndex = 0;
    watch.setAttribute("role", "slider");
    watch.setAttribute("aria-label", "Consultar segundo do último minuto");
    watch.setAttribute("aria-describedby", "watchHint");
    watch.setAttribute("aria-valuemin", "1");
    watch.setAttribute("aria-valuemax", "60");
    const point = (e: PointerEvent) => {
      const box = watch.getBoundingClientRect();
      const x = e.clientX - box.left - box.width / 2,
        y = e.clientY - box.top - box.height / 2;
      if (Math.hypot(x, y) < box.width * 0.215) return inspect();
      const angle = Math.atan2(y, x);
      inspect(secondAt(angle), angle);
    };
    const readStrip = (e: PointerEvent) => {
      const box = distribution.getBoundingClientRect();
      inspect(
        Math.min(
          59,
          Math.max(0, Math.floor((60 * (e.clientX - box.left)) / box.width)),
        ),
      );
    };
    for (const [surface, read] of [
      [watch, point],
      [distribution, readStrip],
    ] as const) {
      surface.onpointerdown = read;
      surface.onpointermove = (e) => {
        if (e.pointerType === "mouse" || e.buttons) read(e);
      };
      surface.onpointerleave = (e) => {
        if (e.pointerType === "mouse") inspect();
      };
    }
    watch.onblur = () => {
      if (!pinned) inspect();
    };
    watch.onkeydown = (e) => {
      const i = selected ?? 59;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") inspect((i + 1) % 60);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown")
        inspect((i + 59) % 60);
      else if (e.key === "Home") inspect(0);
      else if (e.key === "End") inspect(59);
      else if (e.key === "Enter" || e.key === " ") inspect();
      else return;
      e.preventDefault();
    };
  }
  return {
    update(s: Stats) {
      data = s;
      if (hoverAngle !== undefined) selected = secondAt(hoverAngle);
      center();
      paint(face, s, large);
      rows.forEach((row, i) => {
        row.querySelector("b")!.textContent = percent(s.counts[i], s.total);
        row.querySelector("small")!.textContent =
          s.counts[i] + (s.counts[i] === 1 ? " par" : " pares");
        strip(row.querySelector("canvas")!, s, i);
      });
    },
    reset: () => inspect(),
    move(time: number) {
      sweep.hidden = !time || !data.total;
      if (!sweep.hidden)
        sweep.style.transform = "rotate(" + (time % 60000) * 0.006 + "deg)";
    },
  };
}

export function variationWatch() {
  const get = (id: string) => document.getElementById(id)!;
  const mini = panel(get("miniVariation"), false);
  const full = panel(get("fullVariation"), true);
  const dialog = get("variationDetail") as HTMLDialogElement;
  const play = get("variationPlay");
  dialog.addEventListener("close", full.reset);
  let time = 0;
  function peak(id: string, p?: Point) {
    get(id).textContent = p ? delta(p[1]) : "—";
    get(id + "At").textContent = p ? clock.format(p[0]) : "";
  }
  return {
    dialog,
    play,
    update(points: Point[], t: number, status: string, playing: boolean) {
      time = t;
      const data = variation(points, t);
      mini.update(data);
      mini.move(time);
      if (!dialog.open) return;
      full.update(data);
      full.move(time);
      get("variationTime").textContent = t ? clock.format(t) : "—";
      get("variationState").textContent = status;
      get("variationState").classList.toggle("live", status === "Ao vivo");
      play.classList.toggle("paused", !playing);
      play.title = playing ? "Pausar" : "Retomar";
      play.setAttribute("aria-label", play.title);
      peak("rise", data.high);
      peak("fall", data.low);
    },
    frame(elapsed: number) {
      (dialog.open ? full : mini).move(time + elapsed);
    },
  };
}
