// Twin Lanterns scenes: four hand-crafted illustrations, drawn entirely in
// code (canvas paths + gradients, no images). Each scene renders twice —
// `alt=false` is the original picture, `alt=true` is its twin with the
// level's differences applied: a missing object, a colour change, a moved
// item, an extra detail, a size change. The `diffs` list gives each
// difference's centre + radius in scene coordinates (572x452) for hit-testing
// and for the ring markers drawn on BOTH pictures when found.

export const SCENE_W = 572;
export const SCENE_H = 452;

// Deterministic speckle so both twins share identical texture.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function rr(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x0, y0, x1, y1, col, w = 2) {
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function lantern(c, x, y, s, body, glow = true) {
  if (glow) {
    const g = c.createRadialGradient(x, y, 2, x, y, 34 * s);
    g.addColorStop(0, 'rgba(255,196,96,0.55)');
    g.addColorStop(1, 'rgba(255,196,96,0)');
    circ(c, x, y, 34 * s, g);
  }
  ell(c, x, y, 11 * s, 14 * s, body);
  ell(c, x, y, 5.5 * s, 13 * s, 'rgba(255,240,200,0.55)');
  rr(c, x - 6 * s, y - 17 * s, 12 * s, 5 * s, 2, '#5b3a24');
  rr(c, x - 6 * s, y + 12 * s, 12 * s, 5 * s, 2, '#5b3a24');
  line(c, x, y + 17 * s, x, y + 26 * s, '#c94f38', 2.4 * s);
}
function stars(c, seed, n, ymax = 240) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * SCENE_W, y = r() * ymax, s = 0.7 + r() * 1.7;
    circ(c, x, y, s, `rgba(255,246,214,${0.35 + r() * 0.6})`);
  }
}
function pine(c, x, y, s, col = '#1d4636') {
  rr(c, x - 3 * s, y - 14 * s, 6 * s, 16 * s, 2, '#4a3220');
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * s, top = y - (66 - i * 18) * s;
    poly(c, [[x - w / 2, top + 30 * s], [x + w / 2, top + 30 * s], [x, top]], col);
  }
}
function cloud(c, x, y, s, col) {
  ell(c, x, y, 34 * s, 13 * s, col);
  ell(c, x - 22 * s, y + 4 * s, 22 * s, 10 * s, col);
  ell(c, x + 24 * s, y + 4 * s, 24 * s, 11 * s, col);
  ell(c, x + 2 * s, y - 9 * s, 22 * s, 12 * s, col);
}
function gull(c, x, y, s, col = '#33415e') {
  c.beginPath();
  c.moveTo(x - 14 * s, y);
  c.quadraticCurveTo(x - 6 * s, y - 9 * s, x, y);
  c.quadraticCurveTo(x + 6 * s, y - 9 * s, x + 14 * s, y);
  c.strokeStyle = col; c.lineWidth = 2.4 * s; c.lineCap = 'round'; c.stroke();
}
function house(c, x, y, w, h, wall, roof, lit = '#ffd98a') {
  rr(c, x, y, w, h, 3, wall);
  poly(c, [[x - 6, y + 2], [x + w + 6, y + 2], [x + w / 2, y - h * 0.55]], roof);
  rr(c, x + w * 0.14, y + h * 0.3, w * 0.22, h * 0.28, 2, lit);
  rr(c, x + w * 0.62, y + h * 0.3, w * 0.22, h * 0.28, 2, lit);
  rr(c, x + w * 0.4, y + h * 0.55, w * 0.2, h * 0.45, 3, '#5b3a24');
}

