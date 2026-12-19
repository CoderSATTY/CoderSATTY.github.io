import { createEarth } from "./earth";
import { useEffect, useRef } from "react";
import { easeWheel } from "./wheel";

const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

function surface(canvas, limit = 1.6) {
  const { clientWidth: w, clientHeight: h } = canvas;
  const ratio = Math.min(devicePixelRatio, limit);
  canvas.width = Math.ceil(w * ratio);
  canvas.height = Math.ceil(h * ratio);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, w, h };
}

export function Moon() {
  return (
    <picture aria-hidden="true">
      <source media="(max-width: 940px)" srcSet="/lunar-mobile.webp" />
      <img className="moon" src="/lunar.webp" alt="" loading="lazy" />
    </picture>
  );
}

export function Starfield() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const stars = Array.from({ length: 1450 }, () => [
      Math.random(),
      Math.random(),
      Math.random() ** 3,
    ]);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame, view;
    function draw() {
      frame = 0;
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const scroll = reduced.matches ? 0 : scrollY;
      const time = reduced.matches ? 0 : performance.now() * 0.001;
      ctx.fillStyle = "#fff";
      const count = Math.min(stars.length, Math.ceil((w * h) / 1100));
      for (let i = 0; i < count; i++) {
        const [u, v, z] = stars[i];
        const span = h + 80;
        const x = u * w + Math.sin(time * 0.17 + v * 10) * z * 9,
          y =
            ((((v * span - time * z * 2 - scroll * (0.05 + z * 0.28)) % span) +
              span) %
              span) -
            40;
        const r = 0.45 + z * 1.35;
        ctx.globalAlpha =
          0.21 + z * (0.5 + 0.26 * Math.sin(time * 1.3 + u * 256));
        ctx.fillRect(x, y, r, r);
        if (z > 0.982) {
          ctx.fillRect(x - 3, y, 8, 0.7);
          ctx.fillRect(x, y - 3, 0.7, 8);
        }
      }
    }
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const ro = new ResizeObserver(() => {
      view = surface(canvas, 1);
      draw();
    });
    ro.observe(canvas);
    view = surface(canvas, 1);
    const timer = setInterval(() => {
      if (!reduced.matches && !document.hidden) scroll();
    }, 50);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  return <canvas className="stars" aria-hidden="true" ref={ref} />;
}

