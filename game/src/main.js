// Twin Lanterns — Spot the Difference.
// Two near-identical pictures side by side; click either one to ring a
// difference on BOTH. Four hand-drawn scenes (5 → 7 → 9 → 11 differences),
// a big REMAIN counter, hints that pulse, mistakes that cost hearts and time,
// streak combos, a countdown, stars per scene, keyboard magnifier + mouse,
// and WebAudio chimes. Deterministic with ?seed=; ?shot=cover|play|hint|win
// stages the screenshot states (markers found, several still unfound).

import { LEVELS, SCENE_W, SCENE_H } from './scenes.js';
import { sound } from './audio.js';

const W = 1280, H = 720;
const PIC_Y = 116;
const LEFT_X = 34;
const RIGHT_X = 674; // 34 + 572 + 68 centre column
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot') || '';
let rngState = seed >>> 0;
function rand() {
  rngState |= 0; rngState = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ------------------------------------------------------------------ state
const G = {
  screen: 'title', // title | play | pause | clear | over | win
  level: 0,
  found: new Set(),
  foundAt: new Map(),
  score: 0,
  levelStartScore: 0,
  streak: 0,
  bestStreak: 0,
  mistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  timeLeft: 0,
  toast: '',
  toastUntil: 0,
  hintDiff: -1,
  hintUntil: 0,
  shakeUntil: 0,
  wrongMarks: [], // {side,x,y,until}
  particles: [],
  floaters: [],
  stars: 0,
  totalStars: 0,
  cursor: { side: 0, x: SCENE_W / 2, y: SCENE_H / 2, show: false },
  hover: null,
  buttons: [],
  startedAt: 0,
};
const MAX_MISTAKES = 5;

function now() { return shot ? 5000 : performance.now(); }
function level() { return LEVELS[G.level]; }
function remaining() { return level().diffs.length - G.found.size; }

function startLevel(i, keepScore = true) {
  G.level = i;
  G.found = new Set();
  G.foundAt = new Map();
  G.streak = 0;
  G.mistakes = 0;
  G.hintsLeft = 3;
  G.hintsUsed = 0;
  G.timeLeft = level().time;
  G.hintDiff = -1;
  G.wrongMarks = [];
  G.particles = [];
  G.floaters = [];
  if (!keepScore) { G.score = 0; G.totalStars = 0; }
  G.levelStartScore = G.score;
  G.screen = 'play';
  G.toast = level().blurb;
  G.toastUntil = now() + 4200;
  G.cursor = { side: 0, x: SCENE_W / 2, y: SCENE_H / 2, show: false };
}

function burst(sx, sy) {
  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2, v = 40 + rand() * 130;
    G.particles.push({
      x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      born: now(), life: 700 + rand() * 500,
      col: ['#ffd166', '#fff3c9', '#ff9d5c', '#8be0c8'][i % 4],
      r: 2 + rand() * 3.4,
    });
  }
}

function attempt(side, x, y) {
  if (G.screen !== 'play') return;
  const diffs = level().diffs;
  // Clicking an already-ringed difference is free.
  for (const i of G.found) {
    const d = diffs[i];
    if (Math.hypot(x - d.x, y - d.y) <= d.r) return;
  }
  // Nearest unfound difference within reach wins (handles close neighbours).
  let best = -1, bestDist = Infinity;
  diffs.forEach((d, i) => {
    if (G.found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r + 8 && dist < bestDist) { best = i; bestDist = dist; }
  });
  const picX = side === 0 ? LEFT_X : RIGHT_X;
  if (best >= 0) {
    const d = diffs[best];
    G.found.add(best);
    G.foundAt.set(best, now());
    G.streak += 1;
    G.bestStreak = Math.max(G.bestStreak, G.streak);
    const gain = 1000 + (G.streak - 1) * 150;
    G.score += gain;
    if (G.hintDiff === best) G.hintDiff = -1;
    burst(LEFT_X + d.x, PIC_Y + d.y);
    burst(RIGHT_X + d.x, PIC_Y + d.y);
    G.floaters.push({ x: picX + d.x, y: PIC_Y + d.y - 34, text: `+${gain}`, born: now() });
    G.toast = `✓ ${d.label} — ${remaining()} to go`;
    G.toastUntil = now() + 3400;
    sound.found(G.streak);
    if (remaining() === 0) finishLevel();
  } else {
    G.mistakes += 1;
    G.streak = 0;
    G.score = Math.max(0, G.score - 150);
    G.timeLeft = Math.max(0, G.timeLeft - 5);
    G.shakeUntil = now() + 380;
    G.wrongMarks.push({ side, x, y, until: now() + 1100 });
    G.toast = `✗ Not a difference — −150, −5s (${MAX_MISTAKES - G.mistakes} hearts left)`;
    G.toastUntil = now() + 2600;
    sound.wrong();
    if (G.mistakes >= MAX_MISTAKES) { G.screen = 'over'; sound.lose(); }
  }
}

