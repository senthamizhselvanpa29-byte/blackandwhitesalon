const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

/* ------------------------------------------------------------------------
     Silver-halide monochrome film grain generator (cached offscreen canvas)
     ------------------------------------------------------------------------ */
export function createGrainCanvas(size) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.floor(Math.random() * 255);
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function drawBackdrop(ctx, w, h, light, grain, frameCount) {
  ctx.save();
  // Base studio cyclorama gradient
  const cx = w * 0.5;
  const cy = h * 0.46;
  const maxR = Math.hypot(w, h) * 0.62;
  const grad = ctx.createRadialGradient(cx, cy, maxR * 0.04, cx, cy, maxR);
  if (light) {
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.45, "#f2f2f2");
    grad.addColorStop(0.82, "#e3e3e3");
    grad.addColorStop(1, "#d0d0d0");
  } else {
    grad.addColorStop(0, "#232323");
    grad.addColorStop(0.42, "#121212");
    grad.addColorStop(0.78, "#080808");
    grad.addColorStop(1, "#030303");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle film grain overlay shifted every 2 frames
  if (grain) {
    const ox = ((frameCount * 37) % grain.width) | 0;
    const oy = ((frameCount * 53) % grain.height) | 0;
    ctx.globalAlpha = light ? 0.028 : 0.042;
    ctx.globalCompositeOperation = light ? "multiply" : "screen";
    const pattern = ctx.createPattern(grain, "repeat");
    if (pattern) {
      ctx.translate(-ox, -oy);
      ctx.fillStyle = pattern;
      ctx.fillRect(ox, oy, w, h);
    }
  }
  ctx.restore();
}

