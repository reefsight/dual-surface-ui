// A procedural bundle of fibres. Only the trigger reaches the renderer,
// never the command, document or snapshot.
export function mountSignal(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 570px)");
  const layer = document.createElement("canvas");
  const base = layer.getContext("2d");
  let width, height, frame, started;
  const point = (strand, t) => {
    const u = strand / 52;
    const envelope = Math.sin(Math.PI * t);
    const phase = t * 9.4 + u * 3.2;
    const y = .51 + envelope * (.12 * Math.sin(phase * 1.5) +
      .255 * Math.cos(phase) + .07 * Math.sin(t * 18 + 4 * u) +
      .13 * (u - .5) + .012 * Math.cos(strand * 51));
    return [t * width, y * height];
  };

  function draw() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = layer.width = width * scale;
    canvas.height = layer.height = height * scale;
    base.scale(scale, scale);
    const gradient = base.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(mobile.matches ? .2 : .29, "#68f7ed");
    gradient.addColorStop(.55, "#82baff");
    gradient.addColorStop(.79, "#ac90ff");
    gradient.addColorStop(1, "transparent");
    base.strokeStyle = base.fillStyle = gradient;
    base.lineWidth = .75;
    for (let i = 0; i <= 52; i++) {
      base.globalAlpha = i % 8 ? .25 : .8;
      base.beginPath();
      for (let k = 0; k <= 180; k++) base.lineTo(...point(i, k / 180));
      base.stroke();
      for (let k = 1; k < 44; k++) {
        const [x, y] = point(i, (k + .45 * Math.sin(i * 6 + k)) / 44);
        base.beginPath();
        base.arc(x, y, (i * 7 + k * 3) % 31 ? .65 : 1.8, 0, Math.PI * 2);
        base.fill();
      }
    }
    // Fade out over the text at smaller desktop widths.
    if (!mobile.matches) {
      base.globalCompositeOperation = "destination-in";
      const fade = base.createLinearGradient(0, 0, width, 0);
      fade.addColorStop(.12, "transparent");
      fade.addColorStop(.43, "white");
      base.fillStyle = fade;
      base.globalAlpha = 1;
      base.fillRect(0, 0, width, height);
    }
    ctx.drawImage(layer, 0, 0);
  }

  function animate(now) {
    const progress = (now - started) / 1250;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(layer, 0, 0);
    if (progress >= 1 || motion.matches) return;
    ctx.save();
    ctx.scale(canvas.width / width, canvas.height / height);
    ctx.fillStyle = "#e5ffff";
    ctx.shadowColor = "#7fffff";
    ctx.shadowBlur = 9;
    for (let i = 0; i < 9; i++) {
      const t = progress * 1.3 - i * .04;
      if (t < .15 || t > .97) continue;
      ctx.globalAlpha = Math.sin(t * Math.PI);
      ctx.beginPath();
      ctx.arc(...point(i * 6, t), 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    frame = requestAnimationFrame(animate);
  }
  new ResizeObserver(draw).observe(canvas);
  return () => {
    if (motion.matches || !width || !height) return;
    cancelAnimationFrame(frame);
    started = performance.now();
    frame = requestAnimationFrame(animate);
  };
}
