/**
 * HarvOrigin Real-Time Breeze-Swept Water Wave Engine (风吹水波粼粼)
 * -----------------------------------------------------------------
 * Renders clearly visible, graceful breeze-driven water waves, expanding
 * concentric ripples around the products, sunlit caustic bands, and sparkles
 * across the 16:9 Hero water surface without distorting product sharpness.
 */
(function () {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const heroCanvas = document.getElementById("heroWaterCanvas");
  if (!heroCanvas) return;

  const ctx = heroCanvas.getContext("2d");
  let w = 0;
  let h = 0;
  let t = 0;

  // Flowing horizontal wave crests across the water surface
  const waveBands = [];
  for (let i = 0; i < 14; i++) {
    waveBands.push({
      yRatio: 0.06 + (i / 14) * 0.90,
      amp: 2.2 + (i % 4) * 1.3,
      freq: 0.008 + (i % 5) * 0.0028,
      speed: 0.022 + (i % 3) * 0.009,
      phase: i * 1.15,
      thickness: 1.0 + (i % 3) * 0.55,
      alpha: 0.16 + (i % 4) * 0.055
    });
  }

  // Sunlit shimmering glints ("波光粼粼")
  const glints = [];
  for (let i = 0; i < 82; i++) {
    glints.push({
      x: Math.random(),
      y: 0.04 + Math.random() * 0.92,
      r: 1.6 + Math.random() * 4.2,
      phase: Math.random() * Math.PI * 2,
      speed: 0.028 + Math.random() * 0.042,
      driftX: 0.00028 + Math.random() * 0.00042,
      driftY: (Math.random() - 0.5) * 0.00010,
      warm: Math.random() < 0.15
    });
  }

  // Concentric expanding ripples focused on the open water areas (left & foreground)
  const rippleSeeds = [
    { x: 0.25, y: 0.66 },
    { x: 0.14, y: 0.42 },
    { x: 0.36, y: 0.80 },
    { x: 0.18, y: 0.24 },
    { x: 0.52, y: 0.84 },
    { x: 0.30, y: 0.52 },
    { x: 0.09, y: 0.72 }
  ];

  const ripples = rippleSeeds.map((seed, idx) => ({
    x: seed.x,
    y: seed.y,
    radius: (idx * 32) % 160,
    maxRadius: 115 + (idx % 3) * 45,
    speed: 0.55 + (idx % 3) * 0.18,
    ephemeral: false
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = heroCanvas.parentElement.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    heroCanvas.width = Math.max(1, Math.floor(w * dpr));
    heroCanvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener("resize", resize);

  // Expose click-triggered burst ripples for interactive Hero product rise
  window.spawnHeroWaterRipple = function (nx, ny) {
    for (let k = 0; k < 3; k++) {
      ripples.push({
        x: nx,
        y: ny,
        radius: 6 + k * 14,
        maxRadius: 155 + k * 35,
        speed: 1.25 - k * 0.12,
        ephemeral: true
      });
    }
  };

  // Interactive ripples when pointer moves over water
  let lastSpawn = 0;
  heroCanvas.parentElement.addEventListener("mousemove", (e) => {
    const now = performance.now();
    if (now - lastSpawn < 140) return;
    lastSpawn = now;
    if (ripples.length > 18) return;
    const rect = heroCanvas.getBoundingClientRect();
    ripples.push({
      x: (e.clientX - rect.left) / Math.max(1, rect.width),
      y: (e.clientY - rect.top) / Math.max(1, rect.height),
      radius: 8,
      maxRadius: 120 + Math.random() * 50,
      speed: 0.95,
      ephemeral: true
    });
  });

  function drawGlint(x, y, r, alpha, warm) {
    ctx.save();
    ctx.translate(x, y);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3.5);
    if (warm) {
      grad.addColorStop(0, `rgba(255, 250, 226, ${alpha})`);
      grad.addColorStop(0.45, `rgba(255, 244, 205, ${alpha * 0.48})`);
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    } else {
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.42, `rgba(210, 240, 255, ${alpha * 0.58})`);
      grad.addColorStop(1, "rgba(210, 240, 255, 0)");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 3.8, r * 1.1, -0.06, 0, Math.PI * 2);
    ctx.fill();

    if (alpha > 0.45) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha - 0.25) * 0.95})`;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-r * 2.5, 0);
      ctx.lineTo(r * 2.5, 0);
      ctx.moveTo(0, -r * 0.95);
      ctx.lineTo(0, r * 0.95);
      ctx.stroke();
    }
    ctx.restore();
  }

  function frame() {
    t += 0.022;

    if (w > 0 && h > 0) {
      const rect = heroCanvas.getBoundingClientRect();
      if (rect.bottom >= -100 && rect.top <= window.innerHeight + 100) {
        ctx.clearRect(0, 0, w, h);

        // 1. Two drifting breeze-swept sunlight bands across the water
        for (let b = 0; b < 2; b++) {
          const offset = b * (w * 0.55);
          const gustX = ((t * 58 + offset) % (w + 520)) - 260;
          const gustGrad = ctx.createLinearGradient(gustX - 200, 0, gustX + 200, h * 0.65);
          gustGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
          gustGrad.addColorStop(0.5, b === 0 ? "rgba(255, 255, 255, 0.22)" : "rgba(216, 242, 255, 0.16)");
          gustGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = gustGrad;
          ctx.fillRect(0, 0, w, h);
        }

        // 2. Flowing translucent wave-crest lines (clearly visible breeze motion)
        waveBands.forEach((wb) => {
          const baseY = wb.yRatio * h;
          ctx.beginPath();
          const step = Math.max(14, Math.floor(w / 44));
          for (let x = 0; x <= w + step; x += step) {
            const y =
              baseY +
              Math.sin(x * wb.freq + t * wb.speed * 55 + wb.phase) * wb.amp +
              Math.cos(x * wb.freq * 0.5 - t * wb.speed * 32) * (wb.amp * 0.45);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          const pulse = 0.65 + 0.35 * Math.sin(t * 1.4 + wb.phase);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(wb.alpha * pulse).toFixed(3)})`;
          ctx.lineWidth = wb.thickness;
          ctx.stroke();
        });

        // 3. Concentric expanding ripples (elliptical lake/sea perspective)
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.radius += rp.speed;
          const progress = rp.radius / rp.maxRadius;
          if (progress >= 1) {
            if (rp.ephemeral) {
              ripples.splice(i, 1);
              continue;
            }
            rp.radius = 6;
            continue;
          }
          const alpha = Math.sin(progress * Math.PI) * 0.42;
          // Outer bright wave ring
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(rp.x * w, rp.y * h, rp.radius, rp.radius * 0.30, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Inner subtle echo ring
          if (rp.radius > 22) {
            ctx.strokeStyle = `rgba(205, 236, 252, ${(alpha * 0.65).toFixed(3)})`;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.ellipse(rp.x * w, rp.y * h, rp.radius - 16, (rp.radius - 16) * 0.30, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // 4. Sparkling sunlight glints ("波光粼粼")
        glints.forEach((g) => {
          g.phase += g.speed;
          g.x += g.driftX;
          g.y += g.driftY;
          if (g.x > 1.05) g.x = -0.05;
          if (g.y < 0.03 || g.y > 0.96) g.driftY *= -1;

          const wave = Math.pow((Math.sin(g.phase) + 1) * 0.5, 2.2);
          if (wave > 0.08) {
            drawGlint(g.x * w, g.y * h, g.r, wave * 0.88, g.warm);
          }
        });
      }
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();


/* Portal 1 gentle shimmering water ripples (ocean horizon + concentric rings) */
(function () {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.getElementById("portalWaterCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, t = 0;

  const glints = Array.from({ length: 28 }, () => ({
    x: Math.random(),
    y: 0.32 + Math.random() * 0.64,
    r: 1.1 + Math.random() * 2.4,
    phase: Math.random() * Math.PI * 2,
    speed: 0.032 + Math.random() * 0.038,
    driftX: 0.00035 + Math.random() * 0.0004
  }));

  const ripples = [
    { x: 0.34, y: 0.72, radius: 4, maxRadius: 72, speed: 0.42 },
    { x: 0.18, y: 0.58, radius: 28, maxRadius: 68, speed: 0.36 },
    { x: 0.48, y: 0.84, radius: 52, maxRadius: 78, speed: 0.40 }
  ];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.parentElement.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  function loop() {
    t += 0.025;
    if (w > 0 && h > 0) {
      const rect = canvas.getBoundingClientRect();
      if (rect.bottom >= -60 && rect.top <= window.innerHeight + 60) {
        ctx.clearRect(0, 0, w, h);

        // Gentle breeze wave crests over the water half (below horizon y=0.30)
        for (let i = 0; i < 6; i++) {
          const baseY = (0.36 + i * 0.105) * h;
          ctx.beginPath();
          for (let x = 0; x <= w + 16; x += 16) {
            const y = baseY + Math.sin(x * 0.022 + t * 1.6 + i * 1.3) * 1.8;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.16 + 0.07 * Math.sin(t + i)).toFixed(3)})`;
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }

        // Expanding concentric ripples
        ripples.forEach((rp) => {
          rp.radius += rp.speed;
          if (rp.radius >= rp.maxRadius) rp.radius = 4;
          const p = rp.radius / rp.maxRadius;
          const a = Math.sin(p * Math.PI) * 0.42;
          ctx.strokeStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(rp.x * w, rp.y * h, rp.radius, rp.radius * 0.28, 0, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Sunlit sparkles
        glints.forEach((g) => {
          g.phase += g.speed;
          g.x += g.driftX;
          if (g.x > 1.04) g.x = -0.04;
          const v = Math.pow((Math.sin(g.phase) + 1) * 0.5, 2.2);
          if (v > 0.12) {
            const grad = ctx.createRadialGradient(g.x * w, g.y * h, 0, g.x * w, g.y * h, g.r * 3.2);
            grad.addColorStop(0, `rgba(255, 255, 255, ${(v * 0.85).toFixed(3)})`);
            grad.addColorStop(1, "rgba(255, 255, 255, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(g.x * w, g.y * h, g.r * 3.2, g.r * 1.0, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