function finishLevel() {
  const timeBonus = Math.round(G.timeLeft) * 10;
  G.score += timeBonus;
  G.stars = G.mistakes === 0 && G.hintsUsed === 0 ? 3 : (G.mistakes <= 2 ? 2 : 1);
  G.totalStars += G.stars;
  G.toast = `Scene clear! Time bonus +${timeBonus}`;
  if (G.level === LEVELS.length - 1) {
    G.screen = 'win';
    sound.win();
    for (let i = 0; i < 5; i++) burst(240 + i * 200, 180 + (i % 2) * 90);
  } else {
    G.screen = 'clear';
    sound.levelClear();
  }
}

function useHint() {
  if (G.screen !== 'play' || G.hintsLeft <= 0) return;
  const unfound = level().diffs.map((d, i) => i).filter((i) => !G.found.has(i));
  if (!unfound.length) return;
  G.hintDiff = unfound[Math.floor(rand() * unfound.length)];
  G.hintUntil = now() + 2800;
  G.hintsLeft -= 1;
  G.hintsUsed += 1;
  G.score = Math.max(0, G.score - 300);
  G.toast = '💡 A lantern glows near one difference… (−300)';
  G.toastUntil = now() + 2800;
  sound.hint();
}

// ------------------------------------------------------------- shot staging
function stageShot() {
  if (shot === 'cover') { G.screen = 'title'; return; }
  if (shot === 'play') {
    startLevel(1, false);
    G.score = 3400; G.streak = 3; G.bestStreak = 3; G.mistakes = 1;
    G.hintsLeft = 2; G.hintsUsed = 1; G.timeLeft = 132;
    [0, 1, 2].forEach((i) => { G.found.add(i); G.foundAt.set(i, -1000); });
    G.toast = '✓ The market cat slipped away — 4 to go';
    G.toastUntil = Infinity;
    G.cursor = { side: 1, x: 430, y: 300, show: true };
  } else if (shot === 'hint') {
    startLevel(2, false);
    G.score = 4650; G.streak = 2; G.mistakes = 0;
    G.hintsLeft = 2; G.hintsUsed = 1; G.timeLeft = 168;
    [0, 1, 2, 5].forEach((i) => { G.found.add(i); G.foundAt.set(i, -1000); });
    G.hintDiff = 4; G.hintUntil = Infinity;
    G.toast = '💡 A lantern glows near one difference… (−300)';
    G.toastUntil = Infinity;
  } else if (shot === 'win') {
    startLevel(3, false);
    G.score = 18950; G.totalStars = 11; G.stars = 3; G.bestStreak = 9;
    G.mistakes = 1; G.hintsLeft = 2; G.timeLeft = 96;
    level().diffs.forEach((d, i) => { G.found.add(i); G.foundAt.set(i, -1000); });
    G.screen = 'win';
  }
}

// ---------------------------------------------------------------- drawing
function text(str, x, y, size, col, align = 'center', font = 'Georgia, serif', weight = '') {
  ctx.font = `${weight} ${size}px ${font}`.trim();
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col;
  ctx.fillText(str, x, y);
}
function rr(x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
}
function pill(x, y, w, h, fill) { rr(x, y, w, h, h / 2, fill, 'rgba(255,214,140,0.45)'); }

