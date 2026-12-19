// Ease large wheel notches. High-resolution trackpads and touch keep native inertia.
export function easeWheel(reduce, request) {
  let active = false,
    position = 0,
    destination = 0,
    previous = 0;
  function cancel() {
    active = false;
  }
  function advance(now) {
    if (!active) return;
    const delta = destination - position;
    const dt = Math.max(1, Math.min(40, now - previous));
    previous = now;
    const fraction = 1 - Math.exp(-dt / 68);
    // Accumulate fractions independently of the browser's pixel rounding.
    const done = Math.abs(delta) < 0.5;
    position = done ? destination : position + delta * fraction;
    window.scrollTo({
      top: position,
      behavior: "instant",
    });
    active = !done;
    if (active) request();
  }
  function wheel(e) {
    // Keep wheel and trackpad input inside the certificate until its edge.
    const paper = e.target.closest?.(".certificate");
    if (
      paper &&
      (e.deltaY < 0
        ? paper.scrollTop > 0
        : paper.scrollTop + paper.clientHeight < paper.scrollHeight - 1)
    ) {
      cancel();
      return;
    }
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
    // Display scaling can introduce tiny errors in whole wheel notches.
    const notch = Math.round(e.deltaY);
    if (
      e.deltaMode === 0 &&
      (Math.abs(notch) < 60 || Math.abs(e.deltaY - notch) > 0.001)
    ) {
      cancel();
      return;
    }
    e.preventDefault();
    const amount =
      e.deltaMode === 0
        ? notch
        : e.deltaY * (e.deltaMode === 1 ? 32 : innerHeight);
    if (!active || Math.sign(amount) !== Math.sign(destination - position)) {
      position = destination = scrollY;
    }
    destination = Math.max(
      0,
      Math.min(
        document.documentElement.scrollHeight - innerHeight,
        destination + amount,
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
