import "./style.css";
import {
  createIcons,
  Radio,
  History,
  ChartNoAxesCombined,
  ChevronDown,
  SlidersHorizontal,
  Wifi,
  Timer,
  Equal,
  ArrowDownRight,
  Activity,
  Box,
  Radar,
  Waves,
  Router,
  Smartphone,
  Minus,
  Plus,
  RotateCcw,
  Maximize,
  Fingerprint,
  Layers,
  ArrowUpRight,
  Cable,
  ChevronsUpDown,
  ChartSpline,
  Pause,
  Play,
  CircleHelp,
  X,
  Milestone,
  DoorOpen,
  Undo2,
  FileUp,
  Usb,
  FlaskConical,
  Download,
  ChevronRight,
} from "lucide";
import {
  empty,
  indexAt,
  mergeFeed,
  status,
  reference,
  guide,
  tint,
  threshold,
  estimates,
  simulation,
  readCSV,
  heat,
  median,
  segment,
  type Feed,
  type Point,
} from "./data";
import { clock, when, fmt, limits, chart, ctx } from "./charts";
import { variationWatch } from "./variation";
import { radar } from "./radar";
import { relief } from "./relief";
import { hologram } from "./scene";

const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const text = (id: string, v: string | number) =>
  ($(id).textContent = String(v));
const canvas = (id: string) => $<HTMLCanvasElement>(id);
const buttons = (id: string) => Array.from($(id).querySelectorAll("button"));
const icon = (name: string) => '<i data-lucide="' + name + '"></i>';
function icons() {
  createIcons({
    icons: {
      Radio,
      History,
      ChartNoAxesCombined,
      ChevronDown,
      SlidersHorizontal,
      Wifi,
      Timer,
      Equal,
      ArrowDownRight,
      Activity,
      Box,
      Radar,
      Waves,
      Router,
      Smartphone,
      Minus,
      Plus,
      RotateCcw,
      Maximize,
      Fingerprint,
      Layers,
      ArrowUpRight,
      Cable,
      ChevronsUpDown,
      ChartSpline,
      Pause,
      Play,
      CircleHelp,
      X,
      Milestone,
      DoorOpen,
      Undo2,
      FileUp,
      Usb,
      FlaskConical,
      Download,
      ChevronRight,
    },
  });
}
const watch = variationWatch();
icons();
let feed = empty("live"),
  latest = feed,
  online = "Conectando",
  playing = true,
  t = 0,
  span = 60000,
  view = 0,
  displayStart = 0,
  displayEnd = 0,
  shown: Point[] = [],
  lastPoll = 0;
let reduce =
  localStorage.getItem("reduced") === "true" ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;
let band = localStorage.getItem("waveBand") === "5" ? 5 : 2.4;
const waveCaption = () =>
  "Ondas simuladas · " + (band === 5 ? "5" : "2,4") + " GHz";
let scene: ReturnType<typeof hologram> | undefined;
const dialog = $<HTMLDialogElement>("modal"),
  slider = $<HTMLInputElement>("scrub"),
  speed = $<HTMLSelectElement>("speed");
let spread = 0,
  delta = 0,
  signedDelta = 0,
  pulse = 0,
  needsRender = true,
  loopA = NaN,
  loopB = NaN,
  eco = false;
const finished = () => feed.points.at(-1)?.[0] ?? 0;
const first = () => feed.points[0]?.[0] ?? 0;
const sourceName = () =>
  feed.source === "demo"
    ? "Simulação"
    : feed.source === "csv"
      ? "Arquivo CSV"
      : "Wi-Fi Assinatura";
const dial = radar(canvas("alternative"), $("caption"));
const terrain = relief(canvas("relief"));
const density = $<HTMLSelectElement>("density");
const savedDensity = localStorage.getItem("reliefDensity");
if (savedDensity && ["60", "120", "300"].includes(savedDensity))
  density.value = savedDensity;