// ---------------------------------------------------------------- Level 1
function drawHarbor(c, alt) {
  c.fillStyle = grad(c, 0, 0, 0, 300, [[0, '#7fb2dd'], [0.55, '#f6c98b'], [1, '#ffb27d']]);
  c.fillRect(0, 0, SCENE_W, 300);
  // Sun — difference: smaller and paler in the twin.
  const sunR = alt ? 23 : 34;
  const sg = c.createRadialGradient(452, 78, 4, 452, 78, 86);
  sg.addColorStop(0, 'rgba(255,214,120,0.8)'); sg.addColorStop(1, 'rgba(255,214,120,0)');
  circ(c, 452, 78, 86, sg);
  circ(c, 452, 78, sunR, alt ? '#f2d8a0' : '#ffd166');
  circ(c, 452, 78, sunR * 0.78, alt ? '#f7e3b4' : '#ffe29a');
  cloud(c, 110, 58, 1, 'rgba(255,244,224,0.9)');
  cloud(c, 300, 42, 0.75, 'rgba(255,238,214,0.85)');
  cloud(c, 520, 130, 0.6, 'rgba(255,240,220,0.8)');
  // Gulls — difference: the big gull is missing in the twin.
  if (!alt) gull(c, 132, 96, 1.25);
  gull(c, 196, 70, 0.8); gull(c, 356, 108, 0.9); gull(c, 84, 140, 0.65);
  // Distant headland + shore houses.
  poly(c, [[0, 268], [90, 214], [190, 244], [260, 268]], '#6d7fa8');
  poly(c, [[330, 268], [430, 226], [572, 258], [572, 268]], '#7d8cb2');
  house(c, 26, 226, 52, 44, '#f3e2c2', '#b4552f');
  house(c, 88, 238, 42, 34, '#e8d3ae', '#8c4a3a');
  // Sea.
  c.fillStyle = grad(c, 0, 268, 0, 452, [[0, '#4f86b8'], [0.5, '#35648f'], [1, '#274e73']]);
  c.fillRect(0, 268, SCENE_W, 184);
  const r = rng(11);
  for (let i = 0; i < 90; i++) {
    const x = r() * SCENE_W, y = 276 + r() * 130, w = 8 + r() * 26;
    line(c, x, y, x + w, y, `rgba(255,226,170,${0.12 + r() * 0.3})`, 2);
  }
  // Sun path on the water.
  for (let i = 0; i < 14; i++) {
    const y = 278 + i * 9, w = 16 + i * 4;
    line(c, 452 - w / 2 + (i % 2 ? 6 : -6), y, 452 + w / 2, y, 'rgba(255,205,110,0.55)', 3);
  }
  // Sandy shore the harbour houses stand on (drawn over the water's edge).
  poly(c, [[0, 296], [0, 266], [146, 262], [198, 296]], '#e6c491');
  poly(c, [[0, 296], [198, 296], [172, 308], [0, 308]], '#d9b47e');
  pine(c, 156, 276, 0.62, '#3a6e52');
  // Lighthouse on rocks — difference: its lamp is dark in the twin.
  poly(c, [[468, 452], [492, 330], [540, 318], [572, 380], [572, 452]], '#5d5a6e');
  poly(c, [[492, 330], [540, 318], [556, 360], [500, 372]], '#6e6a80');
  poly(c, [[502, 330], [530, 330], [526, 196], [506, 196]], '#f4ead8');
  poly(c, [[504, 292], [528, 292], [527, 262], [505, 262]], '#c94f38');
  poly(c, [[506, 232], [526, 232], [526, 208], [506, 208]], '#c94f38');
  rr(c, 500, 178, 32, 22, 3, '#3c405a');
  if (!alt) {
    const lg = c.createRadialGradient(516, 189, 2, 516, 189, 58);
    lg.addColorStop(0, 'rgba(255,226,140,0.95)'); lg.addColorStop(1, 'rgba(255,226,140,0)');
    circ(c, 516, 189, 58, lg);
    circ(c, 516, 189, 8, '#ffe9a8');
    poly(c, [[516, 189], [392, 158], [392, 220]], 'rgba(255,226,140,0.20)');
  } else {
    circ(c, 516, 189, 8, '#59617c');
  }
  poly(c, [[496, 180], [536, 180], [516, 158]], '#333856');
  // Big sailboat — difference: red sail becomes teal in the twin.
  line(c, 212, 318, 212, 196, '#5b3a24', 4);
  poly(c, [[218, 202], [218, 306], [272, 306]], alt ? '#1f8a8c' : '#d94f3d');
  poly(c, [[206, 214], [206, 306], [164, 306]], '#f7ecd4');
  poly(c, [[160, 318], [276, 318], [256, 344], [182, 344]], '#7a4a2a');
  rr(c, 160, 312, 116, 9, 4, '#96603a');
  lantern(c, 212, 188, 0.75, '#ff9d5c');
  ell(c, 218, 356, 62, 7, 'rgba(20,40,70,0.35)');
  // Small boat.
  line(c, 356, 336, 356, 272, '#5b3a24', 3);
  poly(c, [[361, 278], [361, 330], [392, 330]], '#f2d492');
  poly(c, [[322, 336], [396, 336], [382, 354], [336, 354]], '#5d6e8c');
  // Dock foreground.
  poly(c, [[0, 452], [0, 404], [330, 388], [420, 452]], '#8a5f3c');
  for (let i = 0; i < 7; i++) line(c, 0, 410 + i * 7, 340 - i * 6, 396 + i * 8, 'rgba(70,44,24,0.5)', 2);
  for (let i = 0; i < 6; i++) rr(c, 18 + i * 56, 392 + (i % 2) * 4, 9, 34, 3, '#6e4a2e');
  // Barrels — difference: one barrel is missing in the twin.
  const barrel = (x, y) => {
    rr(c, x - 15, y - 20, 30, 40, 8, '#9a6a40');
    line(c, x - 15, y - 8, x + 15, y - 8, '#5f3f24', 3);
    line(c, x - 15, y + 8, x + 15, y + 8, '#5f3f24', 3);
    ell(c, x, y - 20, 15, 5, '#b98352');
  };
  barrel(58, 398);
  if (!alt) barrel(96, 392);
  rr(c, 140, 380, 38, 32, 3, '#a9764a');
  line(c, 140, 380, 178, 412, '#7c5636', 3); line(c, 178, 380, 140, 412, '#7c5636', 3);
  // Lantern posts along the dock.
  for (const x of [238, 316]) {
    line(c, x, 404, x, 344, '#4a3220', 5);
    lantern(c, x, 332, 0.9, '#ffb35c');
  }
  // Cat silhouette watching the boats.
  ell(c, 292, 398, 13, 9, '#2c3049');
  circ(c, 303, 390, 7, '#2c3049');
  poly(c, [[298, 386], [300, 378], [304, 385]], '#2c3049');
  poly(c, [[305, 385], [309, 378], [310, 386]], '#2c3049');
  c.beginPath(); c.moveTo(280, 400); c.quadraticCurveTo(266, 392, 270, 378);
  c.strokeStyle = '#2c3049'; c.lineWidth = 4; c.stroke();
}

