/* ==========================================================================
   vDgb123 Portfolio v4 — Scroll-Driven Pure Monochrome WebGL2/WebGL1 Engine
   Strict Black & White Crystal / Obsidian / Platinum Liquid Glass Aesthetic
   Features:
   - Liquid vertex displacement + multi-band studio Fresnel rim shader
   - 6-waypoint continuous 3D camera spline with scroll-velocity FOV warp
   - 6 translucent glass portal frames arranged along the camera Z corridor
   - 2,200+ GPU point sprites (depth bokeh + 4-pointed concave Gemini stars)
   - Chapter 0: Liquid-mercury Torus Knot + geodesic cage + beveled monoliths
   - Chapter 1: 26-node orbital neural sphere with radial shockwave focusNode
   - Chapter 2: Exploded-view 5-solid CAD assembly (C++, Rust, C#, Java, HTML)
   - Chapter 3: Curved ribbon of 5 floating Liquid-Glass monoliths
   - Chapter 4: Monochrome Minecraft voxel island + 32 audio-reactive piano bars
   - Chapter 5: Concentric gyro portal + extruded 3D 4-pointed Gemini crystal
   ========================================================================== */
(function () {
  'use strict';

  const canvas = document.getElementById('webgl-canvas');
  if (!canvas) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SIDEBAR_BP = 960;

  // ------------------------------------------------------------------------
  // Minimal 3D Math (column-major Float32Array mat4)
  // ------------------------------------------------------------------------
  const M4 = {
    identity() {
      const m = new Float32Array(16);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },
    perspective(fovRad, aspect, near, far, offX) {
      const f = 1.0 / Math.tan(fovRad * 0.5);
      const nf = 1.0 / (near - far);
      const m = new Float32Array(16);
      m[0] = f / aspect;
      m[5] = f;
      m[8] = offX || 0;
      m[10] = (far + near) * nf;
      m[11] = -1;
      m[14] = (2 * far * near) * nf;
      return m;
    },
    lookAt(eye, target, up) {
      let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      let len = Math.hypot(zx, zy, zz) || 1;
      zx /= len; zy /= len; zz /= len;
      let xx = up[1] * zz - up[2] * zy;
      let xy = up[2] * zx - up[0] * zz;
      let xz = up[0] * zy - up[1] * zx;
      len = Math.hypot(xx, xy, xz) || 1;
      xx /= len; xy /= len; xz /= len;
      const yx = zy * xz - zz * xy;
      const yy = zz * xx - zx * xz;
      const yz = zx * xy - zy * xx;
      const m = new Float32Array(16);
      m[0] = xx; m[4] = xy; m[8] = xz;  m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
      m[1] = yx; m[5] = yy; m[9] = yz;  m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
      m[2] = zx; m[6] = zy; m[10] = zz; m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
      m[15] = 1;
      return m;
    },
    trs(tx, ty, tz, rx, ry, rz, sx, sy, sz) {
      const cx = Math.cos(rx), sxr = Math.sin(rx);
      const cy = Math.cos(ry), syr = Math.sin(ry);
      const cz = Math.cos(rz), szr = Math.sin(rz);
      const m = new Float32Array(16);
      const r00 = cy * cz;
      const r01 = cz * sxr * syr - cx * szr;
      const r02 = cx * cz * syr + sxr * szr;
      const r10 = cy * szr;
      const r11 = cx * cz + sxr * syr * szr;
      const r12 = cx * syr * szr - cz * sxr;
      const r20 = -syr;
      const r21 = cy * sxr;
      const r22 = cx * cy;
      m[0] = r00 * sx; m[4] = r01 * sy; m[8] = r02 * sz;  m[12] = tx;
      m[1] = r10 * sx; m[5] = r11 * sy; m[9] = r12 * sz;  m[13] = ty;
      m[2] = r20 * sx; m[6] = r21 * sy; m[10] = r22 * sz; m[14] = tz;
      m[15] = 1;
      return m;
    },
    mul(a, b) {
      const out = new Float32Array(16);
      for (let i = 0; i < 4; i++) {
        const ai0 = a[i], ai1 = a[i + 4], ai2 = a[i + 8], ai3 = a[i + 12];
        out[i]      = ai0 * b[0]  + ai1 * b[1]  + ai2 * b[2]  + ai3 * b[3];
        out[i + 4]  = ai0 * b[4]  + ai1 * b[5]  + ai2 * b[6]  + ai3 * b[7];
        out[i + 8]  = ai0 * b[8]  + ai1 * b[9]  + ai2 * b[10] + ai3 * b[11];
        out[i + 12] = ai0 * b[12] + ai1 * b[13] + ai2 * b[14] + ai3 * b[15];
      }
      return out;
    },
    normalMat3(m) {
      const a00 = m[0], a01 = m[1], a02 = m[2];
      const a10 = m[4], a11 = m[5], a12 = m[6];
      const a20 = m[8], a21 = m[9], a22 = m[10];
      const b01 = a22 * a11 - a12 * a21;
      const b11 = -a22 * a10 + a12 * a20;
      const b21 = a21 * a10 - a11 * a20;
      let det = a00 * b01 + a01 * b11 + a02 * b21;
      if (Math.abs(det) < 1e-8) return new Float32Array([1,0,0, 0,1,0, 0,0,1]);
      det = 1.0 / det;
      return new Float32Array([
        b01 * det,
        (-a22 * a01 + a02 * a21) * det,
        (a12 * a01 - a02 * a11) * det,
        b11 * det,
        (a22 * a00 - a02 * a20) * det,
        (-a12 * a00 + a02 * a10) * det,
        b21 * det,
        (-a21 * a00 + a01 * a20) * det,
        (a11 * a00 - a01 * a10) * det
      ]);
    }
  };

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function smoothstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }
  function v3norm(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function v3cross(a, b) {
    return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  }
  function v3sub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }

  // ------------------------------------------------------------------------
  // Procedural Geometry Builders (positions, normals, indices / wireframes)
  // ------------------------------------------------------------------------
  function makeTorusKnot(p, q, tubularSegs, radialSegs, scale, tubeR) {
    const pos = [], nrm = [], idx = [];
    function knotPos(u) {
      const cu = Math.cos(u), su = Math.sin(u);
      const qup = (q / p) * u;
      const cs = Math.cos(qup);
      const r = (2 + cs) * 0.5 * scale;
      return [r * cu, r * su, Math.sin(qup) * 0.52 * scale];
    }
    for (let i = 0; i <= tubularSegs; i++) {
      const u = (i / tubularSegs) * p * Math.PI * 2;
      const p0 = knotPos(u);
      const p1 = knotPos(u + 0.01);
      const T = v3norm(v3sub(p1, p0));
      const N0 = v3norm([p0[0], p0[1], p0[2] + 0.001]);
      const B = v3norm(v3cross(T, N0));
      const N = v3norm(v3cross(B, T));
      for (let j = 0; j <= radialSegs; j++) {
        const v = (j / radialSegs) * Math.PI * 2;
        const cv = Math.cos(v), sv = Math.sin(v);
        const nx = cv * N[0] + sv * B[0];
        const ny = cv * N[1] + sv * B[1];
        const nz = cv * N[2] + sv * B[2];
        pos.push(p0[0] + tubeR * nx, p0[1] + tubeR * ny, p0[2] + tubeR * nz);
        nrm.push(nx, ny, nz);
      }
    }
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = (radialSegs + 1) * i + j;
        const b = (radialSegs + 1) * (i + 1) + j;
        const c = (radialSegs + 1) * (i + 1) + (j + 1);
        const d = (radialSegs + 1) * i + (j + 1);
        idx.push(a, b, d, b, c, d);
      }
    }
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
  }

  function makeTorus(R, r, segsU, segsV) {
    const pos = [], nrm = [], idx = [];
    for (let i = 0; i <= segsU; i++) {
      const u = (i / segsU) * Math.PI * 2;
      const cu = Math.cos(u), su = Math.sin(u);
      for (let j = 0; j <= segsV; j++) {
        const v = (j / segsV) * Math.PI * 2;
        const cv = Math.cos(v), sv = Math.sin(v);
        const x = (R + r * cv) * cu;
        const y = (R + r * cv) * su;
        const z = r * sv;
        pos.push(x, y, z);
        nrm.push(cv * cu, cv * su, sv);
      }
    }
    for (let i = 0; i < segsU; i++) {
      for (let j = 0; j < segsV; j++) {
        const a = (segsV + 1) * i + j;
        const b = (segsV + 1) * (i + 1) + j;
        const c = (segsV + 1) * (i + 1) + (j + 1);
        const d = (segsV + 1) * i + (j + 1);
        idx.push(a, b, d, b, c, d);
      }
    }
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
  }

  function makeBox(sx, sy, sz) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const faces = [
      { n: [0, 0, 1],  v: [[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]] },
      { n: [0, 0, -1], v: [[hx,-hy,-hz],[-hx,-hy,-hz],[-hx,hy,-hz],[hx,hy,-hz]] },
      { n: [0, 1, 0],  v: [[-hx,hy,hz],[hx,hy,hz],[hx,hy,-hz],[-hx,hy,-hz]] },
      { n: [0, -1, 0], v: [[-hx,-hy,-hz],[hx,-hy,-hz],[hx,-hy,hz],[-hx,-hy,hz]] },
      { n: [1, 0, 0],  v: [[hx,-hy,hz],[hx,-hy,-hz],[hx,hy,-hz],[hx,hy,hz]] },
      { n: [-1, 0, 0], v: [[-hx,-hy,-hz],[-hx,-hy,hz],[-hx,hy,hz],[-hx,hy,-hz]] }
    ];
    const pos = [], nrm = [], idx = [];
    faces.forEach((f, fi) => {
      const base = fi * 4;
      f.v.forEach((p) => { pos.push(p[0], p[1], p[2]); nrm.push(f.n[0], f.n[1], f.n[2]); });
      idx.push(base, base+1, base+2, base, base+2, base+3);
    });
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
  }

  function makeFlatOctahedron(r, stretchY) {
    const sy = stretchY || 1.15;
    const v = [
      [0, r * sy, 0], [r, 0, 0], [0, 0, r],
      [-r, 0, 0], [0, 0, -r], [0, -r * sy, 0]
    ];
    const tris = [
      [0,2,1],[0,1,4],[0,4,3],[0,3,2],
      [5,1,2],[5,4,1],[5,3,4],[5,2,3]
    ];
    const pos = [], nrm = [], idx = [];
    tris.forEach((t, ti) => {
      const a = v[t[0]], b = v[t[1]], c = v[t[2]];
      const n = v3norm(v3cross(v3sub(b, a), v3sub(c, a)));
      const base = ti * 3;
      [a, b, c].forEach((p) => { pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]); });
      idx.push(base, base+1, base+2);
    });
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
  }

  function makeIcosahedronData(r) {
    const phi = (1 + Math.sqrt(5)) * 0.5;
    const raw = [
      [-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],
      [0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],
      [phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]
    ].map((p) => { const n = v3norm(p); return [n[0]*r, n[1]*r, n[2]*r]; });
    const tris = [
      [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
      [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
      [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
      [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]
    ];
    const pos = [], nrm = [], idx = [], lines = [];
    const seenEdge = new Set();
    tris.forEach((t, ti) => {
      const a = raw[t[0]], b = raw[t[1]], c = raw[t[2]];
      const n = v3norm(v3cross(v3sub(b, a), v3sub(c, a)));
      const base = ti * 3;
      [a, b, c].forEach((p) => { pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]); });
      idx.push(base, base+1, base+2);
      [[t[0],t[1]],[t[1],t[2]],[t[2],t[0]]].forEach((e) => {
        const key = e[0] < e[1] ? e[0]+'_'+e[1] : e[1]+'_'+e[0];
        if (!seenEdge.has(key)) {
          seenEdge.add(key);
          const p0 = raw[e[0]], p1 = raw[e[1]];
          lines.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
        }
      });
    });
    return {
      mesh: { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) },
      wire: new Float32Array(lines)
    };
  }

  // Extruded 3D 4-pointed concave diamond Gemini crystal star
  function makeGeminiCrystal(outerR, innerR, depth) {
    const segs = 32;
    const contour = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      // Superellipse exponent 0.55 yields crisp concave 4-pointed Gemini sparkle curve
      const rad = outerR * Math.pow(Math.pow(Math.abs(ca), 0.72) + Math.pow(Math.abs(sa), 0.72), -1.38);
      const r = clamp(rad, innerR * 0.65, outerR);
      contour.push([ca * r, sa * r]);
    }
    const pos = [], nrm = [], idx = [];
    function pushTri(a, b, c) {
      const n = v3norm(v3cross(v3sub(b, a), v3sub(c, a)));
      const base = pos.length / 3;
      [a, b, c].forEach((p) => { pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]); });
      idx.push(base, base + 1, base + 2);
    }
    const front = [0, 0, depth], back = [0, 0, -depth];
    for (let i = 0; i < segs; i++) {
      const p0 = contour[i];
      const p1 = contour[(i + 1) % segs];
      pushTri(front, [p0[0], p0[1], 0], [p1[0], p1[1], 0]);
      pushTri(back,  [p1[0], p1[1], 0], [p0[0], p0[1], 0]);
    }
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
  }

  function makeRingLine(radius, segs, tiltX, tiltY) {
    const out = [];
    const cx = Math.cos(tiltX || 0), sx = Math.sin(tiltX || 0);
    const cy = Math.cos(tiltY || 0), sy = Math.sin(tiltY || 0);
    function xform(p) {
      const y1 = p[1] * cx - p[2] * sx;
      const z1 = p[1] * sx + p[2] * cx;
      const x2 = p[0] * cy + z1 * sy;
      const z2 = -p[0] * sy + z1 * cy;
      return [x2, y1, z2];
    }
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const p0 = xform([Math.cos(a0) * radius, Math.sin(a0) * radius, 0]);
      const p1 = xform([Math.cos(a1) * radius, Math.sin(a1) * radius, 0]);
      out.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
    }
    return new Float32Array(out);
  }

  function makePortalFrameLine(w, h) {
    const hw = w * 0.5, hh = h * 0.5;
    const c = Math.min(w, h) * 0.08;
    // Chamfered architectural rectangle portal
    const pts = [
      [-hw+c,-hh,0],[hw-c,-hh,0],[hw,-hh+c,0],[hw,hh-c,0],
      [hw-c,hh,0],[-hw+c,hh,0],[-hw,hh-c,0],[-hw,-hh+c,0]
    ];
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i+1)%pts.length];
      out.push(a[0],a[1],a[2], b[0],b[1],b[2]);
    }
    return new Float32Array(out);
  }

  function makeBoxEdges(sx, sy, sz) {
    const hx = sx*0.5, hy = sy*0.5, hz = sz*0.5;
    const v = [
      [-hx,-hy,-hz],[hx,-hy,-hz],[hx,hy,-hz],[-hx,hy,-hz],
      [-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]
    ];
    const e = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    const out = [];
    e.forEach(([a,b]) => out.push(v[a][0],v[a][1],v[a][2],v[b][0],v[b][1],v[b][2]));
    return new Float32Array(out);
  }

  // Fibonacci sphere distribution for 26 AI API nodes
  function makeNeuralSphereData(n, radius) {
    const nodes = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2;
      const rr = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      nodes.push([Math.cos(theta) * rr * radius, y * radius, Math.sin(theta) * rr * radius]);
    }
    const edges = [];
    for (let i = 0; i < n; i++) {
      // Connect to center
      edges.push(0, 0, 0, nodes[i][0], nodes[i][1], nodes[i][2]);
      // Connect to nearest 3 neighbors
      const dists = [];
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const dx = nodes[i][0] - nodes[j][0];
        const dy = nodes[i][1] - nodes[j][1];
        const dz = nodes[i][2] - nodes[j][2];
        dists.push({ j, d: dx*dx + dy*dy + dz*dz });
      }
      dists.sort((a, b) => a.d - b.d);
      for (let k = 0; k < 2; k++) {
        const j = dists[k].j;
        if (j > i) {
          edges.push(nodes[i][0], nodes[i][1], nodes[i][2], nodes[j][0], nodes[j][1], nodes[j][2]);
        }
      }
    }
    return { nodes, edges: new Float32Array(edges) };
  }

  // ------------------------------------------------------------------------
  // State & Public Contract
  // ------------------------------------------------------------------------
  const state = {
    theme: document.documentElement.getAttribute('data-theme') === 'light' ? 1.0 : 0.0,
    targetTheme: document.documentElement.getAttribute('data-theme') === 'light' ? 1.0 : 0.0,
    scrollTarget: 0,
    scrollSmooth: 0,
    scrollVel: 0,
    lastScroll: 0,
    pointerX: 0,
    pointerY: 0,
    smoothPX: 0,
    smoothPY: 0,
    dragYaw: 0,
    dragPitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    autoOrbit: true,
    pulse: 0,
    focusLang: null,
    langFocusWeights: [0, 0, 0, 0, 0],
    focusedNode: -1,
    nodePulse: 0,
    pianoEnergy: 0,
    smoothPiano: 0,
    time: 0,
    fps: 60,
    fpsAccum: 0,
    fpsFrames: 0,
    lastFrameMs: performance.now(),
    mode: 'canvas2d',
    webgl: false,
    particleCount: 2200,
    chapter: 0,
    depthZ: 0
  };

  function getScrollProgress() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp(window.scrollY / max, 0, 1);
  }

  function updateChapterFromScroll(p) {
    state.chapter = Math.min(5, Math.max(0, Math.round(p * 5)));
  }

  // ------------------------------------------------------------------------
  // WebGL2 / WebGL1 Initialization
  // ------------------------------------------------------------------------
  let gl = null;
  try {
    const opts = { alpha: false, antialias: true, depth: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' };
    gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
  } catch (_) {
    gl = null;
  }

  if (gl) {
    state.webgl = true;
    state.mode = (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) ? 'webgl2' : 'webgl1';
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    state.webgl = false;
  }, false);

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile failed');
    }
    return sh;
  }

  function createProgram(vsSrc, fsSrc) {
    const prog = gl.createProgram();
    gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || 'Program link failed');
    }
    return prog;
  }

  // ------------------------------------------------------------------------
  // Shaders (Pure Monochrome Studio Fresnel + Liquid Displacement)
  // ------------------------------------------------------------------------
  const VS_BG = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.9999, 1.0);
    }
  `;
  const FS_BG = `
    precision mediump float;
    varying vec2 vUv;
    uniform float uTheme;
    uniform float uOffX;
    uniform float uTime;
    uniform float uScroll;
    uniform float uWarp;
    void main() {
      vec2 center = vec2(0.5 + uOffX * 0.38, 0.52 - sin(uScroll * 6.28318) * 0.05);
      float d = length((vUv - center) * vec2(1.22, 1.0));
      // Subtle dark obsidian studio halo (#050506 -> #151518)
      float darkGrad = smoothstep(0.95, 0.0, d);
      float dBase = 0.020 + darkGrad * (0.072 + uWarp * 0.025);
      // Subtle light alabaster studio halo (#F5F5F7 -> #E8E8EC)
      float lBase = 0.972 - (1.0 - smoothstep(0.95, 0.0, d)) * 0.052;
      float v = mix(dBase, lBase, uTheme);
      // Ultra-subtle filmic architectural grain to avoid banding
      float g = fract(sin(dot(vUv * 420.0 + uTime * 0.03, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      v += g * 0.008;
      gl_FragColor = vec4(vec3(v), 1.0);
    }
  `;

  const VS_GLASS = `
    precision mediump float;
    attribute vec3 aPos;
    attribute vec3 aNrm;
    uniform mat4 uModel;
    uniform mat4 uVP;
    uniform mat3 uNormalMat;
    uniform float uTime;
    uniform float uDisp;
    uniform float uPulse;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    void main() {
      float wave = sin(aPos.x * 2.6 + uTime * 1.6) * cos(aPos.y * 2.2 - uTime * 1.3) * sin(aPos.z * 2.0 + uTime * 1.1);
      float dispAmt = uDisp * (1.0 + uPulse * 1.4);
      vec3 displaced = aPos + aNrm * (wave * dispAmt);
      vec4 wp = uModel * vec4(displaced, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(uNormalMat * aNrm);
      gl_Position = uVP * wp;
    }
  `;
  const FS_GLASS = `
    precision mediump float;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    uniform vec3 uEye;
    uniform float uTheme;
    uniform float uAlpha;
    uniform float uMode; // 0: liquid mercury/crystal, 1: smoked glass, 2: ceramic solid, 3: glowing highlight
    uniform float uTime;
    uniform float uPulse;
    uniform float uHighlight;
    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(uEye - vWorldPos);
      // Two-sided lighting for crisp translucent glass planes
      if (dot(N, V) < 0.0) N = -N;
      float ndv = clamp(dot(N, V), 0.0, 1.0);
      float fresnel = pow(1.0 - ndv, 2.7);

      vec3 L1 = normalize(vec3(0.65, 0.85, 0.65));
      vec3 L2 = normalize(vec3(-0.75, -0.35, 0.55));
      vec3 H1 = normalize(L1 + V);
      vec3 H2 = normalize(L2 + V);

      float diff1 = max(dot(N, L1), 0.0);
      float diff2 = max(dot(N, L2), 0.0) * 0.48;
      float spec1 = pow(max(dot(N, H1), 0.0), 48.0);
      float spec2 = pow(max(dot(N, H2), 0.0), 28.0);

      // Studio softbox reflection band
      vec3 R = reflect(-V, N);
      float softbox = smoothstep(0.35, 0.92, R.y * 0.6 + R.x * 0.4 + sin(R.z * 2.0 + uTime * 0.4) * 0.12);
      float scan = smoothstep(0.86, 1.0, sin((vWorldPos.y * 1.4 - vWorldPos.x * 0.8) - uTime * 1.5) * 0.5 + 0.5);

      float shade = 0.0;
      float alpha = uAlpha;

      if (uMode < 0.5) {
        // Liquid mercury / crystal
        float darkVal = 0.07 + diff1 * 0.40 + diff2 * 0.18 + softbox * 0.32 + fresnel * 0.72 + spec1 * 0.92 + spec2 * 0.38;
        float lightVal = 0.24 + diff1 * 0.42 + softbox * 0.25 + (1.0 - fresnel) * 0.12 + spec1 * 0.55;
        shade = mix(darkVal, 0.98 - (1.0 - lightVal) * 0.78, uTheme);
        alpha = clamp(uAlpha + fresnel * 0.36 + spec1 * 0.25, 0.0, 0.98);
      } else if (uMode < 1.5) {
        // Smoked architectural glass pane
        float darkVal = 0.16 + diff1 * 0.28 + fresnel * 0.74 + spec1 * 0.75 + scan * 0.14;
        float lightVal = 0.88 - fresnel * 0.62 - (1.0 - diff1) * 0.18 + spec1 * 0.32;
        shade = mix(darkVal, lightVal, uTheme);
        alpha = clamp(uAlpha + fresnel * 0.30 + scan * 0.06, 0.0, 0.92);
      } else if (uMode < 2.5) {
        // Brushed platinum / matte obsidian solid
        float darkVal = 0.09 + diff1 * 0.54 + diff2 * 0.20 + fresnel * 0.45 + spec1 * 0.55;
        float lightVal = 0.18 + diff1 * 0.56 + fresnel * 0.18 + spec1 * 0.40;
        shade = mix(darkVal, lightVal, uTheme);
        alpha = uAlpha;
      } else {
        // Radiant Gemini crystal core
        float darkVal = 0.58 + diff1 * 0.34 + fresnel * 0.45 + spec1 * 0.9;
        float lightVal = 0.08 + diff1 * 0.22 + spec1 * 0.45;
        shade = mix(darkVal, lightVal, uTheme);
        alpha = 0.96;
      }

      shade += uHighlight * mix(0.28, -0.22, uTheme);
      shade += uPulse * mix(0.16, -0.10, uTheme);
      shade = clamp(shade, 0.02, 0.99);
      gl_FragColor = vec4(vec3(shade), alpha);
    }
  `;

  const VS_LINE = `
    precision mediump float;
    attribute vec3 aPos;
    uniform mat4 uModel;
    uniform mat4 uVP;
    varying vec3 vWorld;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorld = wp.xyz;
      gl_Position = uVP * wp;
    }
  `;
  const FS_LINE = `
    precision mediump float;
    varying vec3 vWorld;
    uniform float uTheme;
    uniform float uAlpha;
    uniform float uTime;
    uniform float uPulse;
    void main() {
      float wave = smoothstep(0.75, 1.0, sin(vWorld.x * 1.1 + vWorld.y * 0.8 + vWorld.z * 0.7 - uTime * 2.1) * 0.5 + 0.5);
      float darkC = 0.82 + wave * 0.18;
      float lightC = 0.10 + (1.0 - wave) * 0.10;
      float c = mix(darkC, lightC, uTheme);
      float a = clamp(uAlpha + wave * 0.14 + uPulse * 0.18, 0.0, 0.95);
      gl_FragColor = vec4(vec3(c), a);
    }
  `;

  const VS_POINTS = `
    precision mediump float;
    attribute vec3 aPos;
    attribute float aSize;
    attribute float aSeed;
    uniform mat4 uVP;
    uniform float uTime;
    uniform float uScroll;
    uniform float uWarp;
    uniform float uPulse;
    uniform float uDpr;
    varying float vSeed;
    varying float vDepthAlpha;
    varying float vWarp;
    void main() {
      vec3 p = aPos;
      // Subtle Z-corridor drift wrapping cleanly across scroll
      float zSpan = 74.0;
      p.z = mod(p.z + uScroll * 28.0 + uTime * 0.35 + zSpan * 0.5, zSpan) - zSpan * 0.5;
      p.x += sin(uTime * 0.35 + aSeed * 12.0) * 0.18;
      p.y += cos(uTime * 0.30 + aSeed * 9.0) * 0.18;

      vec4 clip = uVP * vec4(p, 1.0);
      float dist = max(1.5, clip.w);
      float twinkle = 0.72 + 0.28 * sin(uTime * (1.2 + aSeed * 2.0) + aSeed * 25.0);
      gl_PointSize = clamp(aSize * (18.0 / dist) * uDpr * (1.0 + uPulse * 0.45 + uWarp * 0.25) * twinkle, 1.5, 42.0);
      gl_Position = clip;
      vSeed = aSeed;
      vDepthAlpha = clamp(1.0 - dist / 46.0, 0.08, 1.0);
      vWarp = uWarp;
    }
  `;
  const FS_POINTS = `
    precision mediump float;
    uniform float uTheme;
    varying float vSeed;
    varying float vDepthAlpha;
    varying float vWarp;
    void main() {
      vec2 uv = gl_PointCoord * 2.0 - 1.0;
      float alpha = 0.0;
      if (vSeed > 0.78) {
        // Razor-sharp 4-pointed concave diamond Gemini sparkle star
        float ax = abs(uv.x);
        float ay = abs(uv.y);
        float star = pow(ax, 0.62) + pow(ay, 0.62);
        alpha = smoothstep(0.84, 0.46, star);
      } else {
        // Soft bokeh mote (stretches slightly vertically on fast scroll warp)
        vec2 suv = vec2(uv.x * (1.0 + vWarp * 0.9), uv.y / (1.0 + vWarp * 0.55));
        float r = length(suv);
        alpha = smoothstep(1.0, 0.15, r) * 0.58;
      }
      if (alpha < 0.02) discard;
      float c = mix(0.96, 0.12, uTheme);
      float a = alpha * vDepthAlpha * mix(0.85, 0.42, uTheme);
      gl_FragColor = vec4(vec3(c), a);
    }
  `;

  // ------------------------------------------------------------------------
  // GPU Setup
  // ------------------------------------------------------------------------
  let progs = null;
  let geo = null;

  function makeMeshBuffers(data) {
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.pos, gl.STATIC_DRAW);
    const nrmBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, nrmBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.nrm, gl.STATIC_DRAW);
    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.idx, gl.STATIC_DRAW);
    return { posBuf, nrmBuf, idxBuf, count: data.idx.length };
  }

  function makeLineBuffer(data) {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { buf, count: data.length / 3 };
  }

  if (state.webgl) {
    try {
      progs = {
        bg: createProgram(VS_BG, FS_BG),
        glass: createProgram(VS_GLASS, FS_GLASS),
        line: createProgram(VS_LINE, FS_LINE),
        points: createProgram(VS_POINTS, FS_POINTS)
      };

      const bgQuad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bgQuad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

      const ico = makeIcosahedronData(2.85);
      const neural = makeNeuralSphereData(26, 2.55);

      // 2,200 volumetric GPU particles (bokeh + 4-pointed Gemini sparkles)
      const pCount = state.particleCount;
      const pPos = new Float32Array(pCount * 3);
      const pSize = new Float32Array(pCount);
      const pSeed = new Float32Array(pCount);
      let seed = 18052008;
      function rand() {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      }
      for (let i = 0; i < pCount; i++) {
        pPos[i*3]     = (rand() - 0.5) * 34;
        pPos[i*3 + 1] = (rand() - 0.5) * 24;
        pPos[i*3 + 2] = (rand() - 0.5) * 74;
        const r = rand();
        pSeed[i] = r;
        pSize[i] = r > 0.78 ? (6.5 + rand() * 8.5) : (1.6 + rand() * 3.2);
      }
      const pPosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, pPos, gl.STATIC_DRAW);
      const pSizeBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pSizeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, pSize, gl.STATIC_DRAW);
      const pSeedBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pSeedBuf);
      gl.bufferData(gl.ARRAY_BUFFER, pSeed, gl.STATIC_DRAW);

      // Prebuild voxel offsets for Chapter 4 Minecraft-inspired island
      const voxels = [];
      for (let vx = -2; vx <= 2; vx++) {
        for (let vz = -2; vz <= 2; vz++) {
          const dist = Math.hypot(vx, vz);
          if (dist > 2.85) continue;
          voxels.push({ x: vx * 0.62, y: 0, z: vz * 0.62, h: 0.42 });
          if (dist < 1.9) voxels.push({ x: vx * 0.62, y: -0.45, z: vz * 0.62, h: 0.44 });
          if (dist < 1.1) voxels.push({ x: vx * 0.62, y: -0.90, z: vz * 0.62, h: 0.44 });
        }
      }
      voxels.push({ x: 0.62, y: 0.42, z: -0.62, h: 0.44 });
      voxels.push({ x: -0.62, y: 0.42, z: 0.0, h: 0.44 });
      voxels.push({ x: 0.0, y: 0.42, z: -0.62, h: 0.44 });
      voxels.push({ x: 0.0, y: 0.85, z: -0.62, h: 0.44 });

      geo = {
        bgQuad,
        torusKnot: makeMeshBuffers(makeTorusKnot(3, 5, 160, 22, 1.38, 0.34)),
        torus: makeMeshBuffers(makeTorus(0.85, 0.26, 48, 20)),
        cube: makeMeshBuffers(makeBox(1.15, 1.15, 1.15)),
        cubeWire: makeLineBuffer(makeBoxEdges(1.19, 1.19, 1.19)),
        pillar: makeMeshBuffers(makeBox(0.18, 1.0, 0.26)),
        pane: makeMeshBuffers(makeBox(2.3, 1.45, 0.08)),
        paneWire: makeLineBuffer(makeBoxEdges(2.34, 1.49, 0.11)),
        tower: makeMeshBuffers(makeBox(0.68, 1.7, 0.68)),
        octa: makeMeshBuffers(makeFlatOctahedron(0.86, 1.2)),
        nodeOcta: makeMeshBuffers(makeFlatOctahedron(0.16, 1.05)),
        icoMesh: makeMeshBuffers(ico.mesh),
        icoWire: makeLineBuffer(ico.wire),
        geminiStar: makeMeshBuffers(makeGeminiCrystal(1.38, 0.34, 0.28)),
        ring1: makeLineBuffer(makeRingLine(2.8, 96, 0.32, 0)),
        ring2: makeLineBuffer(makeRingLine(3.35, 112, -0.55, 0.42)),
        ring3: makeLineBuffer(makeRingLine(4.1, 128, 1.1, -0.25)),
        portal: makeLineBuffer(makePortalFrameLine(8.6, 5.4)),
        neuralNodes: neural.nodes,
        neuralEdges: makeLineBuffer(neural.edges),
        voxels,
        pPosBuf, pSizeBuf, pSeedBuf, pCount
      };
    } catch (err) {
      if (window.console && console.warn) console.warn('VDGBScene WebGL init error:', err);
      state.webgl = false;
      state.mode = 'canvas2d';
    }
  }

  // ------------------------------------------------------------------------
  // Resize & Pointer / Scroll Listeners
  // ------------------------------------------------------------------------
  let dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    if (state.webgl && gl) {
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', (e) => {
    state.pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    state.pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    if (state.dragging) {
      const dx = e.clientX - state.dragStartX;
      const dy = e.clientY - state.dragStartY;
      state.targetYaw = clamp(dx * 0.006, -1.6, 1.6);
      state.targetPitch = clamp(dy * 0.004, -0.9, 0.9);
    }
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    const t = e.target;
    if (t && t.closest && t.closest('a, button, input, textarea, select, label, #sidebar, .sidebar, .glass-card, .glass-panel, .api-card, .lang-row')) {
      return;
    }
    state.dragging = true;
    state.dragStartX = e.clientX - state.targetYaw / 0.006;
    state.dragStartY = e.clientY - state.targetPitch / 0.004;
  }, { passive: true });

  window.addEventListener('pointerup', () => { state.dragging = false; }, { passive: true });

  // ------------------------------------------------------------------------
  // Rendering Helpers (WebGL)
  // ------------------------------------------------------------------------
  function drawMesh(mesh, model, vp, eye, mode, alpha, disp, highlight, cullBack) {
    if (cullBack) {
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
    } else {
      gl.disable(gl.CULL_FACE);
    }
    const p = progs.glass;
    gl.useProgram(p);
    gl.uniformMatrix4fv(gl.getUniformLocation(p, 'uModel'), false, model);
    gl.uniformMatrix4fv(gl.getUniformLocation(p, 'uVP'), false, vp);
    gl.uniformMatrix3fv(gl.getUniformLocation(p, 'uNormalMat'), false, M4.normalMat3(model));
    gl.uniform3f(gl.getUniformLocation(p, 'uEye'), eye[0], eye[1], eye[2]);
    gl.uniform1f(gl.getUniformLocation(p, 'uTheme'), state.theme);
    gl.uniform1f(gl.getUniformLocation(p, 'uAlpha'), alpha);
    gl.uniform1f(gl.getUniformLocation(p, 'uMode'), mode);
    gl.uniform1f(gl.getUniformLocation(p, 'uTime'), state.time);
    gl.uniform1f(gl.getUniformLocation(p, 'uDisp'), disp || 0);
    gl.uniform1f(gl.getUniformLocation(p, 'uPulse'), state.pulse);
    gl.uniform1f(gl.getUniformLocation(p, 'uHighlight'), highlight || 0);

    const locPos = gl.getAttribLocation(p, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, 0, 0);

    const locNrm = gl.getAttribLocation(p, 'aNrm');
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nrmBuf);
    gl.enableVertexAttribArray(locNrm);
    gl.vertexAttribPointer(locNrm, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  function drawLines(lineBuf, model, vp, alpha) {
    const p = progs.line;
    gl.useProgram(p);
    gl.uniformMatrix4fv(gl.getUniformLocation(p, 'uModel'), false, model);
    gl.uniformMatrix4fv(gl.getUniformLocation(p, 'uVP'), false, vp);
    gl.uniform1f(gl.getUniformLocation(p, 'uTheme'), state.theme);
    gl.uniform1f(gl.getUniformLocation(p, 'uAlpha'), alpha);
    gl.uniform1f(gl.getUniformLocation(p, 'uTime'), state.time);
    gl.uniform1f(gl.getUniformLocation(p, 'uPulse'), state.pulse);

    const locPos = gl.getAttribLocation(p, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf.buf);
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.LINES, 0, lineBuf.count);
  }

  // ------------------------------------------------------------------------
  // Scroll-Driven Camera Waypoints along Z Corridor
  // ------------------------------------------------------------------------
  const WAYPOINTS = [
    { eye: [0.2, 0.3, 8.6],    look: [0.0, 0.0, 0.0] },
    { eye: [-0.8, 0.9, -4.4],  look: [0.0, 0.0, -12.0] },
    { eye: [0.6, 0.8, -16.8],  look: [0.0, 0.0, -24.0] },
    { eye: [-0.7, 0.4, -29.0], look: [0.0, 0.0, -36.0] },
    { eye: [0.0, 2.5, -41.0],  look: [0.0, -0.2, -48.0] },
    { eye: [0.0, 0.4, -52.8],  look: [0.0, 0.6, -60.0] }
  ];

  function sampleCamera(p) {
    const f = clamp(p * 5, 0, 5);
    const i0 = Math.min(4, Math.floor(f));
    const t = smoothstep(f - i0);
    const a = WAYPOINTS[i0], b = WAYPOINTS[i0 + 1];
    return {
      eye: [lerp(a.eye[0], b.eye[0], t), lerp(a.eye[1], b.eye[1], t), lerp(a.eye[2], b.eye[2], t)],
      look: [lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t)]
    };
  }

  function renderWebGL() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / Math.max(1, h);
    const isDesktop = w >= SIDEBAR_BP;
    const offX = isDesktop ? 0.11 : 0.0;
    const p = state.scrollSmooth;
    const t = state.time;
    const orbit = state.autoOrbit ? t : 0;

    // Always clear color + depth buffers every frame (prevents z-fighting/stale slicing)
    gl.depthMask(true);
    gl.clearDepth(1.0);
    gl.clearColor(state.theme > 0.5 ? 0.96 : 0.02, state.theme > 0.5 ? 0.96 : 0.02, state.theme > 0.5 ? 0.97 : 0.024, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);

    // Backdrop pass
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.disable(gl.BLEND);
    gl.useProgram(progs.bg);
    gl.uniform1f(gl.getUniformLocation(progs.bg, 'uTheme'), state.theme);
    gl.uniform1f(gl.getUniformLocation(progs.bg, 'uOffX'), offX);
    gl.uniform1f(gl.getUniformLocation(progs.bg, 'uTime'), t);
    gl.uniform1f(gl.getUniformLocation(progs.bg, 'uScroll'), p);
    gl.uniform1f(gl.getUniformLocation(progs.bg, 'uWarp'), state.scrollVel);
    const bgLoc = gl.getAttribLocation(progs.bg, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, geo.bgQuad);
    gl.enableVertexAttribArray(bgLoc);
    gl.vertexAttribPointer(bgLoc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Camera fly-through with scroll-velocity FOV warp & gentle banking roll
    const cam = sampleCamera(p);
    const eye = [
      cam.eye[0] + state.smoothPX * 0.72 + Math.sin(state.dragYaw) * 2.2,
      cam.eye[1] - state.smoothPY * 0.45 + Math.sin(state.dragPitch) * 1.3,
      cam.eye[2] + (Math.cos(state.dragYaw) - 1.0) * 1.2
    ];
    state.depthZ = Math.abs(cam.eye[2] - 8.6);
    const fovDeg = 44 + clamp(state.scrollVel * 22, 0, 14) + state.pulse * 2.5;
    const proj = M4.perspective((fovDeg * Math.PI) / 180, aspect, 0.2, 90, offX);
    const roll = state.smoothPX * 0.025 + state.scrollVel * 0.045 * Math.sin(p * Math.PI * 5);
    const view = M4.lookAt(eye, cam.look, [Math.sin(roll), Math.cos(roll), 0]);
    const vp = M4.mul(proj, view);

    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // 6 Translucent Portal Frames arranged along the Z fly-through corridor
    for (let i = 0; i < 6; i++) {
      const z = -i * 12 + 3.8;
      if (Math.abs(eye[2] - z) > 26) continue;
      const distAlpha = clamp(1.0 - Math.abs(eye[2] - z) / 24, 0.05, 0.28);
      drawLines(geo.portal, M4.trs(0, 0, z, 0, 0, Math.sin(t * 0.2 + i) * 0.03 + i * 0.06, 1, 1, 1), vp, distAlpha);
    }

    // ----------------------------------------------------------------------
    // Chapter 0 (Z = 0): Liquid-Mercury Torus Knot + Geodesic Cage + Monoliths
    // ----------------------------------------------------------------------
    if (Math.abs(eye[2] - 0) < 24) {
      const hx = isDesktop ? 2.85 : 0.0;
      const hy = isDesktop ? 0.05 : -0.15;
      const hs = isDesktop ? 0.84 : 0.72;
      const knotM = M4.trs(hx, hy + Math.sin(t * 1.1) * 0.14, 0, orbit * 0.24 + state.dragPitch, orbit * 0.34 + state.dragYaw, orbit * 0.12, hs, hs, hs);
      drawMesh(geo.torusKnot, knotM, vp, eye, 0, 1.0, 0.018 + state.scrollVel * 0.03, 0, true);
      drawLines(geo.icoWire, M4.trs(hx, hy, 0, -orbit * 0.12, -orbit * 0.18, 0, 1.02 * hs, 1.02 * hs, 1.02 * hs), vp, 0.22);
      drawLines(geo.ring1, M4.trs(hx, hy, 0, 0.35 + orbit * 0.08, orbit * 0.16, 0, hs * 1.02, hs * 1.02, hs * 1.02), vp, 0.34);
      drawLines(geo.ring2, M4.trs(hx, hy, 0, -0.4, -orbit * 0.22, 0.2, hs * 1.02, hs * 1.02, hs * 1.02), vp, 0.20);
      // 4 floating beveled crystal monoliths
      for (let i = 0; i < 4; i++) {
        const a = orbit * 0.3 + i * (Math.PI * 0.5);
        const mx = hx + Math.cos(a) * 2.55 * hs;
        const my = hy + Math.sin(a * 1.3) * 1.45 * hs;
        const mz = Math.sin(a) * 1.6 * hs;
        drawMesh(geo.octa, M4.trs(mx, my, mz, t * 0.4 + i, a, 0.2, 0.34 * hs, 0.66 * hs, 0.34 * hs), vp, eye, 2, 0.96, 0, 0, true);
      }
    }

    // ----------------------------------------------------------------------
    // Chapter 1 (Z = -12): 26-Node Orbital Neural Sphere (AI APIs)
    // ----------------------------------------------------------------------
    if (Math.abs(eye[2] - (-12)) < 26) {
      const spin = orbit * 0.18 + state.dragYaw * 0.6;
      const npM = M4.trs(0, 0, -12, Math.sin(t * 0.25) * 0.2 + state.dragPitch * 0.4, spin, 0, 1.35 + state.nodePulse * 0.08, 1.35 + state.nodePulse * 0.08, 1.35 + state.nodePulse * 0.08);
      drawLines(geo.neuralEdges, npM, vp, 0.22 + state.nodePulse * 0.24);
      drawMesh(geo.icoMesh, M4.trs(0, 0, -12, -spin * 0.5, spin * 0.7, 0, 0.32, 0.32, 0.32), vp, eye, 3, 1.0, 0.015, state.nodePulse * 0.6, true);
      // 26 API provider crystal nodes (kept subtly deeper so open lead text stays ultra-legible)
      for (let i = 0; i < geo.neuralNodes.length; i++) {
        const n = geo.neuralNodes[i];
        const isHit = (i === state.focusedNode);
        const sc = isHit ? 1.55 + state.nodePulse * 0.45 : 0.85;
        const nodeM = M4.mul(npM, M4.trs(n[0], n[1], n[2], t * 0.5 + i, spin, 0, sc, sc, sc));
        drawMesh(geo.nodeOcta, nodeM, vp, eye, isHit ? 2 : 1, isHit ? 0.86 : 0.48, 0, isHit ? 0.25 : 0, true);
      }
      drawLines(geo.ring3, M4.trs(0, 0, -12, 1.25, spin * 0.4, 0, 0.92, 0.92, 0.92), vp, 0.24);
    }

    // ----------------------------------------------------------------------
    // Chapter 2 (Z = -24): Exploded-View 5-Solid CAD Assembly (Core Languages)
    // ----------------------------------------------------------------------
    if (Math.abs(eye[2] - (-24)) < 26) {
      const lx = isDesktop ? 2.55 : 0.0;
      const explode = 0.65 + Math.abs(p - 0.40) * 2.2;
      const basePos = [
        [-1.30 * explode,  1.00 * explode, -0.35], // 0: C++ (chamfered cube)
        [ 1.30 * explode,  0.90 * explode,  0.25], // 1: Rust (interlocking torus)
        [-1.20 * explode, -1.00 * explode,  0.30], // 2: C# (faceted octahedron)
        [ 1.25 * explode, -0.90 * explode, -0.30], // 3: Java (architectural tower)
        [ 0.0,             0.0,             0.45]  // 4: HTML (layered glass panes)
      ];
      const baseMeshes = [geo.cube, geo.torus, geo.octa, geo.tower, geo.pane];
      for (let i = 0; i < 5; i++) {
        const targetW = (state.focusLang === i) ? 1.0 : 0.0;
        state.langFocusWeights[i] = lerp(state.langFocusWeights[i], targetW, 0.12);
        const wF = state.langFocusWeights[i];
        const bp = basePos[i];
        const tx = lx + lerp(bp[0], 0, wF * 0.72);
        const ty = lerp(bp[1], 0, wF * 0.72) + Math.sin(t * 1.1 + i * 1.4) * 0.14;
        const tz = -24 + lerp(bp[2], 0.55, wF * 0.75);
        const sc = 0.62 + wF * 0.24;
        const m = M4.trs(tx, ty, tz, orbit * 0.28 + i * 0.6, orbit * 0.36 + i * 0.9, wF * 0.15, sc, sc, sc);
        drawMesh(baseMeshes[i], m, vp, eye, i === 4 ? 1 : 0, i === 4 ? 0.72 : 1.0, 0.008 + wF * 0.015, wF * 0.45, i !== 4);
        if (i === 0) drawLines(geo.cubeWire, m, vp, 0.32 + wF * 0.35);
        if (i === 4) {
          drawLines(geo.paneWire, m, vp, 0.38 + wF * 0.32);
          drawMesh(geo.pane, M4.mul(m, M4.trs(0.22, -0.18, -0.35, 0, 0, 0, 0.88, 0.88, 0.88)), vp, eye, 1, 0.50, 0, wF * 0.3, false);
        }
      }
      drawLines(geo.ring2, M4.trs(lx, 0, -24, 0.55, orbit * 0.15, 0.1, 0.92, 0.92, 0.92), vp, 0.22);
    }

    // ----------------------------------------------------------------------
    // Chapter 3 (Z = -36): Curved 3D Ribbon of 5 Floating Liquid-Glass Monoliths
    // ----------------------------------------------------------------------
    if (Math.abs(eye[2] - (-36)) < 26) {
      gl.depthMask(false);
      for (let i = 0; i < 5; i++) {
        const u = i - 2;
        const ang = u * 0.38 + Math.sin(t * 0.3) * 0.08;
        const rx = Math.sin(ang) * 4.6;
        const ry = Math.sin(u * 0.9 + t * 0.8) * 0.45;
        const rz = -36 - Math.cos(ang) * 2.2;
        const pm = M4.trs(rx, ry, rz, 0.08 + state.smoothPY * 0.12, -ang * 1.15 + orbit * 0.06, 0, 1.05, 1.18, 1.0);
        drawMesh(geo.pane, pm, vp, eye, 1, 0.48, 0.006, i === 2 ? 0.28 : 0, false);
        drawLines(geo.paneWire, pm, vp, 0.32);
      }
      gl.depthMask(true);
    }

    // ----------------------------------------------------------------------
    // Chapter 4 (Z = -48): Minecraft Voxel Island + 32 Audio-Reactive Piano Bars
    // ----------------------------------------------------------------------
    if (Math.abs(eye[2] - (-48)) < 26) {
      const rotV = orbit * 0.20 + state.dragYaw * 0.6;
      const islandM = M4.trs(0, -0.35 + Math.sin(t * 0.9) * 0.12, -48, 0.15, rotV, 0, 1, 1, 1);
      for (let i = 0; i < geo.voxels.length; i++) {
        const vx = geo.voxels[i];
        const vm = M4.mul(islandM, M4.trs(vx.x, vx.y, vx.z, 0, 0, 0, 0.51, vx.h * 0.96, 0.51));
        drawMesh(geo.cube, vm, vp, eye, 2, 1.0, 0, 0, true);
      }
      // 32 sculpted 3D piano bars ringing the island
      const bars = 32;
      for (let i = 0; i < bars; i++) {
        const a = (i / bars) * Math.PI * 2 + orbit * 0.12;
        const wave = 0.45 + 0.55 * Math.sin(t * 2.6 + i * 0.55 + p * 12.0);
        const barH = 0.35 + wave * (0.65 + state.smoothPiano * 2.4 + state.scrollVel * 0.9);
        const bx = Math.cos(a) * 3.15;
        const bz = -48 + Math.sin(a) * 3.15;
        const bm = M4.trs(bx, -0.6 + barH * 0.5, bz, 0, -a, 0, 1.0, barH, 1.0);
        drawMesh(geo.pillar, bm, vp, eye, i % 2 === 0 ? 0 : 2, 1.0, 0, state.smoothPiano * 0.35, true);
      }
    }

    // ----------------------------------------------------------------------
    // Chapter 5 (Z = -60): Concentric Gyro Portal + Extruded Gemini Crystal
    // ----------------------------------------------------------------------
    if (Math.abs(eye[2] - (-60)) < 26) {
      const cy = 2.05 + Math.sin(t * 1.1) * 0.12;
      const starM = M4.trs(0, cy, -60, Math.sin(t * 0.6) * 0.14, orbit * 0.45 + state.dragYaw, Math.cos(t * 0.5) * 0.08, 1.05, 1.05, 1.05);
      drawMesh(geo.geminiStar, starM, vp, eye, 3, 1.0, 0.012, 0.15 + state.pulse * 0.3, false);
      drawLines(geo.ring1, M4.trs(0, cy, -60, 0.35 + orbit * 0.14, orbit * 0.25, 0, 0.95, 0.95, 0.95), vp, 0.38);
      drawLines(geo.ring2, M4.trs(0, cy, -60, -0.6, -orbit * 0.20, 0.3, 0.95, 0.95, 0.95), vp, 0.26);
    }

    gl.disable(gl.CULL_FACE);

    // ----------------------------------------------------------------------
    // GPU Particle Field (2,200 depth motes + 4-pointed Gemini sparkles)
    // ----------------------------------------------------------------------
    gl.depthMask(false);
    const pp = progs.points;
    gl.useProgram(pp);
    gl.uniformMatrix4fv(gl.getUniformLocation(pp, 'uVP'), false, vp);
    gl.uniform1f(gl.getUniformLocation(pp, 'uTime'), t);
    gl.uniform1f(gl.getUniformLocation(pp, 'uScroll'), p);
    gl.uniform1f(gl.getUniformLocation(pp, 'uWarp'), clamp(state.scrollVel * 1.5, 0, 1.4));
    gl.uniform1f(gl.getUniformLocation(pp, 'uPulse'), state.pulse);
    gl.uniform1f(gl.getUniformLocation(pp, 'uTheme'), state.theme);
    gl.uniform1f(gl.getUniformLocation(pp, 'uDpr'), dpr);

    const lp = gl.getAttribLocation(pp, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, geo.pPosBuf);
    gl.enableVertexAttribArray(lp);
    gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 0, 0);

    const ls = gl.getAttribLocation(pp, 'aSize');
    gl.bindBuffer(gl.ARRAY_BUFFER, geo.pSizeBuf);
    gl.enableVertexAttribArray(ls);
    gl.vertexAttribPointer(ls, 1, gl.FLOAT, false, 0, 0);

    const lsd = gl.getAttribLocation(pp, 'aSeed');
    gl.bindBuffer(gl.ARRAY_BUFFER, geo.pSeedBuf);
    gl.enableVertexAttribArray(lsd);
    gl.vertexAttribPointer(lsd, 1, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, geo.pCount);
    gl.depthMask(true);
  }

  // Minimal Canvas2D fallback if WebGL is completely unavailable
  function renderFallback2D() {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = window.innerWidth, h = window.innerHeight;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = state.theme > 0.5 ? '#F5F5F7' : '#050506';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = state.theme > 0.5 ? 'rgba(9,9,11,0.18)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    const cx = w >= SIDEBAR_BP ? w * 0.72 : w * 0.5;
    const cy = h * 0.5;
    const r = Math.min(w, h) * 0.24;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.36, state.time * 0.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - state.lastFrameMs) / 1000));
    state.lastFrameMs = now;
    state.fpsAccum += dt;
    state.fpsFrames++;
    if (state.fpsAccum >= 0.45) {
      state.fps = Math.max(1, Math.round(state.fpsFrames / state.fpsAccum));
      state.fpsAccum = 0;
      state.fpsFrames = 0;
    }

    const curScroll = getScrollProgress();
    const rawVel = Math.abs(curScroll - state.lastScroll) / dt;
    state.lastScroll = curScroll;
    state.scrollTarget = curScroll;
    state.scrollSmooth = lerp(state.scrollSmooth, state.scrollTarget, reduceMotion ? 1 : 0.085);
    state.scrollVel = lerp(state.scrollVel, clamp(rawVel * 0.65, 0, 1.5), 0.14);
    state.theme = lerp(state.theme, state.targetTheme, 0.14);
    state.smoothPX = lerp(state.smoothPX, state.pointerX, 0.07);
    state.smoothPY = lerp(state.smoothPY, state.pointerY, 0.07);
    state.dragYaw = lerp(state.dragYaw, state.targetYaw, 0.09);
    state.dragPitch = lerp(state.dragPitch, state.targetPitch, 0.09);
    state.pulse = Math.max(0, state.pulse - dt * 1.4);
    state.nodePulse = Math.max(0, state.nodePulse - dt * 1.6);
    state.smoothPiano = lerp(state.smoothPiano, state.pianoEnergy, 0.2);

    if (!reduceMotion) state.time += dt;
    updateChapterFromScroll(state.scrollSmooth);

    if (state.webgl && gl && progs && geo) {
      renderWebGL();
    } else {
      renderFallback2D();
    }
    requestAnimationFrame(tick);
  }

  // Expose Public API
  window.VDGBScene = {
    setTheme(theme) {
      state.targetTheme = theme === 'light' ? 1.0 : 0.0;
    },
    toggleAutoOrbit() {
      state.autoOrbit = !state.autoOrbit;
      return state.autoOrbit;
    },
    resetCamera() {
      state.targetYaw = 0;
      state.targetPitch = 0;
      state.pulse = Math.min(1.0, state.pulse + 0.55);
    },
    pulseBoost(amount) {
      state.pulse = Math.min(1.2, state.pulse + (typeof amount === 'number' ? amount : 0.5));
    },
    focusLanguage(idxOrNull) {
      state.focusLang = (typeof idxOrNull === 'number' && idxOrNull >= 0 && idxOrNull <= 4) ? idxOrNull : null;
      if (state.focusLang !== null) state.pulse = Math.min(1.0, state.pulse + 0.22);
    },
    focusNode(idx) {
      if (typeof idx === 'number' && idx >= 0) {
        state.focusedNode = idx % 26;
        state.nodePulse = 1.0;
      } else {
        state.focusedNode = -1;
      }
    },
    setPianoEnergy(level) {
      state.pianoEnergy = clamp(typeof level === 'number' ? level : 0, 0, 1);
    },
    getStats() {
      return {
        webgl: state.webgl,
        mode: state.mode,
        fps: state.fps,
        chapter: state.chapter,
        scrollProgress: Number(state.scrollSmooth.toFixed(4)),
        depthZ: Number(state.depthZ.toFixed(1)),
        particles: state.particleCount
      };
    }
  };

  resize();
  state.lastScroll = getScrollProgress();
  state.scrollTarget = state.lastScroll;
  state.scrollSmooth = state.lastScroll;
  requestAnimationFrame(tick);
})();
