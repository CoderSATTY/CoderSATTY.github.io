// Ease large wheel notches. High-resolution trackpads and touch keep native inertia.
export function easeWheel(reduce, request) {
  let active = false,
    destination = 0,
    previous = 0;
  function cancel() {
    active = false;
  }
  function advance(now) {
    if (!active) return;
    const delta = destination - scrollY;
    const dt = Math.max(1, Math.min(40, now - previous));
    previous = now;
    const fraction = 1 - Math.exp(-dt / 68);
    // A subpixel step can round back to the same scroll position at 120 Hz.
    const done = Math.abs(delta) * fraction < 0.55;
    window.scrollTo({
      top: done ? destination : scrollY + delta * fraction,
      behavior: "instant",
    });
    active = !done;
    if (active) request();
  }
  function wheel(e) {
    if (
      !e.cancelable ||
      reduce.matches ||
      e.ctrlKey ||
      e.shiftKey ||
      e.metaKey ||
      document.querySelector("dialog[open]") ||
      Math.abs(e.deltaX) > Math.abs(e.deltaY)
    )
      return;
    if (
      e.deltaMode === 0 &&
      (Math.abs(e.deltaY) < 60 || !Number.isInteger(e.deltaY))
    ) {
      cancel();
      return;
    }
    e.preventDefault();
    const amount =
      e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
    const start =
      active && Math.sign(amount) === Math.sign(destination - scrollY)
        ? destination
        : scrollY;
    destination = Math.max(
      0,
      Math.min(
        document.documentElement.scrollHeight - innerHeight,
        start + amount,
      ),
    );
    if (!active) previous = performance.now() - 8;
    active = true;
    request();
  }
  window.addEventListener("wheel", wheel, { passive: false });
  const interrupts = ["pointerdown", "keydown", "touchstart", "resize"];
  interrupts.forEach((type) =>
    window.addEventListener(type, cancel, { passive: true }),
  );
  function dispose() {
    cancel();
    window.removeEventListener("wheel", wheel);
    interrupts.forEach((type) => window.removeEventListener(type, cancel));
  }
  return { advance, dispose };
}