function drawBackdrop(t, title = false) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b2148'); g.addColorStop(0.6, '#171c3a'); g.addColorStop(1, '#11142e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // faint stars
  let s = 12345;
  for (let i = 0; i < 90; i++) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const x = s % W; s = (s * 1103515245 + 12345) % 2147483648;
    const y = s % 150;
    ctx.beginPath(); ctx.arc(x, y, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,246,214,0.35)'; ctx.fill();
  }
  // hanging lanterns in the top corners on the title screen, gently swaying
  // (kept off the play HUD so they never cover the counters)
  for (const [lx, phase] of title ? [[52, 0], [1228, 1.7]] : []) {
    const sway = Math.sin(t / 1600 + phase) * 5;
    ctx.strokeStyle = 'rgba(255,214,140,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx + sway, 30); ctx.stroke();
    const glow = ctx.createRadialGradient(lx + sway, 46, 2, lx + sway, 46, 42);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.beginPath(); ctx.arc(lx + sway, 46, 42, 0, Math.PI * 2);
    ctx.fillStyle = glow; ctx.fill();
    ctx.beginPath(); ctx.ellipse(lx + sway, 46, 12, 15, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ff9d5c'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(lx + sway, 46, 6, 14, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,240,200,0.6)'; ctx.fill();
    rr(lx + sway - 7, 29, 14, 5, 2, '#5b3a24');
    rr(lx + sway - 7, 58, 14, 5, 2, '#5b3a24');
  }
}