export function createChairEngine() {
  // 3D helper functions
  const rotY = (v, a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
  };
  const rotX = (v, a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const norm = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // Studio light rigs (key front-top-left, rim back-right)
  const keyLight = norm([-0.48, 0.72, 0.56]);
  const rimLight = norm([0.65, 0.48, -0.62]);
  const viewDir = [0, 0, 1];

  function shadeMono(normal, material, lightMode) {
    let n = norm(normal);
    // Ensure double-sided normals face camera so no winding patch turns dark
    if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
    const ndl1 = Math.max(0, dot(n, keyLight));
    const ndl2 = Math.max(0, dot(n, rimLight));
    const h1 = norm([keyLight[0] + viewDir[0], keyLight[1] + viewDir[1], keyLight[2] + viewDir[2]]);
    const h2 = norm([rimLight[0] + viewDir[0], rimLight[1] + viewDir[1], rimLight[2] + viewDir[2]]);
    const spec1 = Math.pow(Math.max(0, dot(n, h1)), material.shine);
    const spec2 = Math.pow(Math.max(0, dot(n, h2)), material.shine * 0.75);

    let lum =
      material.base +
      ndl1 * material.diff +
      ndl2 * material.rim +
      spec1 * material.spec +
      spec2 * material.spec * 0.65;

    // Subtle studio lift in light mode so dark leather retains rich visible creases
    if (lightMode && material.kind === "leather") {
      lum = lum * 0.92 + 0.04;
    }
    const v = clamp(Math.round(lum * 255), 0, 255);
    return `rgb(${v},${v},${v})`;
  }

  const MAT_CHROME = { kind: "chrome", base: 0.14, diff: 0.42, rim: 0.34, spec: 0.85, shine: 42 };
  const MAT_STEEL = { kind: "steel", base: 0.1, diff: 0.34, rim: 0.22, spec: 0.58, shine: 26 };
  const MAT_LEATHER = { kind: "leather", base: 0.055, diff: 0.155, rim: 0.17, spec: 0.34, shine: 16 };
  const MAT_LEATHER_LIGHT = {
    kind: "leather",
    base: 0.095,
    diff: 0.21,
    rim: 0.22,
    spec: 0.42,
    shine: 22,
  };
  const MAT_RUBBER = { kind: "rubber", base: 0.04, diff: 0.09, rim: 0.06, spec: 0.08, shine: 6 };
  const MAT_SHELL = { kind: "shell", base: 0.08, diff: 0.24, rim: 0.3, spec: 0.65, shine: 32 };

  // Build reusable quad mesh face list
  function addBox(faces, cx, cy, cz, sx, sy, sz, mat, localTransform) {
    const hx = sx * 0.5;
    const hy = sy * 0.5;
    const hz = sz * 0.5;
    const pts = [
      [-hx, -hy, -hz],
      [hx, -hy, -hz],
      [hx, hy, -hz],
      [-hx, hy, -hz],
      [-hx, -hy, hz],
      [hx, -hy, hz],
      [hx, hy, hz],
      [-hx, hy, hz],
    ].map((p) => {
      let v = [p[0] + cx, p[1] + cy, p[2] + cz];
      return localTransform ? localTransform(v) : v;
    });
    const idxs = [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [0, 4, 7, 3],
      [1, 2, 6, 5],
    ];
    for (const q of idxs) {
      faces.push({ pts: q.map((i) => pts[i]), mat });
    }
  }

  function addCylinder(
    faces,
    rBottom,
    rTop,
    y0,
    y1,
    segs,
    mat,
    localTransform,
    capBottom = true,
    capTop = true,
  ) {
    const ring0 = [];
    const ring1 = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const p0 = [Math.cos(a) * rBottom, y0, Math.sin(a) * rBottom];
      const p1 = [Math.cos(a) * rTop, y1, Math.sin(a) * rTop];
      ring0.push(localTransform ? localTransform(p0) : p0);
      ring1.push(localTransform ? localTransform(p1) : p1);
    }
    for (let i = 0; i < segs; i++) {
      const n = (i + 1) % segs;
      faces.push({ pts: [ring0[i], ring0[n], ring1[n], ring1[i]], mat });
    }
    if (capTop) {
      const center = localTransform ? localTransform([0, y1, 0]) : [0, y1, 0];
      for (let i = 0; i < segs; i++) {
        const n = (i + 1) % segs;
        faces.push({ pts: [ring1[i], ring1[n], center], mat });
      }
    }
    if (capBottom) {
      const center = localTransform ? localTransform([0, y0, 0]) : [0, y0, 0];
      for (let i = 0; i < segs; i++) {
        const n = (i + 1) % segs;
        faces.push({ pts: [ring0[n], ring0[i], center], mat });
      }
    }
  }

  function addTube(faces, points, r, segs, mat, localTransform) {
    const rings = [];
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      const tangent = norm(sub(next, prev));
      const up = Math.abs(tangent[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const side = norm(cross(tangent, up));
      const binorm = norm(cross(side, tangent));
      const ring = [];
      for (let j = 0; j < segs; j++) {
        const a = (j / segs) * Math.PI * 2;
        const ox = (side[0] * Math.cos(a) + binorm[0] * Math.sin(a)) * r;
        const oy = (side[1] * Math.cos(a) + binorm[1] * Math.sin(a)) * r;
        const oz = (side[2] * Math.cos(a) + binorm[2] * Math.sin(a)) * r;
        const v = [p[0] + ox, p[1] + oy, p[2] + oz];
        ring.push(localTransform ? localTransform(v) : v);
      }
      rings.push(ring);
    }
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < segs; j++) {
        const n = (j + 1) % segs;
        faces.push({ pts: [rings[i][j], rings[i][n], rings[i + 1][n], rings[i + 1][j]], mat });
      }
    }
    // End caps
    const startC = localTransform ? localTransform(points[0]) : points[0];
    const endC = localTransform ? localTransform(points[points.length - 1]) : points[points.length - 1];
    for (let j = 0; j < segs; j++) {
      const n = (j + 1) % segs;
      faces.push({ pts: [rings[0][n], rings[0][j], startC], mat });
      faces.push({ pts: [rings[rings.length - 1][j], rings[rings.length - 1][n], endC], mat });
    }
  }

  // Build rounded superellipse cushion
  function addRoundedCushion(faces, rx, ry, rz, mat, localTransform) {
    const rings = 5;
    const segs = 16;
    const grid = [];
    for (let r = 0; r <= rings; r++) {
      const v = (r / rings) * Math.PI - Math.PI * 0.5;
      // Superellipse crown rounding
      const yS = Math.sign(Math.sin(v)) * Math.pow(Math.abs(Math.sin(v)), 0.52);
      const rad = Math.pow(Math.cos(v), 0.42);
      const ring = [];
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const px = Math.sign(ca) * Math.pow(Math.abs(ca), 0.65) * rx * rad;
        const pz = Math.sign(sa) * Math.pow(Math.abs(sa), 0.65) * rz * rad;
        const py = yS * ry;
        ring.push(localTransform ? localTransform([px, py, pz]) : [px, py, pz]);
      }
      grid.push(ring);
    }
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < segs; s++) {
        const n = (s + 1) % segs;
        faces.push({ pts: [grid[r][s], grid[r][n], grid[r + 1][n], grid[r + 1][s]], mat });
      }
    }
  }

  function buildChairFaces(wheelAngle, tiltInertia) {
    const faces = [];

    // Inertial rock on upper body when rolling to a stop
    const upperTilt = (v) => {
      const shifted = [v[0], v[1] - 0.55, v[2]];
      const tilted = rotX(shifted, tiltInertia);
      return [tilted[0], tilted[1] + 0.55, tilted[2]];
    };

    // --- 1. Rolling 5-Star Brushed Chrome Base + Dual-Wheel Casters ---
    const casterCenters = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      // Sculpted curved chrome spoke leg
      const legPts = [
        [cos * 0.08, 0.22, sin * 0.08],
        [cos * 0.28, 0.19, sin * 0.28],
        [cos * 0.56, 0.135, sin * 0.56],
        [cos * 0.72, 0.115, sin * 0.72],
      ];
      addTube(faces, legPts, 0.036, 8, MAT_CHROME);

      // Caster swivel fork yoke + twin rubber wheels
      const wx = cos * 0.72;
      const wz = sin * 0.72;
      casterCenters.push([wx, wz]);

      // Vertical caster pin
      addCylinder(
        faces,
        0.022,
        0.022,
        0.065,
        0.125,
        6,
        MAT_STEEL,
        (p) => [p[0] + wx, p[1], p[2] + wz],
        false,
        true,
      );

      // Twin rolling rubber wheels aligned to travel axis
      for (const side of [-0.028, 0.028]) {
        addCylinder(faces, 0.056, 0.056, -0.018, 0.018, 10, MAT_RUBBER, (p) => {
          const spun = rotY(p, wheelAngle);
          const upright = rotX(spun, Math.PI * 0.5);
          return [upright[0] + wx, upright[1] + 0.056, upright[2] + wz + side];
        });
        // Chrome wheel hubcap
        addCylinder(faces, 0.024, 0.024, -0.021, 0.021, 6, MAT_CHROME, (p) => {
          const upright = rotX(p, Math.PI * 0.5);
          return [upright[0] + wx, upright[1] + 0.056, upright[2] + wz + side];
        });
      }
    }

    // Central chrome hub bell
    addCylinder(faces, 0.145, 0.115, 0.16, 0.29, 14, MAT_CHROME);
    // Black hydraulic rubber seal collar
    addCylinder(faces, 0.095, 0.095, 0.29, 0.34, 12, MAT_RUBBER);
    // Telescoping main hydraulic chrome column
    addCylinder(faces, 0.068, 0.068, 0.34, 0.64, 14, MAT_CHROME);
    // Upper piston chrome sleeve
    addCylinder(faces, 0.088, 0.088, 0.64, 0.72, 12, MAT_STEEL);

    // Rear hydraulic foot-pump lever & ribbed black pedal
    const pedalPts = [
      [0.05, 0.26, -0.08],
      [0.14, 0.24, -0.34],
      [0.16, 0.22, -0.58],
    ];
    addTube(faces, pedalPts, 0.022, 6, MAT_CHROME);
    addBox(faces, 0.16, 0.22, -0.62, 0.14, 0.03, 0.085, MAT_RUBBER);

    // --- 2. Under-Seat Steel Chassis ---
    addBox(faces, 0, 0.74, -0.02, 0.44, 0.05, 0.42, MAT_STEEL, upperTilt);

    // --- 3. Sculpted Rounded Leather Seat Cushion ---
    addRoundedCushion(faces, 0.5, 0.125, 0.48, MAT_LEATHER, (p) =>
      upperTilt([p[0], p[1] + 0.85, p[2] + 0.02]),
    );
    // Subtle top contrast seat welt ring
    addRoundedCushion(faces, 0.48, 0.024, 0.46, MAT_LEATHER_LIGHT, (p) =>
      upperTilt([p[0], p[1] + 0.94, p[2] + 0.02]),
    );

    // --- 4. Reclined Sculpted Backrest with 5 Vertical Tufted Pleats ---
    const backTransform = (p) => {
      const reclined = rotX(p, -0.22); // 12.6 deg recline backward
      return upperTilt([reclined[0], reclined[1] + 1.38, reclined[2] - 0.36]);
    };

    // Glossy contoured outer back shell (visible when chair swivels 180°)
    addRoundedCushion(faces, 0.48, 0.52, 0.085, MAT_SHELL, (p) =>
      backTransform([p[0], p[1], p[2] - 0.085]),
    );
    // Chrome outer trim frame around backrest shell
    const framePts = [];
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      framePts.push([Math.cos(a) * 0.465, Math.sin(a) * 0.5, -0.075]);
    }
    addTube(faces, framePts, 0.026, 6, MAT_CHROME, backTransform);

    // 5 rich vertical pleated leather tufts on the front face
    for (let t = -2; t <= 2; t++) {
      const px = t * 0.165;
      const hScale = 1 - Math.abs(t) * 0.06;
      addRoundedCushion(
        faces,
        0.095,
        0.46 * hScale,
        0.09,
        Math.abs(t) % 2 === 0 ? MAT_LEATHER_LIGHT : MAT_LEATHER,
        (p) => backTransform([p[0] + px, p[1], p[2] + 0.015]),
      );
    }

    // Twin chrome headrest rods
    for (const rx of [-0.14, 0.14]) {
      addCylinder(faces, 0.022, 0.022, 0.46, 0.72, 8, MAT_CHROME, (p) =>
        backTransform([p[0] + rx, p[1], p[2] - 0.05]),
      );
    }
    // Cylindrical contoured leather headrest pillow
    addRoundedCushion(faces, 0.28, 0.135, 0.105, MAT_LEATHER_LIGHT, (p) =>
      backTransform([p[0], p[1] + 0.78, p[2] - 0.02]),
    );

    // --- 5. Swept Tubular Chrome Armrests & Padded Leather Caps ---
    for (const side of [-1, 1]) {
      const ax = side * 0.55;
      const armPts = [
        [side * 0.44, 0.76, -0.06],
        [ax, 0.8, -0.1],
        [ax, 1.06, -0.16],
        [ax, 1.15, 0.02],
        [ax, 1.15, 0.3],
        [ax * 0.94, 1.08, 0.39],
        [side * 0.45, 0.82, 0.28],
      ];
      addTube(faces, armPts, 0.032, 8, MAT_CHROME, upperTilt);
      // Upholstered leather arm pad cap
      addRoundedCushion(faces, 0.072, 0.038, 0.24, MAT_LEATHER_LIGHT, (p) =>
        upperTilt([p[0] + ax, p[1] + 1.175, p[2] + 0.11]),
      );
    }

    // --- 6. Forward Steel Footrest Frame & Ribbed Plate ---
    for (const side of [-1, 1]) {
      const fpPts = [
        [side * 0.24, 0.73, 0.36],
        [side * 0.28, 0.52, 0.56],
        [side * 0.29, 0.34, 0.68],
      ];
      addTube(faces, fpPts, 0.022, 6, MAT_CHROME, upperTilt);
    }
    // Footplate bar & brushed ribbed platform
    addBox(faces, 0, 0.33, 0.7, 0.68, 0.034, 0.22, MAT_STEEL, upperTilt);
    for (let r = -0.06; r <= 0.06; r += 0.06) {
      addBox(faces, 0, 0.352, 0.7 + r, 0.6, 0.014, 0.025, MAT_RUBBER, upperTilt);
    }

    return { faces, casterCenters };
  }

  function reset() {}

  function render(ctx, w, h, p, time, light, grain, frameCount) {
    drawBackdrop(ctx, w, h, light, grain, frameCount);

    // Subtle seamless studio floor horizon gradient
    const floorY = h * 0.665;
    ctx.save();
    const fg = ctx.createLinearGradient(0, floorY - 12, 0, h);
    if (light) {
      fg.addColorStop(0, "rgba(0,0,0,0.08)");
      fg.addColorStop(0.28, "rgba(0,0,0,0.03)");
      fg.addColorStop(1, "rgba(0,0,0,0)");
    } else {
      fg.addColorStop(0, "rgba(255,255,255,0.065)");
      fg.addColorStop(0.25, "rgba(255,255,255,0.018)");
      fg.addColorStop(1, "rgba(0,0,0,0.28)");
    }
    ctx.fillStyle = fg;
    ctx.fillRect(0, floorY, w, h - floorY);

    // Thin razor horizon rule
    ctx.strokeStyle = light ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(w, floorY);
    ctx.stroke();
    ctx.restore();

    // Choreography: Roll in from left (0..0.32), swivel 360° (0.32..0.86), settle hero 3/4 (0.86..1.0)
    const rollP = easeOutCubic(clamp(p / 0.34, 0, 1));
    const worldX = lerp(-Math.max(w * 0.48, 360), 0, rollP);
    const travelDist = (worldX + Math.max(w * 0.48, 360)) * 0.018;
    const wheelAngle = travelDist * 1.85;

    // Subtle braking inertia rock as the rolling chair slows into spotlight
    const brakeWindow = smoothstep(0.18, 0.31, p) * (1 - smoothstep(0.31, 0.48, p));
    const tiltInertia = brakeWindow * 0.048 * Math.sin(clamp((p - 0.18) / 0.3, 0, 1) * Math.PI * 2);

    // Swivel yaw rotation
    let yaw = -0.68; // rolls in angled slightly facing viewer
    if (p > 0.24) {
      const swivelT = easeInOutCubic(clamp((p - 0.24) / 0.64, 0, 1));
      yaw = -0.68 + swivelT * (Math.PI * 2 + 0.18); // majestic full 360° ending at iconic 3/4
    }
    // Subtle micro breathe after settle
    if (p >= 0.88) {
      yaw += Math.sin((p - 0.88) * 14) * 0.015;
    }

    const pitch = 0.25; // slight elevated studio camera angle
    const scale = Math.min(w * 0.32, h * 0.22, 210);
    const focal = 6.2;
    const originX = w * 0.5 + worldX;
    const originY = floorY - scale * 0.02;

    const { faces, casterCenters } = buildChairFaces(wheelAngle, tiltInertia);

    // Soft studio floor ambient occlusion shadow directly beneath chair
    ctx.save();
    const shadowScaleX = scale * 1.05;
    const shadowScaleY = scale * 0.25;
    const sg = ctx.createRadialGradient(
      originX,
      floorY + 2,
      scale * 0.08,
      originX,
      floorY + 2,
      shadowScaleX,
    );
    sg.addColorStop(0, light ? "rgba(0,0,0,0.34)" : "rgba(0,0,0,0.78)");
    sg.addColorStop(0.55, light ? "rgba(0,0,0,0.14)" : "rgba(0,0,0,0.38)");
    sg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(originX, floorY + 2, shadowScaleX, shadowScaleY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Individual soft contact shadows under each of the 5 rolling casters
    for (const [wx, wz] of casterCenters) {
      const rv = rotX(rotY([wx, 0, wz], yaw), pitch);
      const persp = focal / (focal - rv[2]);
      const sx = originX + rv[0] * scale * persp;
      const sy = originY - rv[1] * scale * persp;
      ctx.fillStyle = light ? "rgba(0,0,0,0.36)" : "rgba(0,0,0,0.8)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, scale * 0.095 * persp, scale * 0.036 * persp, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Transform & depth-sort all 3D faces
    const projected = [];
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      const tPts = f.pts.map((pt) => rotX(rotY(pt, yaw), pitch));
      // Compute face normal in camera space
      const e1 = sub(tPts[1], tPts[0]);
      const e2 = sub(tPts[2], tPts[0]);
      const n = cross(e1, e2);

      // Average depth
      let zSum = 0;
      for (let k = 0; k < tPts.length; k++) zSum += tPts[k][2];
      const avgZ = zSum / tPts.length;

      const screenPts = tPts.map((v) => {
        const persp = focal / (focal - v[2]);
        return [originX + v[0] * scale * persp, originY - v[1] * scale * persp];
      });

      projected.push({
        screenPts,
        avgZ,
        normal: n,
        mat: f.mat,
      });
    }

    // Painter's algorithm (far to near)
    projected.sort((a, b) => a.avgZ - b.avgZ);

    // Draw monochrome studio-shaded 3D geometry
    for (let i = 0; i < projected.length; i++) {
      const f = projected[i];
      const fill = shadeMono(f.normal, f.mat, light);
      ctx.beginPath();
      ctx.moveTo(f.screenPts[0][0], f.screenPts[0][1]);
      for (let k = 1; k < f.screenPts.length; k++) {
        ctx.lineTo(f.screenPts[k][0], f.screenPts[k][1]);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      // Hairline same-color stroke prevents subpixel seams
      ctx.strokeStyle = fill;
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }
  }

  return {
    id: "chair",
    name: "Rolling Chair",
    exitStyle: "shutter",
    reset,
    render,
  };
}