// ---------------------------------------------------------------- Level 2
function drawMarket(c, alt) {
  c.fillStyle = grad(c, 0, 0, 0, 452, [[0, '#3b3a6e'], [0.55, '#7a4a72'], [1, '#c97a5a']]);
  c.fillRect(0, 0, SCENE_W, SCENE_H);
  stars(c, 23, 60, 150);
  circ(c, 512, 54, 22, '#f6ead0'); circ(c, 502, 48, 19, '#4a4276');
  // Rooftops behind.
  poly(c, [[0, 150], [70, 104], [140, 150]], '#2e2c52');
  poly(c, [[120, 150], [210, 96], [300, 150]], '#35325c');
  poly(c, [[400, 150], [490, 100], [572, 150]], '#2e2c52');
  const win = (x, y) => rr(c, x, y, 13, 17, 2, '#ffd98a');
  win(52, 126); win(196, 120); win(470, 124); win(516, 132); win(150, 132);
  // Shop-house facades behind the stalls, windows glowing.
  for (const [fx, fw, col] of [[6, 150, '#4a3a63'], [166, 120, '#54406b'], [296, 130, '#463763'], [436, 130, '#54406b']]) {
    rr(c, fx, 168, fw, 96, 4, col);
    for (let wy = 0; wy < 2; wy++) {
      for (let wx = 0; wx < Math.floor(fw / 38); wx++) {
        rr(c, fx + 14 + wx * 38, 182 + wy * 38, 16, 22, 3, (wx + wy) % 2 ? '#ffd98a' : '#8a7ab0');
      }
    }
  }
  // Bunting across the top — difference: one flag changes colour.
  const flagCols = ['#e4572e', '#f2b134', '#2a9d8f', '#e76f9a', '#f2b134', '#2a9d8f', '#e4572e', '#e76f9a'];
  c.beginPath(); c.moveTo(-6, 34); c.quadraticCurveTo(286, 92, 578, 30);
  c.strokeStyle = 'rgba(30,24,50,0.8)'; c.lineWidth = 2.5; c.stroke();
  for (let i = 0; i < 8; i++) {
    const t = 0.08 + i * 0.12;
    const x = -6 + 584 * t, y = 34 + (92 - 34) * 2 * t * (1 - t) + (30 - 34) * t * t + 6;
    let col = flagCols[i];
    if (alt && i === 3) col = '#3d7bd9'; // the changed flag
    poly(c, [[x - 13, y], [x + 13, y], [x, y + 26]], col);
  }
  // Hanging lantern string — difference: centre lantern turns blue.
  c.beginPath(); c.moveTo(30, 108); c.quadraticCurveTo(286, 158, 542, 104);
  c.strokeStyle = 'rgba(30,24,50,0.8)'; c.lineWidth = 2.5; c.stroke();
  const lanternCols = ['#ff9d5c', '#e76f9a', '#ffb35c', '#2a9d8f', '#ff9d5c'];
  for (let i = 0; i < 5; i++) {
    const x = 84 + i * 101, y = 128 + Math.sin(i * 1.4) * 6 + (i === 2 ? 12 : 0);
    let col = lanternCols[i];
    if (alt && i === 2) col = '#4a90e2';
    line(c, x, y - 34, x, y - 16, '#2e2c52', 2);
    lantern(c, x, y, 1.05, col);
  }
  // Left stall with striped awning — difference: awning stripes turn green.
  const stall = (x, awnA, awnB) => {
    rr(c, x, 250, 196, 118, 4, '#6e4a2e');
    rr(c, x + 8, 262, 180, 62, 3, '#4a3049');
    for (let i = 0; i < 6; i++) {
      poly(c, [[x - 8 + i * 36, 252], [x + 28 + i * 36, 252], [x + 18 + i * 36, 214], [x + 2 + i * 36, 214]],
        i % 2 ? awnA : awnB);
    }
    for (let i = 0; i < 6; i++) circ(c, x + 10 + i * 36, 254, 9, i % 2 ? awnA : awnB);
  };
  stall(18, alt ? '#2a9d8f' : '#d94f3d', '#f7ecd4');
  stall(358, '#7a4a9e', '#f2d492');
  // Stocked shelves inside both stalls: pots, bottles, hanging peppers + bells.
  const shelf = (x, cols) => {
    line(c, x + 14, 302, x + 182, 302, '#8a5f3c', 5);
    cols.forEach((col, i) => {
      const px = x + 34 + i * 36;
      ell(c, px, 288, 11, 13, col);
      rr(c, px - 5, 268, 10, 8, 2, col);
      ell(c, px - 3, 284, 3.4, 7, 'rgba(255,255,255,0.35)');
    });
  };
  shelf(18, ['#e8a13a', '#2a9d8f', '#e76f9a', '#f2d492', '#7bc950']);
  shelf(358, ['#d94f3d', '#f2b134', '#4a90e2', '#e76f9a', '#2a9d8f']);
  // Strings of dried peppers + brass bells hang in the gap between stalls.
  for (let i = 0; i < 3; i++) {
    ell(c, 232, 286 + i * 16, 5, 8, i % 2 ? '#d93a3a' : '#e07a2e');
    poly(c, [[330, 292 + i * 16], [346, 292 + i * 16], [342, 278 + i * 16], [334, 278 + i * 16]], '#f2b134');
  }
  // Goods on the left counter: apple pile — difference: apples turn green.
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4 - row; i++) {
      circ(c, 56 + i * 24 + row * 12, 338 - row * 17, 11, alt ? '#7bc950' : '#d93a3a');
      circ(c, 52 + i * 24 + row * 12, 334 - row * 17, 3.5, 'rgba(255,255,255,0.5)');
    }
  }
  rr(c, 38, 344, 108, 16, 3, '#8a5f3c');
  // Jars — difference: the tall jar is missing in the twin.
  const jar = (x, y, s, col) => {
    ell(c, x, y, 13 * s, 17 * s, col);
    rr(c, x - 7 * s, y - 24 * s, 14 * s, 9 * s, 3, col);
    ell(c, x - 4 * s, y - 4 * s, 4 * s, 9 * s, 'rgba(255,255,255,0.35)');
  };
  jar(176, 332, 0.9, '#2a9d8f');
  if (!alt) jar(202, 324, 1.25, '#e8a13a');
  // Right stall goods: bread + cloth bolts.
  for (let i = 0; i < 4; i++) ell(c, 392 + i * 30, 336, 15, 9, '#e0a458');
  rr(c, 378, 344, 130, 14, 3, '#8a5f3c');
  const cloth = ['#d94f3d', '#2a9d8f', '#f2b134'];
  cloth.forEach((col, i) => rr(c, 492, 292 + i * 20, 48, 15, 6, col));
  // Hanging sign — difference: star becomes a moon in the twin.
  line(c, 286, 196, 286, 216, '#2e2c52', 3);
  rr(c, 252, 216, 68, 52, 8, '#5b3a24');
  rr(c, 258, 222, 56, 40, 6, '#f7ecd4');
  if (!alt) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 8 : 17;
      const px = 286 + Math.cos(a) * rad, py = 242 + Math.sin(a) * rad;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fillStyle = '#e8a13a'; c.fill();
  } else {
    circ(c, 286, 242, 15, '#e8a13a');
    circ(c, 294, 236, 13, '#f7ecd4');
  }
  // Crates + cat — difference: the cat is gone in the twin.
  rr(c, 232, 372, 52, 40, 3, '#a9764a');
  line(c, 232, 372, 284, 412, '#7c5636', 3); line(c, 284, 372, 232, 412, '#7c5636', 3);
  rr(c, 288, 386, 44, 30, 3, '#96603a');
  if (!alt) {
    ell(c, 258, 362, 16, 11, '#333856');
    circ(c, 272, 352, 9, '#333856');
    poly(c, [[266, 347], [268, 337], [273, 345]], '#333856');
    poly(c, [[275, 345], [280, 337], [281, 347]], '#333856');
    circ(c, 270, 352, 1.8, '#ffd98a'); circ(c, 276, 352, 1.8, '#ffd98a');
    c.beginPath(); c.moveTo(243, 364); c.quadraticCurveTo(228, 356, 232, 340);
    c.strokeStyle = '#333856'; c.lineWidth = 5; c.stroke();
  }
  // Cobblestone street.
  c.fillStyle = '#4a3a56'; c.fillRect(0, 412, SCENE_W, 40);
  const r = rng(31);
  for (let i = 0; i < 46; i++) {
    ell(c, r() * SCENE_W, 418 + r() * 30, 13 + r() * 12, 5 + r() * 3, `rgba(255,220,190,${0.08 + r() * 0.14})`);
  }
  // Two shoppers, simple silhouettes with lanterns.
  const shopper = (x, col, hat) => {
    circ(c, x, 356, 11, '#e8b88a');
    poly(c, [[x - 14, 348], [x + 14, 348], [x, 330]], hat);
    poly(c, [[x - 13, 412], [x + 13, 412], [x + 8, 368], [x - 8, 368]], col);
    lantern(c, x + 22, 384, 0.65, '#ffb35c');
  };
  shopper(120, '#2a6e8c', '#f2b134');
  shopper(452, '#8c3a5e', '#2a9d8f');
}

