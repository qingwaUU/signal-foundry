'use strict';

const byId = id => document.getElementById(id);
const field = byId('field');
const ctx = field.getContext('2d');
const scoreDisplay = byId('score');
const waveDisplay = byId('wave');
const livesDisplay = byId('lives');
const overlay = byId('overlay');
const primary = byId('primary');
const colors = ['#73f5da', '#ffb957'];
const lanes = [230, 430, 630, 830];
const receiver = 389;
const formatScore = score => String(score).padStart(6, '0');
let state = 'title';
let score = 0;
let wave = 1;
let lives = 3;
let chain = 0;
let bestChain = 0;
let lane = 1;
let position = lanes[lane];
let phase = 0;
let fired = 0;
let clock = 0;
let nextSignal = 0.8;
let flash = 0;
let waveTime = 0;
let previousLane = -1;
let signals = [];
let sparks = [];
let muted = false;
let audio;
let seed = 39731;

function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

function hud() {
  scoreDisplay.textContent = formatScore(score);
  waveDisplay.textContent = String(wave).padStart(2, '0');
  livesDisplay.textContent = Array.from({ length: 3 }, (_, i) => i < lives ? '◆' : '◇').join(' ');
  livesDisplay.setAttribute('aria-label', lives + ' fuses remaining');
}

function tone(hertz, duration, volume) {
  if (!audio || muted || audio.state !== 'running') return;
  const at = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(hertz, at);
  oscillator.frequency.exponentialRampToValueAtTime(hertz * .72, at + duration);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(.001, at + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(at);
  oscillator.stop(at + duration);
}

function show(label, title, description, action) {
  byId('eyebrow').textContent = label;
  byId('heading').textContent = title;
  byId('brief').textContent = description;
  primary.firstChild.textContent = action + ' ';
  overlay.hidden = false;
  primary.focus();
}

function begin() {
  if (!audio && window.AudioContext) audio = new AudioContext();
  if (audio) audio.resume().catch(() => {});
  state = 'running';
  score = chain = bestChain = fired = clock = phase = flash = 0;
  wave = 1;
  lives = 3;
  lane = 1;
  position = lanes[lane];
  previousLane = -1;
  nextSignal = .65;
  waveTime = 2;
  seed = 39731;
  signals = [];
  sparks = [];
  overlay.hidden = true;
  primary.blur();
  hud();
  tone(315, .2, .08);
}

function pause() {
  if (state === 'paused') {
    overlay.hidden = true;
    primary.blur();
    state = 'running';
  } else if (state === 'running') {
    state = 'paused';
    show('RECEIVER ON HOLD', 'Paused', 'Your shift is frozen.', 'Resume shift');
  }
}

function flip() {
  phase = 1 - phase;
  tone(phase ? 300 : 445, .065, .037);
}

function spawn() {
  const offset = 1 + Math.floor(random() * (lanes.length - 1));
  const column = (previousLane + offset) % lanes.length;
  previousLane = column;
  const type = fired < 2 ? 0 : Math.floor(random() * 2);
  signals.push({ column, type, y: 57 });
  fired += 1;
}

function eject(signal, caught) {
  const ink = caught ? colors[signal.type] : '#ff686e';
  for (let i = 0; i < 14; i += 1) {
    const angle = i * Math.PI / 7;
    const speed = 28 + i % 5 * 22;
    sparks.push({ x: lanes[signal.column], y: receiver, dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed, time: .52, ink });
  }
  if (caught) {
    chain += 1;
    bestChain = Math.max(chain, bestChain);
    score += 100 * Math.min(4, 1 + Math.floor((chain - 1) / 4));
    tone(400 + (chain % 8) * 50, .18, .085);
  } else {
    chain = 0;
    lives -= 1;
    flash = .38;
    tone(105, .32, .13);
    if (lives === 0) {
      state = 'over';
      show('GAME OVER', formatScore(score),
        'Final score · Wave ' + wave + ' · Best chain ' + bestChain, 'Run it back');
    }
  }
  hud();
}

function tick(dt) {
  clock += dt;
  waveTime = Math.max(0, waveTime - dt);
  flash = Math.max(0, flash - dt);
  position += (lanes[lane] - position) * Math.min(1, dt * 22);
  const newWave = 1 + Math.floor(clock / 21);
  if (newWave !== wave) {
    wave = newWave;
    waveTime = 2;
    hud();
  }
  if (clock >= nextSignal) {
    spawn();
    nextSignal += Math.max(.49, 1.32 - (wave - 1) * .105);
  }
  const speed = Math.min(400, 177 + (wave - 1) * 23);
  for (const signal of signals) {
    signal.y += speed * dt;
    if (signal.y < receiver) continue;
    eject(signal, signal.column === lane && signal.type === phase);
    if (state === 'over') break;
  }
  signals = signals.filter(signal => signal.y < receiver);
  for (const spark of sparks) {
    spark.x += spark.dx * dt;
    spark.y += spark.dy * dt;
    spark.time -= dt;
  }
  sparks = sparks.filter(spark => spark.time > 0);
}

function stroke(x, y, endX, endY, ink, width = 1) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.stroke();
}

function label(text, x, y, ink = '#9cb4b2', size = 13, align = 'left') {
  ctx.font = '700 ' + size + 'px Consolas, monospace';
  ctx.textAlign = align;
  ctx.fillStyle = ink;
  ctx.fillText(text, x, y);
}

function symbol(x, y, size, type) {
  ctx.beginPath();
  if (type === 0) {
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.closePath();
  } else {
    ctx.arc(x, y, size * .86, 0, Math.PI * 2);
  }
}

