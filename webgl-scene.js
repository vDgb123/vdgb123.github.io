/* ==========================================================================
   vDgb123 Portfolio — v3 Interactive GPU WebGL2/WebGL1 3D Scroll Engine
   Aesthetic: Strict Monochrome Black & White Crystal / Obsidian Liquid Glass
   Zero dependencies | Custom GLSL Shaders | 6 Choreographed Scroll Chapters
   ========================================================================== */
(function () {
  'use strict';

  // --------------------------------------------------------------------------
  // 1. Lightweight Zero-Allocation 3D Matrix & Vector Math
  // --------------------------------------------------------------------------
  function mat4Create() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  }

  function mat4Perspective(out, fovy, aspect, near, far, ndcShiftX) {
    const f = 1.0 / Math.tan(fovy * 0.5);
    const nf = 1.0 / (near - far);
    out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
    // Off-axis horizontal frustum shift: setting m[8] = -ndcShiftX shifts NDC X by +ndcShiftX
    out[8] = -(ndcShiftX || 0); out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0; out[13] = 0; out[14] = 2 * far * near * nf; out[15] = 0;
    return out;
  }

  function mat4LookAt(out, ex, ey, ez, cx, cy, cz, ux, uy, uz) {
    let zx = ex - cx, zy = ey - cy, zz = ez - cz;
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = uy * zz - uz * zy;
    let xy = uz * zx - ux * zz;
    let xz = ux * zy - uy * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * ex + xy * ey + xz * ez);
    out[13] = -(yx * ex + yy * ey + yz * ez);
    out[14] = -(zx * ex + zy * ey + zz * ez);
    out[15] = 1;
    return out;
  }

  function mat4Mul(out, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

    for (let i = 0; i < 4; i++) {
      const bi = i * 4;
      const b0 = b[bi], b1 = b[bi + 1], b2 = b[bi + 2], b3 = b[bi + 3];
      out[bi] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      out[bi + 1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      out[bi + 2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      out[bi + 3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    }
    return out;
  }

  function mat4Compose(out, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    const cx = Math.cos(rx), sxr = Math.sin(rx);
    const cy = Math.cos(ry), syr = Math.sin(ry);
    const cz = Math.cos(rz), szr = Math.sin(rz);

    const r00 = cy * cz + syr * sxr * szr;
    const r01 = cx * szr;
    const r02 = -syr * cz + cy * sxr * szr;

    const r10 = -cy * szr + syr * sxr * cz;
    const r11 = cx * cz;
    const r12 = syr * szr + cy * sxr * cz;

    const r20 = syr * cx;
    const r21 = -sxr;
    const r22 = cy * cx;

    out[0] = r00 * sx; out[1] = r01 * sx; out[2] = r02 * sx; out[3] = 0;
    out[4] = r10 * sy; out[5] = r11 * sy; out[6] = r12 * sy; out[7] = 0;
    out[8] = r20 * sz; out[9] = r21 * sz; out[10] = r22 * sz; out[11] = 0;
    out[12] = tx; out[13] = ty; out[14] = tz; out[15] = 1;
    return out;
  }

  function mat3FromMat4InverseTranspose(out, m) {
    const a00 = m[0], a01 = m[1], a02 = m[2];
    const a10 = m[4], a11 = m[5], a12 = m[6];
    const a20 = m[8], a21 = m[9], a22 = m[10];

    const b01 = a22 * a11 - a12 * a21;
    const b11 = -a22 * a10 + a12 * a20;
    const b21 = a21 * a10 - a11 * a20;

    let det = a00 * b01 + a01 * b11 + a02 * b21;
    if (Math.abs(det) < 1e-8) {
      out[0] = 1; out[1] = 0; out[2] = 0;
      out[3] = 0; out[4] = 1; out[5] = 0;
      out[6] = 0; out[7] = 0; out[8] = 1;
      return out;
    }
    det = 1.0 / det;
    out[0] = b01 * det;
    out[1] = b11 * det;
    out[2] = b21 * det;
    out[3] = (-a22 * a01 + a02 * a21) * det;
    out[4] = (a22 * a00 - a02 * a20) * det;
    out[5] = (-a21 * a00 + a01 * a20) * det;
    out[6] = (a12 * a01 - a02 * a11) * det;
    out[7] = (-a12 * a00 + a02 * a10) * det;
    out[8] = (a11 * a00 - a01 * a10) * det;
    return out;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function chapterWeight(current, target, width) {
    const dist = Math.abs(current - target);
    return 1.0 - smoothstep(0.0, width || 1.05, dist);
  }

  function lerpColor(out, a, b, t) {
    out[0] = a[0] + (b[0] - a[0]) * t;
    out[1] = a[1] + (b[1] - a[1]) * t;
    out[2] = a[2] + (b[2] - a[2]) * t;
    return out;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // --------------------------------------------------------------------------
  // 2. Strict Monochrome Architectural Palette (Zero Color / Pure B&W Studio)
  // --------------------------------------------------------------------------
  const PALETTE = {
    dark: {
      skyBottom:   [0.020, 0.020, 0.024], // #050506 pure architectural black
      skyTop:      [0.047, 0.047, 0.055], // #0C0C0E deep studio charcoal
      bright:      [1.000, 1.000, 1.000], // #FFFFFF pure studio white
      platinum:    [0.831, 0.831, 0.847], // #D4D4D8 platinum silver
      zinc:        [0.443, 0.443, 0.478], // #71717A architectural zinc
      smokedGlass: [0.078, 0.078, 0.094], // #141418 smoked crystal core
      obsidian:    [0.051, 0.051, 0.059], // #0D0D0F obsidian ceramic
      wirePrimary: [0.920, 0.920, 0.935], // crisp silver-white vector
      wireMuted:   [0.640, 0.640, 0.670], // subtle graphite-silver vector
      partBright:  [1.000, 1.000, 1.000], // pure white sparkle
      partSoft:    [0.800, 0.800, 0.825]  // platinum silver mote
    },
    light: {
      skyBottom:   [0.969, 0.969, 0.973], // #F7F7F8 architectural alabaster
      skyTop:      [0.922, 0.922, 0.933], // #EBEBEE soft studio gallery gray
      bright:      [1.000, 1.000, 1.000], // #FFFFFF crisp highlight
      platinum:    [0.320, 0.320, 0.350], // #525259 refined graphite rim
      zinc:        [0.443, 0.443, 0.478], // #71717A matte slate-gray
      smokedGlass: [0.855, 0.855, 0.870], // #DADADE frosted crystal glass
      obsidian:    [0.094, 0.094, 0.106], // #18181B matte charcoal core
      wirePrimary: [0.110, 0.110, 0.125], // crisp charcoal vector
      wireMuted:   [0.380, 0.380, 0.410], // subtle graphite vector
      partBright:  [0.094, 0.094, 0.106], // #18181B charcoal star
      partSoft:    [0.360, 0.360, 0.390]  // graphite mote
    }
  };

  // --------------------------------------------------------------------------
  // 3. Procedural 3D Geometry Builders (Outward CCW Winding + Analytical Normals)
  // --------------------------------------------------------------------------
  function extractEdgesFromTriangles(positions, indices) {
    const edgeSet = new Set();
    const lines = [];
    const params = [];
    const addEdge = (i0, i1) => {
      const a = Math.min(i0, i1);
      const b = Math.max(i0, i1);
      const key = a + '_' + b;
      if (edgeSet.has(key)) return;
      edgeSet.add(key);
      lines.push(
        positions[a * 3], positions[a * 3 + 1], positions[a * 3 + 2],
        positions[b * 3], positions[b * 3 + 1], positions[b * 3 + 2]
      );
      params.push(0.0, 1.0);
    };
    for (let i = 0; i < indices.length; i += 3) {
      addEdge(indices[i], indices[i + 1]);
      addEdge(indices[i + 1], indices[i + 2]);
      addEdge(indices[i + 2], indices[i]);
    }
    return {
      positions: new Float32Array(lines),
      params: new Float32Array(params)
    };
  }

  function makeFacetedMesh(verts, triIndices) {
    const pos = [];
    const norm = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i < triIndices.length; i += 3) {
      const i0 = triIndices[i] * 3;
      const i1 = triIndices[i + 1] * 3;
      const i2 = triIndices[i + 2] * 3;

      const ax = verts[i0], ay = verts[i0 + 1], az = verts[i0 + 2];
      const bx = verts[i1], by = verts[i1 + 1], bz = verts[i1 + 2];
      const cx = verts[i2], cy = verts[i2 + 1], cz = verts[i2 + 2];

      const abx = bx - ax, aby = by - ay, abz = bz - az;
      const acx = cx - ax, acy = cy - ay, acz = cz - az;
      let nx = aby * acz - abz * acy;
      let ny = abz * acx - abx * acz;
      let nz = abx * acy - aby * acx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;

      const base = pos.length / 3;
      pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      uv.push(0, 0, 1, 0, 0.5, 1);
      idx.push(base, base + 1, base + 2);
    }
    return {
      positions: new Float32Array(pos),
      normals: new Float32Array(norm),
      uvs: new Float32Array(uv),
      indices: new Uint16Array(idx),
      wire: extractEdgesFromTriangles(verts, triIndices)
    };
  }

  function createTorusKnot(p, q, tubularSegs, radialSegs, radius, tube) {
    const pos = [];
    const norm = [];
    const uv = [];
    const idx = [];
    const wirePos = [];
    const wireParam = [];

    function knotPoint(u) {
      const cu = Math.cos(u);
      const su = Math.sin(u);
      const quOverP = (q / p) * u;
      const cs = Math.cos(quOverP);
      const r = radius * (1.0 + 0.36 * cs);
      return [
        r * cu,
        r * su,
        radius * 0.42 * Math.sin(quOverP)
      ];
    }

    const eps = 0.001;
    const rings = [];

    for (let i = 0; i <= tubularSegs; i++) {
      const u = (i / tubularSegs) * p * Math.PI * 2;
      const p0 = knotPoint(u);
      const p1 = knotPoint(u + eps);
      const p2 = knotPoint(u - eps);

      let tx = p1[0] - p2[0], ty = p1[1] - p2[1], tz = p1[2] - p2[2];
      let tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen; ty /= tLen; tz /= tLen;

      let nx = p0[0], ny = p0[1], nz = p0[2];
      let bx = ty * nz - tz * ny;
      let by = tz * nx - tx * nz;
      let bz = tx * ny - ty * nx;
      let bLen = Math.hypot(bx, by, bz) || 1;
      bx /= bLen; by /= bLen; bz /= bLen;

      nx = by * tz - bz * ty;
      ny = bz * tx - bx * tz;
      nz = bx * ty - by * tx;
      let nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen; ny /= nLen; nz /= nLen;

      const ringPts = [];
      for (let j = 0; j <= radialSegs; j++) {
        const v = (j / radialSegs) * Math.PI * 2;
        const cv = Math.cos(v);
        const sv = Math.sin(v);
        const flute = 1.0 + 0.08 * Math.cos(v * 3.0);
        const rTube = tube * flute;
        const vx = p0[0] + rTube * (cv * nx + sv * bx);
        const vy = p0[1] + rTube * (cv * ny + sv * by);
        const vz = p0[2] + rTube * (cv * nz + sv * bz);

        let fnx = cv * nx + sv * bx;
        let fny = cv * ny + sv * by;
        let fnz = cv * nz + sv * bz;
        const fLen = Math.hypot(fnx, fny, fnz) || 1;
        fnx /= fLen; fny /= fLen; fnz /= fLen;

        pos.push(vx, vy, vz);
        norm.push(fnx, fny, fnz);
        uv.push(i / tubularSegs, j / radialSegs);
        ringPts.push([vx, vy, vz]);
      }
      rings.push(ringPts);
    }

    const stride = radialSegs + 1;
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, d, b, b, d, c);
      }
    }

    const ridgeCount = 4;
    for (let r = 0; r < ridgeCount; r++) {
      const j = Math.floor((r / ridgeCount) * radialSegs);
      for (let i = 0; i < tubularSegs; i++) {
        const pA = rings[i][j];
        const pB = rings[i + 1][j];
        wirePos.push(pA[0], pA[1], pA[2], pB[0], pB[1], pB[2]);
        wireParam.push(i / tubularSegs, (i + 1) / tubularSegs);
      }
    }

    return {
      positions: new Float32Array(pos),
      normals: new Float32Array(norm),
      uvs: new Float32Array(uv),
      indices: new Uint16Array(idx),
      wire: {
        positions: new Float32Array(wirePos),
        params: new Float32Array(wireParam)
      }
    };
  }

  function createTorus(majorR, minorR, majorSegs, minorSegs) {
    const pos = [];
    const norm = [];
    const uv = [];
    const idx = [];
    const wirePos = [];
    const wireParam = [];

    for (let i = 0; i <= majorSegs; i++) {
      const u = (i / majorSegs) * Math.PI * 2;
      const cu = Math.cos(u);
      const su = Math.sin(u);
      for (let j = 0; j <= minorSegs; j++) {
        const v = (j / minorSegs) * Math.PI * 2;
        const cv = Math.cos(v);
        const sv = Math.sin(v);
        const r = majorR + minorR * cv;
        pos.push(r * cu, minorR * sv, r * su);
        norm.push(cv * cu, sv, cv * su);
        uv.push(i / majorSegs, j / minorSegs);
      }
    }

    const stride = minorSegs + 1;
    for (let i = 0; i < majorSegs; i++) {
      for (let j = 0; j < minorSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, d, b, b, d, c);
      }
      const p0 = i * stride * 3;
      const p1 = (i + 1) * stride * 3;
      wirePos.push(pos[p0], pos[p0 + 1], pos[p0 + 2], pos[p1], pos[p1 + 1], pos[p1 + 2]);
      wireParam.push(i / majorSegs, (i + 1) / majorSegs);
    }

    return {
      positions: new Float32Array(pos),
      normals: new Float32Array(norm),
      uvs: new Float32Array(uv),
      indices: new Uint16Array(idx),
      wire: {
        positions: new Float32Array(wirePos),
        params: new Float32Array(wireParam)
      }
    };
  }

  function createIcosahedron(radius, subdivisions) {
    const t = (1.0 + Math.sqrt(5.0)) * 0.5;
    let verts = [
      -1,  t,  0,   1,  t,  0,  -1, -t,  0,   1, -t,  0,
       0, -1,  t,   0,  1,  t,   0, -1, -t,   0,  1, -t,
       t,  0, -1,   t,  0,  1,  -t,  0, -1,  -t,  0,  1
    ];
    let tris = [
      0,11,5,  0,5,1,   0,1,7,   0,7,10,  0,10,11,
      1,5,9,   5,11,4,  11,10,2, 10,7,6,  7,1,8,
      3,9,4,   3,4,2,   3,2,6,   3,6,8,   3,8,9,
      4,9,5,   2,4,11,  6,2,10,  8,6,7,   9,8,1
    ];

    for (let i = 0; i < verts.length; i += 3) {
      const len = Math.hypot(verts[i], verts[i + 1], verts[i + 2]);
      verts[i] = (verts[i] / len) * radius;
      verts[i + 1] = (verts[i + 1] / len) * radius;
      verts[i + 2] = (verts[i + 2] / len) * radius;
    }

    for (let s = 0; s < (subdivisions || 0); s++) {
      const midCache = new Map();
      const nextTris = [];
      const getMid = (a, b) => {
        const key = a < b ? a + '_' + b : b + '_' + a;
        if (midCache.has(key)) return midCache.get(key);
        const mx = (verts[a * 3] + verts[b * 3]) * 0.5;
        const my = (verts[a * 3 + 1] + verts[b * 3 + 1]) * 0.5;
        const mz = (verts[a * 3 + 2] + verts[b * 3 + 2]) * 0.5;
        const len = Math.hypot(mx, my, mz) || 1;
        const idx = verts.length / 3;
        verts.push((mx / len) * radius, (my / len) * radius, (mz / len) * radius);
        midCache.set(key, idx);
        return idx;
      };
      for (let i = 0; i < tris.length; i += 3) {
        const a = tris[i], b = tris[i + 1], c = tris[i + 2];
        const ab = getMid(a, b);
        const bc = getMid(b, c);
        const ca = getMid(c, a);
        nextTris.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
      }
      tris = nextTris;
    }

    return makeFacetedMesh(verts, tris);
  }

  function createOctahedron(rx, ry, rz) {
    const verts = [
       0,  ry,  0,
       rx,  0,  0,
       0,   0,  rz,
      -rx,  0,  0,
       0,   0, -rz,
       0, -ry,  0
    ];
    const tris = [
      0, 2, 1,  0, 3, 2,  0, 4, 3,  0, 1, 4,
      5, 1, 2,  5, 2, 3,  5, 3, 4,  5, 4, 1
    ];
    return makeFacetedMesh(verts, tris);
  }

  function createCrystalPillar(sides, radius, bodyHalfH, tipH) {
    const verts = [];
    const tris = [];
    verts.push(0, bodyHalfH + tipH, 0);
    verts.push(0, -(bodyHalfH + tipH), 0);

    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      verts.push(Math.cos(a) * radius, bodyHalfH, Math.sin(a) * radius);
    }
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      verts.push(Math.cos(a) * radius, -bodyHalfH, Math.sin(a) * radius);
    }

    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      const t0 = 2 + i;
      const t1 = 2 + next;
      const b0 = 2 + sides + i;
      const b1 = 2 + sides + next;
      tris.push(0, t1, t0);
      tris.push(t0, t1, b0, t1, b1, b0);
      tris.push(1, b0, b1);
    }

    return makeFacetedMesh(verts, tris);
  }

  function createBox(w, h, d) {
    const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
    const faces = [
      { n: [0, 0, 1], c: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
      { n: [0, 0, -1], c: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
      { n: [1, 0, 0], c: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
      { n: [-1, 0, 0], c: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
      { n: [0, 1, 0], c: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
      { n: [0, -1, 0], c: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] }
    ];

    const pos = [];
    const norm = [];
    const uv = [];
    const idx = [];

    for (let f = 0; f < faces.length; f++) {
      const face = faces[f];
      const base = f * 4;
      const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (let k = 0; k < 4; k++) {
        pos.push(face.c[k][0], face.c[k][1], face.c[k][2]);
        norm.push(face.n[0], face.n[1], face.n[2]);
        uv.push(uvs[k][0], uvs[k][1]);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }

    const corners = [
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
      [-hx, -hy,  hz], [hx, -hy,  hz], [hx, hy,  hz], [-hx, hy,  hz]
    ];
    const edgePairs = [
      [0,1],[1,2],[2,3],[3,0],
      [4,5],[5,6],[6,7],[7,4],
      [0,4],[1,5],[2,6],[3,7]
    ];
    const wirePos = [];
    const wireParam = [];
    for (let i = 0; i < edgePairs.length; i++) {
      const a = corners[edgePairs[i][0]];
      const b = corners[edgePairs[i][1]];
      wirePos.push(a[0], a[1], a[2], b[0], b[1], b[2]);
      wireParam.push(0.0, 1.0);
    }

    return {
      positions: new Float32Array(pos),
      normals: new Float32Array(norm),
      uvs: new Float32Array(uv),
      indices: new Uint16Array(idx),
      wire: {
        positions: new Float32Array(wirePos),
        params: new Float32Array(wireParam)
      }
    };
  }

  function createOrbitalRingLines(radius, segments, tickInterval, arcFraction) {
    const pos = [];
    const param = [];
    const maxAngle = Math.PI * 2 * (arcFraction || 1.0);
    for (let i = 0; i < segments; i++) {
      const t0 = i / segments;
      const t1 = (i + 1) / segments;
      const a0 = t0 * maxAngle;
      const a1 = t1 * maxAngle;
      pos.push(
        Math.cos(a0) * radius, 0, Math.sin(a0) * radius,
        Math.cos(a1) * radius, 0, Math.sin(a1) * radius
      );
      param.push(t0, t1);

      if (tickInterval && i % tickInterval === 0) {
        const tickLen = (i % (tickInterval * 3) === 0) ? 0.13 : 0.06;
        pos.push(
          Math.cos(a0) * (radius - tickLen * 0.5), 0, Math.sin(a0) * (radius - tickLen * 0.5),
          Math.cos(a0) * (radius + tickLen), 0, Math.sin(a0) * (radius + tickLen)
        );
        param.push(t0, t0);
      }
    }
    return {
      positions: new Float32Array(pos),
      params: new Float32Array(param)
    };
  }

  // --------------------------------------------------------------------------
  // 4. Custom Monochrome GLSL ES 1.00 Shaders (Native in WebGL2 & WebGL1)
  // --------------------------------------------------------------------------
  const BACKDROP_VS = `
    precision highp float;
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.9999, 1.0);
    }
  `;

  const BACKDROP_FS = `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform float uTheme;
    uniform float uPulse;
    uniform float uChapter;
    uniform float uShiftX;
    uniform vec2 uPointer;
    uniform vec2 uResolution;
    uniform vec3 uSkyBottom;
    uniform vec3 uSkyTop;

    void main() {
      vec2 uv = vUv;
      float aspect = uResolution.x / max(uResolution.y, 1.0);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

      // Pure architectural monochrome studio backdrop (#050506 dark / #F7F7F8 light)
      float grad = smoothstep(0.0, 1.0, uv.y);
      vec3 col = mix(uSkyBottom, uSkyTop, grad * 0.55);

      // Subtle neutral monochrome studio softbox radial halo centered on desktop stage
      float chAngle = uChapter * 0.85 + uTime * 0.06;
      vec2 keyCenter = vec2(
        uShiftX * aspect * 0.5 + mix(0.32, 0.02, smoothstep(0.0, 5.0, uChapter)) + sin(chAngle) * 0.08 + uPointer.x * 0.05,
        0.08 + cos(chAngle * 0.7) * 0.07 - uPointer.y * 0.04
      );
      float dKey = length(p - keyCenter);
      float studioKey = exp(-dKey * dKey * 2.2);

      vec2 fillCenter = vec2(
        uShiftX * aspect * 0.5 - 0.42 + cos(chAngle * 0.6) * 0.12,
        -0.30 + sin(chAngle * 0.5) * 0.08
      );
      float dFill = length(p - fillCenter);
      float studioFill = exp(-dFill * dFill * 2.8);

      float pulseMul = 1.0 + uPulse * 0.25;

      // Dark studio: subtle obsidian-to-graphite luminance lift (strictly neutral grayscale)
      vec3 darkLift = vec3(1.0) * (studioKey * 0.052 + studioFill * 0.022) * pulseMul;
      // Light gallery: gentle crisp alabaster highlight & minimal peripheral depth
      vec3 lightTone = col + vec3(1.0) * (studioKey * 0.032) - vec3(1.0) * (studioFill * 0.015);

      col = mix(col + darkLift, lightTone, uTheme);

      // Refined architectural vignette
      float vig = smoothstep(1.55, 0.35, length((p - vec2(uShiftX * aspect * 0.4, 0.0)) * vec2(0.75, 1.02)));
      col *= mix(mix(0.78, 0.96, uTheme), 1.0, vig);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  const GLASS_VS = `
    precision highp float;
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    attribute vec2 aUv;

    uniform mat4 uMVP;
    uniform mat4 uModel;
    uniform mat3 uNormalMat;

    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUv;

    void main() {
      vec4 wp = uModel * vec4(aPosition, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(uNormalMat * aNormal);
      vUv = aUv;
      gl_Position = uMVP * vec4(aPosition, 1.0);
    }
  `;

  const GLASS_FS = `
    precision highp float;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUv;

    uniform vec3 uCameraPos;
    uniform float uTime;
    uniform float uTheme;
    uniform float uPulse;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uSkyColor;
    uniform vec3 uBright;
    uniform vec3 uPlatinum;
    uniform vec3 uZinc;
    uniform float uAlpha;
    uniform float uMode; // 0: Smoked/Frosted Liquid Crystal, 1: Mercury/Obsidian Core, 2: Glass Showcase Pane, 3: Voxel Pillar

    void main() {
      vec3 N = normalize(vNormal);
      if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(uCameraPos - vWorldPos);
      float ndv = clamp(dot(N, V), 0.0, 1.0);
      vec3 R = reflect(-V, N);

      // Architectural 3-point monochrome studio lighting
      vec3 L1 = normalize(vec3(0.58, 0.86, 0.68));   // Overhead softbox key
      vec3 L2 = normalize(vec3(-0.84, -0.18, 0.45)); // Left studio rim strip
      vec3 L3 = normalize(vec3(0.12, -0.88, -0.40)); // Subtle floor bounce

      float diff1 = max(dot(N, L1), 0.0);
      float diff2 = max(dot(N, L2), 0.0);
      float diff3 = max(dot(N, L3), 0.0);

      vec3 H1 = normalize(L1 + V);
      vec3 H2 = normalize(L2 + V);
      float specSharp = pow(max(dot(N, H1), 1e-4), 96.0);
      float specBroad = pow(max(dot(N, H1), 1e-4), 20.0);
      float specRim   = pow(max(dot(N, H2), 1e-4), 42.0);

      // Procedural monochrome studio softbox environment reflections
      float softboxTop = smoothstep(0.60, 0.94, dot(R, normalize(vec3(0.45, 0.82, 0.36))));
      float softboxSide = smoothstep(0.68, 0.96, dot(R, normalize(vec3(-0.80, 0.28, 0.46))));
      float envSheen = softboxTop * 0.58 + softboxSide * 0.34;

      // Crisp Schlick Fresnel edge refraction
      float fresnel = pow(max(1.0 - ndv, 1e-4), 2.85);
      float rimTight = pow(max(1.0 - ndv, 1e-4), 4.6);

      // Pure monochrome liquid-mercury refraction ripple (strictly grayscale luminance)
      float ripple = 0.5 + 0.5 * sin(ndv * 9.5 + vWorldPos.y * 2.3 - vWorldPos.x * 1.4 + uTime * 1.15);
      vec3 crystalRefract = mix(uColorB, uBright, ripple * mix(0.62, 0.35, uTheme));

      vec3 col = uColorA;
      float alpha = uAlpha;

      if (uMode < 0.5) {
        // Mode 0: Translucent Smoked Crystal (dark) / Frosted Crystal (light)
        vec3 baseShade = uColorA * (0.45 + 0.55 * diff1) + uColorB * (0.14 * diff2 + 0.10 * diff3);
        vec3 envRefl = mix(uPlatinum, uBright, 0.55) * envSheen * mix(0.68, 0.42, uTheme);
        vec3 rimGlow = crystalRefract * fresnel * (1.15 + uPulse * 0.35);
        vec3 specCol = uBright * (specSharp * 1.45 + specBroad * 0.22) + uPlatinum * specRim * 0.36;
        // In light mode, darken grazing edges subtly with graphite for architectural crystal legibility
        vec3 lightEdge = mix(baseShade + envRefl + specCol * 0.72, uColorB * 0.85, fresnel * 0.52);
        col = mix(baseShade + envRefl + rimGlow + specCol, lightEdge + uBright * specSharp * 0.85, uTheme);
        alpha = clamp(uAlpha * (0.30 + 0.86 * fresnel + specSharp * 0.45 + envSheen * 0.20), 0.10, 0.94);
      } else if (uMode < 1.5) {
        // Mode 1: Glossy Obsidian / Matte Charcoal / Brushed Mercury Core
        vec3 baseShade = uColorA * (0.34 + 0.68 * diff1) + uColorB * (0.20 * diff2 + 0.14 * diff3);
        vec3 envRefl = uBright * envSheen * mix(0.45, 0.36, uTheme);
        vec3 rim = mix(uColorB, uBright, 0.45) * fresnel * (0.78 + uPulse * 0.28);
        vec3 specCol = uBright * (specSharp * 1.25 + specBroad * 0.26) + uPlatinum * specRim * 0.28;
        col = baseShade + envRefl + rim + specCol;
        alpha = uAlpha;
      } else if (uMode < 2.5) {
        // Mode 2: Liquid Glass Showcase Pane with Razor-Thin Silver/Graphite Bevel Frame
        float bx = min(vUv.x, 1.0 - vUv.x);
        float by = min(vUv.y, 1.0 - vUv.y);
        float borderDist = min(bx, by);
        float borderGlow = 1.0 - smoothstep(0.010, 0.045, borderDist);
        float innerRule = (1.0 - smoothstep(0.0, 0.006, abs(borderDist - 0.062))) * 0.38;

        float sweep = exp(-pow((vUv.x * 0.85 + vUv.y * 0.55 - 0.72 - sin(uTime * 0.42) * 0.16) * 5.6, 2.0));
        float gx = smoothstep(0.96, 1.0, abs(sin(vUv.x * 3.14159 * 8.0)));
        float gy = smoothstep(0.96, 1.0, abs(sin(vUv.y * 3.14159 * 5.0)));
        float grid = max(gx, gy) * 0.09;

        vec3 baseShade = uColorA * (0.58 + 0.42 * diff1) + uPlatinum * envSheen * 0.22;
        vec3 frameCol = mix(uColorB, uBright, mix(0.42, 0.08, uTheme)) * (borderGlow * 1.05 + innerRule) * (1.0 + uPulse * 0.32);
        vec3 sheenCol = uBright * (sweep * 0.38 + specSharp * 0.92) + uColorB * grid;
        col = baseShade + frameCol + sheenCol + uColorB * rimTight * 0.45;
        alpha = clamp(uAlpha * (0.38 + borderGlow * 0.58 + fresnel * 0.42 + sweep * 0.22), 0.14, 0.94);
      } else {
        // Mode 3: Monochrome Architectural Voxel / Piano Wave Pillar
        float edgeX = min(vUv.x, 1.0 - vUv.x);
        float edgeY = min(vUv.y, 1.0 - vUv.y);
        float edgeMask = 1.0 - smoothstep(0.018, 0.075, min(edgeX, edgeY));
        float capGlow = smoothstep(0.55, 0.98, N.y);
        vec3 baseShade = uColorA * (0.38 + 0.64 * diff1) + uColorB * (0.22 * capGlow + 0.18 * diff2);
        vec3 edgeHighlight = mix(uColorB, uBright, mix(0.45, 0.10, uTheme)) * edgeMask * (0.52 + uPulse * 0.30);
        vec3 specCol = uBright * (specSharp * 0.95 + specBroad * 0.20 + envSheen * 0.25);
        col = baseShade + edgeHighlight + specCol + uColorB * fresnel * 0.45;
        alpha = uAlpha;
      }

      // Soft studio depth fog into backdrop
      float camDist = length(uCameraPos - vWorldPos);
      float fog = smoothstep(8.8, 22.0, camDist);
      col = mix(col, uSkyColor, fog * 0.78);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), clamp(alpha * (1.0 - fog * 0.55), 0.0, 1.0));
    }
  `;

  const LINE_VS = `
    precision highp float;
    attribute vec3 aPosition;
    attribute float aLineParam;

    uniform mat4 uMVP;
    uniform mat4 uModel;

    varying float vParam;
    varying vec3 vWorldPos;

    void main() {
      vParam = aLineParam;
      vec4 wp = uModel * vec4(aPosition, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = uMVP * vec4(aPosition, 1.0);
    }
  `;

  const LINE_FS = `
    precision highp float;
    varying float vParam;
    varying vec3 vWorldPos;

    uniform vec3 uCameraPos;
    uniform float uTime;
    uniform float uPulse;
    uniform float uTheme;
    uniform vec3 uColor;
    uniform vec3 uBright;
    uniform float uAlpha;
    uniform float uFlowSpeed;

    void main() {
      float wave = 0.5 + 0.5 * sin(vParam * 12.56637 - uTime * uFlowSpeed);
      float packet = pow(max(wave, 1e-4), 5.0);
      vec3 col = mix(uColor, uBright, packet * mix(0.55, 0.12, uTheme));
      float camDist = length(uCameraPos - vWorldPos);
      float fog = 1.0 - smoothstep(9.0, 22.0, camDist) * 0.68;
      // Razor-thin refined silver/charcoal line opacity (0.22-0.38 baseline + delicate pulse)
      float alpha = uAlpha * (0.76 + 0.36 * packet + uPulse * 0.25) * fog;
      gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
    }
  `;

  const PARTICLE_VS = `
    precision highp float;
    attribute vec3 aPosition;
    attribute vec4 aSeed; // x: size, y: phase, z: kind (0 bokeh, 1 gemini star, 2 micro), w: shade

    uniform mat4 uVP;
    uniform float uTime;
    uniform float uDpr;
    uniform float uWarp;
    uniform float uPulse;
    uniform float uScroll;

    varying vec4 vSeed;
    varying float vTwinkle;
    varying float vDepthFade;

    void main() {
      vSeed = aSeed;
      float phase = aSeed.y * 6.28318;
      float kind = aSeed.z;

      vec3 pos = aPosition;
      float swirlAngle = uTime * (0.042 + aSeed.x * 0.012) + uScroll * 0.60;
      float cs = cos(swirlAngle);
      float sn = sin(swirlAngle);
      vec2 xz = vec2(pos.x * cs - pos.z * sn, pos.x * sn + pos.z * cs);
      pos.x = xz.x;
      pos.z = xz.y;

      pos.y += sin(uTime * 0.50 + phase) * 0.28;
      pos.x += cos(uTime * 0.38 + phase * 1.3) * 0.22;

      float zShift = mod(pos.z + 9.0 + uWarp * (1.1 + aSeed.x * 0.75), 18.0) - 9.0;
      pos.z = mix(pos.z, zShift, clamp(uWarp * 0.32, 0.0, 0.82));

      vec4 clipPos = uVP * vec4(pos, 1.0);
      gl_Position = clipPos;

      float dist = max(clipPos.w, 0.8);
      vDepthFade = smoothstep(22.0, 3.2, dist) * smoothstep(0.6, 2.2, dist);

      float twinkleSpeed = kind > 0.5 && kind < 1.5 ? 2.2 : 1.25;
      float tw = 0.58 + 0.42 * sin(uTime * twinkleSpeed + phase * 2.1 + uWarp * 3.8);
      vTwinkle = clamp(tw + uPulse * 0.38 + uWarp * 0.24, 0.2, 1.5);

      float baseSize = aSeed.x;
      if (kind > 0.5 && kind < 1.5) {
        baseSize *= (1.68 + uPulse * 0.36 + uWarp * 0.20);
      } else if (kind < 0.5) {
        baseSize *= (1.75 + uPulse * 0.20);
      } else {
        baseSize *= (0.98 + uWarp * 0.22);
      }

      float ptSize = (baseSize * 24.0 * uDpr) / dist;
      gl_PointSize = clamp(ptSize, 1.5 * uDpr, 48.0 * uDpr);
    }
  `;

  const PARTICLE_FS = `
    precision highp float;
    varying vec4 vSeed;
    varying float vTwinkle;
    varying float vDepthFade;

    uniform float uTime;
    uniform float uTheme;
    uniform float uWarp;
    uniform vec3 uPartBright;
    uniform vec3 uPartSoft;

    void main() {
      vec2 p = gl_PointCoord * 2.0 - 1.0;
      float kind = vSeed.z;
      float shade = vSeed.w;

      // Strictly monochrome white/silver (dark) or graphite/charcoal (light)
      vec3 baseCol = mix(uPartSoft, uPartBright, smoothstep(0.15, 0.85, shade));
      float alpha = 0.0;
      vec3 col = baseCol;

      if (kind > 0.5 && kind < 1.5) {
        // Razor-sharp 4-pointed concave diamond Gemini sparkle star
        float ang = vSeed.y * 0.35 + sin(uTime * 0.55 + vSeed.y * 6.28) * 0.06;
        float ca = cos(ang);
        float sa = sin(ang);
        vec2 q = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
        q.y /= (1.0 + uWarp * 0.22);

        float ax = abs(q.x);
        float ay = abs(q.y);
        float starD = pow(ax + 1e-4, 0.54) + pow(ay + 1e-4, 0.54);
        float starShape = 1.0 - smoothstep(0.60, 0.96, starD);

        float rayX = exp(-ay * 19.0) * exp(-ax * 2.6);
        float rayY = exp(-ax * 19.0) * exp(-ay * 2.6);
        float core = exp(-dot(q, q) * 14.0);

        float shape = clamp(starShape * 0.95 + (rayX + rayY) * 0.52 + core * 0.85, 0.0, 1.0);
        col = mix(baseCol, uPartBright, clamp(core * 0.72, 0.0, 1.0));
        alpha = shape * vTwinkle * vDepthFade * mix(0.88, 0.72, uTheme);
      } else if (kind < 0.5) {
        // Soft depth-faded monochrome bokeh mote
        float r = length(p);
        if (r > 1.0) discard;
        float soft = smoothstep(1.0, 0.08, r);
        float ring = exp(-pow((r - 0.62) * 5.4, 2.0)) * 0.30;
        alpha = (soft * 0.34 + ring) * vTwinkle * vDepthFade * mix(0.36, 0.24, uTheme);
      } else {
        // Crisp micro constellation star
        float r = length(p);
        if (r > 1.0) discard;
        float core = exp(-r * r * 7.2);
        col = mix(baseCol, uPartBright, clamp(core * 0.65, 0.0, 1.0));
        alpha = core * vTwinkle * vDepthFade * mix(0.74, 0.58, uTheme);
      }

      if (alpha < 0.01) discard;
      gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
    }
  `;

  // --------------------------------------------------------------------------
  // 5. Shader Compiler & Buffer Upload Helpers
  // --------------------------------------------------------------------------
  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error('GLSL compile error: ' + log);
    }
    return shader;
  }

  function createProgram(gl, vsSource, fsSource) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error('GLSL link error: ' + log);
    }
    return prog;
  }

  function uploadMesh(gl, mesh) {
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.uvs, gl.STATIC_DRAW);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    let wire = null;
    if (mesh.wire) {
      wire = uploadLines(gl, mesh.wire);
    }

    return {
      posBuf,
      normBuf,
      uvBuf,
      idxBuf,
      count: mesh.indices.length,
      wire
    };
  }

  function uploadLines(gl, lineData) {
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, lineData.positions, gl.STATIC_DRAW);

    const paramBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, paramBuf);
    gl.bufferData(gl.ARRAY_BUFFER, lineData.params, gl.STATIC_DRAW);

    return {
      posBuf,
      paramBuf,
      count: lineData.positions.length / 3
    };
  }

  // --------------------------------------------------------------------------
  // 6. Main Engine Initialization
  // --------------------------------------------------------------------------
  function initVDGBScene() {
    const canvas = document.getElementById('webgl-canvas');
    if (!canvas) {
      window.VDGBScene = {
        setTheme: function () {},
        toggleAutoOrbit: function () { return true; },
        resetCamera: function () {},
        pulseBoost: function () {},
        getStats: function () {
          return { webgl: false, mode: 'canvas2d', fps: 60, chapter: 0, particles: 0 };
        }
      };
      return;
    }

    const PARTICLE_COUNT = 1800;

    const initialTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const state = {
      theme: initialTheme,
      themeMix: initialTheme === 'light' ? 1.0 : 0.0,
      targetThemeMix: initialTheme === 'light' ? 1.0 : 0.0,
      autoOrbit: true,
      reducedMotion: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      pointerX: 0,
      pointerY: 0,
      targetPointerX: 0,
      targetPointerY: 0,
      dragYaw: 0,
      dragPitch: 0,
      targetDragYaw: 0,
      targetDragPitch: 0,
      isDragging: false,
      lastDragX: 0,
      lastDragY: 0,
      scrollProgress: 0,
      targetChapter: 0,
      smoothChapter: 0,
      lastScrollY: window.scrollY || 0,
      warp: 0,
      pulse: 0,
      time: 0,
      fps: 60,
      mode: 'canvas2d',
      webgl: false,
      width: window.innerWidth || 1440,
      height: window.innerHeight || 900,
      dpr: Math.min(window.devicePixelRatio || 1, 2)
    };

    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onMqChange = function (e) {
        state.reducedMotion = !!e.matches;
      };
      if (mq.addEventListener) mq.addEventListener('change', onMqChange);
      else if (mq.addListener) mq.addListener(onMqChange);
    }

    let chapterStops = [];
    function refreshChapterStops() {
      const sections = document.querySelectorAll('section.chapter[data-chapter]');
      if (!sections.length) {
        chapterStops = [];
        return;
      }
      const stops = [];
      for (let i = 0; i < sections.length; i++) {
        const el = sections[i];
        const idx = parseInt(el.getAttribute('data-chapter'), 10);
        const rect = el.getBoundingClientRect();
        const top = rect.top + (window.scrollY || window.pageYOffset || 0);
        const height = Math.max(rect.height, 1);
        stops.push({
          idx: isNaN(idx) ? i : idx,
          anchor: i === 0 ? 0 : top - window.innerHeight * 0.22,
          height: height
        });
      }
      stops.sort((a, b) => a.idx - b.idx);
      chapterStops = stops;
    }

    function computeTargetChapter() {
      const sy = window.scrollY || window.pageYOffset || 0;
      const maxScroll = Math.max(1, (document.documentElement.scrollHeight || 0) - window.innerHeight);
      state.scrollProgress = clamp(sy / maxScroll, 0, 1);

      if (chapterStops.length >= 2) {
        if (sy <= chapterStops[0].anchor) return chapterStops[0].idx;
        const last = chapterStops[chapterStops.length - 1];
        if (sy >= last.anchor) return last.idx;
        for (let i = 0; i < chapterStops.length - 1; i++) {
          const a = chapterStops[i];
          const b = chapterStops[i + 1];
          if (sy >= a.anchor && sy <= b.anchor) {
            const span = Math.max(1, b.anchor - a.anchor);
            return lerp(a.idx, b.idx, (sy - a.anchor) / span);
          }
        }
      }
      return state.scrollProgress * 5.0;
    }

    // Input interactions (Parallax + Non-intrusive background drag orbit)
    const INTERACTIVE_SELECTOR = 'a, button, input, textarea, select, label, #sidebar, .sidebar, .sidebar-nav, .mobile-header, .glass-card, .api-card, .controls-bar';

    window.addEventListener('pointermove', function (e) {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      state.targetPointerX = (e.clientX / w) * 2 - 1;
      state.targetPointerY = (e.clientY / h) * 2 - 1;

      if (state.isDragging) {
        const dx = e.clientX - state.lastDragX;
        const dy = e.clientY - state.lastDragY;
        state.lastDragX = e.clientX;
        state.lastDragY = e.clientY;
        state.targetDragYaw += dx * 0.0052;
        state.targetDragPitch = clamp(state.targetDragPitch + dy * 0.0042, -0.62, 0.62);
      }
    }, { passive: true });

    window.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest(INTERACTIVE_SELECTOR)) return;
      state.isDragging = true;
      state.lastDragX = e.clientX;
      state.lastDragY = e.clientY;
    }, { passive: true });

    function endDrag() {
      state.isDragging = false;
    }
    window.addEventListener('pointerup', endDrag, { passive: true });
    window.addEventListener('pointercancel', endDrag, { passive: true });
    window.addEventListener('blur', endDrag, { passive: true });

    // Expose Global Contract immediately
    window.VDGBScene = {
      setTheme: function (theme) {
        const next = theme === 'light' ? 'light' : 'dark';
        state.theme = next;
        state.targetThemeMix = next === 'light' ? 1.0 : 0.0;
      },
      toggleAutoOrbit: function () {
        state.autoOrbit = !state.autoOrbit;
        return state.autoOrbit;
      },
      resetCamera: function () {
        state.targetDragYaw = 0;
        state.targetDragPitch = 0;
        state.targetPointerX = 0;
        state.targetPointerY = 0;
        state.pulse = Math.min(2.2, state.pulse + 0.35);
      },
      pulseBoost: function (amount) {
        const boost = typeof amount === 'number' && !isNaN(amount) ? clamp(amount, 0.1, 2.0) : 0.6;
        state.pulse = Math.min(2.2, state.pulse + boost);
      },
      getStats: function () {
        return {
          webgl: state.webgl,
          mode: state.mode,
          fps: Math.round(state.fps),
          chapter: clamp(Math.round(state.smoothChapter), 0, 5),
          particles: PARTICLE_COUNT
        };
      }
    };

    if (typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(function () {
        const attr = document.documentElement.getAttribute('data-theme');
        if (attr === 'light' || attr === 'dark') {
          window.VDGBScene.setTheme(attr);
        }
      });
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    const ctxOpts = {
      alpha: false,
      antialias: true,
      depth: true,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    };

    let gl = null;
    try {
      gl = canvas.getContext('webgl2', ctxOpts);
      if (gl) {
        state.webgl = true;
        state.mode = 'webgl2';
      } else {
        gl = canvas.getContext('webgl', ctxOpts) || canvas.getContext('experimental-webgl', ctxOpts);
        if (gl) {
          state.webgl = true;
          state.mode = 'webgl1';
        }
      }
    } catch (_) {
      gl = null;
    }

    if (!gl) {
      state.webgl = false;
      state.mode = 'canvas2d';
      startCanvas2DFallback(canvas, state, refreshChapterStops, computeTargetChapter, PARTICLE_COUNT);
      return;
    }

    // ------------------------------------------------------------------------
    // 7. Build WebGL Programs, Geometries & Scene Data
    // ------------------------------------------------------------------------
    let backdropProg, glassProg, lineProg, particleProg;
    try {
      backdropProg = createProgram(gl, BACKDROP_VS, BACKDROP_FS);
      glassProg = createProgram(gl, GLASS_VS, GLASS_FS);
      lineProg = createProgram(gl, LINE_VS, LINE_FS);
      particleProg = createProgram(gl, PARTICLE_VS, PARTICLE_FS);
    } catch (err) {
      state.webgl = false;
      state.mode = 'canvas2d';
      startCanvas2DFallback(canvas, state, refreshChapterStops, computeTargetChapter, PARTICLE_COUNT);
      return;
    }

    const locBackdrop = {
      aPos: gl.getAttribLocation(backdropProg, 'aPos'),
      uTime: gl.getUniformLocation(backdropProg, 'uTime'),
      uTheme: gl.getUniformLocation(backdropProg, 'uTheme'),
      uPulse: gl.getUniformLocation(backdropProg, 'uPulse'),
      uChapter: gl.getUniformLocation(backdropProg, 'uChapter'),
      uShiftX: gl.getUniformLocation(backdropProg, 'uShiftX'),
      uPointer: gl.getUniformLocation(backdropProg, 'uPointer'),
      uResolution: gl.getUniformLocation(backdropProg, 'uResolution'),
      uSkyBottom: gl.getUniformLocation(backdropProg, 'uSkyBottom'),
      uSkyTop: gl.getUniformLocation(backdropProg, 'uSkyTop')
    };

    const locGlass = {
      aPosition: gl.getAttribLocation(glassProg, 'aPosition'),
      aNormal: gl.getAttribLocation(glassProg, 'aNormal'),
      aUv: gl.getAttribLocation(glassProg, 'aUv'),
      uMVP: gl.getUniformLocation(glassProg, 'uMVP'),
      uModel: gl.getUniformLocation(glassProg, 'uModel'),
      uNormalMat: gl.getUniformLocation(glassProg, 'uNormalMat'),
      uCameraPos: gl.getUniformLocation(glassProg, 'uCameraPos'),
      uTime: gl.getUniformLocation(glassProg, 'uTime'),
      uTheme: gl.getUniformLocation(glassProg, 'uTheme'),
      uPulse: gl.getUniformLocation(glassProg, 'uPulse'),
      uColorA: gl.getUniformLocation(glassProg, 'uColorA'),
      uColorB: gl.getUniformLocation(glassProg, 'uColorB'),
      uSkyColor: gl.getUniformLocation(glassProg, 'uSkyColor'),
      uBright: gl.getUniformLocation(glassProg, 'uBright'),
      uPlatinum: gl.getUniformLocation(glassProg, 'uPlatinum'),
      uZinc: gl.getUniformLocation(glassProg, 'uZinc'),
      uAlpha: gl.getUniformLocation(glassProg, 'uAlpha'),
      uMode: gl.getUniformLocation(glassProg, 'uMode')
    };

    const locLine = {
      aPosition: gl.getAttribLocation(lineProg, 'aPosition'),
      aLineParam: gl.getAttribLocation(lineProg, 'aLineParam'),
      uMVP: gl.getUniformLocation(lineProg, 'uMVP'),
      uModel: gl.getUniformLocation(lineProg, 'uModel'),
      uCameraPos: gl.getUniformLocation(lineProg, 'uCameraPos'),
      uTime: gl.getUniformLocation(lineProg, 'uTime'),
      uPulse: gl.getUniformLocation(lineProg, 'uPulse'),
      uTheme: gl.getUniformLocation(lineProg, 'uTheme'),
      uColor: gl.getUniformLocation(lineProg, 'uColor'),
      uBright: gl.getUniformLocation(lineProg, 'uBright'),
      uAlpha: gl.getUniformLocation(lineProg, 'uAlpha'),
      uFlowSpeed: gl.getUniformLocation(lineProg, 'uFlowSpeed')
    };

    const locPart = {
      aPosition: gl.getAttribLocation(particleProg, 'aPosition'),
      aSeed: gl.getAttribLocation(particleProg, 'aSeed'),
      uVP: gl.getUniformLocation(particleProg, 'uVP'),
      uTime: gl.getUniformLocation(particleProg, 'uTime'),
      uDpr: gl.getUniformLocation(particleProg, 'uDpr'),
      uWarp: gl.getUniformLocation(particleProg, 'uWarp'),
      uPulse: gl.getUniformLocation(particleProg, 'uPulse'),
      uScroll: gl.getUniformLocation(particleProg, 'uScroll'),
      uTheme: gl.getUniformLocation(particleProg, 'uTheme'),
      uPartBright: gl.getUniformLocation(particleProg, 'uPartBright'),
      uPartSoft: gl.getUniformLocation(particleProg, 'uPartSoft')
    };

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    // Upload Shared Sculpted Monochrome 3D Meshes
    const geo = {
      torusKnot: uploadMesh(gl, createTorusKnot(3, 2, 128, 22, 1.02, 0.24)),
      torusRing: uploadMesh(gl, createTorus(1.88, 0.032, 72, 14)),
      torusTech: uploadMesh(gl, createTorus(0.54, 0.16, 48, 16)),
      icoHub: uploadMesh(gl, createIcosahedron(1.12, 1)),
      icoSmall: uploadMesh(gl, createIcosahedron(0.32, 0)),
      octaBeacon: uploadMesh(gl, createOctahedron(0.76, 1.38, 0.76)),
      octaUnit: uploadMesh(gl, createOctahedron(0.52, 0.64, 0.52)),
      crystalPrism: uploadMesh(gl, createCrystalPillar(6, 0.24, 0.44, 0.28)),
      cubeUnit: uploadMesh(gl, createBox(0.86, 0.86, 0.86)),
      glassPane: uploadMesh(gl, createBox(2.35, 1.48, 0.055)),
      uiBlock: uploadMesh(gl, createBox(0.56, 0.24, 0.09)),
      voxelPillar: uploadMesh(gl, createBox(0.28, 1.0, 0.28)),
      ringOuter: uploadLines(gl, createOrbitalRingLines(2.42, 120, 5, 1.0)),
      ringInner: uploadLines(gl, createOrbitalRingLines(1.62, 96, 8, 0.78)),
      ringWide: uploadLines(gl, createOrbitalRingLines(3.35, 140, 7, 1.0)),
      ringArc: uploadLines(gl, createOrbitalRingLines(2.65, 100, 0, 0.62))
    };

    // Chapter 0: Hero Dragon-Star Constellation Prisms
    const heroPrisms = [
      { pos: [-1.85,  1.25,  0.45], rot: [0.4, 0.2, 0.6], scale: 0.72, tone: 'platinum' },
      { pos: [ 1.92,  1.40, -0.35], rot: [-0.3, 0.8, 0.2], scale: 0.85, tone: 'bright' },
      { pos: [ 2.15, -0.95,  0.55], rot: [0.7, -0.4, 0.5], scale: 0.76, tone: 'zinc' },
      { pos: [-1.55, -1.35, -0.40], rot: [0.2, 0.5, -0.6], scale: 0.68, tone: 'platinum' },
      { pos: [ 0.35,  2.22, -0.70], rot: [0.5, 0.3, 0.1], scale: 0.62, tone: 'bright' }
    ];
    const heroConstellationLines = (function () {
      const lp = [];
      const lpar = [];
      const pairs = [[0, 4], [4, 1], [1, 2], [2, 3], [3, 0], [0, 1], [4, 2]];
      for (let i = 0; i < pairs.length; i++) {
        const a = heroPrisms[pairs[i][0]].pos;
        const b = heroPrisms[pairs[i][1]].pos;
        lp.push(a[0], a[1], a[2], b[0], b[1], b[2]);
        lpar.push(0.0, 1.0);
      }
      return uploadLines(gl, { positions: new Float32Array(lp), params: new Float32Array(lpar) });
    })();

    // Chapter 1: 3D Neural API Constellation
    const neuralNodes = [];
    const rngNeural = mulberry32(20080518);
    for (let i = 0; i < 14; i++) {
      const phi = Math.acos(1 - 2 * ((i + 0.5) / 14));
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const rad = 2.85 + (i % 3) * 0.78;
      const x = Math.sin(phi) * Math.cos(theta) * rad * 1.44;
      const y = Math.cos(phi) * rad * 0.88;
      const z = Math.sin(phi) * Math.sin(theta) * rad * 0.75;
      const tone = i % 3 === 0 ? 'bright' : (i % 2 === 0 ? 'platinum' : 'zinc');
      neuralNodes.push({
        base: [x, y, z],
        phase: rngNeural() * Math.PI * 2,
        scale: 0.58 + rngNeural() * 0.50,
        tone
      });
    }
    const neuralLattice = (function () {
      const lp = [];
      const lpar = [];
      for (let i = 0; i < neuralNodes.length; i++) {
        const p = neuralNodes[i].base;
        lp.push(0, 0, 0, p[0], p[1], p[2]);
        lpar.push(0.0, 1.0);
        for (let j = i + 1; j < neuralNodes.length; j++) {
          const q = neuralNodes[j].base;
          const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
          if (d < 4.15) {
            lp.push(p[0], p[1], p[2], q[0], q[1], q[2]);
            lpar.push(0.0, 1.0);
          }
        }
      }
      return uploadLines(gl, { positions: new Float32Array(lp), params: new Float32Array(lpar) });
    })();

    // Chapter 4: Stylized Monochrome Voxel Island + 24 Piano Wave Ring Pillars
    const PIANO_PILLARS = 24;
    const voxelIslandCubes = [
      { pos: [ 0.0,  0.15,  0.0], scale: [1.05, 0.42, 1.05], tone: 'platinum' },
      { pos: [-0.55, 0.02,  0.32], scale: [0.58, 0.34, 0.58], tone: 'zinc' },
      { pos: [ 0.58, 0.06, -0.25], scale: [0.56, 0.36, 0.56], tone: 'zinc' },
      { pos: [ 0.08,-0.28,  0.05], scale: [0.68, 0.45, 0.68], tone: 'obsidian' },
      { pos: [-0.15, 0.54, -0.10], scale: [0.32, 0.48, 0.32], tone: 'bright' },
      { pos: [ 0.36, 0.45,  0.22], scale: [0.24, 0.32, 0.24], tone: 'platinum' },
      { pos: [-0.46, 0.34, -0.34], scale: [0.22, 0.26, 0.22], tone: 'bright' }
    ];

    // Volumetric Monochrome Particles (1,800 particles: bokeh + 4-pointed Gemini sparkles + micro stars)
    const particleBuffers = (function () {
      const rng = mulberry32(18052008);
      const positions = new Float32Array(PARTICLE_COUNT * 3);
      const seeds = new Float32Array(PARTICLE_COUNT * 4);

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const r = 1.6 + Math.pow(rng(), 0.72) * 12.5;
        const theta = rng() * Math.PI * 2;
        const phi = Math.acos(2 * rng() - 1);

        positions[i * 3]     = Math.sin(phi) * Math.cos(theta) * r * 1.35;
        positions[i * 3 + 1] = Math.cos(phi) * r * 0.92;
        positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r * 0.85 - 2.2;

        const roll = rng();
        let kind = 2.0;
        let size = 0.52 + rng() * 0.82;
        if (roll < 0.22) {
          kind = 1.0; // Razor-sharp 4-pointed concave diamond Gemini sparkle star
          size = 0.92 + rng() * 1.48;
        } else if (roll < 0.46) {
          kind = 0.0; // Soft bokeh mote
          size = 1.10 + rng() * 1.75;
        }

        seeds[i * 4]     = size;
        seeds[i * 4 + 1] = rng();
        seeds[i * 4 + 2] = kind;
        seeds[i * 4 + 3] = rng();
      }

      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

      const seedBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
      gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

      return { posBuf, seedBuf, count: PARTICLE_COUNT };
    })();

    // Pre-allocated matrices & color scratch buffers
    const matProj = mat4Create();
    const matView = mat4Create();
    const matVP = mat4Create();
    const matGroup = mat4Create();
    const matLocal = mat4Create();
    const matModel = mat4Create();
    const matMVP = mat4Create();
    const matNorm = new Float32Array(9);

    const curColors = {
      skyBottom:   new Float32Array(3),
      skyTop:      new Float32Array(3),
      bright:      new Float32Array(3),
      platinum:    new Float32Array(3),
      zinc:        new Float32Array(3),
      smokedGlass: new Float32Array(3),
      obsidian:    new Float32Array(3),
      wirePrimary: new Float32Array(3),
      wireMuted:   new Float32Array(3),
      partBright:  new Float32Array(3),
      partSoft:    new Float32Array(3)
    };

    const camPos = new Float32Array(3);
    const drawQueue = [];
    const lineQueue = [];

    function toneColor(name) {
      if (name === 'bright') return curColors.bright;
      if (name === 'zinc') return curColors.zinc;
      if (name === 'obsidian') return curColors.obsidian;
      return curColors.platinum;
    }

    function resize() {
      state.width = Math.max(1, window.innerWidth || 1440);
      state.height = Math.max(1, window.innerHeight || 900);
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.floor(state.width * state.dpr);
      const ph = Math.floor(state.height * state.dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      gl.viewport(0, 0, pw, ph);
      refreshChapterStops();
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('load', refreshChapterStops, { passive: true });
    setTimeout(refreshChapterStops, 450);
    setTimeout(refreshChapterStops, 1200);

    let contextLost = false;
    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      contextLost = true;
    }, false);
    canvas.addEventListener('webglcontextrestored', function () {
      contextLost = false;
      resize();
    }, false);

    // ------------------------------------------------------------------------
    // 8. Low-Level Draw Helpers
    // ------------------------------------------------------------------------
    function drawGlassMesh(mesh, modelMat, colorA, colorB, alpha, mode) {
      mat4Mul(matMVP, matVP, modelMat);
      mat3FromMat4InverseTranspose(matNorm, modelMat);

      gl.uniformMatrix4fv(locGlass.uMVP, false, matMVP);
      gl.uniformMatrix4fv(locGlass.uModel, false, modelMat);
      gl.uniformMatrix3fv(locGlass.uNormalMat, false, matNorm);
      gl.uniform3fv(locGlass.uColorA, colorA);
      gl.uniform3fv(locGlass.uColorB, colorB);
      gl.uniform1f(locGlass.uAlpha, alpha);
      gl.uniform1f(locGlass.uMode, mode);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
      gl.vertexAttribPointer(locGlass.aPosition, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normBuf);
      gl.vertexAttribPointer(locGlass.aNormal, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuf);
      gl.vertexAttribPointer(locGlass.aUv, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);

      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
    }

    function queueGlass(mesh, modelMat, colorA, colorB, alpha, mode, opaque) {
      const copy = new Float32Array(16);
      copy.set(modelMat);
      drawQueue.push({ mesh, model: copy, colorA, colorB, alpha, mode, opaque: !!opaque });
    }

    function drawLineSet(lines, modelMat, color, alpha, flowSpeed) {
      if (!lines || !lines.count) return;
      mat4Mul(matMVP, matVP, modelMat);
      gl.uniformMatrix4fv(locLine.uMVP, false, matMVP);
      gl.uniformMatrix4fv(locLine.uModel, false, modelMat);
      gl.uniform3fv(locLine.uColor, color);
      gl.uniform1f(locLine.uAlpha, alpha);
      gl.uniform1f(locLine.uFlowSpeed, flowSpeed || 2.0);

      gl.bindBuffer(gl.ARRAY_BUFFER, lines.posBuf);
      gl.vertexAttribPointer(locLine.aPosition, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, lines.paramBuf);
      gl.vertexAttribPointer(locLine.aLineParam, 1, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.LINES, 0, lines.count);
    }

    function queueLines(lines, modelMat, color, alpha, flowSpeed) {
      if (!lines || !lines.count) return;
      const copy = new Float32Array(16);
      copy.set(modelMat);
      lineQueue.push({ lines, model: copy, color, alpha, flowSpeed: flowSpeed || 2.0 });
    }

    // ------------------------------------------------------------------------
    // 9. Choreograph the 6 Distinct Monochrome Crystal 3D Chapters
    // ------------------------------------------------------------------------
    function buildSceneDrawCalls(t) {
      drawQueue.length = 0;
      lineQueue.length = 0;

      const ch = state.smoothChapter;
      const isDesktop = state.width >= 960;
      const orbitSpin = state.autoOrbit ? t : 0.35;

      // ---- CHAPTER 0: HERO (Sculpted Smoked/Frosted Torus Knot + Gyroscope Rings + Prisms) ----
      const w0 = chapterWeight(ch, 0.0, 1.15);
      if (w0 > 0.005) {
        const s0 = w0 * (isDesktop ? 1.02 : 0.76);
        // Combined with +0.12 NDC projection shift, hx = 1.95 centers cleanly in open right hero stage
        const hx = isDesktop ? 1.95 : 0.0;
        const hy = isDesktop ? 0.05 + Math.sin(t * 0.65) * 0.11 : 0.55;
        const hz = -0.35 - (1.0 - w0) * 3.8;

        mat4Compose(matGroup, hx, hy, hz, 0.14 * Math.sin(t * 0.32), orbitSpin * 0.13, 0, s0, s0, s0);

        // Inner Glossy Obsidian / Matte Charcoal Core + Outer Liquid Crystal Shell
        mat4Compose(matLocal, 0, 0, 0, t * 0.22, orbitSpin * 0.34, t * 0.11, 0.85, 0.85, 0.85);
        mat4Mul(matModel, matGroup, matLocal);
        queueGlass(geo.torusKnot, matModel, curColors.obsidian, curColors.platinum, 0.94 * w0, 1.0, true);

        mat4Compose(matLocal, 0, 0, 0, t * 0.22, orbitSpin * 0.34, t * 0.11, 1.04, 1.04, 1.04);
        mat4Mul(matModel, matGroup, matLocal);
        queueGlass(geo.torusKnot, matModel, curColors.smokedGlass, curColors.platinum, 0.80 * w0, 0.0, false);
        queueLines(geo.torusKnot.wire, matModel, curColors.wirePrimary, 0.34 * w0, 2.4);

        // 3 Concentric Precision Orbital Gyroscope Rings (razor-thin monochrome silver/graphite)
        mat4Compose(matLocal, 0, 0, 0, 0.52 + Math.sin(t * 0.28) * 0.07, orbitSpin * 0.26, 0.25, 1.0, 1.0, 1.0);
        mat4Mul(matModel, matGroup, matLocal);
        queueGlass(geo.torusRing, matModel, curColors.smokedGlass, curColors.platinum, 0.78 * w0, 0.0, false);
        queueLines(geo.ringOuter, matModel, curColors.wirePrimary, 0.32 * w0, 1.9);

        mat4Compose(matLocal, 0, 0, 0, -0.68, -orbitSpin * 0.38, 0.85, 0.88, 0.88, 0.88);
        mat4Mul(matModel, matGroup, matLocal);
        queueGlass(geo.torusRing, matModel, curColors.obsidian, curColors.zinc, 0.88 * w0, 1.0, true);
        queueLines(geo.ringInner, matModel, curColors.wireMuted, 0.30 * w0, -2.8);

        mat4Compose(matLocal, 0, 0, 0, 1.25, orbitSpin * 0.20, -0.45, 1.08, 1.08, 1.08);
        mat4Mul(matModel, matGroup, matLocal);
        queueLines(geo.ringArc, matModel, curColors.wireMuted, 0.26 * w0, 2.2);

        // Floating Beveled Crystal Prisms + Hairline Constellation
        queueLines(heroConstellationLines, matGroup, curColors.wireMuted, 0.22 * w0, 1.4);
        for (let i = 0; i < heroPrisms.length; i++) {
          const pr = heroPrisms[i];
          const bob = Math.sin(t * 1.1 + i * 1.4) * 0.15;
          mat4Compose(
            matLocal,
            pr.pos[0], pr.pos[1] + bob, pr.pos[2],
            pr.rot[0] + t * 0.28, pr.rot[1] + orbitSpin * 0.44, pr.rot[2],
            pr.scale, pr.scale, pr.scale
          );
          mat4Mul(matModel, matGroup, matLocal);
          const rimCol = toneColor(pr.tone);
          queueGlass(geo.crystalPrism, matModel, curColors.smokedGlass, rimCol, 0.82 * w0, 0.0, false);
          queueLines(geo.crystalPrism.wire, matModel, curColors.wirePrimary, 0.28 * w0, 2.1);
        }
      }

      // ---- CHAPTER 1: AI APIS (Expanding 3D Monochrome Neural API Constellation) ----
      const w1 = chapterWeight(ch, 1.0, 1.15);
      if (w1 > 0.005) {
        const s1 = lerp(0.55, 1.0, w1);
        mat4Compose(matGroup, 0.0, 0.12, -3.65, Math.sin(t * 0.20) * 0.10, orbitSpin * 0.14, 0, s1, s1, s1);

        // Central Faceted Icosahedron Neural Hub
        mat4Compose(matLocal, 0, 0, 0, t * 0.16, -orbitSpin * 0.26, t * 0.09, 1.08, 1.08, 1.08);
        mat4Mul(matModel, matGroup, matLocal);
        queueGlass(geo.icoHub, matModel, curColors.smokedGlass, curColors.platinum, 0.72 * w1, 0.0, false);
        queueLines(geo.icoHub.wire, matModel, curColors.wirePrimary, 0.36 * w1, 2.6);

        // Precision Equatorial Halo
        mat4Compose(matLocal, 0, 0, 0, 0.35, orbitSpin * 0.11, -0.18, 1.48, 1.48, 1.48);
        mat4Mul(matModel, matGroup, matLocal);
        queueLines(geo.ringWide, matModel, curColors.wireMuted, 0.24 * w1, 1.8);

        // Neural Lattice Connections (translucent silver/charcoal 0.26 alpha)
        queueLines(neuralLattice, matGroup, curColors.wirePrimary, 0.28 * w1, 3.0);

        // 14 Orbiting API Provider Nodes
        for (let i = 0; i < neuralNodes.length; i++) {
          const n = neuralNodes[i];
          const bob = Math.sin(t * 0.85 + n.phase) * 0.16;
          const sc = n.scale * (0.93 + 0.07 * Math.sin(t * 1.7 + n.phase));
          mat4Compose(
            matLocal,
            n.base[0], n.base[1] + bob, n.base[2],
            t * 0.36 + n.phase, orbitSpin * 0.45 + n.phase, 0,
            sc, sc, sc
          );
          mat4Mul(matModel, matGroup, matLocal);
          const col = toneColor(n.tone);
          const mesh = i % 2 === 0 ? geo.octaUnit : geo.icoSmall;
          queueGlass(mesh, matModel, curColors.obsidian, col, 0.88 * w1, 1.0, true);
          queueLines(mesh.wire, matModel, curColors.wirePrimary, 0.32 * w1, 2.6);
        }
      }

      // ---- CHAPTER 2: STACK (5 Interlocking Monochrome Primitives: C++, Rust, C#, Java, HTML) ----
      const w2 = chapterWeight(ch, 2.0, 1.15);
      if (w2 > 0.005) {
        const s2 = lerp(0.55, isDesktop ? 1.02 : 0.80, w2);
        mat4Compose(matGroup, 0.25, 0.08, -2.35, 0.14, orbitSpin * 0.14, 0, s2, s2, s2);

        mat4Compose(matLocal, 0, 0, 0, 0.28, -orbitSpin * 0.11, 0.12, 1.24, 1.24, 1.24);
        mat4Mul(matModel, matGroup, matLocal);
        queueLines(geo.ringOuter, matModel, curColors.wireMuted, 0.28 * w2, 2.0);

        const stackRadius = isDesktop ? 2.8 : 2.1;
        const stackItems = [
          { mesh: geo.cubeUnit,     tone: 'bright',   mode: 0.0, opaque: false, scale: [1.04, 1.04, 1.04], yOff: 0.35 },
          { mesh: geo.torusTech,    tone: 'platinum', mode: 1.0, opaque: true,  scale: [1.20, 1.20, 1.20], yOff: -0.22 },
          { mesh: geo.octaUnit,     tone: 'bright',   mode: 0.0, opaque: false, scale: [1.32, 1.32, 1.32], yOff: 0.42 },
          { mesh: geo.crystalPrism, tone: 'zinc',     mode: 1.0, opaque: true,  scale: [1.50, 1.42, 1.50], yOff: -0.30 },
          { mesh: geo.glassPane,    tone: 'platinum', mode: 2.0, opaque: false, scale: [0.58, 0.58, 1.0],  yOff: 0.12 }
        ];

        for (let i = 0; i < stackItems.length; i++) {
          const item = stackItems[i];
          const angle = (i / 5) * Math.PI * 2 + orbitSpin * 0.22;
          const px = Math.cos(angle) * stackRadius;
          const pz = Math.sin(angle) * stackRadius * 0.72;
          const py = item.yOff + Math.sin(t * 1.05 + i * 1.25) * 0.20;

          mat4Compose(
            matLocal,
            px, py, pz,
            t * 0.26 + i * 0.7, -angle + t * 0.34, 0.20 * Math.sin(t + i),
            item.scale[0], item.scale[1], item.scale[2]
          );
          mat4Mul(matModel, matGroup, matLocal);

          const accent = toneColor(item.tone);
          const base = item.opaque ? curColors.obsidian : curColors.smokedGlass;
          queueGlass(item.mesh, matModel, base, accent, (item.opaque ? 0.92 : 0.82) * w2, item.mode, item.opaque);
          queueLines(item.mesh.wire, matModel, curColors.wirePrimary, 0.34 * w2, 2.2);
        }
      }

      // ---- CHAPTER 3: WORK (Layered Translucent Monochrome Liquid Glass Showcase Panes) ----
      const w3 = chapterWeight(ch, 3.0, 1.15);
      if (w3 > 0.005) {
        const s3 = lerp(0.55, isDesktop ? 1.04 : 0.78, w3);
        const wx = isDesktop ? 0.75 : 0.0;
        mat4Compose(matGroup, wx, 0.04, -2.15, 0.06, -0.24 + Math.sin(t * 0.30) * 0.08, 0, s3, s3, s3);

        const panes = [
          { pos: [-1.45,  0.55, -0.75], rot: [0.05,  0.22, -0.03], scale: [1.18, 1.12, 1.0], tone: 'platinum' },
          { pos: [ 0.45,  0.08,  0.12], rot: [-0.04, -0.14, 0.02], scale: [1.28, 1.18, 1.0], tone: 'bright' },
          { pos: [ 1.75, -0.45, -0.55], rot: [0.06, -0.28,  0.04], scale: [1.02, 0.98, 1.0], tone: 'zinc' },
          { pos: [-0.55, -0.82,  0.55], rot: [-0.06, 0.16, -0.02], scale: [0.92, 0.82, 1.0], tone: 'platinum' }
        ];

        for (let i = 0; i < panes.length; i++) {
          const pn = panes[i];
          const floatY = Math.sin(t * 0.80 + i * 1.55) * 0.13;
          mat4Compose(
            matLocal,
            pn.pos[0], pn.pos[1] + floatY, pn.pos[2],
            pn.rot[0], pn.rot[1] + Math.sin(t * 0.38 + i) * 0.04, pn.rot[2],
            pn.scale[0], pn.scale[1], pn.scale[2]
          );
          mat4Mul(matModel, matGroup, matLocal);
          const accent = toneColor(pn.tone);
          queueGlass(geo.glassPane, matModel, curColors.smokedGlass, accent, 0.78 * w3, 2.0, false);
          queueLines(geo.glassPane.wire, matModel, curColors.wirePrimary, 0.34 * w3, 1.9 + i * 0.35);

          mat4Compose(
            matLocal,
            pn.pos[0] + 0.42 * (i % 2 === 0 ? 1 : -1),
            pn.pos[1] + floatY + 0.24,
            pn.pos[2] + 0.26,
            pn.rot[0], pn.rot[1], pn.rot[2],
            0.95, 0.95, 0.95
          );
          mat4Mul(matModel, matGroup, matLocal);
          queueGlass(geo.uiBlock, matModel, curColors.obsidian, accent, 0.90 * w3, 1.0, true);
        }
      }

      // ---- CHAPTER 4: VIBE (Monochrome Voxel Floating Island + Piano Wave Ring) ----
      const w4 = chapterWeight(ch, 4.0, 1.15);
      if (w4 > 0.005) {
        const s4 = lerp(0.55, isDesktop ? 1.00 : 0.78, w4);
        const vx = isDesktop ? 0.85 : 0.0;
        mat4Compose(matGroup, vx, -0.15, -2.45, 0.36, orbitSpin * 0.17, 0.05, s4, s4, s4);

        const ringR = 2.68;
        for (let i = 0; i < PIANO_PILLARS; i++) {
          const ang = (i / PIANO_PILLARS) * Math.PI * 2;
          const wave1 = Math.sin(ang * 3.0 - t * 2.05);
          const wave2 = Math.sin(ang * 5.0 + t * 1.40) * 0.45;
          const pulseKick = state.pulse * 0.50 * (0.5 + 0.5 * Math.cos(ang * 4.0 - t * 3.8));
          const pillarH = 0.55 + Math.max(0, wave1 + wave2 + 0.75) * 0.70 + pulseKick;

          const px = Math.cos(ang) * ringR;
          const pz = Math.sin(ang) * ringR;
          const py = (pillarH - 0.85) * 0.42;

          mat4Compose(matLocal, px, py, pz, 0, -ang, 0, 1.0, pillarH, 1.0);
          mat4Mul(matModel, matGroup, matLocal);

          // Piano black-and-white key cadence in pure monochrome!
          const isSharpKey = i % 3 === 0;
          const isAccentKey = i % 6 === 0;
          const rim = isAccentKey ? curColors.bright : (isSharpKey ? curColors.zinc : curColors.platinum);
          const base = isSharpKey ? curColors.obsidian : curColors.smokedGlass;
          queueGlass(geo.voxelPillar, matModel, base, rim, 0.90 * w4, 3.0, true);
        }

        mat4Compose(matLocal, 0, -0.45, 0, 0, -orbitSpin * 0.15, 0, 1.04, 1.04, 1.04);
        mat4Mul(matModel, matGroup, matLocal);
        queueLines(geo.ringWide, matModel, curColors.wireMuted, 0.28 * w4, 2.4);

        // Central Stylized Monochrome Voxel Sky Island
        const islandBob = Math.sin(t * 0.90) * 0.16 + 0.42;
        for (let i = 0; i < voxelIslandCubes.length; i++) {
          const vc = voxelIslandCubes[i];
          mat4Compose(
            matLocal,
            vc.pos[0], vc.pos[1] + islandBob, vc.pos[2],
            0, orbitSpin * 0.13, 0,
            vc.scale[0], vc.scale[1], vc.scale[2]
          );
          mat4Mul(matModel, matGroup, matLocal);
          const col = toneColor(vc.tone);
          queueGlass(geo.cubeUnit, matModel, curColors.obsidian, col, 0.94 * w4, 3.0, true);
          queueLines(geo.cubeUnit.wire, matModel, curColors.wirePrimary, 0.28 * w4, 1.6);
        }
      }

      // ---- CHAPTER 5: CONNECT (Serene Wide Orbital Ring + Radiant Monochrome Octahedron Beacon) ----
      const w5 = chapterWeight(ch, 5.0, 1.15);
      if (w5 > 0.005) {
        const s5 = lerp(0.55, isDesktop ? 1.02 : 0.78, w5);
        const cy = isDesktop ? 1.48 : 1.18;
        mat4Compose(matGroup, 0.0, cy, -2.40, 0.18, orbitSpin * 0.11, 0, s5, s5, s5);

        const beaconBob = Math.sin(t * 0.85) * 0.11;
        mat4Compose(matLocal, 0, beaconBob, 0, 0, orbitSpin * 0.38, 0, 0.62, 0.62, 0.62);
        mat4Mul(matModel, matGroup, matLocal);
        queueGlass(geo.octaBeacon, matModel, curColors.obsidian, curColors.bright, 0.96 * w5, 1.0, true);

        mat4Compose(matLocal, 0, beaconBob, 0, 0, -orbitSpin * 0.26, 0, 1.08, 1.08, 1.08);
        mat4Mul(matModel, matGroup, matLocal);
        queueGlass(geo.octaBeacon, matModel, curColors.smokedGlass, curColors.platinum, 0.80 * w5, 0.0, false);
        queueLines(geo.octaBeacon.wire, matModel, curColors.wirePrimary, 0.38 * w5, 2.8);

        mat4Compose(matLocal, 0, 0, 0, 0.18, orbitSpin * 0.16, 0.06, 1.05, 1.05, 1.05);
        mat4Mul(matModel, matGroup, matLocal);
        queueLines(geo.ringWide, matModel, curColors.wirePrimary, 0.32 * w5, 1.8);

        mat4Compose(matLocal, 0, 0, 0, -0.34, -orbitSpin * 0.22, -0.14, 1.32, 1.32, 1.32);
        mat4Mul(matModel, matGroup, matLocal);
        queueGlass(geo.torusRing, matModel, curColors.smokedGlass, curColors.platinum, 0.72 * w5, 0.0, false);
        queueLines(geo.ringArc, matModel, curColors.wireMuted, 0.30 * w5, -2.2);

        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + orbitSpin * 0.28;
          const sx = Math.cos(ang) * 3.35;
          const sz = Math.sin(ang) * 3.35;
          const sy = Math.sin(t * 1.2 + i * 1.57) * 0.16;
          mat4Compose(matLocal, sx, sy, sz, t * 0.36, -ang, 0, 0.34, 0.48, 0.34);
          mat4Mul(matModel, matGroup, matLocal);
          const satCol = i % 2 === 0 ? curColors.bright : curColors.platinum;
          queueGlass(geo.octaUnit, matModel, curColors.smokedGlass, satCol, 0.84 * w5, 0.0, false);
          queueLines(geo.octaUnit.wire, matModel, curColors.wirePrimary, 0.32 * w5, 2.4);
        }
      }
    }

    // ------------------------------------------------------------------------
    // 10. Main Render Loop
    // ------------------------------------------------------------------------
    let lastTime = performance.now();
    let frameCount = 0;

    function render(now) {
      requestAnimationFrame(render);
      if (contextLost) return;

      const rawDt = Math.max(0.001, (now - lastTime) * 0.001);
      lastTime = now;

      const instFps = clamp(1.0 / rawDt, 1, 144);
      state.fps = frameCount < 10 ? instFps : lerp(state.fps, instFps, 0.08);
      frameCount++;

      const dt = Math.min(rawDt, 0.05);
      const motionScale = state.reducedMotion ? 0.08 : 1.0;
      state.time += dt * motionScale;

      const sy = window.scrollY || window.pageYOffset || 0;
      const scrollDelta = Math.abs(sy - state.lastScrollY);
      state.lastScrollY = sy;
      if (!state.reducedMotion) {
        const scrollImpulse = clamp(scrollDelta * 0.009, 0, 0.85);
        state.warp = clamp(state.warp + scrollImpulse, 0, 1.8);
      }
      state.warp *= Math.exp(-dt * 4.2);
      state.pulse *= Math.exp(-dt * 2.35);

      state.targetChapter = computeTargetChapter();
      const chDamp = 1.0 - Math.exp(-dt * 6.5);
      state.smoothChapter = lerp(state.smoothChapter, state.targetChapter, chDamp);

      const themeDamp = 1.0 - Math.exp(-dt * 5.2);
      state.themeMix = lerp(state.themeMix, state.targetThemeMix, themeDamp);

      const pDamp = 1.0 - Math.exp(-dt * 5.5);
      const pMul = state.reducedMotion ? 0.15 : 1.0;
      state.pointerX = lerp(state.pointerX, state.targetPointerX * pMul, pDamp);
      state.pointerY = lerp(state.pointerY, state.targetPointerY * pMul, pDamp);
      state.dragYaw = lerp(state.dragYaw, state.targetDragYaw, pDamp);
      state.dragPitch = lerp(state.dragPitch, state.targetDragPitch, pDamp);

      // Interpolate Strict Monochrome Palette
      const tm = state.themeMix;
      lerpColor(curColors.skyBottom,   PALETTE.dark.skyBottom,   PALETTE.light.skyBottom,   tm);
      lerpColor(curColors.skyTop,      PALETTE.dark.skyTop,      PALETTE.light.skyTop,      tm);
      lerpColor(curColors.bright,      PALETTE.dark.bright,      PALETTE.light.bright,      tm);
      lerpColor(curColors.platinum,    PALETTE.dark.platinum,    PALETTE.light.platinum,    tm);
      lerpColor(curColors.zinc,        PALETTE.dark.zinc,        PALETTE.light.zinc,        tm);
      lerpColor(curColors.smokedGlass, PALETTE.dark.smokedGlass, PALETTE.light.smokedGlass, tm);
      lerpColor(curColors.obsidian,    PALETTE.dark.obsidian,    PALETTE.light.obsidian,    tm);
      lerpColor(curColors.wirePrimary, PALETTE.dark.wirePrimary, PALETTE.light.wirePrimary, tm);
      lerpColor(curColors.wireMuted,   PALETTE.dark.wireMuted,   PALETTE.light.wireMuted,   tm);
      lerpColor(curColors.partBright,  PALETTE.dark.partBright,  PALETTE.light.partBright,  tm);
      lerpColor(curColors.partSoft,    PALETTE.dark.partSoft,    PALETTE.light.partSoft,    tm);

      // Camera Rig with +0.12 NDC Desktop Focal Shift for 240px Fixed Left Sidebar
      const aspect = state.width / Math.max(state.height, 1);
      const desktopNdcShift = state.width >= 960 ? 0.12 : 0.0;
      mat4Perspective(matProj, (46 * Math.PI) / 180, aspect, 0.15, 60.0, desktopNdcShift);

      const camRadius = 7.4;
      const yaw = state.dragYaw + state.pointerX * 0.20;
      const pitch = clamp(state.dragPitch - state.pointerY * 0.14, -0.75, 0.75);

      const lookY = Math.sin(state.smoothChapter * 0.65) * 0.10;
      camPos[0] = Math.sin(yaw) * Math.cos(pitch) * camRadius;
      camPos[1] = Math.sin(pitch) * camRadius + lookY;
      camPos[2] = Math.cos(yaw) * Math.cos(pitch) * camRadius;

      mat4LookAt(matView, camPos[0], camPos[1], camPos[2], 0, lookY, -1.0, 0, 1, 0);
      mat4Mul(matVP, matProj, matView);

      // Pass 1: Pure Architectural Black (#050506) / Alabaster (#F7F7F8) Studio Backdrop
      gl.clearColor(curColors.skyBottom[0], curColors.skyBottom[1], curColors.skyBottom[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.disable(gl.BLEND);

      gl.useProgram(backdropProg);
      gl.uniform1f(locBackdrop.uTime, state.time);
      gl.uniform1f(locBackdrop.uTheme, tm);
      gl.uniform1f(locBackdrop.uPulse, state.pulse);
      gl.uniform1f(locBackdrop.uChapter, state.smoothChapter);
      gl.uniform1f(locBackdrop.uShiftX, desktopNdcShift);
      gl.uniform2f(locBackdrop.uPointer, state.pointerX, state.pointerY);
      gl.uniform2f(locBackdrop.uResolution, state.width * state.dpr, state.height * state.dpr);
      gl.uniform3fv(locBackdrop.uSkyBottom, curColors.skyBottom);
      gl.uniform3fv(locBackdrop.uSkyTop, curColors.skyTop);

      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(locBackdrop.aPos);
      gl.vertexAttribPointer(locBackdrop.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(locBackdrop.aPos);

      buildSceneDrawCalls(state.time);

      // Pass 2: Volumetric Monochrome Point-Sprites (1,800 Bokeh + 4-Pointed Gemini Stars)
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      if (tm < 0.5) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      } else {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }

      gl.useProgram(particleProg);
      gl.uniformMatrix4fv(locPart.uVP, false, matVP);
      gl.uniform1f(locPart.uTime, state.time);
      gl.uniform1f(locPart.uDpr, state.dpr);
      gl.uniform1f(locPart.uWarp, state.warp);
      gl.uniform1f(locPart.uPulse, state.pulse);
      gl.uniform1f(locPart.uScroll, state.scrollProgress);
      gl.uniform1f(locPart.uTheme, tm);
      gl.uniform3fv(locPart.uPartBright, curColors.partBright);
      gl.uniform3fv(locPart.uPartSoft, curColors.partSoft);

      gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffers.posBuf);
      gl.enableVertexAttribArray(locPart.aPosition);
      gl.vertexAttribPointer(locPart.aPosition, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffers.seedBuf);
      gl.enableVertexAttribArray(locPart.aSeed);
      gl.vertexAttribPointer(locPart.aSeed, 4, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, particleBuffers.count);
      gl.disableVertexAttribArray(locPart.aPosition);
      gl.disableVertexAttribArray(locPart.aSeed);

      // Pass 3: Monochrome Crystal / Mercury / Smoked Liquid Glass Sculptures
      gl.useProgram(glassProg);
      gl.uniform3fv(locGlass.uCameraPos, camPos);
      gl.uniform1f(locGlass.uTime, state.time);
      gl.uniform1f(locGlass.uTheme, tm);
      gl.uniform1f(locGlass.uPulse, state.pulse);
      gl.uniform3fv(locGlass.uSkyColor, curColors.skyBottom);
      gl.uniform3fv(locGlass.uBright, curColors.bright);
      gl.uniform3fv(locGlass.uPlatinum, curColors.platinum);
      gl.uniform3fv(locGlass.uZinc, curColors.zinc);

      gl.enableVertexAttribArray(locGlass.aPosition);
      gl.enableVertexAttribArray(locGlass.aNormal);
      gl.enableVertexAttribArray(locGlass.aUv);

      gl.depthMask(true);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      for (let i = 0; i < drawQueue.length; i++) {
        const d = drawQueue[i];
        if (!d.opaque) continue;
        drawGlassMesh(d.mesh, d.model, d.colorA, d.colorB, d.alpha, d.mode);
      }

      gl.depthMask(false);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      for (let i = 0; i < drawQueue.length; i++) {
        const d = drawQueue[i];
        if (d.opaque) continue;
        drawGlassMesh(d.mesh, d.model, d.colorA, d.colorB, d.alpha, d.mode);
      }

      gl.disableVertexAttribArray(locGlass.aPosition);
      gl.disableVertexAttribArray(locGlass.aNormal);
      gl.disableVertexAttribArray(locGlass.aUv);

      // Pass 4: Razor-Thin Translucent Silver/Charcoal Wireframes & Neural Lattice
      gl.useProgram(lineProg);
      gl.uniform3fv(locLine.uCameraPos, camPos);
      gl.uniform1f(locLine.uTime, state.time);
      gl.uniform1f(locLine.uPulse, state.pulse);
      gl.uniform1f(locLine.uTheme, tm);
      gl.uniform3fv(locLine.uBright, curColors.bright);

      gl.depthMask(false);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.enableVertexAttribArray(locLine.aPosition);
      gl.enableVertexAttribArray(locLine.aLineParam);
      for (let i = 0; i < lineQueue.length; i++) {
        const l = lineQueue[i];
        drawLineSet(l.lines, l.model, l.color, l.alpha, l.flowSpeed);
      }
      gl.disableVertexAttribArray(locLine.aPosition);
      gl.disableVertexAttribArray(locLine.aLineParam);
      gl.depthMask(true);
    }

    requestAnimationFrame(render);
  }

  // --------------------------------------------------------------------------
  // 11. Graceful Monochrome Canvas2D Fallback (ONLY if WebGL returns null)
  // --------------------------------------------------------------------------
  function startCanvas2DFallback(canvas, state, refreshChapterStops, computeTargetChapter, particleCount) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rng = mulberry32(20080518);
    const stars = [];
    const count = Math.min(particleCount, 260);
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng(),
        y: rng(),
        z: 0.3 + rng() * 0.7,
        size: 1.2 + rng() * 2.6,
        gemini: rng() < 0.25,
        phase: rng() * Math.PI * 2,
        shade: rng()
      });
    }

    function resize2D() {
      state.width = Math.max(1, window.innerWidth || 1440);
      state.height = Math.max(1, window.innerHeight || 900);
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(state.width * state.dpr);
      canvas.height = Math.floor(state.height * state.dpr);
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      refreshChapterStops();
    }

    resize2D();
    window.addEventListener('resize', resize2D, { passive: true });

    let last = performance.now();
    function frame2D(now) {
      requestAnimationFrame(frame2D);
      const dt = Math.min(Math.max(0.001, (now - last) * 0.001), 0.05);
      last = now;
      state.fps = lerp(state.fps, clamp(1 / dt, 1, 144), 0.1);
      state.time += dt * (state.reducedMotion ? 0.1 : 1.0);
      state.pulse *= Math.exp(-dt * 2.4);
      state.themeMix = lerp(state.themeMix, state.targetThemeMix, 1 - Math.exp(-dt * 5));
      state.smoothChapter = lerp(state.smoothChapter, computeTargetChapter(), 1 - Math.exp(-dt * 6));

      const w = state.width;
      const h = state.height;
      const isLight = state.themeMix > 0.5;

      ctx.fillStyle = isLight ? '#F7F7F8' : '#050506';
      ctx.fillRect(0, 0, w, h);

      const desktopShift = w >= 960 ? w * 0.06 : 0;
      const cx = (w >= 960 && state.smoothChapter < 0.7 ? w * 0.68 : w * 0.5) + desktopShift;
      const cy = h * 0.5;
      const baseR = Math.min(w, h) * 0.24;
      ctx.save();
      ctx.translate(cx, cy);
      for (let r = 0; r < 3; r++) {
        ctx.save();
        ctx.rotate(state.time * (0.14 + r * 0.07) * (r % 2 === 0 ? 1 : -1) + state.dragYaw);
        ctx.scale(1, 0.42 + r * 0.16);
        ctx.beginPath();
        ctx.arc(0, 0, baseR * (0.72 + r * 0.25), 0, Math.PI * 2);
        ctx.strokeStyle = isLight
          ? 'rgba(24, 24, 27, 0.24)'
          : 'rgba(255, 255, 255, 0.26)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const sx = ((s.x + state.time * 0.008 * s.z) % 1) * w;
        const sy = ((s.y - state.scrollProgress * 0.25 * s.z + 1) % 1) * h;
        const tw = 0.5 + 0.5 * Math.sin(state.time * 2.1 + s.phase);
        const col = isLight
          ? (s.shade > 0.5 ? '#18181B' : '#71717A')
          : (s.shade > 0.5 ? '#FFFFFF' : '#D4D4D8');

        ctx.globalAlpha = (0.24 + 0.52 * tw + state.pulse * 0.18) * s.z;
        ctx.fillStyle = col;
        if (s.gemini) {
          const r = s.size * (2.1 + tw * 1.0);
          ctx.beginPath();
          ctx.moveTo(sx, sy - r);
          ctx.quadraticCurveTo(sx, sy, sx + r, sy);
          ctx.quadraticCurveTo(sx, sy, sx, sy + r);
          ctx.quadraticCurveTo(sx, sy, sx - r, sy);
          ctx.quadraticCurveTo(sx, sy, sx, sy - r);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, s.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame2D);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVDGBScene, { once: true });
  } else {
    initVDGBScene();
  }
})();