// ---------------------------------------------------------------- Level 3
function drawGarden(c, alt) {
  c.fillStyle = grad(c, 0, 0, 0, 452, [[0, '#1c2a52'], [0.6, '#2e4a6e'], [1, '#3a6e5e']]);
  c.fillRect(0, 0, SCENE_W, SCENE_H);
  stars(c, 47, 90, 210);
  // Moon — difference: full moon becomes a crescent in the twin.
  const mg = c.createRadialGradient(84, 72, 6, 84, 72, 78);
  mg.addColorStop(0, 'rgba(246,234,208,0.5)'); mg.addColorStop(1, 'rgba(246,234,208,0)');
  circ(c, 84, 72, 78, mg);
  circ(c, 84, 72, 30, '#f6ead0');
  circ(c, 74, 62, 6, '#e2d2ae'); circ(c, 94, 84, 4.5, '#e2d2ae');
  if (alt) circ(c, 102, 62, 26, '#22345c');
  cloud(c, 250, 60, 0.8, 'rgba(180,200,235,0.35)');
  cloud(c, 470, 96, 0.65, 'rgba(180,200,235,0.3)');
  // Hills + lawn.
  poly(c, [[0, 250], [150, 196], [330, 238], [572, 210], [572, 452], [0, 452]], '#2c5e46');
  poly(c, [[0, 320], [200, 282], [420, 312], [572, 296], [572, 452], [0, 452]], '#357052');
  const r = rng(53);
  for (let i = 0; i < 130; i++) {
    const x = r() * SCENE_W, y = 300 + r() * 145;
    line(c, x, y, x + 2, y - 6 - r() * 6, `rgba(140,220,160,${0.25 + r() * 0.4})`, 1.6);
  }
  // Big tree with apples — difference: three apples vanish in the twin.
  poly(c, [[440, 330], [452, 330], [449, 240], [443, 240]], '#4a3220');
  line(c, 446, 262, 408, 226, '#4a3220', 8);
  line(c, 447, 252, 486, 214, '#4a3220', 8);
  const canopy = [[446, 176, 62], [398, 206, 44], [494, 202, 46], [446, 222, 50]];
  for (const [x, y, rad] of canopy) circ(c, x, y, rad, '#2f6e4a');
  for (const [x, y, rad] of canopy) circ(c, x - 12, y - 14, rad * 0.55, '#3a855c');
  const apples = [[414, 188], [452, 158], [486, 196], [430, 226], [470, 232], [446, 196]];
  apples.forEach(([x, y], i) => {
    if (alt && i % 2 === 0) return;
    circ(c, x, y, 7, '#e0473a');
    circ(c, x - 2, y - 2, 2.2, 'rgba(255,255,255,0.6)');
  });
  // Owl on the branch — difference: missing in the twin.
  if (!alt) {
    ell(c, 404, 210, 13, 16, '#8a6a4a');
    circ(c, 399, 202, 6.5, '#f7ecd4'); circ(c, 410, 202, 6.5, '#f7ecd4');
    circ(c, 399, 202, 3, '#26221e'); circ(c, 410, 202, 3, '#26221e');
    poly(c, [[401, 208], [408, 208], [404, 213]], '#e8a13a');
    poly(c, [[393, 192], [396, 184], [400, 191]], '#8a6a4a');
    poly(c, [[409, 191], [414, 184], [415, 193]], '#8a6a4a');
  }
  // Fountain — difference: its water turns violet in the twin.
  const water = alt ? '#9b6dd6' : '#6ec6e8';
  ell(c, 196, 386, 88, 22, '#7d8aa0');
  ell(c, 196, 380, 80, 18, water);
  ell(c, 196, 378, 56, 11, 'rgba(255,255,255,0.35)');
  rr(c, 188, 322, 16, 56, 4, '#8d9ab0');
  ell(c, 196, 324, 34, 10, '#7d8aa0');
  ell(c, 196, 320, 28, 8, water);
  circ(c, 196, 302, 9, '#aebacd');
  for (const dx of [-26, -13, 0, 13, 26]) {
    c.beginPath(); c.moveTo(196, 306);
    c.quadraticCurveTo(196 + dx, 322, 196 + dx * 1.7, 372);
    c.strokeStyle = water; c.lineWidth = 3; c.globalAlpha = 0.75; c.stroke(); c.globalAlpha = 1;
  }
  // Flower beds — difference: the left bed's blooms change colour.
  const bed = (cx, cy, cols) => {
    ell(c, cx, cy, 74, 20, '#274e38');
    const fr = rng(cx);
    for (let i = 0; i < 22; i++) {
      const x = cx - 64 + fr() * 128, y = cy - 12 + fr() * 22;
      line(c, x, y + 8, x, y, '#3a855c', 2);
      circ(c, x, y - 3, 5.5, cols[i % cols.length]);
      circ(c, x, y - 3, 2, '#fff3c9');
    }
  };
  bed(96, 420, alt ? ['#f2b134', '#ff8c42'] : ['#e76f9a', '#f6c6da']);
  bed(478, 416, ['#b49ae0', '#f7ecd4']);
  // Mushrooms — difference: an extra mushroom appears in the twin.
  const shroom = (x, y, s) => {
    rr(c, x - 4 * s, y - 12 * s, 8 * s, 13 * s, 3, '#f2e4c8');
    c.beginPath(); c.arc(x, y - 11 * s, 13 * s, Math.PI, 0); c.closePath();
    c.fillStyle = '#d94f3d'; c.fill();
    circ(c, x - 5 * s, y - 17 * s, 2.6 * s, '#fff3e0');
    circ(c, x + 5 * s, y - 20 * s, 2 * s, '#fff3e0');
  };
  shroom(316, 420, 1); shroom(342, 428, 0.7);
  if (alt) shroom(288, 430, 0.85);
  // Garden gate + lanterns — difference: gate lantern turns green.
  rr(c, 30, 268, 10, 74, 3, '#5b4632'); rr(c, 118, 268, 10, 74, 3, '#5b4632');
  c.beginPath(); c.arc(79, 270, 49, Math.PI, 0);
  c.strokeStyle = '#5b4632'; c.lineWidth = 8; c.stroke();
  for (let i = 0; i < 5; i++) rr(c, 44 + i * 16, 292, 6, 50, 3, '#6e563e');
  lantern(c, 79, 252, 0.95, alt ? '#57c785' : '#ffb35c');
  lantern(c, 512, 330, 0.85, '#ff9d5c');
  line(c, 512, 372, 512, 344, '#4a3220', 5);
  // Butterfly — difference: missing in the twin.
  if (!alt) {
    ell(c, 268, 196, 13, 8, '#e8a13a', -0.6);
    ell(c, 292, 196, 13, 8, '#e8a13a', 0.6);
    ell(c, 270, 210, 10, 7, '#d97b2e', 0.5);
    ell(c, 290, 210, 10, 7, '#d97b2e', -0.5);
    ell(c, 280, 204, 3.5, 12, '#333856');
  }
  // Stepping stones + snail — difference: the snail is gone in the twin.
  ell(c, 150, 434, 26, 8, '#93a2b5'); ell(c, 216, 442, 30, 9, '#8494ab'); ell(c, 292, 446, 24, 7, '#93a2b5');
  if (!alt) {
    ell(c, 372, 404, 17, 8, '#c9b18a');
    circ(c, 366, 396, 12, '#e07a4a');
    c.beginPath(); c.arc(366, 396, 7, 0, Math.PI * 1.6);
    c.strokeStyle = '#a8542e'; c.lineWidth = 2.5; c.stroke();
    line(c, 386, 400, 392, 388, '#c9b18a', 3); line(c, 382, 400, 384, 387, '#c9b18a', 3);
    circ(c, 392, 387, 3, '#333856'); circ(c, 384, 386, 3, '#333856');
  }
  // Fireflies.
  const ff = rng(71);
  for (let i = 0; i < 26; i++) {
    circ(c, ff() * SCENE_W, 180 + ff() * 220, 1.8, `rgba(255,236,160,${0.4 + ff() * 0.6})`);
  }
}