// Sample the loaded typefaces once per layout. Each particle keeps its
// origin and velocity so reversing the scroll reconstructs the lettering.
function sampleTitle(title, opening, w, h) {
  const mask = document.createElement("canvas");
  mask.width = w;
  mask.height = Math.ceil(h * 0.53);
  const ctx = mask.getContext("2d");
  const base = opening.getBoundingClientRect();
  for (const el of title.querySelectorAll(".signature,.letter")) {
    const box = el.getBoundingClientRect(),
      style = getComputedStyle(el);
    const script = el.classList.contains("signature");
    ctx.save();
    ctx.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
    const metrics = ctx.measureText(el.textContent);
    ctx.translate(
      box.left - base.left + box.width / 2,
      box.top - base.top + box.height / 2,
    );
    if (script) ctx.rotate(-Math.PI / 30);
    ctx.fillText(
      script ? el.textContent : el.textContent.toUpperCase(),
      -box.width / 2,
      (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2,
    );
    ctx.restore();
  }
  const data = ctx.getImageData(0, 0, mask.width, mask.height).data;
  const dots = [];
  const step = Math.max(2, Math.ceil(w / 400));
  for (let y = 0; y < mask.height; y += step)
    for (let x = 0; x < w; x += step) {
      if (data[4 * (y * w + x) + 3] > 130) {
        const speed = Math.random();
        dots.push([
          x,
          y,
          speed,
          Math.random() - 0.5,
          Math.random() * 1.55 + 0.45,
        ]);
      }
    }
  return dots;
}
function dissolve(ctx, dots, w, h, t) {
  if (t <= 0 || t >= 1) return;
  ctx.save();
  ctx.fillStyle = "#c9e6ff";
  for (const [x, y, speed, drift, size] of dots) {
    const age = (t - (0.59 * x) / w) / 0.41;
    if (age <= 0 || age >= 1) continue;
    const arc = Math.sin(age * Math.PI);
    ctx.globalAlpha = Math.min(1, age * 12) * (1 - age) ** 1.55;
    ctx.fillRect(
      x + w * (age * age * 0.26 + drift * arc * 0.07),
      y - h * (age * speed * 0.24 + drift * arc * 0.11),
      size,
      size,
    );
  }
  ctx.restore();
}

// Precompute a continuous curve and its arc length. The fill follows distance
// along the path, including loops that travel back up the page.
function geometry(w, h, travel) {
  const nodes = [...document.querySelectorAll(".node")].map((el) =>
    el.getBoundingClientRect(),
  );
  const points = [];
  function add(x, y) {
    const prev = points.at(-1);
    points.push({
      x,
      y,
      d: prev ? prev.d + Math.hypot(x - prev.x, y - prev.y) : 0,
    });
  }
  function curve(ax, ay, bx, by, x, y) {
    const start = points.at(-1);
    for (let i = 1; i <= 80; i++) {
      const t = i / 80,
        u = 1 - t;
      add(
        start.x * u ** 3 + 3 * ax * t * u * u + 3 * bx * t * t * u + x * t ** 3,
        start.y * u ** 3 + 3 * ay * t * u * u + 3 * by * t * t * u + y * t ** 3,
      );
    }
  }
  const mobile = w <= 760;

  const marks = [];
  nodes.forEach((rect, i) => {
    const x = rect.left + rect.width / 2,
      y = rect.top + scrollY + rect.height / 2;
    if (i === 0) {
      add(x, y);
      marks.push({ y: Math.max(travel * 0.88, y - h * 0.845), d: 0 });
      return;
    }
    const a = points.at(-1),
      gap = y - a.y;
    // Share the same tangent on both sides of each turn.
    const bend = w * [0.28, 0.91, 0.83, 0.09, 0.42, 0.87, 0.15][i % 7];
    const mid = y - gap * 0.29;
    const dx = (x - a.x) * 0.16,
      dy = gap * 0.16;
    const loop = !mobile && i % 4 === 2;
    const reach = loop ? gap * 0.235 : dy;
    curve(a.x, a.y + gap * 0.41, bend - dx, mid - reach, bend, mid);
    curve(bend + dx, mid + reach, x, y - gap * (loop ? 0.255 : 0.17), x, y);
    marks.push({ y: y - h * 0.84, d: points.at(-1).d });
  });
  const end = document.querySelector("footer").offsetTop;
  const bottom = document.documentElement.scrollHeight;
  const horizon =
    document.querySelector(".lunar").getBoundingClientRect().top + scrollY;
  const span = horizon - end;
  const a = points.at(-1);
  curve(
    a.x,
    a.y + h * 0.45,
    w * 0.98,
    end + h * 0.04,
    w * (mobile ? 0.95 : 0.83),
    end + span * 0.58,
  );
  curve(
    w * (mobile ? 0.96 : 0.71),
    end + span * (mobile ? 0.95 : 0.89),
    w * 0.5,
    horizon - span * (mobile ? 0.085 : 0.14),
    w * 0.5,
    horizon + 32,
  );
  marks.push({ y: bottom - h, d: points.at(-1).d });
  return { points, marks };
}

// Monotone Hermite interpolation keeps the speed continuous across nodes.
function distanceAt(marks, end, scroll) {
  const a = marks[end - 1],
    b = marks[end],
    span = b.y - a.y;
  const t = clamp((scroll - a.y) / span);
  const speed = (i) =>
    (marks[i + 1].d - marks[i].d) / (marks[i + 1].y - marks[i].y);
  const tangent = (i) =>
    i === 0
      ? 0
      : i === marks.length - 1
        ? speed(i - 1)
        : 2 / (1 / speed(i - 1) + 1 / speed(i));
  return (
    a.d +
    (b.d - a.d) * smooth(t) +
    span * t * (1 - t) * ((1 - t) * tangent(end - 1) - t * tangent(end))
  );
}
// Trace only the revealed part of a cubic. The orbit and the document
// path meet with the same vertical tangent at the first fixed anchor.
function trace(stroke, x0, y0, x1, y1, x2, y2, x3, y3, t) {
  const u = 1 - t;
  stroke.bezierCurveTo(
    u * x0 + t * x1,
    u * y0 + t * y1,
    u * u * x0 + 2 * u * t * x1 + t * t * x2,
    u * u * y0 + 2 * u * t * y1 + t * t * y2,
    u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3,
    u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3,
  );
}

export function FlightPath() {
  const planet = useRef(null);
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current,
      reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const stopWheel = easeWheel(reduce);
    const globeLayer = planet.current;
    const canvas = globeLayer.querySelector("canvas");
    const earth = createEarth(canvas, request);
    let rotation = 0;
    let lastDraw = -1,
      warmed = false;
    const entries = [...document.querySelectorAll(".entry")];
    const intro = document.querySelector("#home");
    const title = intro.querySelector("h1");
    let dots = [];

    const opening = intro.querySelector(".opening");
    const actions = intro.querySelector(".actions");
    let travel,
      frame,
      view,
      path,
      previous = -1;
    function paint() {
      frame = 0;
      const { ctx, w, h } = view,
        { points, marks } = path;
      const scroll = scrollY;
      const p = reduce.matches ? 0 : clamp(scroll / travel);
      const sweep = clamp(p / 0.445);

      const pull = smooth(clamp(p / 0.405));
      const leave = smooth(clamp((p - 0.6) / 0.4));
      const globe = Math.min(w * 0.426, h * 0.365);
      const r = Math.max(w * 0.69, h * 0.59) * (1 - pull) + globe * pull;
      const top =
        h * (0.5 + ((h < 710 && w < 760 ? 0.68 : 0.605) - 0.5) * (1 - pull)) -
        globe * pull -
        (h * 0.67 + r) * leave -
        (reduce.matches ? scroll : 0);
      const bottom = top + 2 * r;
      globeLayer.hidden = bottom < -r * 0.17 || scroll >= travel + h;
      if (!globeLayer.hidden) {
        const time = reduce.matches ? 0 : performance.now() * 0.001;
        // Compositor transforms follow every scroll frame, independently
        // of the small changes in surface rotation and light.
        globeLayer.style.transform =
          "translate3d(-50%," +
          (top + r - 512) +
          "px,0) scale(" +
          (2.32 * r) / 1024 +
          ") rotate(" +
          -p * 13 +
          "deg)";
        const orbit = smooth(clamp((p - 0.24) / 0.48));
        const opacity = earth?.software ? smooth(clamp((p - 0.22) / 0.14)) : 1;
        if (
          earth &&
          (!warmed || opacity > 0) &&
          (!warmed ||
            time - lastDraw >= (earth.software ? 0.044 : 0.032) ||
            reduce.matches)
        ) {
          const dt = reduce.matches ? 0 : Math.min(0.06, time - lastDraw);
          rotation += dt * (0.0015 + 0.014 * pull);
          warmed = earth.draw(w, p, rotation + orbit * 0.245);
          lastDraw = time;
        }
        if (warmed) canvas.style.opacity = opacity;
        if (earth && opacity > 0 && !reduce.matches) request();
      }
      // Idle globe rotation does not change the title, spline or card positions.
      if (previous === scroll) return;
      ctx.clearRect(0, 0, w, h);
      dissolve(ctx, dots, w, h, sweep);
      const end = Math.max(
        1,
        marks.findIndex((p) => p.y >= scroll),
      );

      const d =
        scroll >= marks.at(-1).y
          ? marks.at(-1).d
          : distanceAt(marks, end, scroll);
      const incoming = smooth(clamp((p - 0.2) / 0.31));
      const outgoing = clamp(
        (scroll - travel * 0.535) / (marks[0].y - travel * 0.535),
      );
      if (d > 0 || incoming > 0) {
        const stroke = new Path2D();
        let drawing = false;
        if (incoming && scroll < travel + h) {
          const cx = w * 0.5,
            cy = top + r - Math.max(0, scroll - travel);
          const startY = -h * 0.085 - h * leave;
          const target = points[0].y - scroll;
          const reach = Math.min(w * 0.44, r * 1.44);
          stroke.moveTo(-w * 0.04, startY);
          trace(
            stroke,
            -w * 0.04,
            startY,
            w * 0.37,
            startY + h * 0.125,
            cx - reach,
            cy - r * 0.32,
            cx,
            cy,
            incoming,
          );
          if (outgoing) {
            trace(
              stroke,
              cx,
              cy,
              cx + reach,
              cy + r * 0.32,
              points[0].x,
              target - h * 0.19,
              points[0].x,
              target,
              outgoing,
            );
            drawing = outgoing === 1;
          }
        }
        if (d > 0)
          for (const [i, point] of points.entries()) {
            const y = point.y - scroll;
            if (point.d > d) {
              if (drawing) {
                const prev = points[i - 1];
                const t = (d - prev.d) / (point.d - prev.d);
                stroke.lineTo(
                  prev.x + (point.x - prev.x) * t,
                  prev.y + (point.y - prev.y) * t - scroll,
                );
              }
              break;
            }
            if (y < -100 || y > h + 100) {
              drawing = false;
              continue;
            }
            if (!drawing) stroke.moveTo(point.x, y);
            else stroke.lineTo(point.x, y);
            drawing = true;
          }
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const width = Math.max(12, Math.min(34, w * 0.023));
        for (const [factor, alpha] of [
          [2.8, 0.018],
          [1.8, 0.034],
          [1, 0.15],
          [0.88, 0.14],
          [0.65, 0.19],
          [0.36, 0.21],
          [0.16, 0.62],
        ]) {
          ctx.strokeStyle =
            factor > 0.36
              ? "rgba(46,139,255," + alpha + ")"
              : "rgba(212,240,255," + alpha + ")";
          ctx.lineWidth = width * factor;
          ctx.stroke(stroke);
        }
      }
      ctx.globalAlpha = 1;
      if (previous <= travel || scroll <= travel) {
        const progress = reduce.matches
          ? 0
          : smooth(clamp(scroll / (travel * 0.42)));
        intro.style.setProperty("--progress", progress);
        actions.inert = progress > 0.37;
        const edge = (sweep / 0.59) * 100;
        title.style.maskImage =
          sweep === 0
            ? "none"
            : "linear-gradient(90deg, transparent " +
              (edge - 8) +
              "%,black " +
              (edge + 2) +
              "%)";
        intro.style.setProperty("--rise", smooth(clamp((p - 0.09) / 0.335)));
        intro.style.setProperty("--out", smooth(clamp((p - 0.575) / 0.135)));
      }
      previous = scroll;
      entries.forEach((entry, i) => {
        const offset = scroll - marks[i].y;
        const visible = reduce.matches
          ? 1
          : smooth(
              clamp(
                (offset + h * (i === 0 ? 0.085 : 0.04)) /
                  Math.min(h * 0.235, (marks[i + 1].y - marks[i].y) * 0.54),
              ),
            );
        if (entry.style.getPropertyValue("--reveal") !== String(visible))
          entry.style.setProperty("--reveal", visible);
      });
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function resize() {
      travel = Math.max(1, intro.offsetHeight - opening.offsetHeight);
      view = surface(el, 1.25);
      path = geometry(view.w, view.h, travel);
      dots = reduce.matches
        ? []
        : sampleTitle(title, opening, Math.round(view.w), view.h);
      previous = -1;
      request();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(document.body);
    ro.observe(el);
    ro.observe(title);
    document.fonts.addEventListener("loadingdone", resize);
    window.addEventListener("scroll", request, { passive: true });
    reduce.addEventListener("change", resize);
    resize();
    return () => {
      document.fonts.removeEventListener("loadingdone", resize);
      earth?.dispose();
      stopWheel();
      ro.disconnect();
      window.removeEventListener("scroll", request);
      reduce.removeEventListener("change", resize);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <>
      <canvas ref={ref} className="flight" aria-hidden="true" />
      <div className="earth" ref={planet} aria-hidden="true">
        <canvas />
      </div>
    </>
  );
}
