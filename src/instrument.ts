const tau = 2 * Math.PI;
const { sin, cos } = Math;
type Ink = string | CanvasGradient;
export type Pen = CanvasRenderingContext2D;

export function arc(
  g: Pen,
  r: number,
  start: number,
  end: number,
  ink: Ink,
  width: number,
) {
  g.beginPath();
  g.arc(0, 0, r, start, end);
  g.lineWidth = width;
  g.strokeStyle = ink;
  g.stroke();
}
export function disk(g: Pen, x: number, y: number, r: number, ink: Ink) {
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fillStyle = ink;
  g.fill();
}
export function ray(
  g: Pen,
  a: number,
  r: number,
  end: number,
  ink: string,
  width: number,
) {
  g.beginPath();
  g.moveTo(r * cos(a), r * sin(a));
  g.lineTo(end * cos(a), end * sin(a));
  g.strokeStyle = ink;
  g.lineWidth = width;
  g.stroke();
}
export function bezel(g: Pen, r: number) {
  const metal = g.createLinearGradient(-r * 0.7, -r, r * 0.6, r);
  for (const [i, c] of [
    "#202830",
    "#7f929b",
    "#303d47",
    "#14171d",
    "#36424a",
    "#697b87",
    "#10141a",
  ].entries())
    metal.addColorStop(i / 6, c);
  return metal;
}