function updateView() {
  if (view === 1) dial.update(feed, t);
  if (view === 2) {
    const count = terrain.update(feed, t, Number(density.value));
    text("caption", count + (count === 1 ? " onda" : " ondas") + " · 60 s");
  }
}
density.onchange = () => {
  localStorage.setItem("reliefDensity", density.value);
  updateView();
};
function switchView(i: number) {
  dial.clearPointer();
  view = i;
  buttons("views").forEach((b, j) => {
    b.classList.toggle("selected", i === j);
    b.setAttribute("aria-pressed", String(i === j));
  });
  for (const id of ["webgl", "waves", "router", "phone"])
    $(id).hidden = i !== 0;
  for (const id of ["minus", "plus", "reset"]) $(id).hidden = i === 1;
  $("alternative").hidden = i !== 1;
  $("relief").hidden = $("density").hidden = i !== 2;
  if (i === 0) text("caption", waveCaption());
  updateView();
  needsRender = true;
}
try {
  text("caption", waveCaption());
  scene = hologram(
    canvas("webgl"),
    canvas("waves"),
    [$("router"), $("phone")],
    () => {
      needsRender = true;
    },
  );
} catch {
  const b = buttons("views")[0];
  b.disabled = true;
  b.title = "WebGL 2 indisponível";
  switchView(1);
}
// A bookmarked radar opens with live readings. Keep the usual default for "/".
function openView() {
  switchView(location.hash === "#radar" || !scene ? 1 : 0);
}
if (location.hash === "#radar") openView();
window.addEventListener("hashchange", openView);
buttons("views").forEach((b, i) => {
  b.onclick = () => {
    if (location.hash === "#radar" && i !== 1)
      history.replaceState(null, "", location.pathname + location.search);
    switchView(i);
  };
});
const activeCamera = () => (view === 2 ? terrain.camera : scene);
$("minus").onclick = () => activeCamera()?.move(0, 0, 0.87);
$("plus").onclick = () => activeCamera()?.move(0, 0, 1.15);
$("reset").onclick = () => activeCamera()?.reset();
$("expand").onclick = () => {
  const wide = $("stage").classList.toggle("wide");
  $("expand").setAttribute("aria-pressed", String(wide));
  $("expand").title = wide ? "Sair da apresentação" : "Modo apresentação";
  for (const node of document.querySelectorAll<HTMLElement>(
    "header, aside, #timeline, footer",
  ))
    node.inert = wide;
  switchView(view);
};
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    !dialog.open &&
    $("stage").classList.contains("wide")
  )
    $("expand").click();
});
function events(all: boolean) {
  const list = [
    ...feed.events
      .filter((v) => v.t <= t)
      .map((e) => ({
        t: e.t,
        label: e.tipo === "mudança" ? "Mudança" : "Retorno",
        s: fmt(e.anterior) + " → " + fmt(e.mediana) + " dBm",
        cls: e.tipo === "mudança" ? "" : "return",
        svg: e.tipo === "mudança" ? "milestone" : "undo-2",
      })),
    ...feed.notes
      .filter((n) => n[0] <= t)
      .map((n) => ({
        t: n[0],
        label: "Porta " + n[1],
        s: "Anotação manual",
        cls: "note",
        svg: "door-open",
      })),
  ].sort((a, b) => b.t - a.t);
  return (
    list
      .slice(0, all ? list.length : 2)
      .map(
        (e) =>
          '<div class="event ' +
          e.cls +
          '">' +
          icon(e.svg) +
          "<span>" +
          e.label +
          "<small>" +
          e.s +
          "</small></span><time>" +
          (all ? when(e.t) : clock.format(e.t)) +
          "</time></div>",
      )
      .join("") || "<small>Sem eventos até este instante.</small>"
  );
}
let log = "",
  prevPlay = "";