// ---------------------------------------------------------------- Level 4
function drawObservatory(c, alt) {
  c.fillStyle = grad(c, 0, 0, 0, 452, [[0, '#141b3d'], [0.65, '#27335e'], [1, '#3d4a72']]);
  c.fillRect(0, 0, SCENE_W, SCENE_H);
  stars(c, 97, 140, 300);
  // Ringed planet — difference: its ring vanishes in the twin.
  const pg = c.createRadialGradient(478, 84, 6, 478, 84, 70);
  pg.addColorStop(0, 'rgba(232,190,140,0.45)'); pg.addColorStop(1, 'rgba(232,190,140,0)');
  circ(c, 478, 84, 70, pg);
  circ(c, 478, 84, 30, '#e8be8c');
  ell(c, 478, 76, 30, 8, '#d9a86e');
  ell(c, 478, 92, 28, 7, '#c9975e');
  if (!alt) {
    c.beginPath(); c.ellipse(478, 88, 52, 13, -0.28, 0, Math.PI * 2);
    c.strokeStyle = '#f2d8a8'; c.lineWidth = 6; c.stroke();
    c.beginPath(); c.ellipse(478, 88, 52, 13, -0.28, Math.PI * 0.95, Math.PI * 1.9);
    c.strokeStyle = '#e8c48e'; c.lineWidth = 6; c.stroke();
  }
  // Comet — difference: missing in the twin.
  if (!alt) {
    const cg = c.createLinearGradient(70, 60, 190, 118);
    cg.addColorStop(0, 'rgba(190,230,255,0.95)'); cg.addColorStop(1, 'rgba(190,230,255,0)');
    poly(c, [[84, 52], [196, 122], [92, 78]], cg);
    circ(c, 82, 62, 9, '#eaf6ff');
    circ(c, 82, 62, 16, 'rgba(190,230,255,0.35)');
  }
  // Constellation — difference: an extra star joins it in the twin.
  const con = [[238, 66], [276, 96], [318, 80], [352, 122], [398, 104]];
  for (let i = 0; i < con.length - 1; i++) {
    line(c, con[i][0], con[i][1], con[i + 1][0], con[i + 1][1], 'rgba(200,220,255,0.4)', 1.6);
  }
  for (const [x, y] of con) { circ(c, x, y, 4, '#fff6d6'); circ(c, x, y, 8, 'rgba(255,246,214,0.25)'); }
  if (alt) {
    line(c, 352, 122, 330, 162, 'rgba(200,220,255,0.4)', 1.6);
    circ(c, 330, 162, 4.5, '#fff6d6'); circ(c, 330, 162, 9, 'rgba(255,246,214,0.3)');
  }
  // Milky-way band.
  c.save(); c.translate(286, 130); c.rotate(-0.5);
  ell(c, 0, 0, 330, 34, 'rgba(190,205,255,0.10)');
  ell(c, 0, 0, 330, 18, 'rgba(210,225,255,0.10)');
  c.restore();
  // Hill.
  poly(c, [[0, 452], [0, 356], [170, 306], [400, 318], [572, 362], [572, 452]], '#26355a');
  poly(c, [[0, 452], [0, 392], [220, 352], [572, 396], [572, 452]], '#1f2c4c');
  // Observatory building.
  rr(c, 196, 252, 180, 108, 6, '#e6dcc4');
  rr(c, 196, 252, 180, 14, 4, '#c9b995');
  // Dome — difference: dome window goes dark in the twin.
  c.beginPath(); c.arc(286, 252, 74, Math.PI, 0); c.closePath();
  c.fillStyle = '#8fa3c4'; c.fill();
  c.beginPath(); c.arc(286, 252, 74, Math.PI, 0);
  c.strokeStyle = '#6e84ab'; c.lineWidth = 4; c.stroke();
  rr(c, 272, 176, 28, 78, 6, '#31456e'); // dome slit
  circ(c, 240, 222, 11, alt ? '#3a4666' : '#ffd98a');
  circ(c, 240, 222, 11, 'rgba(0,0,0,0)');
  c.beginPath(); c.arc(240, 222, 11, 0, Math.PI * 2);
  c.strokeStyle = '#6e84ab'; c.lineWidth = 3; c.stroke();
  // Telescope through the slit — difference: it turns copper in the twin.
  c.save(); c.translate(286, 226); c.rotate(-0.62);
  rr(c, -11, -96, 22, 104, 8, alt ? '#c47b4a' : '#d8dee9');
  rr(c, -14, -104, 28, 16, 5, alt ? '#a86436' : '#aebacd');
  rr(c, -11, -40, 22, 10, 3, '#e8a13a');
  c.restore();
  // Windows + door + clock — difference: clock hands move in the twin.
  rr(c, 218, 292, 26, 34, 4, '#ffd98a');
  rr(c, 328, 292, 26, 34, 4, '#ffd98a');
  line(c, 231, 292, 231, 326, '#8a6a3a', 3); line(c, 341, 292, 341, 326, '#8a6a3a', 3);
  rr(c, 270, 306, 32, 54, 12, '#5b3a24');
  circ(c, 294, 334, 3.5, '#f2b134');
  circ(c, 286, 282, 15, '#f7ecd4');
  c.beginPath(); c.arc(286, 282, 15, 0, Math.PI * 2);
  c.strokeStyle = '#5b4632'; c.lineWidth = 3.5; c.stroke();
  if (!alt) {
    line(c, 286, 282, 286, 272, '#333856', 3);
    line(c, 286, 282, 294, 286, '#333856', 3);
  } else {
    line(c, 286, 282, 278, 288, '#333856', 3);
    line(c, 286, 282, 286, 292, '#333856', 3);
  }
  // Flag on the dome — difference: flag colour changes.
  line(c, 286, 178, 286, 138, '#d8dee9', 3.5);
  poly(c, [[286, 138], [318, 146], [286, 156]], alt ? '#2a9d8f' : '#d94f3d');
  circ(c, 286, 136, 4, '#f2b134');
  // Satellite dish — difference: it tilts the other way in the twin.
  line(c, 452, 386, 452, 340, '#8fa3c4', 7);
  c.save(); c.translate(452, 330); c.rotate(alt ? 0.85 : -0.85);
  c.beginPath(); c.arc(0, 0, 40, Math.PI * 0.15, Math.PI * 0.85);
  c.strokeStyle = '#d8dee9'; c.lineWidth = 9; c.stroke();
  line(c, 0, 0, 0, 30, '#d8dee9', 4);
  circ(c, 0, 32, 5, '#e8a13a');
  c.restore();
  // Pines — difference: one pine is missing in the twin.
  pine(c, 66, 404, 1.25); pine(c, 116, 420, 0.95);
  if (!alt) pine(c, 160, 398, 1.05);
  pine(c, 512, 420, 1.15); pine(c, 418, 404, 0.8);
  // Path with lanterns — difference: a path lantern changes colour.
  poly(c, [[272, 452], [300, 452], [292, 360], [280, 360]], '#3d4a72');
  const pathLanterns = [[252, 398], [322, 398], [262, 434], [314, 434]];
  pathLanterns.forEach(([x, y], i) => {
    line(c, x, y + 22, x, y + 12, '#31456e', 4);
    lantern(c, x, y, 0.72, alt && i === 1 ? '#57c785' : '#ffb35c');
  });
  // Astronomer with a star chart.
  circ(c, 150, 376, 10, '#e8b88a');
  poly(c, [[137, 410], [163, 410], [157, 388], [143, 388]], '#7a4a9e');
  rr(c, 158, 384, 30, 22, 2, '#f7ecd4');
  if (!alt) {
    circ(c, 166, 392, 2.4, '#31456e'); circ(c, 178, 398, 2, '#31456e'); circ(c, 174, 389, 1.8, '#31456e');
    line(c, 166, 392, 174, 389, 'rgba(49,69,110,0.6)', 1.2);
    line(c, 174, 389, 178, 398, 'rgba(49,69,110,0.6)', 1.2);
  } else {
    // Difference: the chart now shows a crescent moon instead of stars.
    circ(c, 173, 395, 8, '#e8a13a');
    circ(c, 178, 391, 7, '#f7ecd4');
  }
  // Rocks + grass tufts.
  const r = rng(113);
  for (let i = 0; i < 40; i++) {
    const x = r() * SCENE_W, y = 368 + r() * 78;
    line(c, x, y, x + 2, y - 7, 'rgba(150,190,220,0.4)', 1.6);
  }
  ell(c, 92, 438, 24, 10, '#3d4a72'); ell(c, 486, 444, 30, 11, '#3d4a72');
}

