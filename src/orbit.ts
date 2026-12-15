// Shared pointer and keyboard controls. Each canvas keeps its own camera.
export function orbit(
  canvas: HTMLCanvasElement,
  yaw: number,
  elev: number,
  invalidate: () => void,
) {
  const initial = { yaw, elev, zoom: 1, manual: false };
  const camera = {
    ...initial,
    move(a: number, b: number, z: number) {
      camera.manual = true;
      camera.yaw += a;
      camera.elev = Math.max(0.12, Math.min(1.3, camera.elev + b));
      camera.zoom = Math.max(0.76, Math.min(1.8, camera.zoom * z));
      invalidate();
    },
    reset() {
      Object.assign(camera, initial);
      invalidate();
    },
  };
  let drag: PointerEvent | null = null;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = e;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag?.pointerId !== e.pointerId) return;
    camera.move(
      (drag.clientX - e.clientX) * 0.007,
      (e.clientY - drag.clientY) * 0.006,
      1,
    );
    drag = e;
  };
  canvas.onlostpointercapture = (e) => {
    if (drag?.pointerId === e.pointerId) drag = null;
  };
  canvas.onwheel = (e) => {
    if (document.activeElement === canvas) {
      e.preventDefault();
      camera.move(0, 0, Math.exp(-e.deltaY * 0.001));
    }
  };
  canvas.onkeydown = (e) => {
    const k = e.key;
    if (
      !["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "+", "-"].includes(k)
    )
      return;
    e.preventDefault();
    camera.move(
      k === "ArrowLeft" ? -0.14 : k === "ArrowRight" ? 0.14 : 0,
      k === "ArrowDown" ? -0.11 : k === "ArrowUp" ? 0.11 : 0,
      k === "+" ? 1.1 : k === "-" ? 0.91 : 1,
    );
  };
  return camera;
}
