/* ==========================================================================
   Zero-Dependency 60 FPS Scroll-Driven Cel-Shaded 3D Engine
   Liquid Glass × Cartoon Modern aesthetics with crisp ink outlines,
   two-band toon shading, frosted translucent glass panes, and orbiting
   4-pointed Gemini sparkle stars.
   ========================================================================== */
(function () {
  const canvas = document.getElementById('story-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    width: 1,
    height: 1,
    dpr: 1,
    targetProgress: 0,
    progress: 0,
    pointerX: 0,
    pointerY: 0,
    smoothPX: 0,
    smoothPY: 0,
    time: 0,
    dark: document.documentElement.getAttribute('data-theme') === 'dark',
    rafId: 0
  };

  function resize() {
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);
    canvas.style.width = state.width + 'px';
    canvas.style.height = state.height + 'px';
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  function readScrollProgress() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    state.targetProgress = Math.max(0, Math.min(1, window.scrollY / max));
  }

  function onThemeChange() {
    state.dark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (reduceMotion) renderFrame();
  }

  const themeObserver = new MutationObserver(onThemeChange);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', (e) => {
    state.pointerX = (e.clientX / Math.max(1, state.width) - 0.5) * 2;
    state.pointerY = (e.clientY / Math.max(1, state.height) - 0.5) * 2;
  }, { passive: true });

  // 3D math helpers
  function rotY(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  }
  function rotX(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
  }
  function rotZ(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
  }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }
  function norm(v) {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(t) {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  }

  function makeBox(cx, cy, cz, sx, sy, sz, colorLit, colorShade, alpha = 1, rx = 0, ry = 0, rz = 0) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const raw = [
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
      [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]
    ].map((v) => {
      let p = rotX(v, rx);
      p = rotY(p, ry);
      p = rotZ(p, rz);
      return [p[0] + cx, p[1] + cy, p[2] + cz];
    });
    const idx = [
      [0, 3, 2, 1], // back
      [4, 5, 6, 7], // front
      [0, 1, 5, 4], // top
      [3, 7, 6, 2], // bottom
      [0, 4, 7, 3], // left
      [1, 2, 6, 5]  // right
    ];
    return idx.map((f) => ({
      verts: f.map((i) => raw[i]),
      lit: colorLit,
      shade: colorShade,
      alpha
    }));
  }

  function makeOctahedron(cx, cy, cz, r, colorLit, colorShade, alpha = 1) {
    const v = [
      [cx, cy - r * 1.15, cz],
      [cx + r, cy, cz],
      [cx, cy, cz + r],
      [cx - r, cy, cz],
      [cx, cy, cz - r],
      [cx, cy + r * 1.15, cz]
    ];
    const idx = [
      [0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4],
      [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]
    ];
    return idx.map((f) => ({
      verts: f.map((i) => v[i]),
      lit: colorLit,
      shade: colorShade,
      alpha
    }));
  }

  // Stylized 4-pointed concave diamond Gemini sparkle star
  function drawGeminiStar(x, y, size, rot, fill, stroke, strokeW = 1.6) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    const c = size * 0.22;
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(c, -c, size, 0);
    ctx.quadraticCurveTo(c, c, 0, size);
    ctx.quadraticCurveTo(-c, c, -size, 0);
    ctx.quadraticCurveTo(-c, -c, 0, -size);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeW;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  // Minimalist Kali-inspired sweeping dragon crest silhouette
  function drawDragonCrest(x, y, scale, inkColor, fillColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.beginPath();
    // 3 sharp swept-back wing blades + sleek S-curved spine + twin-forked tail
    ctx.moveTo(-78, -62);
    ctx.quadraticCurveTo(-30, -52, 8, -32);
    ctx.quadraticCurveTo(10, -24, 14, -14);
    // Horn crest & neck curve
    ctx.quadraticCurveTo(32, -16, 48, -10);
    ctx.quadraticCurveTo(40, -24, 24, -34);
    ctx.quadraticCurveTo(46, -28, 60, -10);
    ctx.lineTo(54, -8);
    ctx.quadraticCurveTo(64, 0, 74, 12);
    ctx.lineTo(66, 16);
    ctx.quadraticCurveTo(54, 10, 44, 2);
    ctx.quadraticCurveTo(34, -8, 12, -4);
    // Fluid S-curve spine curving down-left and sweeping right
    ctx.quadraticCurveTo(-8, 0, -8, 22);
    ctx.quadraticCurveTo(-8, 44, 22, 54);
    ctx.quadraticCurveTo(52, 62, 68, 86);
    // Lower forked tail blade
    ctx.quadraticCurveTo(54, 70, 32, 62);
    ctx.quadraticCurveTo(42, 76, 46, 98);
    ctx.quadraticCurveTo(34, 74, 12, 60);
    ctx.quadraticCurveTo(-20, 44, -20, 18);
    ctx.quadraticCurveTo(-20, -4, 4, -12);
    // Lower wing blades trailing left
    ctx.quadraticCurveTo(-26, -18, -58, -12);
    ctx.quadraticCurveTo(-28, -24, 2, -24);
    ctx.quadraticCurveTo(-32, -32, -74, -34);
    ctx.quadraticCurveTo(-34, -38, 0, -34);
    ctx.quadraticCurveTo(-36, -46, -78, -62);
    ctx.closePath();

    ctx.fillStyle = fillColor;
    ctx.fill();
    if (inkColor) {
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  function projectPoint(p, camX, camY, camZ, centerX, centerY, fov) {
    const z = p[2] + camZ;
    if (z <= 0.6) return null;
    const scale = fov / z;
    return {
      x: centerX + (p[0] + camX) * scale,
      y: centerY + (p[1] + camY) * scale,
      z,
      scale
    };
  }

  function palette() {
    if (state.dark) {
      return {
        ink: '#E2E8F0',
        inkSoft: 'rgba(226, 232, 240, 0.25)',
        primaryLit: '#38BDF8',
        primaryShade: '#0284C7',
        glassLit: 'rgba(186, 230, 253, 0.24)',
        glassShade: 'rgba(15, 23, 42, 0.56)',
        whiteLit: '#F8FAFC',
        whiteShade: '#CBD5E1',
        sparkLit: '#FB923C',
        sparkShade: '#EA580C',
        mintLit: '#34D399',
        mintShade: '#059669',
        islandLit: '#1E3A5F',
        islandShade: '#0F1E33',
        starFill: '#F8FAFC',
        starAlt: '#FB923C'
      };
    }
    return {
      ink: '#0F172A',
      inkSoft: 'rgba(15, 23, 42, 0.16)',
      primaryLit: '#2D8EFF',
      primaryShade: '#006EE6',
      glassLit: 'rgba(255, 255, 255, 0.78)',
      glassShade: 'rgba(219, 237, 255, 0.62)',
      whiteLit: '#FFFFFF',
      whiteShade: '#DCE8F5',
      sparkLit: '#FF8438',
      sparkShade: '#FF6B1A',
      mintLit: '#34D399',
      mintShade: '#0D9488',
      islandLit: '#FFFFFF',
      islandShade: '#CFE5FA',
      starFill: '#FFFFFF',
      starAlt: '#FF6B1A'
    };
  }

  function drawFaces(faces, rx, ry, rz, camX, camY, camZ, centerX, centerY, fov, inkColor, inkW = 2.0) {
    const lightDir = norm([-0.55, -0.72, -0.42]);
    const renderList = [];

    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      const tv = f.verts.map((v) => {
        let p = rotY(v, ry);
        p = rotX(p, rx);
        p = rotZ(p, rz);
        return p;
      });

      const e1 = sub(tv[1], tv[0]);
      const e2 = sub(tv[2], tv[0]);
      const n = norm(cross(e1, e2));

      // Backface culling for opaque faces
      if (f.alpha >= 0.99 && n[2] > 0.08) continue;

      const proj = [];
      let avgZ = 0;
      let valid = true;
      for (let k = 0; k < tv.length; k++) {
        const pp = projectPoint(tv[k], camX, camY, camZ, centerX, centerY, fov);
        if (!pp) { valid = false; break; }
        proj.push(pp);
        avgZ += pp.z;
      }
      if (!valid) continue;
      avgZ /= proj.length;

      const ndl = dot(n, lightDir);
      // Two-band cel-shading decision
      const fill = ndl > 0.12 ? f.lit : f.shade;

      renderList.push({ proj, avgZ, fill, alpha: f.alpha });
    }

    renderList.sort((a, b) => b.avgZ - a.avgZ);

    for (let i = 0; i < renderList.length; i++) {
      const item = renderList[i];
      ctx.save();
      ctx.globalAlpha = item.alpha;
      ctx.beginPath();
      ctx.moveTo(item.proj[0].x, item.proj[0].y);
      for (let k = 1; k < item.proj.length; k++) {
        ctx.lineTo(item.proj[k].x, item.proj[k].y);
      }
      ctx.closePath();
      ctx.fillStyle = item.fill;
      ctx.fill();
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = inkW;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawOrbitalRing(cx, cy, rx, ry, tilt, stroke, dash, width = 1.6) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    if (dash) ctx.setLineDash(dash);
    ctx.stroke();
    ctx.restore();
  }

  function renderChapter01(alpha, pal, t, cx, cy, scale) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bob = Math.sin(t * 1.4) * 8;

    drawOrbitalRing(cx, cy + bob * 0.4, 210 * scale, 64 * scale, -0.22, pal.inkSoft, [8, 10], 1.8);
    drawOrbitalRing(cx, cy + bob * 0.4, 175 * scale, 48 * scale, 0.28, pal.ink, null, 1.5);

    // Coastal prism island
    const faces = [
      ...makeBox(0, 1.85, 0, 3.2, 0.45, 2.5, pal.islandLit, pal.islandShade, 0.96),
      ...makeBox(0, 2.22, 0, 2.2, 0.34, 1.8, pal.primaryLit, pal.primaryShade, 0.98),
      ...makeBox(-1.1, 1.48, 0.55, 0.72, 0.38, 0.72, pal.sparkLit, pal.sparkShade, 1),
      ...makeBox(1.15, 1.5, -0.45, 0.58, 0.32, 0.58, pal.mintLit, pal.mintShade, 1),
      ...makeOctahedron(1.75, -0.75, 0.4, 0.42, pal.glassLit, pal.glassShade, 0.85)
    ];

    drawFaces(faces, 0.28 + state.smoothPY * 0.14, -0.45 + t * 0.22 + state.smoothPX * 0.28, 0, 0, bob * 0.012, 8.5, cx, cy, 465 * scale, pal.ink, 2.2);

    // Stylized minimalist dragon crest totem floating cleanly above the coastal prism
    drawDragonCrest(cx + state.smoothPX * 14, cy - 72 * scale + bob, 1.15 * scale, pal.ink, state.dark ? '#FFFFFF' : '#FFFFFF');

    // Orbiting 4-pointed Gemini sparkle stars
    const orbit = [
      { a: t * 0.55, rx: 195, ry: 58, s: 18, c: pal.starFill },
      { a: t * 0.55 + 2.2, rx: 170, ry: 52, s: 13, c: pal.starAlt },
      { a: t * 0.55 + 4.3, rx: 190, ry: 68, s: 11, c: pal.starFill }
    ];
    orbit.forEach((o) => {
      const sx = cx + Math.cos(o.a) * o.rx * scale;
      const sy = cy + Math.sin(o.a) * o.ry * scale - 24 * scale + bob * 0.6;
      drawGeminiStar(sx, sy, o.s * scale, o.a * 0.3, o.c, pal.ink, 1.8);
    });

    ctx.restore();
  }

  function renderChapter02(alpha, pal, t, cx, cy, scale) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bob = Math.sin(t * 1.2) * 7;

    drawOrbitalRing(cx, cy + bob * 0.4, 215 * scale, 62 * scale, -0.18, pal.inkSoft, [6, 8], 1.6);

    // Stacked Liquid Glass browser cards floating in 3D space (angled clearly toward viewer)
    const faces = [
      ...makeBox(-0.55, 0.25, 0.55, 3.4, 2.1, 0.14, pal.glassLit, pal.glassShade, 0.78),
      ...makeBox(0.25, -0.1, 0.05, 3.15, 1.9, 0.18, pal.whiteLit, pal.whiteShade, 0.96),
      ...makeBox(-0.42, -0.35, -0.32, 1.4, 0.76, 0.22, pal.primaryLit, pal.primaryShade, 1),
      ...makeBox(0.95, 0.18, -0.36, 0.96, 0.86, 0.22, pal.sparkLit, pal.sparkShade, 1),
      ...makeBox(-0.85, 0.58, -0.34, 0.95, 0.38, 0.2, pal.mintLit, pal.mintShade, 1)
    ];

    drawFaces(faces, 0.14 + state.smoothPY * 0.12, -0.32 + Math.sin(t * 0.45) * 0.12 + state.smoothPX * 0.22, -0.04, 0, bob * 0.012, 8.4, cx, cy, 475 * scale, pal.ink, 2.3);

    drawGeminiStar(cx - 170 * scale, cy - 115 * scale + bob, 20 * scale, t * 0.3, pal.starAlt, pal.ink, 1.8);
    drawGeminiStar(cx + 165 * scale, cy + 95 * scale - bob, 14 * scale, -t * 0.4, pal.starFill, pal.ink, 1.6);
    ctx.restore();
  }

  function renderChapter03(alpha, pal, t, cx, cy, scale) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bob = Math.sin(t * 1.35) * 6;

    // Stepped isometric low-poly game world diorama cube + floating frustum
    const faces = [
      ...makeBox(0, 0.8, 0, 3.1, 0.7, 3.1, pal.islandLit, pal.islandShade, 0.98),
      ...makeBox(-0.7, 0.15, -0.6, 1.25, 0.8, 1.25, pal.primaryLit, pal.primaryShade, 1),
      ...makeBox(0.75, 0.25, 0.55, 1.15, 0.6, 1.15, pal.mintLit, pal.mintShade, 1),
      ...makeBox(-0.65, -0.42, -0.55, 0.68, 0.55, 0.68, pal.sparkLit, pal.sparkShade, 1),
      ...makeBox(0.8, 0.12, -0.75, 0.72, 0.85, 0.72, pal.whiteLit, pal.whiteShade, 1),
      ...makeOctahedron(0.15, -1.25, 0.15, 0.55, pal.glassLit, pal.glassShade, 0.86)
    ];

    drawFaces(faces, 0.48 + state.smoothPY * 0.12, t * 0.26 + 0.6 + state.smoothPX * 0.22, 0, 0, bob * 0.012, 9.2, cx, cy, 480 * scale, pal.ink, 2.2);

    drawOrbitalRing(cx, cy - 62 * scale + bob, 145 * scale, 38 * scale, 0.14, pal.ink, [6, 8], 1.6);
    drawGeminiStar(cx + 150 * scale, cy - 88 * scale + bob, 16 * scale, t * 0.35, pal.starAlt, pal.ink, 1.8);
    drawGeminiStar(cx - 165 * scale, cy + 12 * scale - bob, 12 * scale, -t * 0.25, pal.starFill, pal.ink, 1.6);
    ctx.restore();
  }

  function renderChapter04(alpha, pal, t, cx, cy, scale) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bob = Math.sin(t * 1.15) * 8;

    drawOrbitalRing(cx, cy + bob * 0.4, 210 * scale, 210 * scale, t * 0.1, pal.inkSoft, [5, 11], 1.5);
    drawOrbitalRing(cx, cy + bob * 0.4, 230 * scale, 72 * scale, -0.35, pal.ink, null, 1.5);

    const faces = [
      ...makeOctahedron(0, 0, 0, 1.45, pal.glassLit, pal.glassShade, 0.82),
      ...makeOctahedron(-1.85, -0.7, 0.6, 0.56, pal.primaryLit, pal.primaryShade, 1),
      ...makeOctahedron(1.9, 0.45, -0.3, 0.52, pal.sparkLit, pal.sparkShade, 1),
      ...makeBox(1.5, -1.05, 0.75, 0.66, 0.66, 0.66, pal.mintLit, pal.mintShade, 1, t * 0.3, t * 0.4, 0)
    ];

    // Neural connecting vectors
    const centerP = { x: cx, y: cy + bob };
    for (let i = 0; i < 6; i++) {
      const ang = t * 0.42 + (i * Math.PI * 2) / 6;
      const nx = cx + Math.cos(ang) * 185 * scale;
      const ny = cy + Math.sin(ang) * 120 * scale + bob * 0.5;
      ctx.beginPath();
      ctx.moveTo(centerP.x, centerP.y);
      ctx.lineTo(nx, ny);
      ctx.strokeStyle = pal.inkSoft;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      drawGeminiStar(nx, ny, (i % 2 === 0 ? 15 : 10) * scale, ang, i % 2 === 0 ? pal.starFill : pal.starAlt, pal.ink, 1.6);
    }

    drawFaces(faces, 0.24 + state.smoothPY * 0.14, t * 0.3 + state.smoothPX * 0.28, 0.12, 0, bob * 0.012, 8.8, cx, cy, 465 * scale, pal.ink, 2.2);
    ctx.restore();
  }

  function renderChapter05(alpha, pal, t, cx, cy, scale) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bob = Math.sin(t * 1.1) * 6;

    drawOrbitalRing(cx, cy + bob * 0.3, 300 * scale, 82 * scale, -0.08, pal.inkSoft, [8, 10], 1.7);
    drawOrbitalRing(cx, cy + bob * 0.3, 215 * scale, 54 * scale, 0.08, pal.ink, null, 1.4);

    drawDragonCrest(cx, cy - 6 * scale + bob, 0.78 * scale, pal.ink, state.dark ? '#FFFFFF' : '#FFFFFF');

    const stars = [
      { x: -290, y: -25, s: 18, c: pal.starFill },
      { x: 290, y: -15, s: 16, c: pal.starAlt },
      { x: -200, y: -110, s: 11, c: pal.starAlt },
      { x: 215, y: -102, s: 13, c: pal.starFill },
      { x: -125, y: 40, s: 9, c: pal.starFill },
      { x: 135, y: 42, s: 10, c: pal.starFill }
    ];
    stars.forEach((st, idx) => {
      const pulse = 0.88 + Math.sin(t * 1.8 + idx * 1.3) * 0.12;
      drawGeminiStar(cx + st.x * scale, cy + st.y * scale + bob * 0.4, st.s * scale * pulse, t * 0.12 * (idx % 2 ? 1 : -1), st.c, pal.ink, 1.5);
    });
    ctx.restore();
  }

  // Subtle ambient background Gemini stars scattered gently across canvas
  const bgStars = Array.from({ length: 14 }, (_, i) => ({
    x: (i * 0.173 + 0.08) % 1,
    y: (i * 0.291 + 0.12) % 1,
    s: 4 + (i % 4) * 2.5,
    phase: i * 1.7
  }));

  function renderFrame() {
    const w = state.width;
    const h = state.height;
    ctx.clearRect(0, 0, w, h);

    const pal = palette();
    const t = state.time;
    const p = state.progress; // 0..1 across 5 chapters (4 intervals)
    const stage = p * 4;
    const mobile = w < 1024;
    const baseScale = Math.min(1.08, Math.max(0.56, Math.min(w, h) / 760));

    // Gentle ambient 4-pointed background stars
    bgStars.forEach((s) => {
      const px = s.x * w + state.smoothPX * -10;
      const py = s.y * h + state.smoothPY * -10;
      const pulse = 0.45 + 0.35 * Math.sin(t * 1.2 + s.phase);
      ctx.save();
      ctx.globalAlpha = state.dark ? pulse * 0.55 : pulse * 0.38;
      drawGeminiStar(px, py, s.s * baseScale, 0, pal.starFill, pal.inkSoft, 1.0);
      ctx.restore();
    });

    // Smooth chapter cross-fades driven by scroll progress
    const w0 = smoothstep(1 - Math.abs(stage - 0));
    const w1 = smoothstep(1 - Math.abs(stage - 1));
    const w2 = smoothstep(1 - Math.abs(stage - 2));
    const w3 = smoothstep(1 - Math.abs(stage - 3));
    const w4 = smoothstep(1 - Math.abs(stage - 4));

    // Positioned to frame content cleanly without competing behind dense text
    const rightX = mobile ? w * 0.5 : w * 0.72;
    const leftX = mobile ? w * 0.5 : w * 0.27;
    const midX = w * 0.5;
    const opMult = mobile ? 0.32 : 1;

    renderChapter01(w0 * opMult, pal, t, rightX, h * (mobile ? 0.28 : 0.52), baseScale * 1.05);
    renderChapter02(w1 * opMult, pal, t, leftX, h * (mobile ? 0.26 : 0.50), baseScale * 1.02);
    renderChapter03(w2 * opMult, pal, t, mobile ? midX : w * 0.74, h * (mobile ? 0.22 : 0.28), baseScale * 0.88);
    renderChapter04(w3 * opMult, pal, t, rightX + (mobile ? 0 : w * 0.02), h * (mobile ? 0.24 : 0.52), baseScale * 0.98);
    renderChapter05(w4 * (mobile ? 0.45 : 0.96), pal, t, midX, h * (mobile ? 0.13 : 0.165), baseScale * 0.84);
  }

  function tick() {
    readScrollProgress();
    state.progress = lerp(state.progress, state.targetProgress, reduceMotion ? 1 : 0.09);
    state.smoothPX = lerp(state.smoothPX, state.pointerX, 0.06);
    state.smoothPY = lerp(state.smoothPY, state.pointerY, 0.06);
    if (!reduceMotion) {
      state.time += 0.016;
    }
    renderFrame();
    if (!reduceMotion) {
      state.rafId = requestAnimationFrame(tick);
    }
  }

  resize();
  readScrollProgress();
  state.progress = state.targetProgress;
  renderFrame();

  if (reduceMotion) {
    window.addEventListener('scroll', () => {
      readScrollProgress();
      state.progress = state.targetProgress;
      renderFrame();
    }, { passive: true });
  } else {
    state.rafId = requestAnimationFrame(tick);
  }
})();