function renderSignal(x, y, type) {
  const ink = colors[type];
  const trail = ctx.createLinearGradient(x, y - 65, x, y);
  trail.addColorStop(0, ink + '00');
  trail.addColorStop(1, ink + 'b0');
  stroke(x, y - 65, x, y, trail, 4);
  ctx.shadowColor = ink;
  ctx.shadowBlur = 20;
  symbol(x, y, 19, type);
  ctx.fillStyle = '#152c2a';
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.shadowBlur = 0;
  symbol(x, y, 7, type);
  ctx.fillStyle = ink;
  ctx.fill();
}

function paint() {
  ctx.fillStyle = '#0c171c';
  ctx.fillRect(0, 0, 1060, 500);
  for (let y = 63; y < 459; y += 22) stroke(25, y, 1035, y, '#192b32');
  for (let x = 30; x < 1040; x += 25) stroke(x, 46, x, 454, '#192b32');
  ctx.fillStyle = '#14252b';
  ctx.fillRect(0, 0, 1060, 49);
  ctx.fillRect(0, 448, 1060, 52);
  stroke(0, 49, 1060, 49, '#314a50');
  stroke(0, 448, 1060, 448, '#314a50');
  label('RECEIVER ARRAY', 26, 30);
  label('SIGNALS  ' + String(fired).padStart(2, '0'), 1032, 30, '#9cb4b2', 13, 'right');

  lanes.forEach((x, index) => {
    const selected = lane === index;
    const ink = selected ? colors[phase] : '#3e5960';
    ctx.fillStyle = selected ? ink + '0b' : '#15242b72';
    ctx.fillRect(x - 72, 58, 144, 379);
    stroke(x - 72, 58, x - 72, 437, ink + '55');
    stroke(x + 72, 58, x + 72, 437, ink + '55');
    stroke(x, 77, x, 367, ink + '42', 2);
    stroke(x - 67, receiver, x + 67, receiver, ink + '80', 2);
    for (let y = 94; y < receiver; y += 38) {
      stroke(x - 68, y, x - 58, y, ink + '75');
      stroke(x + 58, y, x + 68, y, ink + '75');
    }
    label('0' + (index + 1), x, 427, ink, 17, 'center');
  });

  if (state === 'title') {
    renderSignal(lanes[0], 165, 0);
    renderSignal(lanes[3], 275, 1);
  }
  signals.forEach(signal => renderSignal(lanes[signal.column], signal.y, signal.type));
  const ink = colors[phase];
  ctx.shadowBlur = 23;
  ctx.shadowColor = ink;
  ctx.fillStyle = ink;
  const x = position;
  ctx.beginPath();
  ctx.moveTo(x - 53, receiver + 11);
  ctx.lineTo(x - 43, receiver - 9);
  ctx.lineTo(x - 21, receiver - 9);
  ctx.lineTo(x - 13, receiver + 2);
  ctx.lineTo(x + 13, receiver + 2);
  ctx.lineTo(x + 21, receiver - 9);
  ctx.lineTo(x + 43, receiver - 9);
  ctx.lineTo(x + 53, receiver + 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  symbol(x, receiver - 21, 10, phase);
  ctx.stroke();
  for (const spark of sparks) {
    ctx.globalAlpha = spark.time / .52;
    stroke(spark.x, spark.y, spark.x + spark.dx * .058, spark.y + spark.dy * .058, spark.ink, 2);
  }
  ctx.globalAlpha = 1;
  if (flash > 0) {
    ctx.fillStyle = 'rgba(255,68,72,' + (flash * .36) + ')';
    ctx.fillRect(0, 49, 1060, 399);
  }
  label('POLARITY  ' + (phase ? 'PULSE' : 'FLUX'), 26, 480, ink, 15);
  label(waveTime > 0 ? 'WAVE ' + String(wave).padStart(2, '0') + ' IN PROGRESS' : 'CHAIN  ' + chain,
    530, 480, '#e2f3eb', 16, 'center');
  label('NEXT CATCH  ×' + Math.min(4, 1 + Math.floor(chain / 4)), 1032, 480, '#ffb957', 15, 'right');
}

function action() {
  if (state === 'paused') pause();
  else if (state !== 'running') begin();
}

primary.addEventListener('click', action);
byId('pause').addEventListener('click', pause);
byId('sound').addEventListener('click', () => {
  muted = !muted;
  byId('sound').textContent = muted ? 'Sound off' : 'Sound on';
  byId('sound').setAttribute('aria-pressed', String(!muted));
});
function aim(event) {
  const rect = field.getBoundingClientRect();
  const x = (event.clientX - rect.left) * 1060 / rect.width;
  lane = Math.max(0, Math.min(3, Math.round((x - lanes[0]) / 200)));
}
field.addEventListener('pointermove', event => {
  if (state === 'running') aim(event);
});
field.addEventListener('pointerdown', event => {
  if (state !== 'running' || event.button !== 0) return;
  aim(event);
  flip();
});
window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (key === 'enter' && state !== 'running' && event.target.tagName !== 'BUTTON') action();
  if (key === 'p' || key === 'escape') {
    if (!event.repeat) pause();
    return;
  }
  if (state !== 'running') return;
  if (['arrowleft', 'arrowright', ' ', 'a', 'd'].includes(key)) event.preventDefault();
  if (key === 'arrowleft' || key === 'a') lane = Math.max(0, lane - 1);
  if (key === 'arrowright' || key === 'd') lane = Math.min(3, lane + 1);
  if (key === ' ' && !event.repeat) flip();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'running') pause();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  if (state === 'running') tick(dt);
  paint();
  requestAnimationFrame(frame);
}
hud();
requestAnimationFrame(frame);