// ---------------------------------------------------------------- Levels
export const LEVELS = [
  {
    name: 'Harbor Dawn', time: 150, draw: drawHarbor,
    blurb: 'The ferry lanterns are lit. Five things drifted in the twin harbour.',
    diffs: [
      { x: 452, y: 78, r: 44, label: 'The sun shrank' },
      { x: 212, y: 250, r: 52, label: 'The big sail changed colour' },
      { x: 516, y: 189, r: 38, label: 'The lighthouse lamp went dark' },
      { x: 132, y: 96, r: 32, label: 'A gull flew away' },
      { x: 96, y: 392, r: 36, label: 'A barrel rolled off the dock' },
    ],
  },
  {
    name: 'Lantern Market', time: 180, draw: drawMarket,
    blurb: 'Market night. Seven stalls-side swaps hide in the lantern light.',
    diffs: [
      { x: 286, y: 140, r: 36, label: 'The centre lantern turned blue' },
      { x: 116, y: 232, r: 52, label: 'The left awning turned green' },
      { x: 258, y: 356, r: 36, label: 'The market cat slipped away' },
      { x: 84, y: 322, r: 44, label: 'The apples turned green' },
      { x: 286, y: 242, r: 38, label: 'The sign star became a moon' },
      { x: 202, y: 322, r: 34, label: 'The tall jar is missing' },
      { x: 262, y: 74, r: 34, label: 'A bunting flag changed colour' },
    ],
  },
  {
    name: 'Moon Garden', time: 210, draw: drawGarden,
    blurb: 'Fireflies and fountain water. Nine quiet changes in the garden.',
    diffs: [
      { x: 84, y: 72, r: 42, label: 'The full moon became a crescent' },
      { x: 404, y: 204, r: 34, label: 'The owl left its branch' },
      { x: 96, y: 414, r: 52, label: 'The left flower bed changed colour' },
      { x: 300, y: 418, r: 36, label: 'An extra mushroom sprouted' },
      { x: 196, y: 348, r: 52, label: 'The fountain water turned violet' },
      { x: 280, y: 204, r: 36, label: 'The butterfly fluttered off' },
      { x: 79, y: 252, r: 34, label: 'The gate lantern turned green' },
      { x: 450, y: 192, r: 56, label: 'Three apples vanished from the tree' },
      { x: 372, y: 398, r: 34, label: 'The snail slid away' },
    ],
  },
  {
    name: 'The Observatory', time: 240, draw: drawObservatory,
    blurb: 'Last watch of the night. Eleven changes among the stars.',
    diffs: [
      { x: 324, y: 186, r: 54, label: 'The telescope turned copper' },
      { x: 478, y: 88, r: 54, label: 'The planet lost its ring' },
      { x: 330, y: 162, r: 34, label: 'A new star joined the constellation' },
      { x: 240, y: 222, r: 30, label: 'The dome window went dark' },
      { x: 110, y: 84, r: 52, label: 'The comet faded out' },
      { x: 302, y: 146, r: 34, label: 'The dome flag changed colour' },
      { x: 286, y: 282, r: 28, label: 'The clock hands moved' },
      { x: 452, y: 332, r: 50, label: 'The dish tilted the other way' },
      { x: 160, y: 366, r: 44, label: 'A pine tree is missing' },
      { x: 322, y: 398, r: 32, label: 'A path lantern turned green' },
      { x: 173, y: 395, r: 34, label: 'The star chart was redrawn' },
    ],
  },
];