function draw() {
  const live = feed.source === "live",
    on = live && online === "Ao vivo",
    current = feed.points[indexAt(feed.points, t)];
  const value = current && t - current[0] < 5000 ? current[1] : NaN;
  const base = guide(feed, t),
    offset = value - base;
  const now = segment(feed.points, t - 60000, t),
    short = segment(now, t - 30000, t);
  const [min, max] = limits(now),
    vals = short.map((p) => p[1]).sort((a, b) => a - b);
  spread = vals.length
    ? vals[Math.floor((vals.length - 1) * 0.9)] -
      vals[Math.floor((vals.length - 1) * 0.1)]
    : 0;
  signedDelta = Number.isFinite(offset) ? offset : 0;
  delta = Math.abs(signedDelta);
  // Brief peaks between USB polls brighten the aura even when the last value has settled.
  pulse = 0;
  for (const [time, v] of short) {
    if (t - time > 2200 || !Number.isFinite(value)) continue;
    const excursion = Math.abs(v - guide(feed, time));
    if (Number.isFinite(excursion))
      pulse = Math.max(
        pulse,
        Math.min(1, excursion / 6) * (1 - (t - time) / 3000),
      );
  }
  const estimated =
    Number.isFinite(base) && !Number.isFinite(reference(feed, t));
  text(
    "normal",
    Number.isFinite(base)
      ? (estimated ? "Mediana " : "Base ") + fmt(base) + " dBm"
      : "Sem referência",
  );
  $("delta").style.color = tint(offset);
  $("base").previousElementSibling!.textContent = estimated
    ? "Mediana estimada"
    : "Referência";
  $("rssi").style.color = tint(offset);
  $("bars").style.color = tint(offset);
  $("bars").style.width =
    (Number.isFinite(value)
      ? Math.min(100, Math.max(4, ((value + 90) * 100) / 60))
      : 0) + "%";
  $("stage").style.setProperty("--signal", tint(offset));
  text("connection", live ? (!playing ? "Pausado" : online) : sourceName());
  $("source").classList.toggle("live", on && playing);
  text("rssi", fmt(value));
  text("min", fmt(min));
  text("max", fmt(max));
  text("origin", sourceName());
  text("stamp", t ? when(t) + " · BRT" : "Sem leituras");
  text("median", vals.length ? fmt(median(vals)) + " dBm" : "—");
  text("spread", vals.length ? fmt(spread) + " dB" : "—");
  text("samples", fmt(vals.length));
  text(
    "profile",
    Number.isFinite(base) && !estimated
      ? (feed.profiles[indexAt(feed.profiles, t)]?.[1] ?? "—")
      : "—",
  );
  text("base", Number.isFinite(base) ? fmt(base) + " dBm" : "—");
  text(
    "delta",
    Number.isFinite(offset)
      ? (offset > 0 ? "+" : "") + fmt(offset) + " dB"
      : "—",
  );
  const tag = !Number.isFinite(value)
    ? "Sem leitura"
    : !Number.isFinite(base)
      ? live
        ? "Sem base"
        : "RSSI absoluto"
      : delta >= threshold
        ? offset > 0
          ? "Acima"
          : "Abaixo"
        : "Na faixa";
  text("badge", tag);
  text("focusSource", $("connection").textContent!);
  text("focusValue", Number.isFinite(value) ? fmt(value) + " dBm" : "—");
  text("focusDelta", tag + " · " + $("delta").textContent);
  $("badge").style.color = delta >= threshold ? tint(offset) : "";
  $("badge").style.background = delta >= threshold ? tint(offset) + "20" : "";
  $("badge").classList.toggle("alert", tag !== "Na faixa");
  watch.update(
    now,
    t,
    playing ? $("connection").textContent! : "Pausado",
    playing,
  );
  const next = events(false);
  if (log !== next) {
    log = next;
    $("log").innerHTML = log;
    icons();
  }
  $("follow").hidden = !live || playing;
  slider.hidden = speed.hidden = $("loopBar").hidden = live;
  $("clearLoop").hidden = !Number.isFinite(loopA);
  $<HTMLButtonElement>("outPoint").disabled =
    !Number.isFinite(loopA) || t - loopA < 1000;
  text(
    "interval",
    Number.isFinite(loopB)
      ? "Repetir " + clock.format(loopA) + " → " + clock.format(loopB)
      : Number.isFinite(loopA)
        ? "Início às " + clock.format(loopA)
        : "",
  );
  slider.value = String(
    (1000 * (t - first())) / Math.max(1, finished() - first()),
  );
  buttons("ranges")[3].hidden = live;
  const glyph = playing ? "pause" : "play";
  if (prevPlay !== glyph) {
    $("play").innerHTML = icon(glyph);
    prevPlay = glyph;
    icons();
  }
  $("home").classList.toggle("active", live);
  $("replay").classList.toggle("active", !live);
  text(
    "notice",
    live && !on
      ? online +
          " · Último sinal preservado. Verifique o monitor na porta 8766."
      : !Number.isFinite(value)
        ? "Sem cobertura neste instante"
        : live
          ? playing
            ? "USB · Atualização a cada 2 s"
            : "Pausa · A coleta continua no monitor"
          : sourceName() + " · " + when(t) + (playing ? "" : " · Pausa"),
  );
  chart(canvas("spark"), now, t - 60000, t, t, true);
  if (
    playing ||
    displayEnd <= displayStart ||
    t > displayEnd ||
    t < displayStart ||
    displayEnd - displayStart !== span
  )
    displayEnd =
      span === Infinity
        ? finished()
        : Math.min(
            finished(),
            Math.max(first() + span, t + (playing && live ? 0 : span * 0.2)),
          );
  displayStart = span === Infinity ? first() : displayEnd - span;
  shown = segment(feed.points, displayStart, displayEnd);
  chart(canvas("plot"), shown, displayStart, displayEnd, t, false, [], feed);
  $("estimated").hidden =
    estimated ||
    feed.source !== "live" ||
    !shown.some(
      ([stamp]) =>
        Number.isFinite(guide(feed, stamp)) &&
        !Number.isFinite(reference(feed, stamp)),
    );
  const plotCanvas = canvas("plot"),
    g = plotCanvas.getContext("2d")!;
  for (const e of [
    ...feed.events.filter((v) => v.t <= t),
    ...feed.notes
      .filter((n) => n[0] <= t)
      .map((n) => ({ t: n[0], tipo: "nota" })),
  ]) {
    if (e.t < displayStart || e.t > displayEnd) continue;
    const x =
      38 +
      ((plotCanvas.clientWidth - 50) * (e.t - displayStart)) /
        Math.max(1, displayEnd - displayStart);
    g.fillStyle =
      e.tipo === "nota"
        ? "#be98ff"
        : e.tipo === "mudança"
          ? "#ffaf75"
          : "#65edbd";
    g.fillRect(x, 15, 1, plotCanvas.clientHeight - 40);
    g.save();
    g.translate(x, 10);
    g.rotate(Math.PI / 4);
    g.fillRect(-3, -3, 6, 6);
    g.restore();
  }
  updateView();
  needsRender = true;
}
function range(i: number) {
  span = [30000, 60000, 300000, Infinity][i];
  buttons("ranges").forEach((b, k) => b.classList.toggle("selected", i === k));
  draw();
}
buttons("ranges").forEach((b, i) => (b.onclick = () => range(i)));
function select(f: Feed, start?: number) {
  loopA = loopB = NaN;
  displayEnd = displayStart = 0;
  feed = f;
  t = start ?? (f.source === "live" ? finished() : first());
  playing = true;

  speed.value = "1";
  dialog.close();
  range(1);
}
function seek(at: number) {
  if (!feed.points.length) return;
  if (Number.isFinite(loopB) && (at < loopA || at > loopB)) loopA = loopB = NaN;
  playing = false;
  t = Math.max(first(), Math.min(at, finished()));
  draw();
}
$("inPoint").onclick = () => {
  loopA = t;
  loopB = NaN;
  draw();
};
$("outPoint").onclick = () => {
  loopB = t;
  t = loopA;
  playing = true;
  draw();
};
$("clearLoop").onclick = () => {
  loopA = loopB = NaN;
  draw();
};
function play() {
  if (playing) {
    playing = false;
    draw();
    return;
  }
  if (feed.source === "live") {
    select(latest);
    return;
  }
  if (t >= finished()) t = first();
  if (Number.isFinite(loopB) && (t < loopA || t >= loopB)) t = loopA;
  playing = true;
  draw();
}
$("play").onclick = play;
$("follow").onclick = $("home").onclick = () => select(latest);
slider.oninput = () =>
  seek(first() + ((finished() - first()) * Number(slider.value)) / 1000);