function drawPicture(side, t, scale = 1, ox = null, oy = null) {
  const x = ox ?? (side === 0 ? LEFT_X : RIGHT_X);
  const y = oy ?? PIC_Y;
  const shake = now() < G.shakeUntil ? Math.sin(t / 18) * 5 : 0;
  ctx.save();
  ctx.translate(x + shake, y);
  ctx.scale(scale, scale);
  // frame
  rr(-7, -7, SCENE_W + 14, SCENE_H + 14, 16, '#2a2f57', 'rgba(255,214,140,0.65)');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(0, 0, SCENE_W, SCENE_H, 10); ctx.clip();
  level().draw(ctx, side === 1);
  ctx.restore();
  // tag
  pill(14, 12, side === 0 ? 104 : 64, 26, 'rgba(17,20,46,0.78)');
  text(side === 0 ? 'ORIGINAL' : 'TWIN', 14 + (side === 0 ? 52 : 32), 26, 13, '#ffd98a', 'center', 'Verdana, sans-serif', 'bold');
  // hint pulse on both pictures
  if (G.hintDiff >= 0 && now() < G.hintUntil && G.screen === 'play') {
    const d = level().diffs[G.hintDiff];
    const phase = (t % 900) / 900;
    for (const [rad, alpha] of [[d.r + 6 + phase * 26, 0.85 * (1 - phase)], [d.r + 4, 0.95]]) {
      ctx.beginPath(); ctx.arc(d.x, d.y, rad, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,209,102,${alpha})`; ctx.lineWidth = 4;
      ctx.setLineDash([10, 7]); ctx.stroke(); ctx.setLineDash([]);
    }
    text('💡', d.x, d.y - d.r - 18, 24, '#ffd166');
  }
  // found markers: gold double ring on BOTH pictures, popping in
  for (const i of G.found) {
    const d = level().diffs[i];
    const age = Math.min(1, (now() - (G.foundAt.get(i) ?? 0)) / 320);
    const pop = 1 + Math.sin(age * Math.PI) * 0.35 * (1 - age);
    const rad = (d.r * 0.82 + 6) * pop;
    ctx.beginPath(); ctx.arc(d.x, d.y, rad, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(17,20,46,0.55)'; ctx.lineWidth = 8; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, rad, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, rad - 6, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,243,201,0.9)'; ctx.lineWidth = 1.8; ctx.stroke();
    // check badge
    const bx = d.x + rad * 0.72, by = d.y - rad * 0.72;
    ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#2a9d8f'; ctx.fill();
    ctx.strokeStyle = '#fff3c9'; ctx.lineWidth = 2; ctx.stroke();
    text('✓', bx, by + 1, 14, '#ffffff', 'center', 'Verdana, sans-serif', 'bold');
  }
  // wrong-click X marks
  for (const m of G.wrongMarks) {
    if (m.side !== side || now() > m.until) continue;
    ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - 13, m.y - 13); ctx.lineTo(m.x + 13, m.y + 13);
    ctx.moveTo(m.x + 13, m.y - 13); ctx.lineTo(m.x - 13, m.y + 13);
    ctx.stroke();
  }
  // keyboard magnifier / hover ring
  const ring = G.cursor.show && G.cursor.side === side && G.screen === 'play'
    ? G.cursor
    : (G.hover && G.hover.side === side && G.screen === 'play' ? G.hover : null);
  if (ring) {
    ctx.beginPath(); ctx.arc(ring.x, ring.y, 30, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(ring.x, ring.y, 30, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(17,20,46,0.5)'; ctx.lineWidth = 5.5;
    ctx.globalCompositeOperation = 'destination-over'; ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ring.x - 40, ring.y); ctx.lineTo(ring.x - 12, ring.y);
    ctx.moveTo(ring.x + 12, ring.y); ctx.lineTo(ring.x + 40, ring.y);
    ctx.moveTo(ring.x, ring.y - 40); ctx.lineTo(ring.x, ring.y - 12);
    ctx.moveTo(ring.x, ring.y + 12); ctx.lineTo(ring.x, ring.y + 40);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(ring.x, ring.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166'; ctx.fill();
  }
  ctx.restore();
}

function button(id, x, y, w, h, label, opts = {}) {
  const hot = G.hoverBtn === id;
  rr(x, y, w, h, 12, opts.primary ? (hot ? '#ffb35c' : '#ff9d5c') : (hot ? '#3a4176' : '#2a2f57'),
    opts.primary ? '#ffe2ae' : 'rgba(255,214,140,0.5)');
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 18,
    opts.primary ? '#3a2410' : '#f7ecd4', 'center', 'Verdana, sans-serif', 'bold');
  G.buttons.push({ id, x, y, w, h });
}

function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawHUD(t) {
  // level name + progress dots (left)
  text(`Scene ${G.level + 1} · ${level().name}`, LEFT_X + 4, 34, 25, '#f7ecd4', 'left', 'Georgia, serif', 'bold');
  const total = level().diffs.length;
  for (let i = 0; i < total; i++) {
    const x = LEFT_X + 14 + i * 26, y = 66;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2);
    if (G.found.has(i)) { ctx.fillStyle = '#ffd166'; ctx.fill(); text('✓', x, y + 1, 11, '#3a2410', 'center', 'Verdana', 'bold'); }
    else { ctx.strokeStyle = 'rgba(247,236,212,0.55)'; ctx.lineWidth = 2; ctx.stroke(); }
  }
  text(`Found ${G.found.size} / ${total}`, LEFT_X + 14 + total * 26 + 8, 67, 17, '#cfd6f5', 'left', 'Verdana, sans-serif');

  // BIG remaining counter, centre top
  pill(512, 14, 256, 76, 'rgba(42,47,87,0.92)');
  text(String(remaining()), 584, 53, 52, '#ffd166', 'center', 'Georgia, serif', 'bold');
  text(remaining() === 1 ? 'DIFFERENCE' : 'DIFFERENCES', 688, 40, 16, '#f7ecd4', 'center', 'Verdana, sans-serif', 'bold');
  text('REMAIN', 688, 64, 16, '#ffb35c', 'center', 'Verdana, sans-serif', 'bold');

  // timer / score / hearts (right)
  const low = G.timeLeft <= 30 && G.screen === 'play';
  text(`⏱ ${fmtTime(G.timeLeft)}`, 1246, 32, 26, low ? '#ff7a6e' : '#f7ecd4', 'right', 'Verdana, sans-serif', 'bold');
  text(`Score ${G.score.toLocaleString('en-US')}`, 1246, 62, 18, '#ffd98a', 'right', 'Verdana, sans-serif', 'bold');
  let hearts = '';
  for (let i = 0; i < MAX_MISTAKES; i++) hearts += i < MAX_MISTAKES - G.mistakes ? '♥' : '♡';
  text(hearts, 1246, 88, 19, '#ff8fa3', 'right', 'Verdana, sans-serif');
  if (G.streak >= 2) {
    pill(884, 74, 128, 30, 'rgba(217,79,61,0.9)');
    text(`🔥 Streak ×${G.streak}`, 948, 90, 16, '#fff3c9', 'center', 'Verdana, sans-serif', 'bold');
  }

  // centre column: remaining medallion between the pictures
  const cx = 640, cy = PIC_Y + SCENE_H / 2;
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
  glow.addColorStop(0, 'rgba(255,190,90,0.55)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.fillStyle = glow; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, 31, 0, Math.PI * 2);
  ctx.fillStyle = '#2a2f57'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  text(String(remaining()), cx, cy - 6, 34, '#ffd166', 'center', 'Georgia, serif', 'bold');
  text('LEFT', cx, cy + 17, 11, '#f7ecd4', 'center', 'Verdana, sans-serif', 'bold');
}

function drawBottomBar() {
  rr(LEFT_X, 592, 1212, 104, 16, 'rgba(23,28,58,0.9)', 'rgba(255,214,140,0.35)');
  // toast / blurb line
  const msg = now() < G.toastUntil ? G.toast : 'Click either picture where it differs from its twin.';
  text(msg, 640, 620, 20, '#f7ecd4', 'center', 'Georgia, serif', 'italic');
  button('hint', 64, 640, 196, 44, `💡 Hint ×${G.hintsLeft}  (H)`, { size: 17 });
  button('pause', 276, 640, 150, 44, '⏸ Pause  (P)', { size: 17 });
  button('restart', 442, 640, 170, 44, '↻ Restart  (R)', { size: 17 });
  button('mute', 628, 640, 170, 44, sound.muted ? 'Sound: off (M)' : 'Sound: on (M)', { size: 16 });
  text('Arrows move the magnifier · Enter marks', 1220, 652, 15, '#9aa6d8', 'right', 'Verdana, sans-serif');
  text('Tab switches picture · click either twin', 1220, 674, 15, '#9aa6d8', 'right', 'Verdana, sans-serif');
}

function drawParticles(t) {
  G.particles = G.particles.filter((p) => now() - p.born < p.life);
  for (const p of G.particles) {
    const age = (now() - p.born) / p.life;
    const x = p.x + p.vx * age * 0.7, y = p.y + p.vy * age * 0.7 + age * age * 90;
    ctx.globalAlpha = 1 - age;
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.col; ctx.fill();
  }
  ctx.globalAlpha = 1;
  G.floaters = G.floaters.filter((f) => now() - f.born < 1200);
  for (const f of G.floaters) {
    const age = (now() - f.born) / 1200;
    ctx.globalAlpha = 1 - age;
    text(f.text, f.x, f.y - age * 46, 26, '#ffd166', 'center', 'Verdana, sans-serif', 'bold');
  }
  ctx.globalAlpha = 1;
}

function starRow(cx, cy, n, size = 30) {
  for (let i = 0; i < 3; i++) {
    text(i < n ? '★' : '☆', cx + (i - 1) * (size + 14), cy, size + 12,
      i < n ? '#ffd166' : 'rgba(247,236,212,0.4)');
  }
}

function drawTitle(t) {
  text('🏮 TWIN LANTERNS 🏮', 640, 66, 58, '#ffd98a', 'center', 'Georgia, serif', 'bold');
  text('S P O T   T H E   D I F F E R E N C E', 640, 112, 21, '#cfd6f5', 'center', 'Verdana, sans-serif', 'bold');
  text('Two pictures, lit by twin lanterns — but the twin has drifted. Ring every difference before the light runs out.',
    640, 146, 18, '#f7ecd4', 'center', 'Georgia, serif', 'italic');
  // preview pair (scene 1) with two example rings + a remain pill
  const keepLevel = G.level, keepFound = G.found, keepAt = G.foundAt;
  G.level = 0; G.found = new Set([1, 3]);
  G.foundAt = new Map([[1, -1000], [3, -1000]]);
  drawPicture(0, t, 0.66, 196, 178);
  drawPicture(1, t, 0.66, 706, 178);
  G.level = keepLevel; G.found = keepFound; G.foundAt = keepAt;
  pill(562, 316, 156, 44, 'rgba(42,47,87,0.95)');
  text('3 REMAIN', 640, 339, 21, '#ffd166', 'center', 'Verdana, sans-serif', 'bold');
  // scene cards
  LEVELS.forEach((lv, i) => {
    const x = 196 + i * 228, y = 496;
    rr(x, y, 212, 92, 14, 'rgba(42,47,87,0.9)', 'rgba(255,214,140,0.45)');
    text(`${i + 1}. ${lv.name}`, x + 106, y + 26, 19, '#f7ecd4', 'center', 'Georgia, serif', 'bold');
    text(`${lv.diffs.length} differences · ${fmtTime(lv.time)}`, x + 106, y + 56, 15, '#ffd98a', 'center', 'Verdana, sans-serif');
    G.buttons.push({ id: `level${i}`, x, y, w: 212, h: 92 });
  });
  button('play', 490, 610, 300, 58, '▶  Start Scene 1', { primary: true, size: 23 });
  text('Click either picture · H hint · P pause · Arrows + Enter for keyboard play',
    640, 694, 15, '#9aa6d8', 'center', 'Verdana, sans-serif');
}

function overlayPanel(w, h) {
  ctx.fillStyle = 'rgba(10,12,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2, y = (H - h) / 2;
  rr(x, y, w, h, 22, 'rgba(27,33,72,0.97)', 'rgba(255,214,140,0.7)');
  return { x, y };
}

function drawPlay(t) {
  drawHUD(t);
  drawPicture(0, t);
  drawPicture(1, t);
  drawBottomBar();
  if (G.screen === 'pause') {
    const { y } = overlayPanel(460, 330);
    text('⏸ Paused', 640, y + 62, 42, '#ffd98a', 'center', 'Georgia, serif', 'bold');
    text(`${level().name} — ${remaining()} differences remain`, 640, y + 112, 19, '#f7ecd4');
    button('resume', 490, y + 146, 300, 54, '▶ Resume  (P)', { primary: true, size: 20 });
    button('restart', 490, y + 214, 300, 50, '↻ Restart scene', { size: 18 });
  } else if (G.screen === 'clear') {
    const { y } = overlayPanel(540, 380);
    text('🏮 Scene Clear! 🏮', 640, y + 58, 40, '#ffd98a', 'center', 'Georgia, serif', 'bold');
    starRow(640, y + 118, G.stars);
    text(`Score ${G.score.toLocaleString('en-US')} · Mistakes ${G.mistakes} · Hints ${G.hintsUsed}`,
      640, y + 168, 19, '#f7ecd4', 'center', 'Verdana, sans-serif');
    text(`Next: ${LEVELS[G.level + 1].name} — ${LEVELS[G.level + 1].diffs.length} differences`,
      640, y + 202, 18, '#cfd6f5', 'center', 'Georgia, serif', 'italic');
    button('next', 470, y + 236, 340, 58, `▶ Scene ${G.level + 2}: ${LEVELS[G.level + 1].name}`, { primary: true, size: 20 });
    button('title', 520, y + 308, 240, 46, 'Title screen', { size: 17 });
  } else if (G.screen === 'over') {
    const { y } = overlayPanel(540, 370);
    text('🕯 The lanterns dimmed…', 640, y + 60, 38, '#ffb3a0', 'center', 'Georgia, serif', 'bold');
    text(G.mistakes >= MAX_MISTAKES ? 'Five wrong rings snuffed the light.' : 'Time ran out on this scene.',
      640, y + 112, 19, '#f7ecd4');
    text(`Found ${G.found.size} / ${level().diffs.length} · Score ${G.score.toLocaleString('en-US')}`,
      640, y + 148, 19, '#ffd98a', 'center', 'Verdana, sans-serif', 'bold');
    button('retry', 470, y + 186, 340, 58, '↻ Try this scene again', { primary: true, size: 20 });
    button('title', 520, y + 258, 240, 46, 'Title screen', { size: 17 });
  } else if (G.screen === 'win') {
    const { y } = overlayPanel(580, 410);
    text('🏆 Master of Twin Lanterns!', 640, y + 58, 40, '#ffd98a', 'center', 'Georgia, serif', 'bold');
    starRow(640, y + 118, G.stars, 34);
    text(`All 4 scenes cleared · ${G.totalStars} / 12 stars`, 640, y + 172, 20, '#f7ecd4', 'center', 'Verdana, sans-serif');
    text(`Final score ${G.score.toLocaleString('en-US')} · Best streak ×${G.bestStreak}`,
      640, y + 208, 21, '#ffd166', 'center', 'Verdana, sans-serif', 'bold');
    text('Every difference ringed on both pictures. The harbour, market,', 640, y + 244, 17, '#cfd6f5', 'center', 'Georgia, serif', 'italic');
    text('garden and observatory twins match again — for tonight.', 640, y + 268, 17, '#cfd6f5', 'center', 'Georgia, serif', 'italic');
    button('again', 470, y + 296, 340, 58, '▶ Play again', { primary: true, size: 21 });
  }
}

let lastTick = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - lastTick) / 1000);
  lastTick = t;
  if (G.screen === 'play' && !shot) {
    G.timeLeft -= dt;
    if (G.timeLeft <= 0) {
      G.timeLeft = 0;
      G.screen = 'over';
      sound.lose();
    }
  }
  G.buttons = [];
  drawBackdrop(shot ? 5000 : t, G.screen === 'title');
  if (G.screen === 'title') drawTitle(shot ? 5000 : t);
  else drawPlay(shot ? 5000 : t);
  drawParticles(t);
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------------ input
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (W / r.width),
    y: (e.clientY - r.top) * (H / r.height),
  };
}
function picAt(p) {
  for (const side of [0, 1]) {
    const x = side === 0 ? LEFT_X : RIGHT_X;
    if (p.x >= x && p.x <= x + SCENE_W && p.y >= PIC_Y && p.y <= PIC_Y + SCENE_H) {
      return { side, x: p.x - x, y: p.y - PIC_Y };
    }
  }
  return null;
}

function pressButton(id) {
  sound.unlock(); sound.click();
  if (id === 'play') startLevel(0, false);
  else if (id.startsWith('level')) startLevel(Number(id.slice(5)), false);
  else if (id === 'hint') useHint();
  else if (id === 'pause') { if (G.screen === 'play') G.screen = 'pause'; }
  else if (id === 'resume') { if (G.screen === 'pause') G.screen = 'play'; }
  else if (id === 'restart' || id === 'retry') { G.score = G.levelStartScore; startLevel(G.level); }
  else if (id === 'next') startLevel(G.level + 1);
  else if (id === 'again') startLevel(0, false);
  else if (id === 'title') G.screen = 'title';
  else if (id === 'mute') sound.toggleMute();
}

canvas.addEventListener('pointerdown', (e) => {
  sound.unlock();
  const p = toGame(e);
  const btn = [...G.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { pressButton(btn.id); return; }
  const hit = picAt(p);
  if (hit && G.screen === 'play') {
    G.cursor = { side: hit.side, x: hit.x, y: hit.y, show: false };
    attempt(hit.side, hit.x, hit.y);
  }
});
canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e);
  G.hover = picAt(p);
  const btn = [...G.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  G.hoverBtn = btn ? btn.id : null;
  canvas.style.cursor = btn ? 'pointer' : 'crosshair';
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab', ' '].includes(k)) e.preventDefault();
  sound.unlock();
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { startLevel(0, false); return; }
  if (k === 'm') { sound.toggleMute(); return; }
  if (k === 'p' || k === 'escape') {
    if (G.screen === 'play') G.screen = 'pause';
    else if (G.screen === 'pause') G.screen = 'play';
    return;
  }
  if (G.screen === 'clear' && (k === 'enter' || k === 'n')) { startLevel(G.level + 1); return; }
  if (G.screen === 'win' && k === 'enter') { startLevel(0, false); return; }
  if (G.screen === 'over' && k === 'enter') { G.score = G.levelStartScore; startLevel(G.level); return; }
  if (G.screen !== 'play') return;
  const step = e.shiftKey ? 42 : 16;
  G.cursor.show = true;
  if (k === 'arrowleft' || k === 'a') G.cursor.x = Math.max(8, G.cursor.x - step);
  else if (k === 'arrowright' || k === 'd') G.cursor.x = Math.min(SCENE_W - 8, G.cursor.x + step);
  else if (k === 'arrowup' || k === 'w') G.cursor.y = Math.max(8, G.cursor.y - step);
  else if (k === 'arrowdown' || k === 's') G.cursor.y = Math.min(SCENE_H - 8, G.cursor.y + step);
  else if (k === 'tab') G.cursor.side = 1 - G.cursor.side;
  else if (k === 'enter' || k === ' ') attempt(G.cursor.side, G.cursor.x, G.cursor.y);
  else if (k === 'h') useHint();
  else if (k === 'r') { G.score = G.levelStartScore; startLevel(G.level); }
});

// Test/debug handle (also handy for curious players in the console).
window.__twin = {
  state: () => ({
    screen: G.screen, level: G.level, found: [...G.found], remaining: remaining(),
    score: G.score, mistakes: G.mistakes, hintsLeft: G.hintsLeft,
    timeLeft: Math.round(G.timeLeft), streak: G.streak, hintDiff: G.hintDiff,
  }),
  diffScreen: (i, side = 1) => {
    const d = level().diffs[i];
    return { x: (side === 0 ? LEFT_X : RIGHT_X) + d.x, y: PIC_Y + d.y };
  },
  start: (i) => startLevel(i, false),
};

stageShot();
requestAnimationFrame(frame);
