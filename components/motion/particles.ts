const tau = 2 * Math.PI;

function scatter(index: number) {
  // Stagger the starting points so the field stays evenly spaced after a resize.
  return {
    u: (0.5 + index * 0.754877666) % 1,
    v: (0.5 + index * 0.569840291) % 1,
    phase: index * 2.4,
    size: 1.05 + (index * 0.73) % 1.65,
    speed: 9 + (index * 3.73) % 13,
    x: 0, y: 0, dx: 0, dy: 0, vx: 0, vy: 0,
  };
}

export function animateParticles(root: HTMLElement, canvas: HTMLCanvasElement) {
  let ctx: CanvasRenderingContext2D | null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    return;
  }
  if (!ctx) return;
  const accent = getComputedStyle(root).getPropertyValue("--accent").trim();
  const particles: ReturnType<typeof scatter>[] = [];
  const quiet = Array.from(root.querySelectorAll<HTMLElement>("[data-quiet]"));
  let clearAreas: DOMRect[] = [];
  let width = 0, height = 0;
  let px = -10000, py = -10000;
  let time = 0, last = performance.now(), frame = 0;

  const resize = () => {
    const box = canvas.getBoundingClientRect();
    width = box.width;
    height = box.height;
    if (!width || !height) return;
    const scale = Math.min(2, window.devicePixelRatio);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const count = Math.min(128, Math.max(34, Math.round(width * height / 9500)));
    while (particles.length < count) particles.push(scatter(particles.length));
    particles.length = count;
    clearAreas = quiet.map(el => {
      const r = el.getBoundingClientRect();
      return new DOMRect(r.left - box.left, r.top - box.top, r.width, r.height);
    });
  };

  function move(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    px = event.clientX - box.left;
    py = event.clientY - box.top;
  }

  function release() {
    px = py = -10000;
  }

  function press(event: PointerEvent) {
    move(event);
    const radius = Math.min(width * 0.58, 320);
    for (const dot of particles) {
      const x = dot.x - px, y = dot.y - py;
      const distance = Math.hypot(x, y);
      if (distance >= radius || distance < 0.01) continue;
      const kick = 980 * (1 - distance / radius) / distance;
      dot.vx += x * kick;
      dot.vy += y * kick;
    }
  }

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (!width || !height) return;
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    time += dt;
    const radius = Math.min(width * 0.3, 158);
    const drag = Math.exp(-6.8 * dt);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    for (let i = 0; i < particles.length; i++) {
      const dot = particles[i];
      const phase = dot.phase + time * 0.8;
      const x = dot.u * width + 17 * Math.sin(phase);
      const y = height + 10 - (dot.v * (height + 20) + time * dot.speed) % (height + 20);
      const rx = x - px, ry = y - py;
      const d = Math.hypot(rx, ry);
      const push = d < radius ? 100 * (1 - d / radius) ** 2 / Math.max(1, d) : 0;
      // Spring toward a moving home, so the pointer can part the field without emptying it.
      dot.vx = (dot.vx + (rx * push - dot.dx) * 112 * dt) * drag;
      dot.vy = (dot.vy + (ry * push - dot.dy) * 112 * dt) * drag;
      dot.dx += dot.vx * dt;
      dot.dy += dot.vy * dt;
      dot.x = x + dot.dx;
      dot.y = y + dot.dy;

      let fade = 1;
      for (const r of clearAreas) {
        const edge = Math.max(r.left - dot.x, dot.x - r.right, r.top - dot.y, dot.y - r.bottom);
        fade = Math.min(fade, Math.max(0, (edge - 3) / 22));
      }
      if (!fade) continue;
      ctx.globalAlpha = fade * (0.2 + dot.size * 0.16 + 0.09 * Math.cos(phase));
      ctx.beginPath();
      if (i % 13 === 0) {
        const s = dot.size + 2;
        ctx.moveTo(dot.x - s, dot.y);
        ctx.lineTo(dot.x + s, dot.y);
        ctx.moveTo(dot.x, dot.y - s);
        ctx.lineTo(dot.x, dot.y + s);
        ctx.stroke();
      } else if (i % 9 === 0) {
        ctx.arc(dot.x, dot.y, dot.size + 1.2, 0, tau);
        ctx.stroke();
      } else {
        ctx.arc(dot.x, dot.y, dot.size, 0, tau);
        ctx.fill();
      }
    }
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  for (const el of quiet) observer.observe(el);
  root.addEventListener("pointermove", move);
  root.addEventListener("pointerdown", press);
  root.addEventListener("pointerleave", release);
  root.addEventListener("pointercancel", release);
  window.addEventListener("blur", release);
  window.addEventListener("scroll", release, { passive: true });
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    root.removeEventListener("pointermove", move);
    root.removeEventListener("pointerdown", press);
    root.removeEventListener("pointerleave", release);
    root.removeEventListener("pointercancel", release);
    window.removeEventListener("blur", release);
    window.removeEventListener("scroll", release);
  };
}