const plot = canvas("plot");
function hover(e: PointerEvent) {
  const w = plot.clientWidth,
    f = Math.max(0, Math.min(1, (e.offsetX - 38) / (w - 50)));
  const at = displayStart + (displayEnd - displayStart) * f,
    pt = shown[indexAt(shown, at)];
  const tip = $("tooltip");
  tip.hidden = false;
  tip.style.left = Math.max(0, Math.min(w - 250, e.offsetX - 120)) + "px";
  tip.textContent =
    pt && at - pt[0] < 5000
      ? clock.format(pt[0]) + " · " + fmt(pt[1]) + " dBm"
      : "Sem leitura";
  if (pt && at - pt[0] < 5000) {
    const d = pt[1] - guide(feed, pt[0]);
    tip.style.color = tint(d);
    if (Number.isFinite(d))
      tip.textContent +=
        " · " +
        (d > 0 ? "+" : "") +
        fmt(d) +
        " dB" +
        (Number.isFinite(reference(feed, pt[0])) ? "" : " (est.)");
  }
  return pt && at - pt[0] < 5000 ? pt[0] : at;
}
plot.onpointermove = hover;
plot.onpointerdown = (e) => {
  if (shown.length) seek(hover(e));
};
plot.onpointerleave = () => ($("tooltip").hidden = true);
plot.onkeydown = (e) => {
  if (e.key === " ") {
    e.preventDefault();
    play();
  }
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    const i = indexAt(feed.points, t) + (e.key === "ArrowLeft" ? -1 : 1);
    seek(feed.points[i]?.[0] ?? t);
  }
};
let radarEpoch = 0;
let last = 0,
  rendered = 0,
  waveFrame = 0,
  slowFrames = 0;
function frame(ts: number) {
  if (!last) last = ts;
  if (
    playing &&
    feed.source !== "live" &&
    !dialog.open &&
    ts - last >= (eco && !view ? 360 : 125)
  ) {
    t = Math.min(finished(), t + (ts - last) * Number(speed.value));
    if (t >= loopB) t = loopA;
    else if (t === finished()) playing = false;
    draw();
    last = ts;
  } else if (!playing || dialog.open || feed.source === "live") last = ts;
  const sample = feed.points[indexAt(feed.points, t)];
  const available =
    Number.isFinite(sample?.[1]) &&
    t - sample[0] < 5000 &&
    (feed.source !== "live" || online === "Ao vivo" || !playing);
  const moving = available && !reduce && playing && !dialog.open;
  const running = moving && !watch.dialog.open;
  const elapsed =
    moving && feed.source === "live"
      ? Math.min(4000, Math.max(0, ts - radarEpoch))
      : 0;
  if (elapsed) watch.frame(elapsed);
  if (view === 2) terrain.frame(ts, running);
  const animate = !view && running;
  const frozen = eco || !animate;
  const redraw = needsRender;
  if (!view && scene && (needsRender || (!frozen && ts - rendered >= 15))) {
    // On slow software renderers keep full detail but redraw on signal/camera changes only.
    if (!frozen && rendered) {
      slowFrames = ts - rendered > 54 ? slowFrames + 1 : 0;
      if (slowFrames >= 8) eco = true;
    }
    scene.draw(ts, signedDelta, spread, frozen, pulse);
    rendered = ts;
    needsRender = false;
  }
  // The transparent 2D layer can keep moving even on slow WebGL devices.
  if (!view && scene && (redraw || (animate && ts - waveFrame >= 15))) {
    const dt =
      animate && waveFrame ? Math.min(0.08, (ts - waveFrame) / 1000) : 0;
    scene.drawWaves(
      dt,
      available,
      band,
      signedDelta,
      spread,
      pulse,
      tint(signedDelta),
    );
    waveFrame = ts;
  }
  if (!animate) waveFrame = ts;
  if (view === 1) dial.frame(ts, running ? elapsed : 0, running, available);
  requestAnimationFrame(frame);
}
window.onresize = draw;
let retry = 2000;
async function poll() {
  try {
    const res = await fetch("/api/estado", {
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) throw Error();
    const d = await res.json();
    online = status(d);
    lastPoll = Date.now();
    if (online === "Ao vivo") {
      if (d.t !== latest.points.at(-1)?.[0]) radarEpoch = performance.now();
      latest = mergeFeed(latest, d);
      if (feed.source === "live" && playing) {
        feed = latest;
        t = finished();
      }
    }
    retry = 2000;
  } catch {
    online = "Desconectado";
  }
  if (feed.source === "live" && playing) draw();
  setTimeout(poll, retry);
  if (online === "Desconectado") retry = Math.min(15000, retry * 2);
}
setInterval(() => {
  if (online === "Ao vivo" && Date.now() - lastPoll > 10000) {
    online = "Dados antigos";
    if (feed.source === "live" && playing) draw();
  }
}, 2000);
function expandVariation() {
  if (!watch.dialog.open && !dialog.open) {
    watch.dialog.showModal();
    draw();
  }
}
$("openVariation").onclick = expandVariation;
watch.play.onclick = play;
$("closeVariation").onclick = () => watch.dialog.close();
watch.dialog.onclose = () => {
  if (location.hash === "#variacao")
    history.replaceState(null, "", location.pathname + location.search);
};
window.addEventListener("hashchange", () => {
  if (location.hash === "#variacao") expandVariation();
  else watch.dialog.close();
});
if (location.hash === "#variacao") expandVariation();
requestAnimationFrame(frame);
draw();
poll();

function modal(title: string, content: string) {
  text("title", title);
  $("content").innerHTML = content;
  dialog.classList.toggle("analysisDialog", !!$("heat"));
  dialog.scrollTop = 0;
  icons();
  if (!dialog.open) dialog.showModal();
}
$("close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left)
    dialog.close();
};
$("all").onclick = () =>
  modal(
    "Histórico de eventos",
    events(true) +
      "<p>Transições e observações disponíveis até o horário exibido. O monitor fornece até 30 eventos e 12 anotações.</p>",
  );
const option = (id: string, svg: string, title: string, subtitle: string) =>
  '<button class="option" id="' +
  id +
  '">' +
  icon(svg) +
  "<span>" +
  title +
  "<small>" +
  subtitle +
  "</small></span>" +
  icon("chevron-right") +
  "</button>";
let controller: AbortController | undefined;
dialog.onclose = () => controller?.abort();
async function importData(file?: File) {
  controller = new AbortController();
  const signal = controller.signal;
  modal(
    "Lendo histórico",
    '<p>Organizando as leituras por horário…</p><button id="cancel">Cancelar</button>',
  );
  $("cancel").onclick = () => dialog.close();
  try {
    let stream = file?.stream();
    if (!stream) {
      const r = await fetch("/api/leituras.csv", { signal });
      if (!r.ok || !r.body)
        throw Error("Histórico indisponível. Confira o monitor USB.");
      stream = r.body;
    }
    const result = await readCSV(stream, signal);
    const f = empty("csv");
    f.points = result.points;
    f.estimates = estimates(f.points);
    if (!file) {
      const r = await fetch("/api/observacoes.csv", { signal }).catch(
        () => null,
      );
      if (r?.ok)
        for (const l of (await r.text()).split("\n").slice(1)) {
          const [ts, v] = l.split(";");
          if (
            Number.isFinite(Date.parse(ts)) &&
            ["aberta", "fechada"].includes(v)
          )
            f.notes.push([Date.parse(ts), v, ""]);
        }
    }
    signal.throwIfAborted();
    modal(
      "Histórico carregado",
      "<p>" +
        fmt(f.points.length) +
        " leituras · " +
        fmt(result.invalid) +
        " inválidas ou conflitantes.</p><p>" +
        when(f.points[0][0]) +
        " até " +
        when(f.points.at(-1)![0]) +
        "</p><p>O CSV contém o RSSI absoluto. Perfis e transições não são recalculados.</p>" +
        option(
          "begin",
          "play",
          "Reproduzir",
          "Ajuste a velocidade no histórico",
        ),
    );
    $("begin").onclick = () => select(f);
  } catch (e) {
    if (!signal.aborted) {
      modal("Falha na leitura", '<p id="error"></p>');
      text("error", String(e));
    }
  }
}
function sources() {
  modal(
    "Fonte de dados",
    option("usb", "usb", "Monitor USB", "Wi-Fi Assinatura · conexão local") +
      option(
        "history",
        "download",
        "Histórico do monitor",
        "Ler medições e observações gravadas no PC",
      ) +
      option(
        "local",
        "file-up",
        "Abrir um CSV",
        "Arquivo local do Sensor Wi-Fi",
      ) +
      option(
        "demo",
        "flask-conical",
        "Simulação de 8 minutos",
        "Pico, mudança, retorno e perda de sinal",
      ) +
      '<input hidden type="file" id="file" accept=".csv">',
  );
  $("usb").onclick = () => select(latest);
  $("demo").onclick = () => {
    const f = simulation();
    select(f, f.points[96][0]);
  };
  $("history").onclick = () => importData();
  $("local").onclick = () => $("file").click();
  $<HTMLInputElement>("file").onchange = (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (f) importData(f);
  };
}
$("source").onclick = $("replay").onclick = $("change").onclick = sources;
$("settings").onclick = () => {
  modal(
    "Preferências",
    '<label>Reduzir movimento<input id="reduced" type="checkbox" ' +
      (reduce ? "checked" : "") +
      "></label><p>Pausa a rotação e a propagação das ondas. As leituras e os gráficos continuam atualizando.</p>" +
      '<label>Banda simulada<select id="waveBand"><option value="2.4">2,4 GHz</option><option value="5">5 GHz</option></select></label>' +
      "<p>Em 5 GHz, as cristas ficam mais próximas. A banda é ilustrativa. O monitor fornece a intensidade do sinal.</p>" +
      option(
        "settingsHelp",
        "circle-help",
        "Como interpretar",
        "Cores, câmera e indicadores",
      ) +
      '<p><a href="http://127.0.0.1:8766/" target="_blank" rel="noopener">Abrir Wi-Fi Assinatura ↗</a></p>',
  );
  const selector = $<HTMLSelectElement>("waveBand");
  selector.value = String(band);
  selector.onchange = () => {
    band = Number(selector.value);
    localStorage.setItem("waveBand", selector.value);
    switchView(view);
  };
  $("reduced").onchange = () => {
    reduce = !reduce;
    localStorage.setItem("reduced", String(reduce));
  };
  $("settingsHelp").onclick = () => $("help").click();
};
$("help").onclick = () =>
  modal(
    "Como interpretar",
    `<p>A cena é ilustrativa. O cérebro representa a análise e os pulsos mostram a variação de intensidade. Um único enlace não permite localizar pessoas.</p>
<h2>Ondas do holograma</h2><p>A onda central segue o caminho direto. As outras duas simulam reflexões com atraso e atenuação. A altura acompanha o RSSI em relação à referência. Oscilações recentes modulam o brilho e a envoltória. A propagação está em câmera lenta. Em Preferências, compare 2,4 e 5 GHz. Os caminhos, a banda e a fase são ilustrativos.</p>
<h2>Holograma e radar</h2><p>Arraste para girar ou use as setas com a cena selecionada.</p><h2>Radar de 60 segundos</h2><p>O ponteiro avança no sentido horário e marca os segundos do relógio. O ponto luminoso indica a última leitura recebida. Passe o cursor sobre o traço, toque nele ou use as setas esquerda e direita com o radar selecionado para consultar o horário e a intensidade. O ângulo indica tempo, sem indicar direção no ambiente.</p><p>O anel laranja tracejado marca a referência. O traço cresce quando o sinal sobe e encolhe quando cai. O centro mostra o desvio em dB e o horário da leitura. Sem referência, o radar usa RSSI absoluto. Os quatro arcos externos mostram sinal, base ou mediana, mínimo e máximo, na mesma escala de −90 a −30 dBm.</p>
<h2>Cores do sinal</h2><p>O cérebro e o histórico ficam em ciano na referência, em tons quentes acima e em tons frios abaixo. A partir de ±3 dB, vermelho e violeta destacam desvios fortes. A linha laranja tracejada acompanha a base do monitor. O brilho do halo também capta picos dos últimos 2,2 s. Nos dados anteriores à abertura e nos CSV usamos a mediana dos primeiros 30 s de cada trecho contínuo com pelo menos 10 s de dados. Se o monitor estiver recalibrando, usamos uma mediana móvel de até 30 s após dez segundos contínuos de dados. Essas estimativas são só para comparação visual.</p><h2>Relevo</h2><p>Arraste ou use as setas para girar. Restaure a câmera para retomar o giro suave. Escolha até 60, 120 ou 300 ondas por minuto. Cada intervalo mostra a leitura de maior desvio absoluto. O centro de cada onda mostra o desvio em relação à referência, limitado a ±10 dB. As ondulações laterais são ilustrativas. As cores seguem o histórico. Quando todo o trecho está sem referência, a altura mostra a diferença para a média desse trecho.</p>
<h2>Indicadores</h2><p>Em Variação do sinal, “Mudou” mostra a porcentagem de pares de leituras consecutivas com RSSI diferente em 60 s. Intervalos de 5 s ou mais ficam de fora. Abra o relógio para consultar os picos de alta e queda. As faixas ao lado mostram as contagens por segundo, da mais antiga à mais recente, cada uma com sua própria escala. A amplitude mostra a diferença entre os percentis 90 e 10 das leituras em 30 s. “Na faixa” descreve apenas o instante selecionado. O monitor confirma transições após 90 s. Os losangos no gráfico mostram mudanças em âmbar, retornos em verde e observações manuais em lilás.</p>
<p>Toque no histórico para pausar e use as setas para percorrer amostras. O botão Monitor retorna ao sinal USB. Os horários usam o fuso de São Paulo.</p>`,
  );
$("analysis").onclick = () => {
  if (feed.points.length < 2) {
    sources();
    return;
  }
  const end = feed.source === "live" ? Math.min(t, finished()) : finished(),
    start = Math.max(first(), end - 86400000);
  const p = segment(feed.points, start, end),
    mins = heat(p),
    valid = mins.filter((v) => Number.isFinite(v.amp));
  const baseline = median(valid.map((v) => v.amp));
  const mad = median(valid.map((v) => Math.abs(v.amp - baseline)));
  const threshold = baseline + 3 * Math.max(mad, 1);
  const peaks =
    valid.length >= 10 ? valid.filter((v) => v.amp > threshold) : [];
  modal(
    "Análise temporal",
    `<p id="period"></p><h2>Mapa de variação por minuto</h2><canvas id="heat"></canvas><p id="cell">Passe o cursor sobre uma célula para ver amplitude e cobertura.</p>
 <small>Cinza · menos de 54 s de dados. Ciano a âmbar · 0 a 8 dB ou mais.</small><p id="unusual"></p><div id="peaks"></div>
 <h2>Comparar dois trechos de 60 s</h2><p>Escolha o fim de cada trecho. As curvas usam a mesma escala em dBm.</p>
 <label style="color:#45deff"><output id="timeA"></output><input id="a" type="range" min="0" max="1000" value="400"></label>
 <label style="color:#b295ff"><output id="timeB"></output><input id="b" type="range" min="0" max="1000" value="1000"></label>
 <canvas id="compare"></canvas><small id="compInfo"></small>`,
  );
  text("period", sourceName() + " · " + when(start) + " até " + when(end));
  text(
    "unusual",
    valid.length >= 10
      ? peaks.length +
          " min com variação incomum acima de " +
          fmt(threshold) +
          " dB (mediana + 3 desvios absolutos medianos, mínimo de 1 dB por desvio). Resultado exploratório."
      : "É preciso ter dez minutos completos para destacar variações incomuns. Use o histórico do monitor para analisar até 24 h.",
  );
  for (const peak of peaks.sort((a, b) => b.amp - a.amp).slice(0, 5)) {
    const btn = document.createElement("button");
    btn.textContent = clock.format(peak.t) + " · " + fmt(peak.amp) + " dB";
    btn.title = "Ver este minuto";
    btn.onclick = () => {
      dialog.close();
      range(1);
      displayEnd = Math.min(finished(), peak.t + 60000);
      displayStart = displayEnd - 60000;
      seek(displayEnd);
    };
    $("peaks").append(btn);
  }
  const cells = new Map(mins.map((m) => [m.t, m])),
    lo = mins[0]?.t || 0;
  const n = mins.length ? 1 + Math.round((mins.at(-1)!.t - lo) / 60000) : 0;
  const cols = Math.max(1, Math.min(60, n));
  const heatmap = canvas("heat");
  heatmap.style.height = Math.min(148, Math.ceil(n / cols) * 42) + "px";
  const { w, h, g } = ctx(heatmap);
  const dx = w / cols;
  const lineH = h / Math.max(1, Math.ceil(n / cols));
  for (let i = 0; i < n; i++) {
    const m = cells.get(lo + i * 60000),
      v = m?.amp ?? NaN;
    const weight = Math.min(1, v / 8);
    g.fillStyle = !Number.isFinite(v)
      ? "#373b42"
      : "rgb(" +
        (48 + 207 * weight) +
        " " +
        (192 - 30 * weight) +
        " " +
        (215 - 136 * weight) +
        ")";
    const left = (i % cols) * dx,
      top = Math.floor(i / cols) * lineH;
    g.fillRect(left, top, dx - 1, lineH - 1);
    if (dx > 46 && lineH >= 32) {
      g.fillStyle = Number.isFinite(v) ? "#101317" : "#b0bbc7";
      g.textAlign = "center";
      g.fillText(
        Number.isFinite(v) ? fmt(v) + " dB" : "—",
        left + dx / 2,
        top + lineH / 2 + 4,
        dx - 6,
      );
    }
  }
  canvas("heat").onpointerdown = canvas("heat").onpointermove = (e) => {
    const i = Math.floor(e.offsetY / lineH) * cols + Math.floor(e.offsetX / dx),
      ts = lo + i * 60000,
      m = cells.get(ts);
    text(
      "cell",
      i >= n
        ? "—"
        : when(ts) +
            " · " +
            (m?.coverage ?? 0) +
            "/60 s · " +
            fmt(m?.amp ?? NaN) +
            " dB",
    );
  };
  function compare() {
    const from = Math.min(end, start + 60000);
    const at = (id: string) =>
      from + ((end - from) * Number($<HTMLInputElement>(id).value)) / 1000;
    const a = at("a"),
      b = at("b");
    text("timeA", when(a));
    text("timeB", when(b));
    const A = segment(p, a - 60000, a),
      B = segment(p, b - 60000, b);
    text(
      "compInfo",
      "A · " +
        A.length +
        " leituras / B · " +
        B.length +
        " leituras. Eixo de tempo de A.",
    );
    chart(
      canvas("compare"),
      A,
      a - 60000,
      a,
      a,
      false,
      B.map(([t, v]) => [t + a - b, v]),
    );
  }
  $("a").oninput = $("b").oninput = compare;
  compare();
};
